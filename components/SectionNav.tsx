"use client";
import { useEffect, useRef, useState } from "react";
import GooeyNav from "./GooeyNav";
import { PALETTE } from "@/lib/palette";
import { landing } from "@/lib/copy/landing";
import { SITE_NAV } from "@/lib/siteNav";

// The section links in the navbar (landing page and /pricing). On the landing page the pill
// follows the section you're reading (none while you're still in the hero); on another page
// (`current`) it stays on that page's item.
// The section links start with "/" so they also work from /pricing; on the landing page
// SmoothScroll still catches them and glides there.
// after a click it stays on the clicked item until the smooth scroll ends, so it
// doesn't hop through the sections in between.
const N = landing.nav;
// Pages (/offers, /pricing, /gifts) as well as sections: the spy below skips the pages.
const ITEMS = SITE_NAV.flatMap((i) => (i.bar ? [{ label: i.bar, href: i.href }] : []));

// The links sit straight on the navbar's cream pill (no frame of their own), with an indigo
// pill under the active one in both themes: the navbar is light in both (globals.css,
// .site-head). The pill is drawn in WebGL, so it takes real colours, not CSS variables.
// --gn-y 14px makes each item ≥44px tall.
const THEME = {
  "--gn-frame": "transparent",
  "--gn-frame-edge": "transparent",
  "--gn-frame-highlight": "transparent",
  "--gn-frame-shadow": "none",
  "--gn-ink": "var(--ink)",
  "--gn-muted": "var(--text-muted)",
  "--gn-y": "14px",
} as React.CSSProperties;

export default function SectionNav({ current }: { current?: string }) {
  const fixed = current ? ITEMS.findIndex((i) => i.href === current) : -1;
  const [active, setActive] = useState(fixed);
  const locked = useRef(false);

  useEffect(() => {
    if (current) return;
    const sections = ITEMS.map((i) => (i.href.startsWith("/#") ? document.getElementById(i.href.slice(2)) : null));
    // The smooth scroller keeps moving the page for a moment after the last scroll event,
    // so the spy keeps checking, once a frame, until shortly after scrolling stops.
    let frame = 0, until = 0;
    const spy = () => {
      frame = 0;
      if (performance.now() < until) frame = requestAnimationFrame(spy);
      if (locked.current) return;
      const line = innerHeight * 0.35;
      let idx = -1;
      sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= line) idx = i; });
      setActive(idx);
    };
    const onScroll = () => { until = performance.now() + 1500; if (!frame) frame = requestAnimationFrame(spy); };
    const unlock = () => { locked.current = false; onScroll(); };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("scrollend", unlock);
    spy();
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("scrollend", unlock);
    };
  }, [current]);

  return (
    <GooeyNav
      aria-label={N.sections}
      className="section-nav"
      items={ITEMS}
      activeIndex={active}
      onChange={(i) => {
        if (current) return;
        locked.current = true;
        setTimeout(() => { locked.current = false; }, 1500); // in case scrollend never fires
        setActive(i);
      }}
      theme="light"
      size="md"
      color={PALETTE.indigo}
      activeTextColor={PALETTE.cloud}
      particleCount={15}
      spread={56}
      animationTime={600}
      timeVariance={300}
      gooeyness={0.5}
      wobble={0.5}
      style={THEME}
    />
  );
}
