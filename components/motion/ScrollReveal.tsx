"use client";
import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useMounted } from "@/components/motion/useMounted";

// A gentle scroll entrance for the home page sections, matching How it works. Progress runs
// from the wrapper's top at the bottom of the screen to its top at 60% of the screen:
//   - "head" (heading and intro): drifts from -30px to 0 and fades in;
//   - "block" (the section's cards, table or photos): fades in and opens upwards,
//     clip-path inset(0 0 12% 0) → none (none at the end, so card glows and focus rings
//     aren't cut off).
// The server renders the final state; starting values apply only once mounted, and never
// with reduced motion. Only opacity, transform and clip-path move, so content stays
// clickable and focusable throughout.
export default function ScrollReveal({ kind, className, children }: { kind: "head" | "block"; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const mounted = useMounted();
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "start 0.6"] });
  // Function transforms: plain range ones get handed to the browser's scroll timeline,
  // which can't follow the ScrollSmoother wrapper (see HowItWorksRow).
  const y = useTransform(p, (v) => (Math.min(1, Math.max(0, v)) - 1) * 30);
  const opacity = useTransform(p, (v) => Math.min(1, Math.max(0, v)));
  const clipPath = useTransform(p, (v) => (v >= 1 ? "none" : `inset(0 0 ${(12 * (1 - Math.max(0, v))).toFixed(2)}% 0)`));
  const willChange = useTransform(p, (v) => (v > 0 && v < 1 ? (kind === "head" ? "transform, opacity" : "opacity, clip-path") : "auto"));
  const style = !mounted || reduced ? undefined : kind === "head" ? { y, opacity, willChange } : { opacity, clipPath, willChange };
  return <motion.div ref={ref} className={className} style={style}>{children}</motion.div>;
}
