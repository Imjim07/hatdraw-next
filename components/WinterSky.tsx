"use client";
// The Christmas snowfall (1–26 Dec) for the landing page (mounted by components/HeroBand.tsx) and
// the Gift Finder (components/WinterSnow.tsx): ❄ flakes with the Snow Flakes demo's settings,
// falling behind the content as part of the night background, navbar to footer.
// 150 flakes as in the demo on a desktop screen, fewer on a phone.
// On <body>, outside the smooth-scroll wrapper, so it stays fixed while the page scrolls.
import { createPortal } from "react-dom";
import { SnowfallBackground } from "./ui/snow-flakes";

export default function WinterSky() {
  const count = Math.round(Math.min(150, Math.max(60, (window.innerWidth * window.innerHeight) / 6800)));
  return createPortal(
    <SnowfallBackground className="ws-sky" count={count} speed={0.1} minSize={1} maxSize={40}
      minOpacity={0} maxOpacity={1} color="#ffffff" wind zIndex={-1} />,
    document.body,
  );
}
