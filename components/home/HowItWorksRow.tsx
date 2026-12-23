"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import type { HowItWorksRow as Row } from "@/lib/howItWorks";
import { landing } from "@/lib/copy/landing";
import { useMounted } from "@/components/motion/useMounted";
import SpecularButton from "@/components/SpecularButton";

// One "How it works" row, after the 21st.dev Parallax Scroll Feature Section, with its own
// ref and useScroll (the demo called hooks inside .map()). Progress runs from the row's top
// at the bottom of the screen to its middle at the top (offset ["start end", "center start"]):
//   - the words drift from -50px to 0 over the whole run (once; the demo moved the paragraph twice);
//   - the video slot fades in and wipes open over the first 70%: from the left when it is
//     on the right, from the right when it is on the left.
// The server renders the final state; the starting values apply only once mounted, and never
// with reduced motion, so the section reads fine without JavaScript.
export default function HowItWorksRow({ row }: { row: Row }) {
  const ref = useRef<HTMLLIElement>(null);
  const reduced = useReducedMotion();
  const mounted = useMounted();
  const live = mounted && !reduced;
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "center start"] });
  // Function transforms on purpose: framer-motion hands plain range transforms of opacity and
  // transform to the browser's scroll timeline, which can't see the page move inside the
  // ScrollSmoother wrapper (it stayed at 0). Functions are computed from scrollYProgress.
  const y = useTransform(p, (v) => (clamp(v) - 1) * 50);
  const opacity = useTransform(p, (v) => clamp(v / 0.7));
  const clipPath = useTransform(p, (v) => {
    const r = clamp(v / 0.7);
    if (r >= 1) return "none";
    const cut = `${((1 - r) * 100).toFixed(2)}%`;
    return row.reverse ? `inset(0 0 0 ${cut})` : `inset(0 ${cut} 0 0)`;
  });
  const willChange = useTransform(p, (v) => (v > 0 && v < 1 ? "transform, opacity, clip-path" : "auto"));

  return (
    <li ref={ref} className={`hw-row${row.reverse ? " hw-reverse" : ""}`}>
      <motion.div className="hw-words" style={live ? { y, willChange } : undefined}>
        <p className="hw-eyebrow">{row.eyebrow}</p>
        <h3>{row.title}</h3>
        <p className="hw-body">{row.body}</p>
        <SpecularButton href={row.link.href} className={`btn btn-sm btn-glass hw-btn hw-btn-${row.id}`}>{row.link.label}</SpecularButton>
      </motion.div>
      <motion.div className="hw-media" style={live ? { opacity, clipPath, willChange } : undefined}>
        {row.video ? <RowVideo row={row} video={row.video} reduced={!!reduced} /> : (
          <div className={`hw-panel hw-${row.id}`} aria-hidden="true">
            {/* a placeholder photo until the video is made; decorative, so no alt text */}
            <Image className="hw-photo" src={row.photo} alt="" fill sizes="(min-width: 1024px) 360px, 320px" />
            <span className="hw-panel-tag">{row.eyebrow}</span>
          </div>
        )}
      </motion.div>
    </li>
  );
}

function clamp(v: number) {
  return Math.min(1, Math.max(0, v));
}

// Plays only while at least half on screen and pauses when it leaves. With reduced motion it
// never autoplays: the poster shows with a Play button.
function RowVideo({ row, video, reduced }: { row: Row; video: NonNullable<Row["video"]>; reduced: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || reduced) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= 0.5) v.play().catch(() => {});
      else v.pause();
    }, { threshold: [0, 0.5] });
    io.observe(v);
    return () => io.disconnect();
  }, [reduced]);

  return (
    <>
      <video ref={ref} className="hw-video" muted playsInline loop preload="none" poster={video.poster}
        aria-label={landing.how.video(row.eyebrow)}>
        {video.webm && <source src={video.webm} type="video/webm" />}
        <source src={video.src} type="video/mp4" />
      </video>
      {reduced && !started && (
        <button type="button" className="btn btn-ghost btn-sm hw-play"
          onClick={() => { setStarted(true); ref.current?.play().catch(() => {}); }}>
          {landing.how.play}
        </button>
      )}
    </>
  );
}
