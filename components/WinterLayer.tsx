"use client";
// The Christmas hero's stage (see components/HeroBand.tsx), after the Snow-Capped Logo demo:
// the snowy night scene with bokeh trees (public/winter/scene.webp), a veil so the words read,
// twinkling lights, and the Kádàrá wordmark (on the demo's snow mound, public/winter/ground.webp)
// with the ṣẹ̀kẹ̀rẹ̀ beside it, both catching snow on their top edges, and ❄ flakes falling on the
// photo behind them and the words.
// As in the demo, the snow fills up quickly and shakes itself off, over and over, until the visitor
// touches the stage; then it settles slowly and waits to be tapped or brushed.
// Both stand on the empty .ws-scene row, measured here; the photo is placed so its snow line
// meets their feet.
import { useLayoutEffect, useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { SnowCappedLogo, type SnowCappedLogoApi } from "./ui/snow-capped-logo";
import { SnowfallBackground } from "./ui/snow-flakes";
import { landing } from "@/lib/copy/landing";

const WORDMARK = "/winter/kadara-wordmark.png", WORD_RATIO = 1517 / 361;
const SHEKERE = "/winter/shekere.png", GOURD_RATIO = 400 / 512;
const SCENE = "/winter/scene.webp", SCENE_RATIO = 1536 / 1024, SNOW_LINE = 0.805;
const GROUND = "/winter/ground.webp", GROUND_BOX = [-0.50127, 0.66, 2.5519, 0.64];
const SNOW = { snowLight: "rgb(240 245 255)", snowShade: "rgb(150 172 230)" };
const W = landing.winter;

// [left %, top %, size vw, red?, seconds, delay]: the demo's soft twinkling lights
const LIGHTS = [
  [5.5, 30, 3.2, 0, 3.4, 0], [11, 52, 2.6, 0, 4.2, 1.1], [2.5, 66, 2.8, 1, 3.8, 0.4], [17, 63, 2.2, 0, 4.6, 2.2],
  [89, 32, 3, 0, 3.6, 0.8], [95.5, 55, 2.6, 0, 4.4, 1.7], [81, 60, 2.4, 1, 4, 0.2], [74.5, 66, 2, 0, 3.2, 2.6],
];

type Place = { wX: number; wBase: number; wSize: number; box: CSSProperties; gBase: number; gSize: number; bg: CSSProperties };

export default function WinterLayer({ band, scene, word, gourd }: {
  band: RefObject<HTMLDivElement | null>; scene: RefObject<HTMLDivElement | null>;
  word: RefObject<SnowCappedLogoApi | null>; gourd: RefObject<SnowCappedLogoApi | null>;
}) {
  const [at, setAt] = useState<Place | null>(null);
  // The demo's autoplay: fill fast, shake, repeat, until the first touch or key press.
  const [auto, setAuto] = useState(true);
  const timer = useRef(0);

  useLayoutEffect(() => {
    const b = band.current, s = scene.current;
    if (!b || !s) return;
    const measure = () => {
      const br = b.getBoundingClientRect(), sr = s.getBoundingClientRect();
      const bw = br.width, bh = Math.max(1, br.height), sh = sr.height;
      if (!sh) return;
      const phone = bw < 600;
      // The wordmark and the ṣẹ̀kẹ̀rẹ̀ side by side, centred as a pair, on one baseline.
      const wh = Math.min(sh * 0.5, (bw * 0.6) / WORD_RATIO), ww = wh * WORD_RATIO;
      const gh = Math.min(sh * 0.84, wh * (phone ? 2 : 1.5)), gw = gh * GOURD_RATIO;
      const gap = phone ? 12 : 40, x0 = (bw - (ww + gap + gw)) / 2;
      const base = sr.top - br.top + sh * 0.86;
      // The ṣẹ̀kẹ̀rẹ̀'s own canvas: wide enough for the component's 62% width rule, with room above for snow.
      const boxW = gw / 0.6, boxH = gh * 1.3, gx = x0 + ww + gap + gw / 2;
      // The photo covers the band with its snow line on the baseline.
      const ih = Math.max(bw / SCENE_RATIO, base / SNOW_LINE, (bh - base) / (1 - SNOW_LINE)), iw = ih * SCENE_RATIO;
      setAt({
        wX: (x0 + ww / 2) / bw, wBase: base / bh, wSize: wh / bh,
        box: { left: gx - boxW / 2, top: base - gh * 1.25, width: boxW, height: boxH },
        gBase: 1.25 / 1.3, gSize: 1 / 1.3,
        bg: { width: iw, height: ih, left: (bw - iw) / 2, top: base - ih * SNOW_LINE },
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b); ro.observe(s);
    return () => ro.disconnect();
  }, [band, scene]);

  useEffect(() => {
    const b = band.current;
    if (!b) return;
    // Reduced motion: no looping shake; the snow just settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a browser-only preference, read once
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setAuto(false);
    const stop = () => { window.clearTimeout(timer.current); setAuto(false); };
    b.addEventListener("pointerdown", stop);
    b.addEventListener("keydown", stop);
    return () => { b.removeEventListener("pointerdown", stop); b.removeEventListener("keydown", stop); window.clearTimeout(timer.current); };
  }, [band]);

  const onFull = () => {
    if (!auto) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { word.current?.shake(); gourd.current?.shake(); }, 520);
  };
  const rate = auto ? 0.5 : 0.11;

  return (
    <div className="ws-layer">
      {/* eslint-disable-next-line @next/next/no-img-element -- placed by measurement, not laid out */}
      <img className="ws-bg" src={SCENE} alt="" draggable={false} style={at?.bg} />
      <div className="ws-veil" aria-hidden="true" />
      <div className="ws-lights" aria-hidden="true">
        {LIGHTS.map((l, i) => (
          <i key={i} style={{ left: `${l[0]}%`, top: `${l[1]}%`, "--s": `clamp(14px, ${l[2]}vw, ${l[2] * 16}px)`, "--c": l[3] ? "rgb(255 96 72 / .5)" : "rgb(255 206 128 / .5)", "--t": `${l[4]}s`, "--d": `${l[5]}s` } as CSSProperties} />
        ))}
      </div>
      {/* the hero's own ❄ snowfall, on the photo but behind the logos and the words */}
      <SnowfallBackground className="ws-hero-snow" name="hero-snow" count={70} speed={0.1} minSize={1} maxSize={40}
        minOpacity={0} maxOpacity={1} color="#ffffff" wind zIndex={0} />
      {at && (
        <>
          <SnowCappedLogo className="ws-word" src={WORDMARK} alt={W.wordmarkAlt} shakeLabel={W.shakeWord}
            logoX={at.wX} logoBase={at.wBase} logoSize={at.wSize} initial={0.6} rate={rate} intensity={0}
            groundSrc={GROUND} groundBox={GROUND_BOX} {...SNOW} apiRef={word} onFull={onFull} />
          <div className="ws-gourd" style={at.box}>
            <SnowCappedLogo src={SHEKERE} alt={W.shekereAlt} shakeLabel={W.shakeGourd}
              logoX={0.5} logoBase={at.gBase} logoSize={at.gSize} initial={0.6} rate={rate} intensity={0}
              ground={false} glint={false} {...SNOW} apiRef={gourd} />
          </div>
        </>
      )}
    </div>
  );
}
