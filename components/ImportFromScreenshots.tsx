"use client";
// The screenshot import panel: choose screenshots → read them on this device → check the
// names → "Use these…". Loaded only when opened (components/AddFromScreenshots.tsx). The images
// and the text read from them stay in this tab's memory and are dropped when the panel closes:
// nothing is uploaded. The review can't be skipped: names reach the draw only from here.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FolderOpen, ImagePlus, Trash2, X } from "lucide-react";
import SpecularButton from "@/components/SpecularButton";
import { screenshots as T } from "@/lib/copy/screenshots";
import { extract, readPoorly, sameKey, type Entry, type ExtractMode, type OcrPage } from "@/lib/ocr/extract";
import type { Reader } from "@/lib/ocr/read";
import type { ScreenshotImport } from "./AddFromScreenshots";

/** Screenshots per batch; another batch can follow. */
export const MAX_SHOTS = 20;
const ACCEPT = "image/png,image/jpeg,image/webp,image/heic,image/heif,.heic,.heif";

type Shot = { url: string; name: string; page: OcrPage | null; poor: boolean; failed: boolean };
type Row = Entry & { id: number };
type Phase = "pick" | "ready" | "reading" | "review";

let rowId = 0;
const toRows = (es: Entry[]): Row[] => es.map((e) => ({ ...e, id: ++rowId }));

export default function ImportFromScreenshots({ mode: initialMode, dates, onClose, onUse }: {
  mode: ExtractMode; dates: boolean; onClose: () => void; onUse: (r: ScreenshotImport) => void;
}) {
  const [phase, setPhase] = useState<Phase>("pick");
  const [mode, setMode] = useState<ExtractMode>(initialMode);
  const [shots, setShots] = useState<Shot[]>([]);
  const [rows, setRows] = useState<Row[]>([]);
  const [dups, setDups] = useState(0);
  const [progress, setProgress] = useState({ i: 0, n: 0, ready: 0 });
  const [notes, setNotes] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [addIn, setAddIn] = useState("");
  const reader = useRef<Reader | null>(null);
  const shotsRef = useRef<Shot[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDivElement>(null);

  // Close: stop the reader and let the images go.
  useEffect(() => () => {
    reader.current?.close();
    for (const s of shotsRef.current) URL.revokeObjectURL(s.url);
  }, []);
  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>("button, input")?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const rebuild = useCallback((all: Shot[], m: ExtractMode) => {
    const pages = all.map((s) => s.page ?? { lines: [] });
    const r = extract(pages, m, { dates });
    setRows(toRows(r.entries)); setDups(r.duplicates);
  }, [dates]);

  async function readFiles(list: FileList | File[]) {
    const files = [...list];
    const msgs: string[] = [];
    const images = files.filter((f) => /^image\//.test(f.type) || /\.(heic|heif|png|jpe?g|webp)$/i.test(f.name));
    for (const f of files) if (!images.includes(f)) msgs.push(T.notImage(f.name));
    if (images.length > MAX_SHOTS) msgs.push(T.tooMany(MAX_SHOTS));
    const batch = images.slice(0, MAX_SHOTS);
    setNotes(msgs);
    if (!batch.length) return;

    if (!reader.current) {
      setPhase("ready");
      try {
        const { startReader } = await import("@/lib/ocr/read");
        reader.current = await startReader((p) => setProgress((x) => ({ ...x, ready: p })));
      } catch {
        setNotes([T.readerFailed]); setPhase(shotsRef.current.length ? "review" : "pick"); return;
      }
    }
    const { UnsupportedImage } = await import("@/lib/ocr/read");
    setPhase("reading");
    const start = shotsRef.current.length;
    const added: Shot[] = batch.map((f) => ({ url: URL.createObjectURL(f), name: f.name, page: null, poor: false, failed: false }));
    shotsRef.current = [...shotsRef.current, ...added];
    setShots(shotsRef.current);
    let unsupported = false;
    for (let i = 0; i < batch.length; i++) {
      setProgress((x) => ({ ...x, i: i + 1, n: batch.length }));
      const s = shotsRef.current[start + i];
      try {
        const page = await reader.current!.read(batch[i]);
        s.page = page; s.poor = readPoorly(page);
      } catch (e) {
        s.failed = true; s.poor = true;
        if (e instanceof UnsupportedImage) unsupported = true;
      }
      shotsRef.current = [...shotsRef.current];
      setShots(shotsRef.current);
    }
    if (unsupported) setNotes((n) => [...n, T.unsupported]);
    rebuild(shotsRef.current, mode);
    setPhase("review");
  }

  const switchMode = (m: ExtractMode) => { setMode(m); rebuild(shotsRef.current, m); };
  const edit = (id: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch, sure: patch.value !== undefined ? true : r.sure } : r)));
  const remove = (id: number) => setRows((rs) => rs.filter((r) => r.id !== id));
  const addRow = () => {
    const v = addIn.trim();
    if (!v) return;
    setRows((rs) => [...rs, { id: ++rowId, value: v, sure: true, shot: -1, ...(mode === "comments" ? { text: "" } : {}), ...(dates ? { date: "" } : {}) }]);
    setAddIn("");
  };

  // What "Use these…" adds: non-empty rows, edits included, duplicates (after editing) once.
  const final = useMemo(() => {
    const seen = new Set<string>();
    return rows.map((r) => ({ ...r, value: r.value.replace(/\s+/g, " ").trim() })).filter((r) => {
      const k = sameKey(r.value);
      if (!k || seen.has(k)) return false;
      seen.add(k); return true;
    });
  }, [rows]);
  const readShots = shots.filter((s) => !s.failed).length;
  const use = () => onUse({ entries: final.map((r) => ({ value: r.value, text: r.text, date: r.date, sure: r.sure, shot: r.shot })), mode, shots: readShots });

  const pickFiles = () => fileRef.current?.click();
  const drop = {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setDragging(true); },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setDragging(false); if (e.dataTransfer.files.length) readFiles(e.dataTransfer.files); },
  };
  const busy = phase === "ready" || phase === "reading";

  return (
    <div className="modal shots-modal" role="dialog" aria-modal="true" aria-labelledby="shots-title" ref={dialog}>
      <div className="panel shots" {...(phase === "review" ? drop : {})}>
        <div className="shots-head">
          <h2 id="shots-title">{T.title}</h2>
          <button type="button" className="shots-x" aria-label={T.close} onClick={onClose}><X size={20} aria-hidden="true" /></button>
        </div>
        <p className="hint">{T.lede}</p>
        <input ref={fileRef} type="file" accept={ACCEPT} multiple className="sr-only" aria-label={T.fileLabel} tabIndex={-1}
          onChange={(e) => { if (e.target.files?.length) readFiles(e.target.files); e.target.value = ""; }} />

        {phase === "pick" && (
          <div className={`gw-drop${dragging ? " over" : ""}`} {...drop}>
            <FolderOpen size={44} strokeWidth={1.5} className="gw-drop-ico" aria-hidden="true" />
            <p className="gw-drop-h">{dragging ? T.dropHere : T.dropHeading}</p>
            <p className="gw-drop-p">{T.dropLine(MAX_SHOTS)}</p>
            <div className="gw-drop-acts">
              <SpecularButton className="btn btn-primary" onClick={pickFiles}><ImagePlus size={18} aria-hidden="true" />{T.choose}</SpecularButton>
            </div>
          </div>
        )}

        {busy && (
          <div className="shots-progress" role="status" aria-live="polite">
            <p className="shots-progress-h">{phase === "ready" ? T.gettingReady : T.reading(progress.i, progress.n)}</p>
            <div className="meter"><i style={{ width: `${Math.round((phase === "ready" ? progress.ready : progress.n ? (progress.i - 1) / progress.n : 0) * 100)}%` }} /></div>
            {phase === "ready" && <p className="hint">{T.gettingReadyHint}</p>}
          </div>
        )}

        {notes.map((n) => <p key={n} className="shots-note" role="alert">{n}</p>)}

        {shots.length > 0 && (
          <ul className="shots-thumbs" aria-label={T.title}>
            {shots.map((s, i) => (
              <li key={s.url} className={s.poor ? "poor" : undefined}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" title={s.name}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- a local blob: URL, never uploaded */}
                  <img src={s.url} alt={T.shotLabel(i + 1)} />
                  <span>{i + 1}</span>
                </a>
                {s.poor && s.page && <p>{T.unclear}</p>}
              </li>
            ))}
          </ul>
        )}

        {phase === "review" && (<>
          <div className="field">
            <span className="shots-label" id="shots-mode">{T.modeLabel}</span>
            <div className="tabs shots-modes" role="radiogroup" aria-labelledby="shots-mode">
              {(["comments", "names"] as const).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? "on" : ""} onClick={() => switchMode(m)}>{T.modes[m]}</button>
              ))}
            </div>
          </div>
          {mode === "names" && <p className="shots-note">{T.accents}</p>}
          <p className="shots-count" role="status">{T.found(final.length, dups)}</p>

          {rows.length ? (
            <ol className="shots-rows">
              {rows.map((r, i) => (
                <li key={r.id} className={r.sure ? undefined : "unsure"}>
                  <div className="shots-row">
                    <span className="pit"><input className="in" value={r.value} aria-label={T.entryLabel(i + 1)} maxLength={80}
                      onChange={(e) => edit(r.id, { value: e.target.value })} /></span>
                    {dates && <span className="pit shots-date"><input className="in" value={r.date ?? ""} placeholder={T.datePlaceholder} aria-label={T.dateLabel(i + 1)} maxLength={20}
                      onChange={(e) => edit(r.id, { date: e.target.value })} /></span>}
                    <button type="button" className="shots-del" aria-label={T.remove(r.value)} onClick={() => remove(r.id)}><Trash2 size={18} aria-hidden="true" /></button>
                  </div>
                  <p className="shots-meta">
                    {!r.sure && <strong>{T.checkThis}</strong>}
                    {r.shot >= 0 && <span>{T.fromShot(r.shot + 1)}</span>}
                    {r.text && <span className="shots-text">“{r.text}”</span>}
                  </p>
                </li>
              ))}
            </ol>
          ) : <p className="shots-note">{T.none}</p>}

          <div className="field chips-in shots-add">
            <span className="pit"><input className="in" value={addIn} placeholder={T.addRowPlaceholder} aria-label={T.addRow} maxLength={80}
              onChange={(e) => setAddIn(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addRow(); } }} /></span>
            <SpecularButton className="btn btn-ghost" onClick={addRow}>{T.addRowButton}</SpecularButton>
          </div>
        </>)}

        <p className="shots-privacy">{T.privacy}</p>

        {phase === "review" && (
          <div className="nav-row shots-acts">
            <SpecularButton className="btn btn-ghost" onClick={pickFiles}><ImagePlus size={18} aria-hidden="true" />{T.more}</SpecularButton>
            <SpecularButton className="btn btn-primary" onClick={use} disabled={!final.length}>{T.confirm(final.length, mode)}</SpecularButton>
          </div>
        )}
        {phase === "pick" && <div className="nav-row"><SpecularButton className="btn btn-ghost" onClick={onClose}>{T.cancel}</SpecularButton><span /></div>}
      </div>
    </div>
  );
}
