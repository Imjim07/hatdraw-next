// Draws the hero chat card's placeholder (public/brand/kadara-hero-placeholder-1200x1600.webp):
// indigo at the top fading to persimmon at the bottom, mixed in OKLab so the middle stays a clean
// plum rather than brown, with a soft palm-gold glow and a fine grain. It stands in until the real
// photo arrives: swap HERO_IMAGE.src in lib/copy/landing.ts. Run: node scripts/make-hero-placeholder.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const W = 1200, H = 1600;
const OUT = "public/brand/kadara-hero-placeholder-1200x1600.webp";
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toLab = ([r, g, b]) => {
  [r, g, b] = [r, g, b].map(lin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
const toRgb = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((c) => gam(Math.min(1, Math.max(0, c))));
};
const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
const INDIGO = toLab(hex("#1B2A5C")), PERSIMMON = toLab(hex("#E8553A")), GOLD = toLab(hex("#F2B33D"));

// A small fixed-seed random, so the file comes out the same every run.
let seed = 20261222;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

const px = Buffer.alloc(W * H * 3);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H;
    // mostly top-to-bottom, leaning a little to the right
    const t = Math.min(1, Math.max(0, (v * 0.86 + u * 0.14 - 0.12) / 0.86));
    let c = mix(INDIGO, PERSIMMON, t * t * (3 - 2 * t));
    // palm-gold glow low on the right
    const g = Math.exp(-(((u - 0.82) / 0.42) ** 2 + ((v - 0.78) / 0.3) ** 2));
    c = mix(c, GOLD, 0.22 * g);
    // a gentle vignette
    const d = Math.hypot(u - 0.5, v - 0.5);
    c = [c[0] * (1 - 0.18 * Math.max(0, d - 0.3)), c[1], c[2]];
    const [r, gg, b] = toRgb(c);
    const n = (rand() + rand() + rand() - 1.5) * 0.028; // fine grain
    const o = (y * W + x) * 3;
    px[o] = Math.round(Math.min(1, Math.max(0, r + n)) * 255);
    px[o + 1] = Math.round(Math.min(1, Math.max(0, gg + n)) * 255);
    px[o + 2] = Math.round(Math.min(1, Math.max(0, b + n)) * 255);
  }
}
mkdirSync("public/brand", { recursive: true });
await sharp(px, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 80, effort: 6 }).toFile(OUT);
console.log("wrote", OUT);
