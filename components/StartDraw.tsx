"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Stepper from "./Stepper";
import Select from "./ui/select";
import { LIVE_INTENTS, START_DRAW as T } from "@/lib/copy/landing";

// Start a draw (/offers, where the hero's one button goes): the first step of setup, in the setup
// wizards' format (/draw, /ajo): the .ob theme, the top stepper, a card with the wizards' dropdown
// (components/ui/select). Picking a draw goes straight to that draw's own setup page: Secret Santa
// to /draw, ajo to /ajo, Gift Finder to /gifts. Nothing is chosen to begin with, so every pick
// (Secret Santa included) is a change and goes. Only live draws are listed (FEATURES flags,
// lib/copy/features.ts). It's what the footer slides up over (#start).
export default function StartDraw() {
  const router = useRouter();
  const [id, setId] = useState("");
  const go = (next: string) => {
    const pick = LIVE_INTENTS.find((i) => i.id === next);
    if (!pick) return;
    setId(next);
    router.push(pick.href);
  };

  return (
    <section className="band start-draw ob stack-under" id="start" aria-labelledby="sd-heading"><div className="wrap"><div className="app">
      <header className="sd-head">
        <h1 id="sd-heading">{T.heading}</h1>
        <p className="sub">{T.lede}</p>
      </header>
      <Stepper steps={T.steps} current={0} />
      <div className="panel">
        <h2>{T.title}</h2>
        <p className="hint">{T.helper}</p>
        <div className="field">
          <Select aria-label={T.select} label={T.select} groupLabel={T.group} placeholder={T.placeholder} value={id} onChange={go}
            options={LIVE_INTENTS.map((i) => ({ id: i.id, label: i.label, note: "note" in i ? i.note : undefined }))} />
        </div>
        {/* The chosen draw's summary, what it comes with and a Continue button were here; picking now
            goes straight to the draw's setup, so they're hidden. */}
      </div>
    </div></div></section>
  );
}
