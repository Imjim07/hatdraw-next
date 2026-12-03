"use client";
// The footer's big wordmark: the same striped images as the header (cloud background on the
// light page, ink on the dark), where the adire-filled text used to be, centred. If an image is missing or fails to load, the adire text stays, so
// the footer is never empty.
import { useEffect, useRef, useState } from "react";

const LIGHT = "/kadara-wordmark-striped-light-bg.png";
const DARK = "/kadara-wordmark-striped-dark-bg.png";

export default function FooterWordmark() {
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
