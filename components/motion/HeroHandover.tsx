"use client";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { SnowfallBackground } from "@/components/ui/snow-flakes";

// The landing page's hero-to-content handover: the hero holds still while the content slides
// up over it as one card (rounded top corners, a soft shadow), and the hero shrinks a little
// (scale 1 → 0.94) and dims (opacity 1 → 0.35) as it is covered. The idea is from a 21st.dev
// smooth-scroll demo (Lenis + sticky); built here on the site's own smooth scrolling.
//
// - With smooth scrolling on (GSAP ScrollSmoother, SmoothScroll.tsx), the page sits in a
//   transformed wrapper where position: sticky can't work, so the hero is held with a
//   ScrollTrigger pin, as FooterStack holds the last section. The pin starts once the hero's
//   bottom reaches the screen's bottom ("clamp(bottom bottom)"), so a hero taller than the
//   screen is seen in full before the content covers it, and lasts until the card's top
//   reaches the top of the screen. pinSpacing is off, so nothing below moves.
// - With reduced motion there is no smooth scrolling and no GSAP: the hero is position: sticky
//   (globals.css), its top measured so its bottom is on screen (--hero-sticky-top), and the
//   card still slides over it, but nothing shrinks or fades.
// - Once covered, the hero is inert: its links and buttons can't be clicked or tabbed to.
// - The hero and its components are untouched; this only wraps them.
// - Christmas: the card is solid, so the page's snowfall (behind everything) would be hidden
//   on it. The card carries its own snowfall in a screen-tall layer held to the screen while
//   the card scrolls by, and the page's own snowfall is switched off here (globals.css).
const noop = () => () => {};
const isXmas = () => document.documentElement.dataset.xmas !== undefined;

export default function HeroHandover({ hero, children }: { hero: ReactNode; children: ReactNode }) {
  const heroRef = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const snow = useRef<HTMLDivElement>(null);
  const xmas = useSyncExternalStore(noop, isXmas, () => false);

  // Reduced motion (no GSAP): the sticky top, and inert once the card has covered the hero.
  useEffect(() => {
    const h = heroRef.current, c = card.current;
    if (!h || !c || !matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // the hero runs up behind the floating navbar (its own top padding makes room for it), so it
    // sticks at the very top, or higher if it's taller than the screen
    const place = () => h.style.setProperty("--hero-sticky-top", `${Math.round(Math.min(0, innerHeight - h.offsetHeight))}px`);
    let frame = 0;
    const check = () => {
      frame = 0;
      h.inert = c.getBoundingClientRect().top <= Math.max(0, h.getBoundingClientRect().top) + 1;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
    const ro = new ResizeObserver(() => { place(); onScroll(); });
    ro.observe(h);
    addEventListener("resize", place);
    addEventListener("orientationchange", place);
    addEventListener("scroll", onScroll, { passive: true });
    place(); check();
    return () => {
      ro.disconnect();
      removeEventListener("resize", place);
      removeEventListener("orientationchange", place);
      removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      h.inert = false;
    };
  }, []);

  // Smooth scrolling on: the pin, the shrink and fade, and the card's snow layer.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let cleanup = () => {};

    (async () => {
      const [{ gsap }, { ScrollTrigger }, { ScrollSmoother }] = await Promise.all([
        import("gsap"), import("gsap/ScrollTrigger"), import("gsap/ScrollSmoother"),
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

      const start = () => {
        const h = heroRef.current, i = inner.current, c = card.current;
        if (cancelled || !h || !i || !c || !ScrollSmoother.get()) return;
        const ctx = gsap.context(() => {
          ScrollTrigger.create({
            trigger: h, start: "clamp(bottom bottom)",
            endTrigger: c, end: "top top",
            pin: true, pinSpacing: false,
          });
          ScrollTrigger.create({
            trigger: c, start: "clamp(top bottom)", end: "top top",
            onUpdate: ({ progress }) => {
              gsap.set(i, { scale: 1 - progress * 0.06, opacity: 1 - progress * 0.65, willChange: progress > 0 && progress < 1 ? "transform, opacity" : "auto" });
              h.inert = progress >= 0.999;
            },
          });
          if (snow.current) {
            ScrollTrigger.create({ trigger: c, start: "top top", end: "bottom bottom", pin: snow.current, pinSpacing: false });
          }
        });
        ScrollTrigger.refresh();
        cleanup = () => { ctx.revert(); h.inert = false; };
      };

      if (ScrollSmoother.get()) start();
      else {
        addEventListener("smoother:ready", start, { once: true });
        cleanup = () => removeEventListener("smoother:ready", start);
      }
    })();

    return () => { cancelled = true; cleanup(); };
  }, [xmas]);

  return (
    <>
      <div className="hc-hero" ref={heroRef}>
        <div className="hc-hero-in" ref={inner}>{hero}</div>
      </div>
      <div className="hc-card" ref={card}>
        {xmas && (
          <div className="hc-snow" ref={snow} aria-hidden="true">
            <SnowfallBackground className="ws-sky hc-snowfall" name="card-snow" count={snowCount()} speed={0.1}
              minSize={1} maxSize={40} minOpacity={0} maxOpacity={1} color="#ffffff" wind zIndex={0} />
          </div>
        )}
        {children}
      </div>
    </>
  );
}

// As many flakes as the page's snowfall (WinterSky): 60 on a phone, up to 150 on a desktop.
function snowCount() {
  return Math.round(Math.min(150, Math.max(60, (innerWidth * innerHeight) / 6800)));
}
