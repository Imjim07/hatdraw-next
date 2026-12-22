"use client";
// The Christmas hero's moving parts (see components/HeroBand.tsx), after the Snow-Capped Logo demo:
// twinkling lights and ❄ flakes falling over the snowy night photo, behind the words and the group
// chat. The photo itself and its veil are the band's CSS background (app/globals.css), so they
// show from the first paint; this layer is loaded only over Christmas, after the scripts.
import type { CSSProperties } from "react";
import { SnowfallBackground } from "./ui/snow-flakes";

// [left %, top %, size vw, red?, seconds, delay]: the demo's soft twinkling lights
const LIGHTS = [
  [5.5, 30, 3.2, 0, 3.4, 0], [11, 52, 2.6, 0, 4.2, 1.1], [2.5, 66, 2.8, 1, 3.8, 0.4], [17, 63, 2.2, 0, 4.6, 2.2],
  [89, 32, 3, 0, 3.6, 0.8], [95.5, 55, 2.6, 0, 4.4, 1.7], [81, 60, 2.4, 1, 4, 0.2], [74.5, 66, 2, 0, 3.2, 2.6],
];

export default function WinterLayer() {
  return (
    <div className="ws-layer">
      <div className="ws-lights" aria-hidden="true">
        {LIGHTS.map((l, i) => (
          <i key={i} style={{ left: `${l[0]}%`, top: `${l[1]}%`, "--s": `clamp(14px, ${l[2]}vw, ${l[2] * 16}px)`, "--c": l[3] ? "rgb(255 96 72 / .5)" : "rgb(255 206 128 / .5)", "--t": `${l[4]}s`, "--d": `${l[5]}s` } as CSSProperties} />
        ))}
      </div>
      {/* the hero's own ❄ snowfall, on the photo but behind the words */}
      <SnowfallBackground className="ws-hero-snow" name="hero-snow" count={70} speed={0.1} minSize={1} maxSize={40}
        minOpacity={0} maxOpacity={1} color="#ffffff" wind zIndex={0} />
    </div>
  );
}
