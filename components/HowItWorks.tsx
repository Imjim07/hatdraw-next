"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { landing } from "@/lib/copy/landing";
import { Headline } from "@/components/GradientText";

// "How it works" after the 21st.dev Parallax Scroll Feature Section: one row per step,
// the words on the left and a recording of that step on the right. Ported to plain CSS and
// a small scroll loop (no framer-motion, Tailwind or lucide).
//
// The motion follows the demo. Each row's progress p runs from 0 (its top at the bottom
// of the screen) to 1 (its middle at the top of the screen), the demo's
// offset ["start end", "center start"]:
//   - the recording fades in and wipes open from the left over p 0 → 0.7
//     (opacity 0 → 1, clip-path inset(0 100% 0 0) → inset(0 0 0 0));
//   - the words drift down from -50px to 0 over p 0 → 1, and the paragraph drifts again
//     inside them, as in the demo (it moves twice as far).
// The page is in a GSAP ScrollSmoother, which moves the content with a transform, so CSS
// scroll timelines can't see it move; the loop reads each row's on-screen position instead.
// On phones the paragraph moves once, with its title (moving twice it ran over the title).
// It runs only while the section is near the screen. Reduced motion: no loop, everything
// shown as it ends.
//
// Recordings: until a step has a `video` (in /public), its frame shows a placeholder with
// the step's icon (Icons8, credited in the footer).
const H = landing.how;
const VIDEOS: (string | undefined)[] = [undefined, undefined, undefined];
const STEPS = H.santa.map((s, i) => ({ ...s, icon: `how-step${i + 1}`, video: VIDEOS[i] }));

export default function HowItWorks() {
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = section.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.classList.add("how-live");
    let raf = 0;
    let on = false;
    const phone = matchMedia("(max-width: 760px)");
    const tick = () => {
      const vh = innerHeight;
      // Phone rows are short, so the wipe finishes earlier (by p 0.45) to be open by mid-screen.
      const end = phone.matches ? 0.45 : 0.7;
      for (const row of rows.current) {
        if (!row) continue;
        const r = row.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height / 2)));
        const reveal = Math.min(1, p / end);
        row.style.setProperty("--how-reveal", reveal.toFixed(4));
        row.style.setProperty("--how-y", `${((p - 1) * 50).toFixed(2)}px`);
      }
      raf = on ? requestAnimationFrame(tick) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(tick);
    }, { rootMargin: "50% 0px" });
    io.observe(el);
    tick(); // place rows before the first paint after hydration
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.classList.remove("how-live");
    };
  }, []);

  return (
    <section ref={section} className="band how" id="how"><div className="wrap">
      <div className="how-head">
        <div className="eyebrow">{H.eyebrow}</div>
        <h2><Headline>{H.heading}</Headline></h2>
        <p className="sub">{H.subline}</p>
      </div>
      <ol className="how-rows">
        {STEPS.map((s, i) => (
          <li key={s.title} className="how-row" ref={(n) => { rows.current[i] = n; }}>
            <div className="how-words">
              <div className="how-num">{H.step(i + 1)}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
            <div className="how-media">
              {s.video ? (
                <video src={s.video} autoPlay muted loop playsInline aria-label={H.recording(i + 1)} />
              ) : (
                <div className="how-ph" role="img" aria-label={H.recording(i + 1)}>
                  <i className="tint-ico how-ico" style={{ "--ico": `url(/icons/${s.icon}.png)` } as CSSProperties} />
                  <span className="how-ph-tag" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
                    {H.recordingSoon}
                  </span>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div></section>
  );
}
