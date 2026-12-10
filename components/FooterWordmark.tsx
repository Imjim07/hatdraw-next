"use client";
// The footer's big wordmark: the same striped images as the header (cloud background on the
// light page, ink on the dark), where the adire-filled text used to be, centred. If an image is missing or fails to load, the adire text stays, so
// the footer is never empty.
// 1–26 Dec (<html data-xmas>) it is the snow-capped wordmark instead, as in the hero: snow settles
// on the letters on the night footer and a tap shakes it off (components/ui/snow-capped-logo.tsx,
// loaded only then).
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { landing } from "@/lib/copy/landing";

const SnowCappedLogo = dynamic(() => import("./ui/snow-capped-logo").then((m) => m.SnowCappedLogo), { ssr: false });

const LIGHT = "/kadara-wordmark-striped-light-bg.png";
const DARK = "/kadara-wordmark-striped-dark-bg.png";

export default function FooterWordmark() {
  const [xmas, setXmas] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- set before paint by the layout's script; read once after hydration
  useEffect(() => setXmas(document.documentElement.dataset.xmas !== undefined), []);
  return xmas ? <SnowWordmark /> : <StripedWordmark />;
}

// The transparent striped wordmark, 62% of a canvas 1.4 times as wide as the footer (so ~87% of
// it), standing on its own little drift. No flakes of its own: the page's night sky snows on it.
function SnowWordmark() {
  return (
    <div className="sf-mark sf-mark-snow">
      <div className="sf-snow">
        <SnowCappedLogo src="/winter/kadara-wordmark.png" alt={landing.winter.wordmarkAlt} shakeLabel={landing.winter.shakeWord}
          logoX={0.5} logoBase={0.86} logoSize={0.7} initial={0.5} rate={0.12} intensity={0}
          snowLight="rgb(240 245 255)" snowShade="rgb(150 172 230)" />
      </div>
    </div>
  );
}

function StripedWordmark() {
  const [ok, setOk] = useState({ light: false, dark: false });
  const lightRef = useRef<HTMLImageElement>(null), darkRef = useRef<HTMLImageElement>(null);
  // An image can finish loading before React is listening: check once after hydration.
  useEffect(() => {
    const done = (i: HTMLImageElement | null) => !!i && i.complete && i.naturalWidth > 0;
    if (done(lightRef.current) || done(darkRef.current)) setOk((o) => ({ light: o.light || done(lightRef.current), dark: o.dark || done(darkRef.current) }));
  }, []);
  const ready = ok.light && ok.dark;
  return (
    <div className={`sf-mark${ready ? " has-img" : ""}`}>
      {!ready && <span aria-hidden="true">káDàrá</span>}
      {/* Plain <img>: its size comes from the file. Not lazy: a hidden lazy image never loads. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={lightRef} className="sf-mark-light" src={LIGHT} alt="Kádàrá" decoding="async"
        onLoad={() => setOk((o) => ({ ...o, light: true }))} onError={() => setOk((o) => ({ ...o, light: false }))} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={darkRef} className="sf-mark-dark" src={DARK} alt="" aria-hidden="true" decoding="async"
        onLoad={() => setOk((o) => ({ ...o, dark: true }))} onError={() => setOk((o) => ({ ...o, dark: false }))} />
    </div>
  );
}
