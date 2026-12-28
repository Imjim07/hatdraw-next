"use client";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/components/Logo";
import SpecularButton from "@/components/SpecularButton";
import ThemeToggle from "@/components/ThemeToggle";
import FloatingMenu, { SITE_MENU } from "@/components/ui/liquid-morph-floating-menu";
import WizardSide from "@/components/WizardSide";
import Select from "@/components/ui/select";
import FormError from "@/components/ui/form-error";
import { common } from "@/lib/copy/common";
import { santa } from "@/lib/copy/santa";
import { giveaway as G } from "@/lib/copy/giveaway";
import { mailto, naira } from "@/lib/config";
import { GIVEAWAY_MAX, giveawayTierFor } from "@/lib/pricing";
import { cleanEntries, columnValues, extractHandles, listFile, parseCsv, parseExclusions, parseLines } from "@/lib/giveaway/entries";
import { readXlsx } from "@/lib/giveaway/xlsx";
import { listKey, postJson, runGiveaway, type Payment } from "@/lib/giveaway/client";
import type { EntrySource, Platform } from "@/lib/giveaway/server";
import AddFromScreenshots, { type ScreenshotImport } from "@/components/AddFromScreenshots";

// The giveaway picker's setup: one question per screen (where, entries, rules, winners, prize),
// then a summary and the draw. Everything about the entries happens on this device: the server
// gets the list's fingerprint and size only (lib/giveaway/client.ts), then the seed comes back
// and the winners are picked here and posted once. The result page is /g/[id].
type Source = "paste" | "file" | "shots" | "type";
/** The label the result page shows for how the entries were added. */
const SOURCE_LABEL: Record<Source, EntrySource> = { paste: "paste", file: "file", shots: "screenshots", type: "typed" };
type Quote = { reference: string; amountKobo: number; publicKey: string };
const PLATFORMS: Platform[] = ["instagram", "social", "list"];
const P = santa.paywall;
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

declare global { interface Window { PaystackPop?: new () => { newTransaction: (o: object) => void } } }
function loadPaystack(): Promise<void> {
  if (window.PaystackPop) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = "https://js.paystack.co/v2/inline.js";
    s.onload = () => res(); s.onerror = () => rej(new Error("Paystack failed to load")); document.head.appendChild(s);
  });
}

export default function GiveawayPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  const [platform, setPlatform] = useState<Platform | "">("");
  const [source, setSource] = useState<Source>("paste");
  const [pasteText, setPasteText] = useState("");
  const [typeText, setTypeText] = useState("");
  // Entries imported from screenshots (checked by the organiser in the import panel), with each
  // comment's text for the keyword rule, and how many screenshots they came from.
  const [shotEntries, setShotEntries] = useState<{ value: string; text: string }[]>([]);
  const [shotCount, setShotCount] = useState(0);
  const [rows, setRows] = useState<string[][] | null>(null);
  const [fileName, setFileName] = useState("");
  const [dragging, setDragging] = useState(false);
  const [col, setCol] = useState(0);
  const [hasHeader, setHasHeader] = useState(true);
  const [dedupe, setDedupe] = useState(true);
  const [exclude, setExclude] = useState("");
  const [keyword, setKeyword] = useState("");
  const [winners, setWinners] = useState(1);
  const [backups, setBackups] = useState(0);
  const [prize, setPrize] = useState("");
  const [drawing, setDrawing] = useState(false);
  // The paywall: the price always comes from the server (/api/pay/start); this only shows it.
  const [payOpen, setPayOpen] = useState(false);
  const [payView, setPayView] = useState<"pay" | "pass" | "ref">("pay");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [email, setEmail] = useState("");
  const [codeIn, setCodeIn] = useState("");
  const [refIn, setRefIn] = useState("");
  const [payErr, setPayErr] = useState("");
  const [opening, setOpening] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const go = (n: number) => { setErr(""); setStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); };

  // The entries as found (before the rules), and the final list (after them).
  const found = useMemo(() => {
    if (source === "paste") return extractHandles(pasteText);
    if (source === "type") return parseLines(typeText);
    if (source === "shots") return shotEntries.map((e) => e.value);
    return rows ? columnValues(rows, col, hasHeader) : [];
  }, [source, pasteText, typeText, shotEntries, rows, col, hasHeader]);
  const withKeyword = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    if (!k) return found;
    if (source === "paste") return extractHandles(pasteText, keyword);
    if (source === "shots") return shotEntries.filter((e) => e.text.toLowerCase().includes(k)).map((e) => e.value);
    return found;
  }, [source, keyword, pasteText, shotEntries, found]);
  const cleaned = useMemo(() => cleanEntries(withKeyword, { dedupe, exclude: parseExclusions(exclude) }), [withKeyword, dedupe, exclude]);
  const n = cleaned.list.length;
  const tier = giveawayTierFor(n);
  const paid = !!tier && tier.price > 0;
  const w = Math.min(winners, Math.max(1, n));
  const b = Math.min(backups, Math.max(0, n - w));

  const pickPlatform = (p: Platform) => { setPlatform(p); setSource(p === "list" ? "type" : "paste"); };

  /** Checked entries from the screenshot panel; another batch adds to the ones already there. */
  function addShots(r: ScreenshotImport) {
    setErr("");
    // A username read without its @ ("tolu_k") is a handle; anything else stays as written.
    const toEntry = (v: string) => (r.mode === "comments" && /^[A-Za-z0-9._]{1,30}$/.test(v) ? `@${v}` : v);
    setShotEntries((x) => [...x, ...r.entries.map((e) => ({ value: toEntry(e.value), text: e.text ?? "" }))]);
    setShotCount((c) => c + r.shots);
  }

  async function readFile(f: File) {
    setErr(""); setFileName(f.name);
    try {
      const table = /\.xlsx$/i.test(f.name) ? await readXlsx(await f.arrayBuffer()) : parseCsv(await f.text());
      if (!table.length) throw new Error("empty");
      setRows(table);
      // Start on a column whose heading looks like handles or names.
      const handle = table[0].findIndex((h) => /handle|user|insta|tiktok|@/i.test(h));
      const name = table[0].findIndex((h) => /name/i.test(h));
      setCol(handle >= 0 ? handle : name >= 0 ? name : 0);
    } catch { setRows(null); setErr(G.entries.fileBad); }
  }

  const next = () => {
    if (step === 0 && !platform) return;
    if (step === 1 && !found.length) { setErr(G.entries.none); return; }
    if (step === 2 && !n) { setErr(G.rules.empty); return; }
    go(step + 1);
  };

  const words = (code: string) => G.errors.codes[code] ?? G.errors.server;

  async function draw(pay: Payment = {}, justPaid = false) {
    setErr(""); setDrawing(true);
    try {
      for (let i = 0; ; i++) {
        let r;
        try { r = await runGiveaway(cleaned.list, { winners: w, backups: b, prize: prize.trim(), platform: platform || "list", entrySource: SOURCE_LABEL[source], screenshotCount: shotCount }, pay); }
        catch { setErr(G.errors.network); return; }
        if (r.ok) {
          try { localStorage.setItem(listKey(r.id), listFile(cleaned.list)); } catch { /* too big for this browser: the vendor can still share the result */ }
          router.push(`/g/${r.id}`);
          return;
        }
        // Paystack has just said yes; the server may need a moment to confirm.
        if (justPaid && r.error === "payment_not_verified" && i < 4) { await wait(2500); continue; }
        if (r.error === "payment_required") { openPaywall(); return; }
        setErr(words(r.error));
        return;
      }
    } finally { setDrawing(false); }
  }

  function openPaywall() {
    setPayErr(""); setPayView("pay"); setQuote(null); setPayOpen(true);
    postJson("/api/pay/start", { kind: "giveaway", entryCount: n }).then(({ body }) => {
      if (body?.ok) setQuote({ reference: String(body.reference), amountKobo: Number(body.amountKobo), publicKey: String(body.publicKey) });
      else setPayErr(words(String(body?.error ?? "server_error")));
    }).catch(() => setPayErr(G.errors.network));
  }

  async function pay() {
    if (!quote) return;
    if (!/^\S+@\S+\.\S+$/.test(email)) { setPayErr(P.badEmail); return; }
    setPayErr(""); setOpening(true);
    try {
      await loadPaystack();
      new window.PaystackPop!().newTransaction({
        key: quote.publicKey, email, amount: quote.amountKobo, currency: "NGN", reference: quote.reference,
        onLoad: () => setOpening(false),
        onSuccess: () => { setOpening(false); setPayOpen(false); draw({ reference: quote.reference }, true); },
        onCancel: () => setOpening(false),
        onError: () => { setOpening(false); setPayErr(P.paystackFailed); },
      });
    } catch { setOpening(false); setPayErr(P.paystackFailed); }
  }

  const shake = () => { if (paid) openPaywall(); else draw(); };
  const columns = rows ? Math.max(...rows.slice(0, 50).map((r) => r.length)) : 0;

  return (
    <div className="wrap ob" data-mode="give">
      <nav className="top"><Logo /><span className="nav-end"><ThemeToggle /><SpecularButton href="/" className="btn btn-ghost btn-sm nav-cta">{common.home}</SpecularButton><FloatingMenu items={SITE_MENU} /></span></nav>
      <main className="app">
        <WizardSide title={G.intro.title} line={G.intro.line} back={G.intro.back} steps={G.steps} current={step} />

        {step === 0 && (
          <div className="panel rise">
            <h2>{G.where.heading}</h2>
            <p className="hint">{G.where.helper}</p>
            <div className="gw-choices" role="radiogroup" aria-label={G.where.heading}>
              {PLATFORMS.map((p) => (
                <button key={p} type="button" role="radio" aria-checked={platform === p} className={`gw-choice${platform === p ? " on" : ""}`} onClick={() => pickPlatform(p)}>
                  <b>{G.where.options[p].label}</b><span>{G.where.options[p].hint}</span>
                </button>
              ))}
            </div>
            <div className="nav-row"><span /><SpecularButton className="btn btn-primary" onClick={next} disabled={!platform}>{G.next} →</SpecularButton></div>
          </div>
        )}

        {step === 1 && (
          <div className="panel rise">
            <h2>{G.entries.heading}</h2>
            <p className="hint">{G.entries.helper}</p>
            <div className="tabs gw-tabs" role="tablist">
              {(["paste", "file", "shots", "type"] as const).map((t) => (
                <button key={t} role="tab" aria-selected={source === t} className={source === t ? "on" : ""} onClick={() => { setSource(t); setErr(""); }}>{G.entries.tabs[t]}</button>
              ))}
            </div>
            {source === "paste" && (
              <div className="field"><label htmlFor="gw-paste">{G.entries.pasteLabel}</label>
                <span className="pit ta"><textarea id="gw-paste" className="in gw-big" placeholder={G.entries.pastePlaceholder} value={pasteText} onChange={(e) => setPasteText(e.target.value)} /></span></div>
            )}
            {source === "shots" && (
              <div className={`gw-drop${shotEntries.length ? " has-file" : ""}`}>
                {shotEntries.length ? <h3 className="gw-drop-h">{G.entries.shots.added(shotEntries.length, shotCount)}</h3>
                  : <><h3 className="gw-drop-h">{G.entries.shots.heading}</h3><p className="gw-drop-p">{G.entries.shots.line}</p></>}
                <div className="gw-drop-acts">
                  <AddFromScreenshots mode={platform === "list" ? "names" : "comments"} onUse={addShots} className={`btn ${shotEntries.length ? "btn-ghost" : "btn-primary"}`} />
                  {!!shotEntries.length && <SpecularButton className="btn btn-ghost" onClick={() => { setShotEntries([]); setShotCount(0); }}>{G.entries.shots.clear}</SpecularButton>}
                </div>
              </div>
            )}
            {source === "type" && (
              <div className="field"><label htmlFor="gw-type">{G.entries.typeLabel}</label>
                <span className="pit ta"><textarea id="gw-type" className="in gw-big" placeholder={G.entries.typePlaceholder} value={typeText} onChange={(e) => setTypeText(e.target.value)} /></span></div>
            )}
            {source === "file" && (
              <>
                {/* The dropzone: drag a file anywhere on it, or choose one. Read on this device only. */}
                <div className={`gw-drop${dragging ? " over" : ""}${rows ? " has-file" : ""}`}
                  onDragEnter={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }}
                  onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false); }}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f) readFile(f); }}>
                  <input ref={fileRef} id="gw-file" className="sr-only" type="file" aria-label={G.entries.fileLabel} tabIndex={-1}
                    accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) readFile(f); e.target.value = ""; }} />
                  <svg className="gw-drop-ico" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {rows ? <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></>
                      : <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2z" />}
                  </svg>
                  {dragging ? <h3 className="gw-drop-h">{G.entries.drop.dropHere}</h3>
                    : rows ? <h3 className="gw-drop-h">{G.entries.drop.chosen(fileName, rows.length)}</h3>
                    : <><h3 className="gw-drop-h">{G.entries.drop.heading}</h3><p className="gw-drop-p">{G.entries.drop.line}</p></>}
                  <div className="gw-drop-acts">
                    <SpecularButton className={`btn ${rows ? "btn-ghost" : "btn-primary"}`} onClick={() => fileRef.current?.click()}>
                      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" /></svg>
                      {rows ? G.entries.drop.another : G.entries.drop.upload}</SpecularButton>
                    {!rows && <SpecularButton className="btn btn-ghost" onClick={() => { setSource("paste"); setErr(""); }}>{G.entries.drop.paste}</SpecularButton>}
                  </div>
                  {!rows && <ul className="gw-drop-types" aria-label={G.entries.drop.typesLabel}>{G.entries.drop.types.map((t) => <li key={t}>{t}</li>)}</ul>}
                  <p className="hint gw-drop-hint">{G.entries.fileHint}</p>
                </div>
                {rows && (
                  <>
                    <div className="field">
                      <Select aria-label={G.entries.column} label={G.entries.column} value={String(col)} onChange={(v) => setCol(Number(v))}
                        options={range(0, columns - 1).map((i) => ({ id: String(i), label: G.entries.columnOption(i, hasHeader ? (rows[0][i] ?? "").trim() : "") }))} />
                    </div>
                    <label className="toggle"><input type="checkbox" checked={hasHeader} onChange={(e) => setHasHeader(e.target.checked)} /><span className="sw" /><span><b>{G.entries.header}</b></span></label>
                  </>
                )}
              </>
            )}
            <p className="gw-count" role="status">{G.entries.found(found.length)}</p>
            <FormError>{err}</FormError>
            <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => go(0)}>{common.back}</SpecularButton><SpecularButton className="btn btn-primary" onClick={next}>{G.next} →</SpecularButton></div>
          </div>
        )}

        {step === 2 && (
          <div className="panel rise">
            <h2>{G.rules.heading}</h2>
            <p className="hint">{G.rules.helper}</p>
            <label className="toggle"><input type="checkbox" checked={dedupe} onChange={(e) => setDedupe(e.target.checked)} /><span className="sw" />
              <span><b>{G.rules.dedupe}</b><span className="d">{G.rules.dedupeHelp}</span></span></label>
            <p className="gw-count">{G.rules.duplicates(cleaned.found, cleaned.afterDuplicates)}</p>
            <div className="field"><label htmlFor="gw-ex">{G.rules.excludeLabel}</label>
              <span className="pit"><input id="gw-ex" className="in" autoComplete="off" spellCheck={false} placeholder={G.rules.excludePlaceholder} value={exclude} onChange={(e) => setExclude(e.target.value)} /></span>
              <span className="hint">{cleaned.excluded ? G.rules.excluded(cleaned.excluded) : G.rules.excludeHint}</span></div>
            {(source === "paste" || source === "shots") && (
              <div className="field"><label htmlFor="gw-kw">{G.rules.keyword}</label>
                <span className="pit"><input id="gw-kw" className="in" autoComplete="off" maxLength={40} placeholder={G.rules.keywordPlaceholder} value={keyword} onChange={(e) => setKeyword(e.target.value)} /></span>
                <span className="hint">{G.rules.keywordHint}</span></div>
            )}
            <p className="gw-final" role="status">{G.rules.final(n)}</p>
            <FormError>{err}</FormError>
            <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => go(1)}>{common.back}</SpecularButton><SpecularButton className="btn btn-primary" onClick={next}>{G.next} →</SpecularButton></div>
          </div>
        )}

        {step === 3 && (
          <div className="panel rise">
            <h2>{G.winners.heading}</h2>
            <div className="row">
              <div className="field">
                <Select aria-label={G.winners.count} label={G.winners.count} value={String(winners)} onChange={(v) => setWinners(Number(v))}
                  options={range(1, 20).map((i) => ({ id: String(i), label: String(i) }))} />
              </div>
              <div className="field">
                <Select aria-label={G.winners.backups} label={G.winners.backups} value={String(backups)} onChange={(v) => setBackups(Number(v))}
                  options={range(0, 5).map((i) => ({ id: String(i), label: i ? String(i) : G.winners.none }))} />
              </div>
            </div>
            <p className="hint">{winners + backups > n ? G.winners.tooMany(n) : G.winners.backupsHelp}</p>
            <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => go(2)}>{common.back}</SpecularButton><SpecularButton className="btn btn-primary" onClick={next}>{G.next} →</SpecularButton></div>
          </div>
        )}

        {step === 4 && (
          <div className="panel rise">
            <h2>{G.prize.heading}</h2>
            <p className="hint">{G.prize.helper}</p>
            <div className="field"><label htmlFor="gw-prize">{G.prize.label} <small>{G.prize.optional}</small></label>
              <span className="pit"><input id="gw-prize" className="in" maxLength={80} placeholder={G.prize.placeholder} value={prize} onChange={(e) => setPrize(e.target.value)} /></span></div>
            <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => go(3)}>{common.back}</SpecularButton><SpecularButton className="btn btn-primary" onClick={next}>{G.next} →</SpecularButton></div>
          </div>
        )}

        {step === 5 && (
          <div className="panel rise">
            <h2>{G.summary.heading}</h2>
            <p className="gw-summary" data-testid="gw-summary">{G.summary.line(n, w, b, prize.trim())}</p>
            <p className="hint">{!tier ? G.summary.tooBig(GIVEAWAY_MAX) : paid ? G.summary.paid(tier.price, tier.maxEntries) : G.summary.free(tier.maxEntries)}</p>
            <p className="hint">{G.summary.proof}</p>
            <FormError>{err}</FormError>
            <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => go(4)}>{common.back}</SpecularButton>
              <SpecularButton className="btn btn-primary" onClick={shake} disabled={drawing || !tier || !n}>{drawing ? G.summary.drawing : paid ? G.summary.buttonPaid(tier!.price) : G.summary.button}</SpecularButton></div>
          </div>
        )}
      </main>

      {payOpen && tier && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="gw-pay-title"><div className="panel">
          <h2 id="gw-pay-title" style={{ fontSize: "1.8rem" }}>{G.pay.heading(n)}</h2>
          {payView === "pass" ? (
            <div className="field"><label htmlFor="gw-pass">{G.pay.passLabel}</label>
              <div className="chips-in">
                <span className="pit"><input id="gw-pass" className="in" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={codeIn} onChange={(e) => setCodeIn(e.target.value)} placeholder={P.codePlaceholder} /></span>
                <SpecularButton className="btn btn-primary" onClick={() => { setPayOpen(false); draw({ passCode: codeIn.trim() }); }} disabled={!codeIn.trim()}>{G.pay.passButton}</SpecularButton>
              </div></div>
          ) : payView === "ref" ? (
            <div className="field"><label htmlFor="gw-ref">{P.refLabel}</label>
              <div className="chips-in">
                <span className="pit"><input id="gw-ref" className="in" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={refIn} onChange={(e) => setRefIn(e.target.value)} placeholder={P.refPlaceholder} /></span>
                <SpecularButton className="btn btn-primary" onClick={() => { setPayOpen(false); draw({ reference: refIn.trim().toUpperCase() }); }} disabled={!refIn.trim()}>{G.pay.refButton}</SpecularButton>
              </div></div>
          ) : (
            <>
              <p className="sub">{G.pay.line(tier.price, tier.maxEntries)}</p>
              <div className="amt" style={{ margin: "18px 0 6px" }}><strong>{quote ? naira(quote.amountKobo / 100) : P.preparing}</strong>{quote ? <small>{P.oneOff}</small> : null}</div>
              <div className="field"><label htmlFor="gw-email">{P.email}</label>
                <span className="pit"><input id="gw-email" className="in" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={P.emailPlaceholder} /></span><span className="hint">{P.emailHint}</span></div>
            </>
          )}
          <FormError>{payErr}</FormError>
          <p className="hint pay-links">
            {payView === "pay" && <button type="button" className="gf-text-link" onClick={() => { setPayErr(""); setPayView("pass"); }}>{G.pay.passUse}</button>}
            {payView === "pay" && <button type="button" className="gf-text-link" onClick={() => { setPayErr(""); setPayView("ref"); }}>{G.pay.refUse}</button>}
            <span>{P.trust} · <a className="gf-text-link" href="/terms#refunds" target="_blank" rel="noopener noreferrer">{P.refund}</a></span>
            <a className="gf-text-link" href={mailto(P.support, P.problemSubject(quote?.reference))}>{P.problem}</a>
          </p>
          <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => { if (payView !== "pay") setPayView("pay"); else setPayOpen(false); }}>{payView !== "pay" ? common.back : P.notNow}</SpecularButton>
            {payView === "pay" && <SpecularButton className="btn btn-primary" onClick={pay} disabled={!quote || opening}>{opening ? P.opening : quote ? P.button(quote.amountKobo / 100) : P.preparing}</SpecularButton>}</div>
        </div></div>
      )}
    </div>
  );
}
