// Makes see-through copies of the two wordmark images, for the navbar's logo (components/Logo.tsx),
// which now sits on a transparent navbar over any background. Run: node scripts/make-clear-wordmarks.mjs
//
// The originals are two colours, ink letters on cream (-light) and cream letters on ink (-dark),
// with soft edges between them. Each pixel's brightness says how much of it is letter: that becomes
// the alpha, and the colour is the letter colour, so the edges stay smooth. The cream hatching
// inside the -light letters (and the ink hatching in -dark) becomes see-through too.
import sharp from "sharp";

const INK = [20, 26, 51], CREAM = [244, 241, 234];
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
for (const [name, letter, ground] of [["light", INK, CREAM], ["dark", CREAM, INK]]) {
  const src = `public/kadara-wordmark-${name}.png`;
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  const [lg, ll] = [lum(ground), lum(letter)];
  for (let p = 0, q = 0; p < data.length; p += 3, q += 4) {
    const a = Math.min(1, Math.max(0, (lum([data[p], data[p + 1], data[p + 2]]) - lg) / (ll - lg)));
    out.set([...letter, Math.round(a * 255)], q);
  }
  await sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } }).png({ compressionLevel: 9 })
    .toFile(`public/kadara-wordmark-${name}-clear.png`);
  console.log(`public/kadara-wordmark-${name}-clear.png`);
}
