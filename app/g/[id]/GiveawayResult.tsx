"use client";
import { useEffect, useState } from "react";
import Logo from "@/components/Logo";
import SpecularButton from "@/components/SpecularButton";
import ThemeToggle from "@/components/ThemeToggle";
import FloatingMenu, { SITE_MENU } from "@/components/ui/liquid-morph-floating-menu";
import { Toast, useToast } from "@/components/ui/toast";
import { common } from "@/lib/copy/common";
import { giveaway as G } from "@/lib/copy/giveaway";
import { waLink } from "@/lib/config";
import { listFromText } from "@/lib/giveaway/entries";
import { checkDraw, type Check } from "@/lib/giveaway/fair";
import { listKey } from "@/lib/giveaway/client";
import type { PublicGiveaway } from "@/lib/giveaway/server";

const R = G.result;
const short = (h: string) => `${h.slice(0, 10)}…${h.slice(-6)}`;

async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true; } catch { return false; }
}

/** The result page's content. Everything here is public except the list download, which only the device that ran the draw has. */
export default function GiveawayResult({ g, when }: { g: PublicGiveaway; when: string }) {
  const { toast, sayCopy } = useToast();
  const [mine, setMine] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [check, setCheck] = useState<Check | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser-only values, read once after hydration
    setUrl(window.location.href.split("#")[0]);
    try { setMine(localStorage.getItem(listKey(g.id))); } catch {}
  }, [g.id]);

  async function runCheck(t = text) {
    if (!g.winners || !t.trim()) return;
    setChecking(true);
    try { setCheck(await checkDraw(listFromText(t), { listHash: g.listHash, entryCount: g.entryCount, seed: g.seed, winners: g.winners, backups: g.backups ?? [] })); }
    finally { setChecking(false); }
  }

  function download() {
    if (!mine) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([mine], { type: "text/plain" }));
    a.download = `giveaway-${g.id}-entries.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  const once = g.drawsForList === 1;
  return (
    <div className="wrap ob" data-mode="give">
      <nav className="top"><Logo /><span className="nav-end"><ThemeToggle /><SpecularButton href="/" className="btn btn-ghost btn-sm nav-cta">{common.home}</SpecularButton><FloatingMenu items={SITE_MENU} /></span></nav>
      <main className="app gw-result">
        <div className="panel rise">
          <div className="eyebrow">{R.eyebrow}</div>
          <h1 className="gw-title">{g.prize || R.title(null)}</h1>
          <div className="summary">
            {g.platform && <span>{R.platform[g.platform]}</span>}
            <span>{R.when(when)}</span>
            <span>{R.entries(g.entryCount)}</span>
          </div>
          {g.entrySource && <p className="hint gw-source" data-testid="gw-source">{R.source(g.entrySource, g.screenshotCount)}</p>}

          {g.winners ? (
            <div className="gw-picks">
              <h2>{R.winners}</h2>
              <ol className="gw-list" data-testid="gw-winners">{g.winners.map((w) => <li key={w}>{w}</li>)}</ol>
              {!!g.backups?.length && (<>
                <h2>{R.backups}</h2>
                <ol className="gw-list gw-backups" data-testid="gw-backups">{g.backups.map((w) => <li key={w}>{w}</li>)}</ol>
              </>)}
            </div>
          ) : <p className="sub">{R.pending}</p>}

          <p className={`gw-times${once ? "" : " more"}`} data-testid="gw-times"><b>{R.drawnTimes(g.drawsForList)}</b> {once ? R.drawnOnce : R.drawnMore}</p>

          {g.winners && (
            <div className="gw-share">
              <h2>{R.shareHeading}</h2>
              <div className="nav-row" style={{ justifyContent: "flex-start" }}>
                <SpecularButton className="btn btn-primary btn-sm" href={`/g/${g.id}/share.png`} download={`giveaway-${g.id}.png`}>{R.downloadImage}</SpecularButton>
                <SpecularButton className="btn btn-ghost btn-sm" href={waLink(R.waText(g.prize, g.winners, url))} target="_blank" rel="noopener noreferrer">{R.whatsapp}</SpecularButton>
                <SpecularButton className="btn btn-ghost btn-sm" onClick={async () => sayCopy(await copyText(url), R.linkCopied, common.couldntCopy)}>{R.copyLink}</SpecularButton>
              </div>
            </div>
          )}

          {mine && (
            <div className="track-box gw-mine">
              <p className="hint"><b>{R.yours}</b> {R.downloadHint}</p>
              <div className="nav-row" style={{ justifyContent: "flex-start" }}>
                <SpecularButton className="btn btn-ghost btn-sm" onClick={download}>{R.downloadList}</SpecularButton>
              </div>
            </div>
          )}
        </div>

        <div className="panel rise gw-proof">
          <h2>{R.proofHeading}</h2>
          <dl className="gw-dl">
            <dt>{R.fingerprint}</dt>
            <dd><code data-testid="gw-hash">{short(g.listHash)}</code> <button type="button" className="gf-text-link" onClick={async () => sayCopy(await copyText(g.listHash), R.copied, common.couldntCopy)}>{R.copyFull}</button></dd>
            <dt>{R.seed}</dt>
            <dd><code>{short(g.seed)}</code> <button type="button" className="gf-text-link" onClick={async () => sayCopy(await copyText(g.seed), R.copied, common.couldntCopy)}>{R.copyFull}</button></dd>
          </dl>

          {g.winners && (<>
            <h2>{R.checkHeading}</h2>
            <p className="hint">{R.checkHelp}</p>
            <div className="field"><label htmlFor="gw-check">{R.checkLabel}</label>
              <span className="pit ta"><textarea id="gw-check" className="in gw-big" value={text} onChange={(e) => { setText(e.target.value); setCheck(null); }} /></span></div>
            <div className="nav-row" style={{ justifyContent: "flex-start" }}>
              <SpecularButton className="btn btn-primary btn-sm" onClick={() => runCheck()} disabled={checking || !text.trim()}>{R.checkButton}</SpecularButton>
              <label className="btn btn-ghost btn-sm gw-upload">{R.checkFile}
                <input type="file" accept=".txt,text/plain" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const t = await f.text(); setText(t); setCheck(null); runCheck(t); }} /></label>
            </div>
            {check && (
              <p className={`gw-verdict ${check.ok ? "ok" : "bad"}`} role="status" data-testid="gw-verdict">
                <span aria-hidden="true">{check.ok ? "✅" : "❌"}</span> {check.ok ? R.matches : check.reason === "count" ? R.noMatchCount : check.reason === "winners" ? R.noMatchWinners : R.noMatch}
              </p>
            )}
          </>)}
          <p className="hint gw-foot">{R.footer}</p>
          <div className="nav-row" style={{ justifyContent: "flex-start" }}><SpecularButton className="btn btn-ghost btn-sm" href="/giveaway">{R.again}</SpecularButton></div>
        </div>
      </main>
      <Toast toast={toast} />
    </div>
  );
}
