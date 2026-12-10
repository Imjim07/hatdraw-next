"use client";
// The landing hero. Most of the year: the words on the left, the ṣẹ̀kẹ̀rẹ̀ on the right.
// In the run-up to Christmas (1–26 Dec, Lagos time; <html data-xmas>, set before paint in
// app/layout.tsx) it becomes a night stage: the words centred, then the Kádàrá wordmark and the
// ṣẹ̀kẹ̀rẹ̀ standing on a snowdrift while snow settles on their top edges (components/WinterLayer.tsx,
// loaded only then), and the whole page turns to the same night sky with snow falling behind
// everything (components/WinterSky.tsx; colours in app/globals.css). Tap either one, or "Shake off the snow", to knock the snow off.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import HeroShekere from "./HeroShekere";
import type { SnowCappedLogoApi } from "./ui/snow-capped-logo";
import { landing } from "@/lib/copy/landing";

const WinterLayer = dynamic(() => import("./WinterLayer"), { ssr: false });
const WinterSky = dynamic(() => import("./WinterSky"), { ssr: false });

export default function HeroBand({ children }: { children: ReactNode }) {
  const [xmas, setXmas] = useState(false);
  const band = useRef<HTMLDivElement>(null), scene = useRef<HTMLDivElement>(null);
  const word = useRef<SnowCappedLogoApi | null>(null), gourd = useRef<SnowCappedLogoApi | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- set before paint by the layout's script; read once after hydration
  useEffect(() => setXmas(document.documentElement.dataset.xmas !== undefined), []);

  return (
    <div className="hero-band" ref={band}>
      {xmas && <WinterSky />}
      {xmas && <WinterLayer band={band} scene={scene} word={word} gourd={gourd} />}
      <div className="wrap">
        <div className="hero">
          {children}
          <HeroShekere />
          <div className="ws-scene" ref={scene} aria-hidden="true" />
          {xmas && (
            <button type="button" className="btn btn-ghost btn-sm ws-shake" onClick={() => { word.current?.shake(); gourd.current?.shake(); }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2v20M4.2 6.5l15.6 11M19.8 6.5l-15.6 11M9.5 3.8 12 6l2.5-2.2M9.5 20.2 12 18l2.5 2.2" />
              </svg>
              {landing.winter.shake}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
