"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Year } from "@/components/Countdown";
import { BRAND, CONTACT, SOCIAL, brandWhatsApp, mailto } from "@/lib/config";
import { common } from "@/lib/copy/common";
import { arcFor, bendFor } from "@/lib/footerPhysics";
import type { ObjectId } from "@/lib/footerObjects";

// The site footer: links, then the brand's name across the full width, with cowries, beads, a
// gift and a mini ṣẹ̀kẹ̀rẹ̀ resting along it (after the 21st.dev fuzzy-critter-footer; see
// docs/reference/). With `drop` (the home page) they are a three.js scene that drops in as the
// footer arrives, loaded with import() only once the footer is within 600px of the screen, so
// three.js stays out of every other bundle. Without it, or on a device that asks for less data,
// has ≤ 2 GB of memory or can't run WebGL, they are a still picture (public/footer/objects.webp).
// Styles: the kdf- rules in app/globals.css.
const F = common.footer;
const M = common.mail;
const WORD = Array.from(BRAND.display.normalize("NFC"));

/** live: the scene; rest: the scene under reduced motion (nothing to shake); still: the picture */
type Mode = "idle" | "live" | "rest" | "still";
type Nav = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

export default function KadaraFooter({ drop = false, sound = true, onTap }: {
  drop?: boolean;
  /** synthesised clacks, thuds and the rattle, after the first touch */
  sound?: boolean;
  onTap?: (id: ObjectId) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const haze = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const again = useRef<() => void>(() => {});
  const live = useRef({ sound, onTap });
  useLayoutEffect(() => { live.current = { sound, onTap }; });
  const [mode, setMode] = useState<Mode>(drop ? "idle" : "still");
  const wa = brandWhatsApp();

  // ---- the scene, loaded when the footer comes near ----
  useEffect(() => {
    if (!drop) return;
    const el = root.current;
    if (!el) return;
    let gone = false, destroy = () => {};
    const io = new IntersectionObserver(async ([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const nav = navigator as Nav, mem = nav.deviceMemory ?? 8;
      if (nav.connection?.saveData || mem <= 2) { setMode("still"); return; }
      try {
        const { mountScene } = await import("./scene");
        if (gone || !stage.current) return;
        const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const api = mountScene({
          root: el, stage: stage.current, haze: haze.current, word: word.current, row: row.current,
          reduced, lite: mem <= 4, curve: true,
          get sound() { return live.current.sound; },
          onTap: (id) => live.current.onTap?.(id),
        });
        again.current = api.drop;
        destroy = api.destroy;
        setMode(reduced ? "rest" : "live");
      } catch {
        if (!gone) setMode("still");
      }
    }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => { gone = true; io.disconnect(); destroy(); again.current = () => {}; };
  }, [drop]);

  // ---- the name fills the footer's width ----
  useEffect(() => {
    const w = word.current, r = root.current;
    if (!w || !r) return;
    const fit = () => {
      w.style.fontSize = "100px";
      const natural = w.scrollWidth;
      if (natural > 0) w.style.fontSize = Math.max(40, (100 * r.clientWidth * 0.965) / natural) + "px";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(r);
    // the heading font can arrive after fonts.ready has already settled: refit when it does
    let alive = true;
    document.fonts?.ready.then(() => { if (alive) fit(); }).catch(() => {});
    document.fonts?.addEventListener("loadingdone", fit);
    return () => { alive = false; ro.disconnect(); document.fonts?.removeEventListener("loadingdone", fit); };
  }, []);

  // ---- the arc: bent while the footer scrolls in, straight once it's all on screen ----
  useEffect(() => {
    const w = word.current, r = root.current;
    if (!drop || !w || !r || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glyphs = Array.from(w.querySelectorAll<HTMLElement>(".kdf-ch"));
    let bend = 1, raf = 0;
    const aim = () => { const b = r.getBoundingClientRect(); return bendFor(b.top, b.height, innerHeight); };
    const paint = (v: number) => glyphs.forEach((g, i) => {
      const a = arcFor(i, glyphs.length, v);
      g.style.transform = v < 1e-3 ? "" : `translate(${a.x.toFixed(4)}em,${a.y.toFixed(4)}em) rotate(${a.deg.toFixed(2)}deg)`;
    });
    const tick = () => {
      raf = 0;
      const goal = aim();
      bend += (goal - bend) * 0.14;
      if (Math.abs(goal - bend) < 1e-3) bend = goal;
      paint(bend);
      if (bend !== goal) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    bend = aim();
    paint(bend);
    addEventListener("scroll", kick, { passive: true });
    addEventListener("resize", kick);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", kick);
      removeEventListener("resize", kick);
      glyphs.forEach((g) => (g.style.transform = ""));
    };
  }, [drop]);

  const elsewhere = SOCIAL.filter((s) => s.id !== "facebook"); // Facebook is still a placeholder

  return (
    <div ref={root} className="kdf-root">
      <div className="wrap">
        <div className="sf-top">
          <div className="sf-intro">
            <p className="kdf-name">{BRAND.display}</p>
            <p className="sf-tag">{F.tagline}</p>
          </div>
          <nav className="sf-col" aria-label={F.columns.brand}>
            <h3>{F.columns.brand}</h3>
            <Link href="/draw">{F.links.santa}</Link>
            <Link href="/ajo">{F.links.ajo}</Link>
            <Link href="/gifts">{F.links.gifts}</Link>
            <Link href="/pricing">{F.links.pricing}</Link>
          </nav>
          <nav className="sf-col" aria-label={F.columns.help}>
            <h3>{F.columns.help}</h3>
            <a href={mailto(CONTACT.support, M.support)}>{F.links.support}</a>
            <a href={mailto(CONTACT.info, M.enquiry)}>{F.links.contact}</a>
            <Link href="/vendors">{F.links.vendors}</Link>
            <Link href="/gifts/policy">{F.links.policy}</Link>
          </nav>
          <nav className="sf-col" aria-label={F.columns.elsewhere}>
            <h3>{F.columns.elsewhere}</h3>
            {elsewhere.slice(0, 1).map((s) => <a key={s.id} href={s.href} rel="noopener">{s.label}</a>)}
            {wa ? <a href={`https://wa.me/${wa}`} rel="noopener">WhatsApp</a> : null}
            {elsewhere.slice(1).map((s) => <a key={s.id} href={s.href} rel="noopener">{s.label}</a>)}
          </nav>
        </div>
        <p className="kdf-credits">
          <span>{F.credit}</span>
          <span>{F.weather} <a href="https://www.met.no/en">MET Norway</a> (CC BY 4.0)</span>
          <span>{F.icons} <a href="https://icons8.com">Icons8</a></span>
        </p>
        <div ref={row} className="kdf-row">
          <span>© <Year /> {F.line}</span>
          <span className="kdf-legal">
            <Link href="/privacy">{F.links.privacy}</Link>
            <Link href="/terms">{F.links.terms}</Link>
            {mode === "live" ? (
              <button type="button" className="kdf-again" onClick={() => again.current()}>{F.shakeAgain}</button>
            ) : null}
          </span>
        </div>
      </div>
      <div ref={word} className="kdf-word" role="img" aria-label={BRAND.display}>
        {WORD.map((ch, i) => <span key={i} className="kdf-ch" aria-hidden="true">{ch}</span>)}
      </div>
      <div ref={stage} className={"kdf-stage" + (mode === "live" || mode === "rest" ? " kdf-ready" : "")} aria-hidden="true">
        {mode === "still" ? (
          // eslint-disable-next-line @next/next/no-img-element -- a decorative still, sized by CSS
          <img className="kdf-still" src="/footer/objects.webp" alt="" width={1600} height={300} loading="lazy" decoding="async" />
        ) : null}
      </div>
      {mode === "still" ? null : <div ref={haze} className="kdf-haze" aria-hidden="true"><i /><i /><i /></div>}
      <p className="kdf-sr">{F.stage}</p>
    </div>
  );
}
