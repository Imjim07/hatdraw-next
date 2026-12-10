"use client";
// The Christmas snowfall for the whole landing page (1–26 Dec; see components/HeroBand.tsx):
// ❄ flakes falling over everything, navbar to footer, with the Snow Flakes demo's settings.
// 150 flakes as in the demo on a desktop screen, fewer on a phone so the words still read.
// On <body>, outside the smooth-scroll wrapper, so it stays fixed while the page scrolls.
import { createPortal } from "react-dom";
import { SnowfallBackground } from "./ui/snow-flakes";

export default function WinterSky() {
  const count = Math.round(Math.min(150, Math.max(60, (window.innerWidth * window.innerHeight) / 6800)));
  return createPortal(
    <SnowfallBackground className="ws-sky" count={count} speed={0.1} minSize={1} maxSize={40}
      minOpacity={0} maxOpacity={1} color="#ffffff" wind zIndex={0} />,
    document.body,
  );
}
