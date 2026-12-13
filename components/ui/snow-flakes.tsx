"use client";

// Snow Flakes (21st.dev), ported to plain CSS (no Tailwind here): ❄ characters falling on
// per-flake CSS keyframes, with a little sideways wind. Two small additions: each flake starts at a
// random point of its fall (a negative delay), so the sky is full from the first frame rather than
// one curtain dropping in; with reduced motion the flakes are frozen where they are; and a name
// prefix for the keyframes, so the page and the hero can each have a snowfall.

import { useEffect, useState } from "react";

interface SnowflakeProps {
  id: number;
  name: string;
  size: number;
  left: number;
  animationDuration: number;
  delay: number;
  opacity: number;
  color: string;
}

interface SnowfallBackgroundProps {
  /** Number of snowflakes */
  count?: number;
  /** Snow color */
  color?: string;
  /** Animation speed multiplier (lower = slower) */
  speed?: number;
  /** Minimum snowflake size in pixels */
  minSize?: number;
  /** Maximum snowflake size in pixels */
  maxSize?: number;
  /** Minimum opacity */
  minOpacity?: number;
  /** Maximum opacity */
  maxOpacity?: number;
  /** Z-index for the snow layer */
  zIndex?: number;
  /** Whether to enable wind effect */
  wind?: boolean;
  className?: string;
  /** Prefix for the generated keyframes, so two snowfalls on one page don't share names */
  name?: string;
}

const Snowflake = ({ id, name, size, left, animationDuration, delay, opacity, color }: SnowflakeProps) => (
  <div
    className="sf-flake"
    style={{
      left: `${left}%`,
      fontSize: `${size}px`,
      opacity,
      color,
      animation: `${name}-${id} ${animationDuration}s linear ${delay}s infinite`,
      textShadow: "0 0 1px rgba(255,255,255,0.8)",
    }}
  >
    ❄
  </div>
);

export function SnowfallBackground({
  count = 50,
  color = "#ffffff",
  speed = 1,
  minSize = 10,
  maxSize = 20,
  minOpacity = 0.3,
  maxOpacity = 0.8,
  zIndex = -1,
  wind = true,
  className,
  name = "snowfall",
}: SnowfallBackgroundProps) {
  const [snowflakes, setSnowflakes] = useState<SnowflakeProps[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- as written upstream: random flakes are made on the client only
    setMounted(true);
    const flakes: SnowflakeProps[] = [];
    for (let i = 0; i < count; i++) {
      const animationDuration = (Math.random() * 3 + 2) / speed;
      flakes.push({
        id: i,
        name,
        size: Math.random() * (maxSize - minSize) + minSize,
        left: Math.random() * 100,
        animationDuration,
        delay: -Math.random() * animationDuration,
        opacity: Math.random() * (maxOpacity - minOpacity) + minOpacity,
        color,
      });
    }
    setSnowflakes(flakes);
  }, [count, color, speed, minSize, maxSize, minOpacity, maxOpacity, name]);

  useEffect(() => {
    if (!mounted) return;
    // Generate CSS animations for each snowflake
    const styleSheet = document.createElement("style");
    let cssRules = "";
    snowflakes.forEach((flake) => {
      const windOffset = wind ? Math.random() * 100 - 50 : 0;
      cssRules += `@keyframes ${flake.name}-${flake.id}{0%{transform:translateY(-100vh) translateX(0px) rotate(0deg)}100%{transform:translateY(100vh) translateX(${windOffset}px) rotate(360deg)}}`;
    });
    styleSheet.textContent = cssRules;
    document.head.appendChild(styleSheet);
    return () => {
      document.head.removeChild(styleSheet);
    };
  }, [snowflakes, wind, mounted]);

  if (!mounted) return null;

  return (
    <div className={["sf-snowfall", className].filter(Boolean).join(" ")} style={{ zIndex }} aria-hidden="true">
      {snowflakes.map((flake) => (
        <Snowflake key={flake.id} {...flake} />
      ))}
    </div>
  );
}

export default SnowfallBackground;
