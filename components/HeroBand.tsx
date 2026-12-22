"use client";
// The landing hero, in two columns after Partiful's hero: the words and the two draw buttons on
// the left (passed in by app/page.tsx), and on the right a tall photo card with a made-up WhatsApp
// group chat over it (components/home/HeroChat.tsx). Phones stack them, the chat under the buttons.
// In the run-up to Christmas (1–26 Dec, Lagos time; <html data-xmas>, set before paint in
// app/layout.tsx) the band becomes a night scene: a snowy night photo (its CSS background, so it
// shows from the first paint) with twinkling lights and snow falling on it (components/WinterLayer.tsx,
// loaded only then), and the whole page turns to the same night sky with snow falling behind
// everything (components/WinterSky.tsx; colours in app/globals.css).
import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";
import HeroChat from "./home/HeroChat";

const WinterLayer = dynamic(() => import("./WinterLayer"), { ssr: false });
const WinterSky = dynamic(() => import("./WinterSky"), { ssr: false });

export default function HeroBand({ children }: { children: ReactNode }) {
  const [xmas, setXmas] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- set before paint by the layout's script; read once after hydration
  useEffect(() => setXmas(document.documentElement.dataset.xmas !== undefined), []);

  return (
    <div className="hero-band">
      {xmas && <WinterSky />}
      {xmas && <WinterLayer />}
      <div className="wrap">
        <div className="hero">
          {children}
          <HeroChat />
        </div>
      </div>
    </div>
  );
}
