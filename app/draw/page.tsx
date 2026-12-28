"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Logo from "@/components/Logo";
import GiftReveal from "@/components/GiftReveal";
import Shekere from "@/components/Shekere";
import SpecularButton from "@/components/SpecularButton";
import ThemeToggle from "@/components/ThemeToggle";
import FloatingMenu, { SITE_MENU } from "@/components/ui/liquid-morph-floating-menu";
// import DrawKindSwitch from "@/components/DrawKindSwitch"; // hidden: each setup page is for its own draw only
import WizardSide from "@/components/WizardSide";
import AddFromScreenshots from "@/components/AddFromScreenshots";
import DatePicker from "@/components/ui/DatePicker";
import Select from "@/components/ui/select";
import { serifName } from "@/lib/marks";
import { burst } from "@/components/Ambient";
import { PRICING, dayMonthYear, mailto, naira, waLink } from "@/lib/config";
import { tierFor } from "@/lib/pricing";
import { common } from "@/lib/copy/common";
import { santa as S } from "@/lib/copy/santa";
import type { DrawResponse, DrawTrack, EventInfo, Kind, RevealPayload } from "@/lib/types";
import { saveDraw, savedFromDraw, type Plan } from "@/lib/dashboard/saved";
import { Toast, useToast } from "@/components/ui/toast";
import FormError from "@/components/ui/form-error";
import { Alert, IconInfo } from "@/components/ui/alert";
import ConfirmAlert from "@/components/ui/confirm-alert";

type Draft = { ev: EventInfo; people: string[]; ex: [string, string][]; circle: boolean; blind: boolean };
type Result = Extract<DrawResponse, { ok: true }>;

const DRAFT_KEY = "hd-draft-v2";
/** A Year pass code remembered on this phone, so the organiser doesn't retype it. */
const PASS_KEY = "kdr-pass";
/** A paid draw's reference, kept until its draw succeeds, so a closed tab can still finish it. */
const PENDING_KEY = "kdr-pending-ref";
/** An API error code in words (santa.apiErrors), with the payment reference where it matters. */
const words = (code: string | undefined, ref?: string) => {
  const w = code ? S.apiErrors[code] : undefined;
  return typeof w === "function" ? w(ref) : w ?? S.errors.server;
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** What the server quoted: the amount and reference it made (or, for an upgrade, the payment it tops up). */
type Quote = { reference: string; amountKobo: number; publicKey: string; upgradeFrom?: string; message?: string };
async function postJson(path: string, body: object) {
  try {
    const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return await r.json();
  } catch { return null; }
}
// Avatar fills from the palette; the person icon (Icons8) inside is ink (≥4.5:1 on each).
// fixed light fills (dark text in both themes)
const AV = ["var(--kdr-mist)", "var(--palm-gold)", "var(--persimmon)"];
const STEPS = S.steps;
// The "None" option's id (a name is trimmed, so it can never be a single space).
const NONE = " ";
// Icons by Icons8 (icons8.com), served from /public/icons (white glass icons, darkened on light surfaces in CSS).
const KINDS: { k: Kind; label: string }[] = (["friends", "family", "company"] as const).map((k) => ({ k, label: S.step1.kinds[k] }));
const blankDraft = (): Draft => ({
  ev: { name: "", kind: "friends", budget: "", date: "", where: "", note: "" },
  people: [], ex: [], circle: true, blind: true,
});


async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
    try { return document.execCommand("copy"); } catch { return false; } finally { ta.remove(); }
  }
}

declare global { interface Window { PaystackPop?: new () => { newTransaction: (o: object) => void } } }
function loadPaystack(): Promise<void> {
  if (window.PaystackPop) return Promise.resolve();
  return new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = "https://js.paystack.co/v2/inline.js";
    s.onload = () => res(); s.onerror = () => rej(new Error("Paystack failed to load")); document.head.appendChild(s);
  });
}

export default function DrawPage() {
  const [d, setD] = useState<Draft>(blankDraft);
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  const [nameIn, setNameIn] = useState("");
  const [exA, setExA] = useState(""); const [exB, setExB] = useState("");
  const [drawing, setDrawing] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [tab, setTab] = useState<"links" | "phone">("links");
  const [seen, setSeen] = useState<string[]>([]);
  const [view, setView] = useState<{ data: RevealPayload; context: "preview" | "phone" } | null>(null);
  const [confirmFor, setConfirmFor] = useState<string | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [payEmail, setPayEmail] = useState("");
  const [payRef, setPayRef] = useState("");
  // The paywall. The price always comes from the server (/api/pay/start); this only shows it.
  const [quote, setQuote] = useState<Quote | null>(null);
  const [payView, setPayView] = useState<"pay" | "pass" | "code" | "enter" | "ref">("pay");
  const [payBusy, setPayBusy] = useState(false);
  const [payErr, setPayErr] = useState("");
  // "opening": loading Paystack; the draw screen says "Confirming your payment…" for a paid draw.
  const [opening, setOpening] = useState(false);
  const [confirming, setConfirming] = useState(false);
  // The reference behind the error on the rules step (shown with a Copy button for support).
  const [errRef, setErrRef] = useState("");
  // A paid reference whose draw never finished (this browser only).
  const [resumeRef, setResumeRef] = useState("");
  const [refIn, setRefIn] = useState("");
  const [passEmailed, setPassEmailed] = useState(false);
  // The server couldn't give a price (payments unavailable, or no connection): stop saying "Getting your price…".
  const [quoteFailed, setQuoteFailed] = useState(false);
  const [pass, setPass] = useState<{ code: string; expiresAt: string; drawsLeft: number } | null>(null);
  const [newCode, setNewCode] = useState<{ code: string; expiresAt: string } | null>(null);
  const [codeIn, setCodeIn] = useState("");
  const [passEmail, setPassEmail] = useState("");
  const [passSent, setPassSent] = useState(false);
  const [peek, setPeek] = useState(false);
  const { toast, say, sayCopy } = useToast();
  const nameRef = useRef<HTMLInputElement>(null);

  // Draft persistence (this browser only)
  useEffect(() => {
    let saved: Draft | null = null;
    try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch {}
    const base = saved?.ev ? { ...blankDraft(), ...saved } : blankDraft();
    if (!base.ev.date) base.ev = { ...base.ev, date: `${new Date().getFullYear()}-12-24` };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value, read once after hydration
    setD(base);
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch {} }, [d, loaded]);

  const setEv = (patch: Partial<EventInfo>) => setD((x) => ({ ...x, ev: { ...x.ev, ...patch } }));
  const go = (n: number) => { setErr(""); setStep(n); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const n = d.people.length;
  const paid = n > PRICING.FREE_MAX;
  const tierNow = paid && n <= PRICING.TIERS[PRICING.TIERS.length - 1].max ? tierFor(n) : null;

  const next = () => {
    if (step === 0 && !d.ev.name.trim()) { setErr(S.errors.noName); return; }
    if (step === 1 && n < 3) { setErr(S.errors.tooFew); return; }
    go(step + 1);
  };

  const addNames = (raw: string) => {
    const parts = raw.split(/[\n,;]+/).map((s) => s.replace(/^\s*\d+[.)-]\s*/, "").trim().slice(0, 40)).filter(Boolean);
    const people = [...d.people];
    const dups: string[] = [];
    for (const p of parts) { if (people.some((q) => q.toLowerCase() === p.toLowerCase())) dups.push(p); else people.push(p); }
    setD((x) => ({ ...x, people }));
    if (dups.length) say(dups.length === 1 ? S.step2.duplicate(dups[0]) : S.step2.duplicates(dups.length), "warning");
  };
  const removeName = (p: string) => setD((x) => ({ ...x, people: x.people.filter((q) => q !== p), ex: x.ex.filter(([a, b]) => a !== p && b !== p) }));

  const addEx = () => {
    const a = d.people.includes(exA) ? exA : "", b = d.people.includes(exB) ? exB : "";
    if (!a || !b || a === b) { setErr(S.step3.pickTwo); return; }
    if (d.ex.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) { setErr(S.step3.ruleExists); return; }
    setErr(""); setD((x) => ({ ...x, ex: [...x.ex, [a, b]] })); setExA(""); setExB("");
  };

  // A Year pass code saved on this phone: check it's still good (expiry, draws left).
  useEffect(() => {
    let code = "";
    try { code = localStorage.getItem(PASS_KEY) || ""; } catch {}
    if (!code) return;
    postJson("/api/pass/status", { code }).then((j) => {
      if (j?.ok) setPass({ code, expiresAt: j.expiresAt, drawsLeft: j.drawsLeft });
      else try { localStorage.removeItem(PASS_KEY); } catch {}
    });
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only value, read once after hydration
    try { setResumeRef(localStorage.getItem(PENDING_KEY) || ""); } catch {}
  }, []);
  // A payment problem lands below the fold on a phone: bring it (and its reference) into view.
  useEffect(() => {
    if (!errRef) return;
    const t = setTimeout(() => document.querySelector(".form-error")?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 400);
    return () => clearTimeout(t);
  }, [errRef]);
  const keepPending = (ref: string) => {
    setResumeRef(ref);
    try { if (ref) localStorage.setItem(PENDING_KEY, ref); else localStorage.removeItem(PENDING_KEY); } catch {}
  };
  const keepPass = (p: { code: string; expiresAt: string; drawsLeft: number } | null) => {
    setPass(p);
    try { if (p) localStorage.setItem(PASS_KEY, p.code); else localStorage.removeItem(PASS_KEY); } catch {}
  };

  /**
   * Runs the draw on the server. `justPaid`: Paystack has just said yes, so if the server
   * can't confirm the payment yet it tries again a few times before saying so.
   */
  async function runDraw(opts: { reference?: string; passCode?: string; justPaid?: boolean } = {}) {
    const { reference, passCode, justPaid } = opts;
    setErr(""); setErrRef(""); setDrawing(true); setConfirming(!!reference); setResult(null); setSeen([]); go(3);
    const minWait = wait(2000); // long enough to see the shake
    const body = JSON.stringify({ event: d.ev, people: d.people, ex: d.ex, circle: d.circle, blind: d.blind, reference, passCode });
    let res: Response | null = null, j: DrawResponse | null = null;
    try {
      for (let i = 0; ; i++) {
        try {
          res = await fetch("/api/draw", { method: "POST", headers: { "Content-Type": "application/json" }, body });
        } catch {
          // Only a failed fetch means the connection: anything the server answers is said as it is.
          await minWait; setStep(2); setErr(S.errors.network); if (reference) setErrRef(reference);
          return;
        }
        try { j = await res.json(); } catch { j = null; }
        if (justPaid && j && !j.ok && j.error === "payment_not_verified" && i < 4) { await wait(2500); continue; }
        break;
      }
      await minWait;
      if (!j || !j.ok) {
        const code = j && !j.ok ? j.error : "server_error";
        console.warn("[draw]", res.status, code);
        setStep(2);
        const ref = (j && !j.ok && j.reference) || reference || "";
        if (j && !j.ok && j.error === "tier_upgrade" && j.upgradeFrom) {
          // Names were added after paying: offer to pay the difference.
          const msg = S.paywall.upgrade(n, j.tier?.label ?? "", (j.extraKobo ?? 0) / 100);
          setErr(msg);
          setQuote({ reference: "", amountKobo: j.extraKobo ?? 0, publicKey: "", upgradeFrom: j.upgradeFrom, message: msg });
          setPayView("pay"); setPayErr(""); setPayOpen(true);
          return;
        }
        setErr(words(code, ref));
        if (ref && code !== "payment_already_used") setErrRef(ref);
        if (code === "payment_already_used") keepPending("");
        if (code === "pass_invalid") keepPass(null);
        if (code === "payment_required") openPaywall();
        return;
      }
      setResult(j); burst(); keepPending("");
      keepForDashboard(j, passCode);
      if (j.pass && pass) keepPass({ ...pass, expiresAt: j.pass.expiresAt, drawsLeft: j.pass.drawsLeft });
      if (d.circle && !j.circle) say(S.results.circleFallback, "info");
    } finally { setDrawing(false); setConfirming(false); }
  }

  // The organiser dashboard: the draw's event, names (in link order) and key, saved on this
  // device only; never the links or the matches. A redraw replaces the draw it redraws.
  const dashFor = useRef("");
  function keepForDashboard(j: Result, passCode?: string) {
    if (!j.track) return;
    const tier = tierFor(j.givers.length);
    const plan: Plan = !tier ? { kind: "free" }
      : passCode && j.pass ? { kind: "pass", used: PRICING.YEAR_PASS.maxDraws - j.pass.drawsLeft, total: PRICING.YEAR_PASS.maxDraws }
      : { kind: "tier", label: tier.label };
    saveDraw(savedFromDraw({ track: j.track, event: d.ev, names: j.givers.map((g) => g.name), plan }), dashFor.current);
    dashFor.current = j.track.drawId;
  }
  /** The dashboard on another device: the key rides in the fragment, which browsers never send to servers. */
  const dashLink = (t: DrawTrack) => `${window.location.origin}/dashboard/${t.drawId}#k=${t.organiserKey}`;

  const shake = () => { if (paid) openPaywall(); else runDraw(); };

  function openPaywall() {
    setPayErr(""); setPayView("pay"); setQuote(null); setPayOpen(true);
    if (!pass) quoteDraw();
  }
  async function quoteDraw(upgradeFrom?: string): Promise<Quote | null> {
    setPayBusy(true); setQuoteFailed(false);
    const j = await postJson("/api/pay/start", { kind: "draw", peopleCount: n, upgradeFrom });
    setPayBusy(false);
    if (!j?.ok) { setPayErr(j ? words(j.error) : S.errors.network); setQuoteFailed(true); return null; }
    const q: Quote = { reference: j.reference, amountKobo: j.amountKobo, publicKey: j.publicKey, upgradeFrom, message: upgradeFrom ? quote?.message : undefined };
    setQuote(q);
    return q;
  }
  /** Opens Paystack for an amount and reference the server made. */
  async function paystack(reference: string, amountKobo: number, publicKey: string, onPaid: () => void) {
    if (!/^\S+@\S+\.\S+$/.test(payEmail)) { setPayErr(S.paywall.badEmail); return; }
    setPayErr(""); setOpening(true);
    try {
      await loadPaystack();
      new window.PaystackPop!().newTransaction({
        key: publicKey, email: payEmail, amount: amountKobo, currency: "NGN", reference,
        onLoad: () => setOpening(false),
        onSuccess: () => { setOpening(false); setPayRef(reference); onPaid(); },
        onCancel: () => setOpening(false), // closed without paying: nothing to say
        onError: () => { setOpening(false); setPayErr(S.paywall.paystackFailed); },
      });
    } catch { setOpening(false); setPayErr(S.paywall.paystackFailed); }
  }

  // Back to the first step with an empty wizard. The drawn links aren't kept anywhere, so
  // ask first unless everyone has already unwrapped in pass-the-phone.
  // Which "are you sure?" is open under the results (in the page, not a browser pop-up).
  const [ask, setAsk] = useState<null | "redraw" | "startAgain">(null);
  const startAgain = () => {
    const allSeen = !!result && result.givers.every((g) => seen.includes(g.name));
    if (!allSeen) { setAsk("startAgain"); return; }
    resetDraw();
  };
  const redraw = () => { setAsk(null); if (paid) openPaywall(); else runDraw(); };
  const resetDraw = () => {
    setAsk(null);
    dashFor.current = "";
    const fresh = blankDraft();
    fresh.ev = { ...fresh.ev, date: `${new Date().getFullYear()}-12-24` };
    setD(fresh); setResult(null); setSeen([]); setTab("links"); setPayRef(""); setNameIn(""); setExA(""); setExB("");
    go(0);
  };

  async function pay() {
    // An upgrade gets its own reference (for the difference) only when the organiser chooses to pay.
    const q = quote?.upgradeFrom && !quote.reference ? await quoteDraw(quote.upgradeFrom) : quote;
    if (!q?.reference) return;
    // Kept until the draw succeeds: if this tab closes now, the names (the draft) and this
    // reference are still here, and "Finish the draw" runs it without paying again.
    paystack(q.reference, q.amountKobo, q.publicKey, () => { keepPending(q.reference); setPayOpen(false); runDraw({ reference: q.reference, justPaid: true }); });
  }
  function drawWithPass(code = pass?.code) { if (!code) return; setPayOpen(false); runDraw({ passCode: code }); }

  async function buyPass() {
    setPayBusy(true); setPayErr("");
    const j = await postJson("/api/pay/start", { kind: "pass" });
    setPayBusy(false);
    if (!j?.ok) { setPayErr(j ? words(j.error) : S.errors.network); return; }
    paystack(j.reference, j.amountKobo, j.publicKey, async () => {
      setPayBusy(true);
      // Paystack may take a moment to confirm; try a few times.
      let r: Awaited<ReturnType<typeof postJson>> = null;
      for (let i = 0; i < 5; i++) { r = await postJson("/api/pass/issue", { reference: j.reference }); if (r?.ok || r?.error !== "payment_not_verified") break; await wait(2000); }
      setPayBusy(false);
      if (!r?.ok) { setPayErr(r?.error === "already_issued" ? words("already_issued") : words("payment_not_verified", j.reference)); setPayRef(j.reference); return; }
      setNewCode({ code: r.code, expiresAt: r.expiresAt }); setPassSent(false); setPassEmailed(false); setPayView("code");
      keepPass({ code: r.code, expiresAt: r.expiresAt, drawsLeft: r.drawsLeft });
      // Email the code to the address they paid with: sent, then dropped (never stored).
      postJson("/api/pass/email", { code: r.code, email: payEmail }).then((e) => setPassEmailed(!!e?.ok));
    });
  }
  async function useCode() {
    setPayBusy(true); setPayErr("");
    const j = await postJson("/api/pass/status", { code: codeIn });
    setPayBusy(false);
    if (!j?.ok) { setPayErr(S.paywall.passInvalid); return; }
    keepPass({ code: codeIn.trim(), expiresAt: j.expiresAt, drawsLeft: j.drawsLeft });
    drawWithPass(codeIn.trim());
  }
  async function emailCode() {
    if (!newCode) return;
    setPayBusy(true); setPayErr("");
    const j = await postJson("/api/pass/email", { code: newCode.code, email: passEmail });
    setPayBusy(false);
    if (j?.ok) { setPassSent(true); setPassEmail(""); } else setPayErr(j ? words(j.error) : S.errors.network);
  }

  const linkFor = (token: string) => `${window.location.origin}/r#${token}`;
  async function openToken(token: string, context: "preview" | "phone") {
    // The organiser's preview doesn't count as that person opening their link.
    const r = await fetch("/api/reveal", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, preview: context === "preview" }) });
    const j = await r.json();
    if (j.ok) { setView({ data: j.data, context }); window.scrollTo(0, 0); } else say(S.phone.couldntOpen, "error");
  }

  // ---------- full-screen reveal (preview / pass-the-phone) ----------
  if (view) {
    const done = () => { if (view.context === "phone") setSeen((s) => [...s, view.data.g]); setView(null); };
    return <GiftReveal data={view.data} context={view.context}
      actions={<SpecularButton className="btn btn-primary" onClick={done}>{view.context === "phone" ? <><i className="tint-ico hide-ico" aria-hidden="true" />{S.phone.hide}</> : S.phone.backToLinks}</SpecularButton>} />;
  }

  // An ayo board has two rows of six pits; keep at least that, and fill out the last row.
  const emptyPits = Math.max(12, Math.ceil(n / 6) * 6) - n;
  const tier = paid ? (tierNow ? S.step2.tierLine(tierNow.label, tierNow.price) : S.errors.tooMany) : S.step2.freeLeft(Math.max(0, PRICING.FREE_MAX - n));

  return (
    <div className="wrap ob" data-mode="santa">
      <nav className="top"><Logo /><span className="nav-end"><ThemeToggle /><SpecularButton href="/" className="btn btn-ghost btn-sm nav-cta">{common.home}</SpecularButton><FloatingMenu items={SITE_MENU} /></span></nav>
      <main className="app">
        {/* {step === 0 && <DrawKindSwitch current="gift" />} */}
        <WizardSide title={S.intro.title} line={S.intro.line} back={S.intro.back} steps={STEPS} current={step} />
        {resumeRef && step < 3 && paid && (
          <Alert variant="info" icon={<IconInfo />} className="notice-alert" style={{ marginBottom: 16 }}
            action={<SpecularButton className="btn btn-primary btn-sm" onClick={() => runDraw({ reference: resumeRef })}>{S.paywall.finish}</SpecularButton>}>
            {S.paywall.resume}
          </Alert>
        )}

        {step === 0 && (
          <div className="panel rise">
            <h2>{S.step1.heading}</h2>
            <p className="hint">{S.step1.helper}</p>
            <div className="field"><span className="lbl">{S.step1.who}</span>
              <div className="seg" role="radiogroup">
                {KINDS.map((k) => <button key={k.k} role="radio" aria-checked={d.ev.kind === k.k} className={d.ev.kind === k.k ? "on" : ""} onClick={() => setEv({ kind: k.k })}><span className="kind-ico" aria-hidden="true" style={{ "--ico": `url(/icons/${k.k}.png)` } as CSSProperties} />{k.label}</button>)}
              </div></div>
            <div className="field"><label htmlFor="ev-name">{S.step1.name}</label>
              <span className="pit"><input id="ev-name" className="in" maxLength={60} placeholder={S.step1.namePlaceholder} value={d.ev.name} onChange={(e) => setEv({ name: e.target.value })} /></span></div>
            <div className="row">
              <div className="field"><label htmlFor="ev-budget">{S.step1.budget}</label>
                <span className="pit"><input id="ev-budget" className="in" inputMode="numeric" placeholder={S.step1.budgetPlaceholder}
                  value={d.ev.budget ? Number(d.ev.budget).toLocaleString("en-NG") : ""}
                  onChange={(e) => setEv({ budget: e.target.value.replace(/\D/g, "").slice(0, 9) })} /></span></div>
              <DatePicker id="ev-date" label={S.step1.date} value={d.ev.date} onChange={(date) => setEv({ date })} />
            </div>
            <div className="field"><label htmlFor="ev-where">{S.step1.where} <small>{S.step1.optional}</small></label>
              <span className="pit"><input id="ev-where" className="in" maxLength={90} placeholder={S.step1.wherePlaceholder} value={d.ev.where} onChange={(e) => setEv({ where: e.target.value })} /></span></div>
            <div className="field"><label htmlFor="ev-note">{S.step1.note} <small>{S.step1.optional}</small></label>
              <span className="pit ta"><textarea id="ev-note" className="in" maxLength={200} placeholder={S.step1.notePlaceholder} value={d.ev.note} onChange={(e) => setEv({ note: e.target.value })} /></span></div>
            <FormError>{err}</FormError>
            <div className="nav-row"><span /><SpecularButton className="btn btn-primary" onClick={next}>{S.step1.button} →</SpecularButton></div>
          </div>
        )}

        {step === 1 && (
          <div className="panel rise">
            <div className="names-head">
              <div>
                <h2>{S.step2.heading}</h2>
                <p className="hint">{S.step2.helper}</p>
              </div>
              <Shekere names={d.people} maxLabeled={0} beadsFromNames shakeOnTap={false} />
            </div>
            <div className="field chips-in">
              <span className="pit"><input ref={nameRef} className="in" maxLength={400} placeholder={S.step2.placeholder} autoComplete="off" aria-label={S.step2.inputLabel} value={nameIn}
                onChange={(e) => setNameIn(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (nameIn.trim()) { addNames(nameIn); setNameIn(""); } } }}
                onPaste={(e) => { const t = e.clipboardData.getData("text"); if (/[\n,;]/.test(t)) { e.preventDefault(); addNames(t); } }} /></span>
              <SpecularButton className="btn btn-primary" onClick={() => { if (nameIn.trim()) { addNames(nameIn); setNameIn(""); } nameRef.current?.focus(); }}>{S.step2.add}</SpecularButton>
            </div>
            <div className="shots-entry"><AddFromScreenshots mode="names" onUse={(r) => addNames(r.entries.map((e) => e.value).join("\n"))} /></div>
            <ul className="board" aria-label={S.step2.boardLabel}>
              {d.people.map((p) => (
                <li key={p} className="hole filled"><span className="seed" aria-hidden="true" /><span className="nm" title={p}>{p}</span>
                  <button aria-label={S.step2.remove(p)} onClick={() => removeName(p)}>×</button></li>
              ))}
              {Array.from({ length: emptyPits }, (_, i) => <li key={`e${i}`} className="hole empty" aria-hidden="true" />)}
              {!n && <li className="board-empty">{S.step2.empty}</li>}
            </ul>
            <div className="counter"><span>{S.step2.people(n)}</span><span className={paid ? "over" : undefined}>{tier}</span></div>
            <div className="meter"><i className={paid ? "over" : ""} style={{ width: `${Math.min(100, (n / PRICING.FREE_MAX) * 100)}%` }} /></div>
            <FormError>{err}</FormError>
            <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => go(0)}>{common.back}</SpecularButton><SpecularButton className="btn btn-primary" onClick={next}>{S.step2.button} →</SpecularButton></div>
          </div>
        )}

        {step === 2 && (
          <div className="panel rise">
            <h2>{S.step3.heading}</h2>
            <p className="hint">{S.step3.helper}</p>
            <label className="toggle"><input type="checkbox" checked={d.circle} onChange={(e) => setD((x) => ({ ...x, circle: e.target.checked }))} /><span className="sw" />
              <span><b>{S.step3.circle}</b><span className="d">{S.step3.circleHelp}</span></span></label>
            <label className="toggle"><input type="checkbox" checked={d.blind} onChange={(e) => setD((x) => ({ ...x, blind: e.target.checked }))} /><span className="sw" />
              <span><b>{S.step3.secret}</b><span className="d">{S.step3.secretHelp}</span></span></label>
            <div className="field"><span className="lbl">{S.step3.apart} <small>{S.step3.apartHint}</small></span>
              <div className="ex-row">
                {/* Same as the ajo pin picker: "None" first and by default, then the names. */}
                <Select aria-label={S.step3.first} groupLabel={S.step3.first}
                  value={d.people.includes(exA) ? exA : NONE} onChange={(v) => { setExA(v === NONE ? "" : v); if (v === exB) setExB(""); }}
                  options={[{ id: NONE, label: S.step3.none }, ...d.people.map((p) => ({ id: p, label: p }))]} isDisabled={d.people.length < 2} />
                <Select aria-label={S.step3.second} groupLabel={S.step3.second}
                  value={d.people.includes(exB) && exB !== exA ? exB : NONE} onChange={(v) => setExB(v === NONE ? "" : v)}
                  options={[{ id: NONE, label: S.step3.none }, ...d.people.filter((p) => p !== exA).map((p) => ({ id: p, label: p }))]} isDisabled={!exA} />
                <SpecularButton className="btn btn-ghost" onClick={addEx} disabled={!exA || !exB || exA === exB}>{S.step3.add}</SpecularButton>
              </div>
              <div className="ex-list">
                {d.ex.map(([a, b], i) => <div key={a + b} className="ex"><span>{a} ✕ {b} <span className="hint" style={{ display: "inline" }}>{S.step3.wontDraw}</span></span>
                  <button onClick={() => setD((x) => ({ ...x, ex: x.ex.filter((_, j) => j !== i) }))}>{S.step3.remove}</button></div>)}
              </div>
            </div>
            <FormError>{err}</FormError>
            {err && errRef && (
              <p className="hint pay-ref">{S.paywall.refLabel}: <b>{errRef}</b>{" "}
                <button type="button" className="gf-text-link" onClick={async () => sayCopy(await copyText(errRef), S.paywall.refCopied, common.couldntCopy)}>{S.paywall.copyRef}</button>{" · "}
                <a className="gf-text-link" href={mailto(S.paywall.support, S.paywall.problemSubject(errRef))}>{S.paywall.problem}</a></p>
            )}
            <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => go(1)}>{common.back}</SpecularButton>
              <SpecularButton className="btn btn-primary" onClick={shake} disabled={drawing}>{drawing ? S.shaking.heading : paid && tierNow && !pass ? S.step3.buttonPaid(tierNow.price) : S.step3.button}</SpecularButton></div>
          </div>
        )}

        {step === 3 && (
          <div className="panel rise">
            {drawing || !result ? (
              <div className="drum" role="status">
                <Shekere names={d.people} maxLabeled={0} beadsFromNames shakeOnTap={false} shaking={drawing} vigour="strong" />
                <div><div className="big">{S.shaking.heading}</div><p className="hint">{confirming ? S.paywall.confirming : S.shaking.helper}</p></div>
              </div>
            ) : (
              <>
                <div className="eyebrow">{S.results.success}</div>
                <h2>{S.results.heading(n)}</h2>
                <div className="summary">
                  {[d.ev.name, d.ev.budget && S.results.budget(d.ev.budget), d.ev.date].filter(Boolean).map((b) => <span key={String(b)}>{b}</span>)}
                  {d.ev.where && <span><i className="tint-ico where-ico" aria-hidden="true" />{d.ev.where}</span>}
                </div>
                <div className="tabs" role="tablist">
                  <button role="tab" aria-selected={tab === "links"} className={tab === "links" ? "on" : ""} onClick={() => setTab("links")}>{S.results.tabLinks}</button>
                  <button role="tab" aria-selected={tab === "phone"} className={tab === "phone" ? "on" : ""} onClick={() => setTab("phone")}>{S.results.tabPhone}</button>
                </div>

                {tab === "links" ? (
                  <>
                    <p className="hint" style={{ marginTop: 16 }}>{S.results.helper}</p>
                    <div className="res">
                      {result.givers.map(({ name, token }, i) => {
                        const url = linkFor(token);
                        const wa = waLink(S.results.message(name, d.ev.name, url));
                        return (
                          <div key={name} className="res-row">
                            <div className="who"><span className="av" style={{ background: AV[i % AV.length] }}><i className="av-ico" aria-hidden="true" /></span>{name}</div>
                            <div className="acts">
                              <SpecularButton className="btn btn-primary btn-sm" href={wa} target="_blank" rel="noopener noreferrer">{S.results.whatsapp}</SpecularButton>
                              <SpecularButton className="btn btn-ghost btn-sm" onClick={async () => sayCopy(await copyText(url), common.copied, common.couldntCopy)}>{S.results.copyLink}</SpecularButton>
                              {!d.blind && <SpecularButton className="btn btn-ghost btn-sm" onClick={() => openToken(token, "preview")}>{S.results.preview}</SpecularButton>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    {result.track && (
                      <div className="track-box">
                        <p className="hint">{S.results.trackHint}</p>
                        <div className="nav-row" style={{ justifyContent: "flex-start" }}>
                          {/* A full page load: the dashboard has its own stylesheet (app/dashboard/dashboard.css). */}
                          <SpecularButton className="btn btn-primary btn-sm" href={`/dashboard/${result.track.drawId}`} reload>{S.results.track}</SpecularButton>
                          <SpecularButton className="btn btn-ghost btn-sm" onClick={async () => sayCopy(await copyText(dashLink(result.track!)), S.results.otherDeviceCopied, common.couldntCopy)}>{S.results.otherDevice}</SpecularButton>
                        </div>
                      </div>
                    )}
                    <p className="hint">{S.results.weDontKeep}</p>
                    {ask && <ConfirmAlert key={ask} title={S.results[`${ask}Ask`].title} description={S.results[`${ask}Ask`].text}
                      confirmLabel={S.results[`${ask}Ask`].yes} cancelLabel={S.results.keep}
                      onConfirm={ask === "redraw" ? redraw : resetDraw} onCancel={() => setAsk(null)} />}
                    <div className="nav-row" style={{ justifyContent: "flex-start" }}>
                      <SpecularButton className="btn btn-ghost btn-sm" onClick={async () => sayCopy(await copyText(result.givers.map((g) => `${g.name}: ${linkFor(g.token)}`).join("\n\n")), S.results.allCopied, common.couldntCopy)}>{S.results.copyAll}</SpecularButton>
                      {result.pairs && <SpecularButton className="btn btn-ghost btn-sm" onClick={() => setPeek(true)}>{S.results.showAll}</SpecularButton>}
                      <SpecularButton className="btn btn-ghost btn-sm" onClick={() => setAsk("redraw")}>{S.results.redraw}</SpecularButton>
                      <SpecularButton className="btn btn-ghost btn-sm" onClick={startAgain}>{S.results.startAgain}</SpecularButton>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="hint" style={{ marginTop: 16 }}>{S.phone.helper}</p>
                    <div className="res">
                      {result.givers.map(({ name, token }, i) => (
                        <div key={name} className={`res-row ${seen.includes(name) ? "seen" : ""}`}>
                          <div className="who"><span className="av" style={{ background: AV[i % AV.length] }}><i className="av-ico" aria-hidden="true" /></span>{name}</div>
                          {seen.includes(name) ? <span className="hint" style={{ margin: 0 }}>{S.phone.unwrapped}</span>
                            : <SpecularButton className="btn btn-primary btn-sm" onClick={() => setConfirmFor(token + "\u0000" + name)}>{S.phone.button}</SpecularButton>}
                        </div>
                      ))}
                    </div>
                    {result.givers.every((g) => seen.includes(g.name)) && <p className="hint" role="status">{S.phone.allDone}</p>}
                    {ask && <ConfirmAlert key={ask} title={S.results[`${ask}Ask`].title} description={S.results[`${ask}Ask`].text}
                      confirmLabel={S.results[`${ask}Ask`].yes} cancelLabel={S.results.keep}
                      onConfirm={ask === "redraw" ? redraw : resetDraw} onCancel={() => setAsk(null)} />}
                    <div className="nav-row" style={{ justifyContent: "flex-start" }}>
                      <SpecularButton className={`btn btn-sm ${result.givers.every((g) => seen.includes(g.name)) ? "btn-primary" : "btn-ghost"}`} onClick={startAgain}>{S.results.startAgain}</SpecularButton>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}
      </main>

      {confirmFor && (() => { const [token, name] = confirmFor.split("\u0000"); return (
        <div className="modal" role="dialog" aria-modal="true"><div className="panel" style={{ textAlign: "center" }}>
          <div className="eyebrow">{S.phone.heading}</div>
          <h2 style={{ fontSize: "2rem" }}>{S.phone.areYou}<span className={serifName(name).className}>{serifName(name).text}</span>?</h2>
          <p className="sub" style={{ margin: "0 auto" }}>{S.phone.nobodyLooking}</p>
          <div className="nav-row" style={{ justifyContent: "center" }}>
            <SpecularButton className="btn btn-ghost" onClick={() => setConfirmFor(null)}>{S.phone.notMe}</SpecularButton>
            <SpecularButton className="btn btn-primary" onClick={() => { setConfirmFor(null); openToken(token, "phone"); }}>{S.phone.yesMe}</SpecularButton>
          </div>
        </div></div>); })()}

      {payOpen && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="pay-title"><div className="panel">
          {payView === "code" && newCode ? (
            <>
              {/* The Year pass code, shown once */}
              <div className="eyebrow">{S.pass.eyebrow}</div>
              <h2 id="pay-title" style={{ fontSize: "1.8rem" }}>{S.pass.codeHeading}</h2>
              <p className="pass-code" aria-live="polite">{newCode.code}</p>
              <p className="sub">{S.pass.save(dayMonthYear(newCode.expiresAt))} {S.pass.once}</p>
              <div className="nav-row" style={{ justifyContent: "flex-start", marginTop: 14 }}>
                <SpecularButton className="btn btn-ghost btn-sm" onClick={async () => sayCopy(await copyText(newCode.code), S.pass.copied, common.couldntCopy)}>{S.pass.copy}</SpecularButton>
              </div>
              <div className="field"><label htmlFor="pass-email">{S.pass.emailLabel}</label>
                <div className="chips-in">
                  <span className="pit"><input id="pass-email" className="in" type="email" autoComplete="email" value={passEmail} onChange={(e) => setPassEmail(e.target.value)} placeholder={S.pass.emailPlaceholder} /></span>
                  <SpecularButton className="btn btn-ghost" onClick={emailCode} disabled={payBusy || !passEmail}>{S.pass.send}</SpecularButton>
                </div>
                <span className="hint">{passSent ? S.pass.sent : passEmailed ? S.pass.emailed : S.pass.emailHint}</span></div>
              <FormError>{payErr}</FormError>
              <div className="nav-row"><span /><SpecularButton className="btn btn-primary" onClick={() => drawWithPass(newCode.code)}>{S.pass.draw}</SpecularButton></div>
            </>
          ) : payView === "pass" ? (
            <>
              {/* Buying a Year pass */}
              <div className="eyebrow">{S.pass.eyebrow}</div>
              <h2 id="pay-title" style={{ fontSize: "1.8rem" }}>{S.pass.heading}</h2>
              <p className="sub">{S.pass.line}</p>
              <div className="field"><label htmlFor="pay-email">{S.paywall.email}</label>
                <span className="pit"><input id="pay-email" className="in" type="email" autoComplete="email" value={payEmail} onChange={(e) => setPayEmail(e.target.value)} placeholder={S.paywall.emailPlaceholder} /></span><span className="hint">{S.paywall.emailHint}</span></div>
              <FormError>{payErr}</FormError>
              <a className="hint" href="/terms#refunds" target="_blank" rel="noopener noreferrer">{S.paywall.refund}</a>
              <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => { setPayErr(""); setPayView("pay"); }}>{S.pass.back}</SpecularButton>
                <SpecularButton className="btn btn-primary" onClick={buyPass} disabled={payBusy || opening}>{opening ? S.paywall.opening : S.pass.button}</SpecularButton></div>
            </>
          ) : (
            <>
              <div className="eyebrow">{tierNow?.label}</div>
              <h2 id="pay-title" style={{ fontSize: "1.8rem" }}>{S.paywall.heading(n)}</h2>
              {pass && payView !== "enter" && payView !== "ref" ? (
                <>
                  {/* A Year pass on this phone: no payment needed */}
                  <p className="sub">{S.paywall.passActive(dayMonthYear(pass.expiresAt), pass.drawsLeft)}</p>
                  {n > PRICING.YEAR_PASS.maxPeople && <p className="hint">{S.paywall.passTooBig}</p>}
                  <button type="button" className="gf-text-link" onClick={() => { keepPass(null); quoteDraw(); }}>{S.paywall.forget}</button>
                </>
              ) : payView === "ref" ? (
                <div className="field"><label htmlFor="pay-ref">{S.paywall.refLabel}</label>
                  <div className="chips-in">
                    <span className="pit"><input id="pay-ref" className="in" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={refIn} onChange={(e) => setRefIn(e.target.value)} placeholder={S.paywall.refPlaceholder} /></span>
                    <SpecularButton className="btn btn-primary" onClick={() => { const r = refIn.trim().toUpperCase(); setPayOpen(false); runDraw({ reference: r }); }} disabled={!refIn.trim()}>{S.paywall.finish}</SpecularButton>
                  </div></div>
              ) : payView === "enter" ? (
                <div className="field"><label htmlFor="pass-code">{S.paywall.codeLabel}</label>
                  <div className="chips-in">
                    <span className="pit"><input id="pass-code" className="in" autoCapitalize="characters" autoComplete="off" spellCheck={false} value={codeIn} onChange={(e) => setCodeIn(e.target.value)} placeholder={S.paywall.codePlaceholder} /></span>
                    <SpecularButton className="btn btn-primary" onClick={useCode} disabled={payBusy || !codeIn.trim()}>{S.paywall.useCode}</SpecularButton>
                  </div></div>
              ) : (
                <>
                  <p className="sub">{quote?.message ?? (tierNow ? S.paywall.line(n, tierNow.price) : "")}</p>
                  <div className="amt" style={{ margin: "18px 0 6px" }}><strong>{quote?.amountKobo ? naira(quote.amountKobo / 100) : quoteFailed && tierNow ? naira(tierNow.price) : S.paywall.preparing}</strong>{quote?.amountKobo ? <small>{S.paywall.oneOff}</small> : null}</div>
                  <div className="field"><label htmlFor="pay-email">{S.paywall.email}</label>
                    <span className="pit"><input id="pay-email" className="in" type="email" autoComplete="email" value={payEmail} onChange={(e) => setPayEmail(e.target.value)} placeholder={S.paywall.emailPlaceholder} /></span><span className="hint">{S.paywall.emailHint}</span></div>
                </>
              )}
              <FormError>{payErr}</FormError>
              <p className="hint pay-links">
                {!pass && payView === "pay" && <button type="button" className="gf-text-link" onClick={() => { setPayErr(""); setPayView("pass"); }}>{S.paywall.yearPass}</button>}
                {!pass && payView === "pay" && <button type="button" className="gf-text-link" onClick={() => { setPayErr(""); setPayView("enter"); }}>{S.paywall.haveCode}</button>}
                {payView === "pay" && <button type="button" className="gf-text-link" onClick={() => { setPayErr(""); setRefIn(""); setPayView("ref"); }}>{S.paywall.paidNoFinish}</button>}
                <span>{S.paywall.trust} · <a className="gf-text-link" href="/terms#refunds" target="_blank" rel="noopener noreferrer">{S.paywall.refund}</a></span>
                <a className="gf-text-link" href={mailto(S.paywall.support, S.paywall.problemSubject(payRef || quote?.reference))}>{S.paywall.problem}</a>
              </p>
              <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={() => { if (payView !== "pay") setPayView("pay"); else setPayOpen(false); }}>{payView !== "pay" ? S.pass.back : S.paywall.notNow}</SpecularButton>
                {payView === "ref" ? null
                  : pass && payView !== "enter"
                    ? <SpecularButton className="btn btn-primary" onClick={() => drawWithPass()} disabled={n > PRICING.YEAR_PASS.maxPeople}>{S.paywall.passButton}</SpecularButton>
                    : payView !== "enter" && <SpecularButton className="btn btn-primary" onClick={pay} disabled={payBusy || opening || !quote?.amountKobo && !quote?.upgradeFrom}>{opening ? S.paywall.opening : quote?.upgradeFrom ? S.paywall.upgradeButton(quote.amountKobo / 100) : quote?.amountKobo ? S.paywall.button(quote.amountKobo / 100) : quoteFailed && tierNow ? S.paywall.button(tierNow.price) : S.paywall.preparing}</SpecularButton>}</div>
            </>
          )}
        </div></div>
      )}

      {peek && result?.pairs && (
        <div className="modal" role="dialog" aria-modal="true"><div className="panel">
          <div className="eyebrow">{S.organiser.eyebrow}</div>
          <h2 style={{ fontSize: "1.8rem" }}>{S.organiser.heading}</h2>
          <div className="res">{result.pairs.map(([g, r]) => <div key={g} className="res-row"><span>{g}</span><span style={{ color: "var(--indigo)", fontWeight: 600 }}>→ {r}</span></div>)}</div>
          <div className="nav-row"><span /><SpecularButton className="btn btn-primary" onClick={() => setPeek(false)}>{S.organiser.hide}</SpecularButton></div>
        </div></div>
      )}

      <Toast toast={toast} />
    </div>
  );
}
