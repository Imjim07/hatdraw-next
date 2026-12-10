"use client";
// The Christmas hero's snow scene (see components/HeroBand.tsx): night-sky lights, the Kádàrá
// wordmark on a snowdrift, and the ṣẹ̀kẹ̀rẹ̀ beside it, both catching snow on their top edges.
// The falling snow is the page-wide sky (components/WinterSky.tsx); these canvases only
// settle snow on the wordmark (whose canvas fills the band) and the ṣẹ̀kẹ̀rẹ̀ (a small canvas of its own).
// Both stand on the empty .ws-scene row, measured here so they follow the layout.
import { useLayoutEffect, useState, type CSSProperties, type RefObject } from "react";
import { SnowCappedLogo, type SnowCappedLogoApi } from "./ui/snow-capped-logo";
import { landing } from "@/lib/copy/landing";

const WORDMARK = "/winter/kadara-wordmark.png", WORD_RATIO = 1517 / 361;
const SHEKERE = "/winter/shekere.png", GOURD_RATIO = 400 / 512;
const W = landing.winter;

// [left %, top %, size vw, red?, seconds, delay]: soft twinkling lights around the edges
const LIGHTS = [
  [5.5, 22, 3.2, 0, 3.4, 0], [11, 46, 2.6, 0, 4.2, 1.1], [2.5, 64, 2.8, 1, 3.8, 0.4], [17, 70, 2.2, 0, 4.6, 2.2],
  [89, 24, 3, 0, 3.6, 0.8], [95.5, 50, 2.6, 0, 4.4, 1.7], [81, 62, 2.4, 1, 4, 0.2], [74.5, 74, 2, 0, 3.2, 2.6],
];

type Place = { wX: number; wBase: number; wSize: number; box: CSSProperties; gBase: number; gSize: number };

export default function WinterLayer({ band, scene, word, gourd }: {
  band: RefObject<HTMLDivElement | null>; scene: RefObject<HTMLDivElement | null>;
  word: RefObject<SnowCappedLogoApi | null>; gourd: RefObject<SnowCappedLogoApi | null>;
}) {
  const [at, setAt] = useState<Place | null>(null);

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
      setAt({
        wX: (x0 + ww / 2) / bw, wBase: base / bh, wSize: wh / bh,
        box: { left: gx - boxW / 2, top: base - gh * 1.25, width: boxW, height: boxH },
        gBase: 1.25 / 1.3, gSize: 1 / 1.3,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b); ro.observe(s);
    return () => ro.disconnect();
  }, [band, scene]);

  return (
    <div className="ws-layer">
      <div className="ws-lights" aria-hidden="true">
        {LIGHTS.map((l, i) => (
          <i key={i} style={{ left: `${l[0]}%`, top: `${l[1]}%`, "--s": `clamp(14px, ${l[2]}vw, ${l[2] * 16}px)`, "--c": l[3] ? "rgb(255 96 72 / .5)" : "rgb(242 179 61 / .5)", "--t": `${l[4]}s`, "--d": `${l[5]}s` } as CSSProperties} />
        ))}
      </div>
      {at && (
        <>
          <SnowCappedLogo className="ws-word" src={WORDMARK} alt={W.wordmarkAlt} shakeLabel={W.shakeWord}
            logoX={at.wX} logoBase={at.wBase} logoSize={at.wSize} initial={0.45} rate={0.12} intensity={0}
            snowLight="rgb(240 245 255)" snowShade="rgb(150 172 230)" apiRef={word} />
          <div className="ws-gourd" style={at.box}>
            <SnowCappedLogo src={SHEKERE} alt={W.shekereAlt} shakeLabel={W.shakeGourd}
              logoX={0.5} logoBase={at.gBase} logoSize={at.gSize} initial={0.45} rate={0.12} intensity={0}
              ground={false} glint={false} snowLight="rgb(240 245 255)" snowShade="rgb(150 172 230)" apiRef={gourd} />
          </div>
        </>
      )}
    </div>
  );
}
