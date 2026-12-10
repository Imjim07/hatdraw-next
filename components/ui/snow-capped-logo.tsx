"use client";

// Snow-Capped Logo (21st.dev), copied in as given. Snow settles on the top edges of any
// transparent image drawn on a canvas; a tap (or the api) shakes it off. No dependencies.
// Used by components/WinterHero.tsx for the Christmas hero.

import * as React from "react";

export type SnowCappedLogoApi = {
  shake: () => void;
  clear: () => void;
  fill: (amount?: number) => void;
};

export type SnowCappedLogoProps = Omit<React.ComponentProps<"div">, "children"> & {
  src: string;
  alt?: string;
  logoSize?: number;
  logoX?: number;
  logoBase?: number;
  depth?: number;
  maxDepth?: number;
  rate?: number;
  initial?: number;
  intensity?: number;
  wind?: number;
  speed?: number;
  interactive?: boolean;
  ground?: boolean;
  groundLight?: string;
  groundShade?: string;
  groundSrc?: string;
  groundBox?: number[];
  snowLight?: string;
  snowShade?: string;
  glint?: boolean;
  shakeLabel?: string;
  apiRef?: { current: SnowCappedLogoApi | null };
  onShake?: () => void;
  onFull?: () => void;
};

type Flake = { x: number; y: number; z: number; r: number; vy: number; sway: number; phase: number; rate: number; alpha: number };
type Dust = { x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; alpha: number; kind: number; weight: number };

const TAU = Math.PI * 2;

const STYLE = `
.scl-root{position:relative;display:block;width:100%;height:100%;overflow:hidden;isolation:isolate;touch-action:pan-y}
.scl-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}
.scl-hit{position:absolute;margin:0;padding:0;border:0;background:transparent;border-radius:14%;cursor:pointer;-webkit-tap-highlight-color:transparent}
.scl-hit:focus-visible{outline:2px solid rgb(255 255 255 / .9);outline-offset:6px}
`;

function clamp(value: number, low: number, high: number) {
  return value < low ? low : value > high ? high : value;
}

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function read(list: Float32Array, index: number) {
  return list[index] ?? 0;
}

function softDot(size: number, core: number) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (g) {
    const half = size / 2;
    const fill = g.createRadialGradient(half, half, 0, half, half, half);
    fill.addColorStop(0, "rgb(255 255 255 / 1)");
    fill.addColorStop(core, "rgb(255 255 255 / .9)");
    fill.addColorStop(1, "rgb(255 255 255 / 0)");
    g.fillStyle = fill;
    g.fillRect(0, 0, size, size);
  }
  return canvas;
}

function scanEdges(image: HTMLImageElement, width: number, height: number) {
  const top = new Float32Array(width).fill(-1);
  const bottom = new Float32Array(width).fill(-1);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(image, 0, 0, width, height);
  let data: Uint8ClampedArray;
  try {
    data = g.getImageData(0, 0, width, height).data;
  } catch {
    return null;
  }
  for (let x = 0; x < width; x += 1) {
    for (let y = 0; y < height; y += 1) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) > 110) {
        top[x] = y;
        break;
      }
    }
    for (let y = height - 1; y >= 0; y -= 1) {
      if ((data[(y * width + x) * 4 + 3] ?? 0) > 110) {
        bottom[x] = y;
        break;
      }
    }
  }
  return { top, bottom };
}

export function SnowCappedLogo({
  src,
  alt = "Logo",
  logoSize = 0.42,
  logoX = 0.5,
  logoBase = 0.78,
  depth = 0,
  maxDepth = 0.12,
  rate = 0.085,
  initial = 0,
  intensity = 1,
  wind = 12,
  speed = 1,
  interactive = true,
  ground = true,
  groundLight = "rgb(170 190 236)",
  groundShade = "rgb(84 108 172)",
  groundSrc,
  groundBox,
  snowLight = "rgb(255 255 255)",
  snowShade = "rgb(176 198 244)",
  glint = true,
  shakeLabel = "Shake the snow off the logo",
  apiRef,
  onShake,
  onFull,
  className,
  ref,
  ...rest
}: SnowCappedLogoProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null);
  const canvasRef = React.useRef(null as HTMLCanvasElement | null);
  const hitRef = React.useRef(null as HTMLButtonElement | null);
  const live = React.useRef({ logoSize, logoX, logoBase, depth, maxDepth, rate, initial, intensity, wind, speed, interactive, ground, groundLight, groundShade, groundBox, snowLight, snowShade, glint, onShake, onFull });
  // eslint-disable-next-line react-hooks/refs -- as written upstream: the animation loop reads the latest props from this ref
  live.current = { logoSize, logoX, logoBase, depth, maxDepth, rate, initial, intensity, wind, speed, interactive, ground, groundLight, groundShade, groundBox, snowLight, snowShade, glint, onShake, onFull };
  const engine = React.useRef(null as SnowCappedLogoApi | null);
  const relayout = React.useRef(null as (() => void) | null);

  React.useEffect(() => {
    relayout.current?.();
  }, [logoSize, logoX, logoBase, depth, maxDepth, intensity, ground, groundLight, groundShade]);

  React.useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dot = softDot(48, 0.3);
    const haze = softDot(64, 0.04);
    const image = new Image();
    const groundLayer = groundSrc ? new Image() : null;
    let groundReady = false;
    let drift = null as HTMLCanvasElement | null;
    let driftX = 0;
    let driftY = 0;
    let driftW = 0;
    let driftH = 0;
    let ready = false;
    let W = 1;
    let H = 1;
    let dpr = 1;
    let lx = 0;
    let ly = 0;
    let lw = 1;
    let lh = 1;
    let u = 1;
    let cols = 0;
    let top = new Float32Array(0);
    let cap = new Float32Array(0);
    let link = new Uint8Array(0);
    let free = new Uint8Array(0);
    let grain = new Float32Array(0);
    let h = new Float32Array(0);
    let hs = new Float32Array(0);
    let flakes: Flake[] = [];
    const dust: Dust[] = [];
    let time = 0;
    let last = 0;
    let frame = 0;
    let visible = true;
    let shakeAt = -1;
    let shakeDir = 1;
    let glintAt = 0.6;
    let full = false;
    let pointerX = 0;
    let pointerY = 0;
    let pointerT = 0;
    let disposed = false;

    const hmax = (i: number) => lh * live.current.maxDepth * read(cap, i);

    const fillTo = (amount: number) => {
      for (let i = 0; i < cols; i += 1) h[i] = hmax(i) * clamp(amount, 0, 1);
    };

    const fraction = () => {
      let sum = 0;
      let total = 0;
      for (let i = 0; i < cols; i += 1) {
        const m = hmax(i);
        if (m > 0.01) {
          sum += read(h, i) / m;
          total += 1;
        }
      }
      return total ? sum / total : 0;
    };

    const seedFlakes = () => {
      const scale = clamp(H / 900, 0.62, 1.35);
      const count = Math.round(clamp((W * H) / 6400, 46, 300) * live.current.intensity);
      flakes = [];
      for (let i = 0; i < count; i += 1) {
        const pick = hash(i * 3.17 + 1);
        const z = pick < 0.42 ? 0 : pick < 0.82 ? 1 : 2;
        const a = hash(i * 5.3 + 2);
        const b = hash(i * 7.9 + 3);
        flakes.push({
          x: hash(i * 11.1 + 4) * W,
          y: hash(i * 13.7 + 5) * H,
          z,
          r: (z === 0 ? 0.8 + a * 0.9 : z === 1 ? 1.5 + a * 1.4 : 4 + a * 4.6) * scale,
          vy: (z === 0 ? 17 + b * 13 : z === 1 ? 40 + b * 30 : 92 + b * 56) * scale,
          sway: (z === 2 ? 16 : 9) + a * 12,
          phase: b * TAU,
          rate: 0.45 + a * 0.8,
          alpha: z === 0 ? 0.26 + b * 0.3 : z === 1 ? 0.64 + b * 0.34 : 0.1 + b * 0.16,
        });
      }
    };

    const buildDrift = (bottom: Float32Array) => {
      drift = null;
      if (!live.current.ground || groundLayer) return;
      let a = -1;
      let b = -1;
      const rows = Math.round(lh);
      for (let i = 0; i < cols; i += 1) {
        if (read(bottom, i) >= rows - Math.max(3, rows * 0.03)) {
          if (a < 0) a = i;
          b = i;
        }
      }
      if (a < 0) {
        a = 0;
        b = cols - 1;
      }
      const reach = lw * 0.3;
      driftW = b - a + reach * 2;
      driftH = lh * 0.26;
      driftX = lx + a - reach;
      const foot = lh * 0.1;
      driftY = ly + lh - foot;
      const sprite = document.createElement("canvas");
      sprite.width = Math.max(2, Math.round(driftW * dpr));
      sprite.height = Math.max(2, Math.round(driftH * dpr));
      const g = sprite.getContext("2d");
      if (!g) return;
      g.scale(dpr, dpr);
      const rise = (t: number) => lh * 0.062 * Math.sin(Math.PI * t) ** 0.85 * (0.72 + 0.16 * Math.sin(t * 8.3 + 0.7) + 0.12 * Math.sin(t * 19.1 + 2.4));
      const trace = () => {
        g.beginPath();
        g.moveTo(0, foot + lh * 0.02);
        for (let k = 0; k <= 80; k += 1) {
          const t = k / 80;
          g.lineTo(driftW * t, foot + lh * 0.014 - rise(t));
        }
        g.lineTo(driftW, foot + lh * 0.02);
      };
      trace();
      g.lineTo(driftW, driftH);
      g.lineTo(0, driftH);
      g.closePath();
      const body = g.createLinearGradient(0, foot - lh * 0.06, 0, driftH);
      body.addColorStop(0, live.current.groundLight);
      body.addColorStop(0.42, live.current.groundShade);
      body.addColorStop(1, live.current.groundShade);
      g.fillStyle = body;
      g.fill();
      trace();
      g.strokeStyle = "rgb(255 255 255 / .2)";
      g.lineWidth = Math.max(1, 1.2 * u);
      g.shadowColor = "rgb(255 255 255 / .35)";
      g.shadowBlur = 4 * u;
      g.stroke();
      g.shadowBlur = 0;
      g.globalCompositeOperation = "destination-in";
      const down = g.createLinearGradient(0, foot - lh * 0.06, 0, driftH);
      down.addColorStop(0, "rgb(0 0 0 / .96)");
      down.addColorStop(0.3, "rgb(0 0 0 / .82)");
      down.addColorStop(0.62, "rgb(0 0 0 / .36)");
      down.addColorStop(1, "rgb(0 0 0 / 0)");
      g.fillStyle = down;
      g.fillRect(0, 0, driftW, driftH);
      const across = g.createLinearGradient(0, 0, driftW, 0);
      across.addColorStop(0, "rgb(0 0 0 / 0)");
      across.addColorStop(0.22, "rgb(0 0 0 / 1)");
      across.addColorStop(0.78, "rgb(0 0 0 / 1)");
      across.addColorStop(1, "rgb(0 0 0 / 0)");
      g.fillStyle = across;
      g.fillRect(0, 0, driftW, driftH);
      drift = sprite;
    };

    const layout = () => {
      const rect = root.getBoundingClientRect();
      W = Math.max(1, rect.width);
      H = Math.max(1, rect.height);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      seedFlakes();
      if (!ready) return;
      const options = live.current;
      const kept = cols ? fraction() : options.initial;
      const ratio = image.naturalWidth / Math.max(1, image.naturalHeight);
      lh = Math.max(24, Math.min(H * options.logoSize, (W * 0.62) / ratio));
      lw = lh * ratio;
      lx = Math.round(W * options.logoX - lw / 2);
      ly = Math.round(H * options.logoBase - lh);
      u = lh / 320;
      cols = Math.max(8, Math.round(lw));
      const rows = Math.max(8, Math.round(lh));
      const edges = scanEdges(image, cols, rows);
      top = edges ? edges.top : new Float32Array(cols).fill(0);
      cap = new Float32Array(cols);
      link = new Uint8Array(cols);
      free = new Uint8Array(cols);
      grain = new Float32Array(cols);
      h = new Float32Array(cols);
      hs = new Float32Array(cols);
      const cliff = Math.max(4, 5 * u);
      for (let i = 0; i < cols; i += 1) {
        const here = read(top, i);
        const next = i + 1 < cols ? read(top, i + 1) : -1;
        link[i] = here >= 0 && next >= 0 && Math.abs(next - here) <= cliff ? 1 : 0;
        const s = i / u;
        grain[i] = Math.sin(s * 0.052 + 1.3) * 0.62 + Math.sin(s * 0.131 + 4.1) * 0.3 + Math.sin(s * 0.29 + 0.6) * 0.14;
      }
      const reach = Math.max(8, Math.round(27 * u));
      for (let i = 0; i < cols; i += 1) {
        const here = read(top, i);
        if (here < 0) continue;
        let left = i;
        let right = i;
        while (left > 0 && i - left < 4 && link[left - 1]) left -= 1;
        while (right < cols - 1 && right - i < 4 && link[right]) right += 1;
        const slope = right > left ? Math.abs(read(top, right) - read(top, left)) / (right - left) : 0;
        let room = clamp(1 - (slope / 1.25) ** 2, 0, 1);
        let edge = reach;
        for (let k = 1; k <= reach; k += 1) {
          const l = i - k;
          const r = i + k;
          const leftDrop = l < 0 || read(top, l) < 0 || read(top, l) - here > cliff;
          const rightDrop = r >= cols || read(top, r) < 0 || read(top, r) - here > cliff;
          if (leftDrop || rightDrop) {
            edge = k - 1;
            break;
          }
        }
        room *= 0.26 + 0.74 * Math.sin((clamp(edge / reach, 0, 1) * Math.PI) / 2) ** 0.8;
        const s = i / u;
        room *= 0.88 + 0.12 * Math.sin(s * 0.043 + 2.2) * Math.sin(s * 0.017 + 0.4);
        cap[i] = room;
        const l = i - 1;
        const r = i + 1;
        const openLeft = l < 0 || read(top, l) < 0 || read(top, l) - here > cliff;
        const openRight = r >= cols || read(top, r) < 0 || read(top, r) - here > cliff;
        free[i] = (openLeft ? 1 : 0) | (openRight ? 2 : 0);
      }
      fillTo(kept);
      buildDrift(edges ? edges.bottom : new Float32Array(cols).fill(rows));
      const hit = hitRef.current;
      if (hit) {
        hit.style.left = `${lx}px`;
        hit.style.top = `${ly}px`;
        hit.style.width = `${lw}px`;
        hit.style.height = `${lh}px`;
      }
    };

    const baseY = (i: number) => ly + read(top, i) + lh * live.current.depth;

    const cover = (height: number) => clamp(height / (1.6 * u), 0, 1) * lh * live.current.depth;

    const surfaceY = (i: number) => baseY(i) - cover(read(h, i)) - read(h, i);

    const puff = (x: number, y: number, vx: number, vy: number, size: number, life: number, kind: number) => {
      if (dust.length > 1100) return;
      const alpha = kind === 2 ? 0.07 + Math.random() * 0.09 : kind === 1 ? 0.5 + Math.random() * 0.3 : 0.35 + Math.random() * 0.6;
      dust.push({ x, y, vx, vy, r: size, life, age: 0, alpha, kind, weight: kind === 2 ? 0.2 : kind === 1 ? 1 : 0.32 + Math.random() * 0.6 });
    };

    const shake = () => {
      if (!ready) return;
      shakeAt = time;
      shakeDir = -shakeDir;
      live.current.onShake?.();
      for (let i = 0; i < cols; i += Math.max(6, Math.round(13 * u))) {
        const height = read(h, i);
        if (height > 4 * u) {
          puff(lx + i, surfaceY(i) + height * 0.5, shakeDir * (20 + Math.random() * 80) * u, (-36 + Math.random() * 30) * u, (1.8 + Math.random() * 2) * u, 1.6, 1);
          puff(lx + i, surfaceY(i) + height * 0.4, shakeDir * (8 + Math.random() * 30) * u, (-14 + Math.random() * 16) * u, (10 + Math.random() * 9) * u, 1.5 + Math.random() * 0.7, 2);
        }
      }
    };

    const api: SnowCappedLogoApi = {
      shake,
      clear: () => {
        fillTo(0);
        full = false;
      },
      fill: (amount = 1) => {
        fillTo(amount);
      },
    };
    engine.current = api;
    if (apiRef) apiRef.current = api;

    const shakeOffset = () => {
      const t = time - shakeAt;
      if (shakeAt < 0 || t < 0 || t > 1.1) return 0;
      return shakeDir * 7 * u * Math.exp(-5.2 * t) * Math.sin(23 * t);
    };

    const step = (dt: number) => {
      const options = live.current;
      const growth = options.rate * dt * 1.08;
      for (let i = 0; i < cols; i += 1) {
        const m = hmax(i);
        if (m <= 0.01) {
          h[i] = 0;
          continue;
        }
        const now = read(h, i);
        h[i] = now + growth * m * Math.sqrt(clamp(1 - now / m, 0, 1));
      }
      if (shakeAt >= 0 && time - shakeAt < 0.36) {
        const keep = Math.exp(-13 * dt);
        for (let i = 0; i < cols; i += 1) {
          const now = read(h, i);
          if (now <= 0.05) continue;
          const lost = now * (1 - keep);
          h[i] = now - lost;
          if (Math.random() < lost * 0.62) {
            puff(lx + i + (Math.random() - 0.5) * 5, baseY(i) - Math.random() * (now + cover(now)), shakeDir * (Math.random() * 90 - 16) * u + (Math.random() - 0.5) * 70 * u, (-70 + Math.random() * 90) * u, (0.3 + Math.random() * 0.75) * u, 0.8 + Math.random() * 1.2, 0);
          }
          if (Math.random() < lost * 0.035) {
            puff(lx + i, baseY(i) - Math.random() * now, shakeDir * (Math.random() * 30) * u, (-10 + Math.random() * 20) * u, (9 + Math.random() * 10) * u, 1.2 + Math.random() * 0.8, 2);
          }
        }
      }
      for (let pass = 0; pass < 3; pass += 1) {
        for (let i = 0; i < cols - 1; i += 1) {
          if (!link[i]) continue;
          const d = read(h, i) - read(h, i + 1);
          if (d > 0.6) {
            const move = (d - 0.6) * 0.24;
            h[i] = read(h, i) - move;
            h[i + 1] = read(h, i + 1) + move;
          } else if (d < -0.6) {
            const move = (-d - 0.6) * 0.24;
            h[i] = read(h, i) + move;
            h[i + 1] = read(h, i + 1) - move;
          }
        }
      }
      const offset = shakeOffset();
      for (const flake of flakes) {
        const before = flake.y;
        flake.phase += flake.rate * dt;
        flake.y += flake.vy * dt;
        flake.x += (options.wind * (0.5 + flake.z * 0.45) + Math.sin(flake.phase) * flake.sway * 0.55) * dt;
        if (flake.z === 1 && ready) {
          const i = Math.round(flake.x - lx - offset);
          if (i >= 0 && i < cols && read(top, i) >= 0 && read(cap, i) > 0.08) {
            const surface = surfaceY(i);
            if (before < surface && flake.y >= surface) {
              const span = Math.max(4, Math.round(8 * u));
              for (let k = -span; k <= span; k += 1) {
                const j = i + k;
                if (j < 0 || j >= cols || read(top, j) < 0) continue;
                const m = hmax(j);
                h[j] = Math.min(m * 1.06, read(h, j) + 0.34 * u * Math.exp(-(k * k) / (span * span * 0.5)) * clamp(1.1 - read(h, j) / Math.max(0.01, m), 0, 1));
              }
              flake.y = -12 - Math.random() * 30;
              flake.x = Math.random() * W;
            }
          }
        }
        if (flake.y > H + 14) {
          flake.y = -12 - Math.random() * 20;
          flake.x = Math.random() * W;
        }
        if (flake.x > W + 14) flake.x -= W + 28;
        if (flake.x < -14) flake.x += W + 28;
      }
      const gravity = 600 * u;
      const floor = ly + lh + lh * 0.03;
      for (let i = dust.length - 1; i >= 0; i -= 1) {
        const p = dust[i];
        if (!p) continue;
        p.age += dt;
        p.vy += gravity * dt * p.weight;
        p.vx *= 1 - 1.4 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y > floor) p.life = Math.min(p.life, p.age + 0.1);
        if (p.age > p.life) dust.splice(i, 1);
      }
      const level = fraction();
      if (!full && level > 0.965) {
        full = true;
        options.onFull?.();
      } else if (full && level < 0.5) {
        full = false;
      }
    };

    const crest = (i: number) => baseY(i) - cover(read(h, i)) - read(hs, i);

    const lip = (i: number) => {
      const s = i / u;
      const body = clamp(read(hs, i) / (5 * u), 0, 1);
      return Math.min(read(hs, i) * 0.2, 2.6 * u) + (0.5 + 0.5 * Math.sin(s * 0.061 + 1.1) * Math.sin(s * 0.023 + 2.7)) * 1.6 * u * body;
    };

    const tracePath = (a: number, b: number, ox: number) => {
      const left = ((free[a] ?? 0) & 1) === 1;
      const right = ((free[b] ?? 0) & 2) === 2;
      const overA = left ? Math.min(read(hs, a) * 0.7, 5.5 * u) : 0;
      const overB = right ? Math.min(read(hs, b) * 0.7, 5.5 * u) : 0;
      const xa = ox + a;
      const xb = ox + b + 1;
      ctx.beginPath();
      ctx.moveTo(xa - overA * 0.5, baseY(a) + lip(a));
      ctx.quadraticCurveTo(xa - overA * 1.6, crest(a) + (baseY(a) - crest(a)) * 0.25, xa + 2 * u, crest(a));
      for (let i = a + 1; i <= b; i += 1) ctx.lineTo(ox + i + 0.5, crest(i));
      ctx.quadraticCurveTo(xb + overB * 1.6, crest(b) + (baseY(b) - crest(b)) * 0.25, xb + overB * 0.5, baseY(b) + lip(b));
      for (let i = b; i >= a; i -= 1) ctx.lineTo(ox + i + 0.5, baseY(i) + lip(i));
      ctx.closePath();
    };

    const runs = () => {
      const list: number[][] = [];
      let start = -1;
      for (let i = 0; i < cols; i += 1) {
        const on = read(top, i) >= 0 && read(h, i) > 0.3;
        if (on && start < 0) start = i;
        const cut = !on || i === cols - 1 || !link[i] || read(h, i + 1) <= 0.3;
        if (start >= 0 && cut) {
          const end = on ? i : i - 1;
          if (end - start >= 2) list.push([start, end]);
          start = -1;
        }
      }
      return list;
    };

    const drawFlakes = (z: number) => {
      for (const flake of flakes) {
        if (flake.z !== z) continue;
        ctx.globalAlpha = flake.alpha;
        const size = flake.r * (z === 2 ? 1.6 : 1.3);
        ctx.drawImage(z === 2 ? haze : dot, flake.x - size, flake.y - size, size * 2, size * 2);
      }
      ctx.globalAlpha = 1;
    };

    const draw = () => {
      const options = live.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, W, H);
      if (!ready) {
        drawFlakes(0);
        drawFlakes(1);
        drawFlakes(2);
        return;
      }
      const wide = Math.max(3, Math.round(6 * u));
      for (let i = 0; i < cols; i += 1) {
        let sum = 0;
        let weight = 0;
        for (let k = -wide; k <= wide; k += 1) {
          const j = i + k;
          if (j < 0 || j >= cols || read(top, j) < 0) continue;
          if (Math.abs(read(top, j) - read(top, i)) > 5 * u) continue;
          const w = wide + 1 - Math.abs(k);
          sum += read(h, j) * w;
          weight += w;
        }
        const smooth = weight ? sum / weight : 0;
        hs[i] = Math.max(0, smooth * (1 + read(grain, i) * 0.085) + read(grain, i) * 0.7 * u * clamp(smooth / (6 * u), 0, 1));
      }
      const ox = lx + shakeOffset();
      const list = runs();
      ctx.drawImage(image, ox, ly, lw, lh);
      ctx.globalCompositeOperation = "source-atop";
      for (const run of list) {
        const a = run[0] ?? 0;
        const b = run[1] ?? 0;
        let low = 0;
        let high = Infinity;
        for (let i = a; i <= b; i += 1) {
          low = Math.max(low, baseY(i));
          high = Math.min(high, baseY(i));
        }
        const reach = 11 * u;
        const shade = ctx.createLinearGradient(0, high, 0, low + reach);
        shade.addColorStop(0, "rgb(0 10 84 / .42)");
        shade.addColorStop(clamp((low - high + 2.5 * u) / (low - high + reach), 0, 0.98), "rgb(0 10 84 / .3)");
        shade.addColorStop(1, "rgb(0 10 84 / 0)");
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.moveTo(ox + a, baseY(a) - 2);
        for (let i = a; i <= b; i += 1) ctx.lineTo(ox + i + 0.5, baseY(i) - 2);
        for (let i = b; i >= a; i -= 1) ctx.lineTo(ox + i + 0.5, baseY(i) + reach * clamp(read(hs, i) / (5 * u), 0.2, 1));
        ctx.closePath();
        ctx.fill();
      }
      if (options.glint && !reduce) {
        const t = (time - glintAt) / 1.15;
        if (t >= 0 && t <= 1) {
          const p = -0.35 + 1.7 * (t * t * (3 - 2 * t));
          const cx = ox + lw * p;
          const cy = ly + lh * 0.5;
          const band = lw * 0.2;
          const sweep = ctx.createLinearGradient(cx - band * 0.86, cy - band * 0.5, cx + band * 0.86, cy + band * 0.5);
          sweep.addColorStop(0, "rgb(255 255 255 / 0)");
          sweep.addColorStop(0.5, "rgb(255 255 255 / .28)");
          sweep.addColorStop(1, "rgb(255 255 255 / 0)");
          ctx.fillStyle = sweep;
          ctx.fillRect(ox - 4, ly - 4, lw + 8, lh + 8);
        } else if (t > 1) {
          glintAt = time + 4.4;
        }
      }
      ctx.globalCompositeOperation = "source-over";
      for (const run of list) {
        const a = run[0] ?? 0;
        const b = run[1] ?? 0;
        let high = Infinity;
        let low = 0;
        for (let i = a; i <= b; i += 1) {
          high = Math.min(high, crest(i));
          low = Math.max(low, baseY(i) + lip(i));
        }
        tracePath(a, b, ox);
        const fill = ctx.createLinearGradient(0, high, 0, low);
        fill.addColorStop(0, options.snowLight);
        fill.addColorStop(0.36, options.snowLight);
        fill.addColorStop(1, options.snowShade);
        ctx.fillStyle = fill;
        ctx.shadowColor = "rgb(226 236 255 / .5)";
        ctx.shadowBlur = 2.8 * u;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowColor = "rgb(0 0 0 / 0)";
        ctx.save();
        ctx.clip();
        const count = Math.max(2, Math.round((b - a) / (44 * u)));
        for (let k = 0; k < count; k += 1) {
          const i = clamp(Math.round(a + ((k + 0.3 + hash(a * 1.7 + k * 9.1) * 0.5) / count) * (b - a)), a, b);
          const size = Math.max(4 * u, read(hs, i) * 1.25);
          const bx = ox + i + size * 0.35;
          const by = baseY(i) + lip(i) - size * 0.1;
          const belly = ctx.createRadialGradient(bx, by, 0, bx, by, size);
          belly.addColorStop(0, "rgb(120 150 226 / .34)");
          belly.addColorStop(1, "rgb(120 150 226 / 0)");
          ctx.fillStyle = belly;
          ctx.fillRect(bx - size, by - size, size * 2, size * 2);
        }
        const tint = ctx.createLinearGradient(ox + a, 0, ox + b + 1, 0);
        tint.addColorStop(0, "rgb(255 255 255 / 0)");
        tint.addColorStop(0.7, "rgb(255 214 168 / 0)");
        tint.addColorStop(1, "rgb(255 204 146 / .34)");
        ctx.fillStyle = tint;
        ctx.fillRect(ox + a - 12, high - 12, b - a + 24, low - high + 24);
        ctx.restore();
        if (!reduce) {
          for (let k = 0; k < 3; k += 1) {
            const i = a + Math.floor(hash(a * 3.1 + k * 17.3) * (b - a));
            if (read(hs, i) < 3 * u) continue;
            const glow = Math.max(0, Math.sin(time * (1.4 + k * 0.37) + k * 2.1 + a)) ** 8;
            if (glow < 0.05) continue;
            const sx = ox + i;
            const sy = crest(i) + read(hs, i) * (0.2 + 0.4 * hash(i + k));
            const arm = (2 + 2.8 * glow) * u;
            ctx.globalAlpha = glow * 0.9;
            ctx.strokeStyle = "rgb(255 255 255)";
            ctx.lineWidth = Math.max(0.6, 0.8 * u);
            ctx.beginPath();
            ctx.moveTo(sx - arm, sy);
            ctx.lineTo(sx + arm, sy);
            ctx.moveTo(sx, sy - arm);
            ctx.lineTo(sx, sy + arm);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }
      ctx.globalCompositeOperation = "destination-over";
      if (groundLayer && groundReady) {
        const box = options.groundBox ?? [-0.5, 0.66, 2, 0.64];
        ctx.drawImage(groundLayer, lx + lw * (box[0] ?? 0), ly + lh * (box[1] ?? 0), lw * (box[2] ?? 1), lh * (box[3] ?? 1));
      } else if (options.ground && !groundLayer) {
        const gx = driftX + driftW / 2;
        const gy = ly + lh - lh * 0.01;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.scale(1, 0.17);
        const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, driftW * 0.5);
        shadow.addColorStop(0, "rgb(2 8 36 / .6)");
        shadow.addColorStop(0.6, "rgb(2 8 36 / .22)");
        shadow.addColorStop(1, "rgb(2 8 36 / 0)");
        ctx.fillStyle = shadow;
        ctx.beginPath();
        ctx.arc(0, 0, driftW * 0.5, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      drawFlakes(0);
      ctx.globalCompositeOperation = "source-over";
      if (options.ground && drift) ctx.drawImage(drift, driftX, driftY, driftW, driftH);
      drawFlakes(1);
      for (const p of dust) {
        const fade = clamp(1 - p.age / p.life, 0, 1);
        const rise = clamp(p.age / 0.12, 0, 1);
        ctx.globalAlpha = p.alpha * rise * fade ** (p.kind === 2 ? 1.4 : 0.8);
        const size = p.kind === 2 ? p.r * (1 + (0.7 * p.age) / p.life) : p.r * (p.kind === 1 ? 2.4 : 2.6);
        ctx.drawImage(p.kind === 0 ? dot : haze, p.x - size, p.y - size, size * 2, size * 2);
      }
      ctx.globalAlpha = 1;
      drawFlakes(2);
    };

    const tick = (now: number) => {
      frame = 0;
      if (disposed) return;
      const dt = clamp((now - last) / 1000, 0, 0.05) * live.current.speed;
      last = now;
      time += dt;
      step(dt);
      draw();
      if (visible) frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (reduce) {
        if (ready && fraction() < 0.05) fillTo(Math.max(live.current.initial, 0.7));
        draw();
        return;
      }
      if (!frame && visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (!live.current.interactive || !ready || reduce) return;
      const rect = root.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const now = performance.now();
      const dt = Math.max(8, now - pointerT) / 1000;
      const vx = (x - pointerX) / dt;
      const vy = (y - pointerY) / dt;
      pointerX = x;
      pointerY = y;
      pointerT = now;
      const moved = Math.hypot(vx, vy);
      if (moved < 12) return;
      const radius = 18 * u;
      const center = Math.round(x - lx);
      for (let i = Math.max(0, Math.floor(center - radius)); i <= Math.min(cols - 1, Math.ceil(center + radius)); i += 1) {
        const height = read(h, i);
        if (read(top, i) < 0 || height < 0.3) continue;
        if (y < surfaceY(i) - 16 * u || y > baseY(i) + 10 * u) continue;
        const w = 1 - Math.abs(i - center) / radius;
        const take = Math.min(height, w * w * (1.6 + moved * 0.012) * u);
        h[i] = height - take;
        if (Math.random() < take * 0.6) {
          puff(lx + i, surfaceY(i) + Math.random() * 4 * u, clamp(vx * 0.2, -240, 240) + (Math.random() - 0.5) * 60 * u, clamp(vy * 0.1, -110, 110) - Math.random() * 50 * u, (0.3 + Math.random() * 0.75) * u, 0.7 + Math.random() * 0.9, 0);
        }
        if (Math.random() < take * 0.03) {
          puff(lx + i, surfaceY(i), clamp(vx * 0.08, -80, 80), -Math.random() * 14 * u, (7 + Math.random() * 7) * u, 0.9 + Math.random() * 0.6, 2);
        }
      }
    };

    relayout.current = () => {
      layout();
      start();
    };
    const resize = new ResizeObserver(() => {
      layout();
      start();
    });
    resize.observe(root);
    const watch = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
    });
    watch.observe(root);
    const onVisibility = () => {
      visible = document.visibilityState !== "hidden";
      if (visible) start();
    };
    document.addEventListener("visibilitychange", onVisibility);
    root.addEventListener("pointermove", onMove);
    image.onload = () => {
      ready = true;
      layout();
      start();
    };
    image.onerror = () => {
      if (image.crossOrigin !== null) {
        image.removeAttribute("crossorigin");
        image.src = src;
      }
    };
    if (groundLayer) {
      groundLayer.onload = () => {
        groundReady = true;
        start();
      };
      groundLayer.src = groundSrc ?? "";
    }
    image.crossOrigin = "anonymous";
    image.src = src;
    layout();
    start();

    return () => {
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      resize.disconnect();
      watch.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      root.removeEventListener("pointermove", onMove);
      image.onload = null;
      image.onerror = null;
      if (groundLayer) groundLayer.onload = null;
      relayout.current = null;
      engine.current = null;
      if (apiRef && apiRef.current === api) apiRef.current = null;
    };
  }, [src, groundSrc, apiRef]);

  const setRoot = (node: HTMLDivElement | null) => {
    rootRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  return (
    <div ref={setRoot} className={["scl-root", className].filter(Boolean).join(" ")} {...rest}>
      <style>{STYLE}</style>
      <canvas ref={canvasRef} className="scl-canvas" role="img" aria-label={alt} />
      {interactive ? <button ref={hitRef} type="button" className="scl-hit" aria-label={shakeLabel} onClick={() => engine.current?.shake()} /> : null}
    </div>
  );
}

export default SnowCappedLogo;
