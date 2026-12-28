"use client";
// The "Add from screenshots" button on every name-entry step. The panel behind it (and the
// text reader it starts) is loaded only when someone opens it, so the pages that show this
// button don't get any bigger.
import { lazy, Suspense, useState } from "react";
import { ImagePlus } from "lucide-react";
import SpecularButton from "@/components/SpecularButton";
import { screenshots as T } from "@/lib/copy/screenshots";
import type { Entry, ExtractMode } from "@/lib/ocr/extract";

const Panel = lazy(() => import("./ImportFromScreenshots"));

export type ScreenshotImport = { entries: Entry[]; mode: ExtractMode; shots: number };

export default function AddFromScreenshots({ mode, dates = false, onUse, className = "btn btn-ghost btn-sm" }: {
  /** What the screenshots usually show here: comment threads (giveaway) or a list of names. */
  mode: ExtractMode;
  /** Birthday buddy: also read a date on each name's line. */
  dates?: boolean;
  /** Called once the organiser has checked the list and pressed "Use these…". */
  onUse: (r: ScreenshotImport) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SpecularButton className={`${className} shots-open`} onClick={() => setOpen(true)}>
        <ImagePlus size={18} aria-hidden="true" />{T.open}
      </SpecularButton>
      {open && (
        <Suspense fallback={<div className="modal" role="dialog" aria-modal="true" aria-label={T.title}><div className="panel shots"><p className="hint" role="status">{T.gettingReady}</p></div></div>}>
          <Panel mode={mode} dates={dates} onClose={() => setOpen(false)} onUse={(r) => { setOpen(false); onUse(r); }} />
        </Suspense>
      )}
    </>
  );
}
