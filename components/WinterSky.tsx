"use client";
// The Christmas night sky for the whole landing page (1–26 Dec; see components/HeroBand.tsx):
// snow falling behind everything, from the navbar to the footer. One fixed canvas, drawn in three
// depths like the snow-capped logo's own flakes. Paused while the tab is hidden; with reduced
// motion the flakes are drawn once and stay still.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

type Flake = { x: number; y: number; r: number; vy: number; sway: number; ph: number; a: number };

export default function WinterSky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, flakes: Flake[] = [], raf = 0, last = 0, t = 0;

    const seed = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(220, Math.max(60, (W * H) / 7000)));
      flakes = Array.from({ length: n }, () => {
        const z = Math.random(), far = z < 0.45, near = z > 0.88;
        return {
          x: Math.random() * W, y: Math.random() * H,
          r: far ? 0.8 + Math.random() * 0.9 : near ? 2.6 + Math.random() * 2.2 : 1.4 + Math.random() * 1.3,
          vy: far ? 16 + Math.random() * 12 : near ? 70 + Math.random() * 40 : 34 + Math.random() * 26,
          sway: 8 + Math.random() * 14, ph: Math.random() * 6.3,
          a: far ? 0.3 + Math.random() * 0.25 : near ? 0.35 + Math.random() * 0.25 : 0.6 + Math.random() * 0.3,
        };
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const f of flakes) {
        const x = f.x + Math.sin(t * 0.6 + f.ph) * f.sway;
        ctx.globalAlpha = f.a;
        ctx.fillStyle = "#F4F7FF";
        ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now; t += dt;
      for (const f of flakes) {
        f.y += f.vy * dt; f.x += 6 * dt;
        if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
        if (f.x > W + 20) f.x -= W + 40;
      }
      draw();
      raf = requestAnimationFrame(tick);
    };

    const start = () => { cancelAnimationFrame(raf); last = 0; if (!still && !document.hidden) raf = requestAnimationFrame(tick); };
    const onResize = () => { seed(); draw(); };
    seed(); draw(); start();
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", start);
    };
  }, []);

  // On <body>, outside the smooth-scroll wrapper, so it stays fixed while the page scrolls.
  return createPortal(<canvas ref={ref} className="ws-sky" aria-hidden="true" />, document.body);
}
