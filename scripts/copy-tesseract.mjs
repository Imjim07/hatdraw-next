// Copies the in-browser text reader (Tesseract.js: its worker, its WebAssembly core and the
// English language data) from node_modules into public/tesseract, so "Add from screenshots"
// loads them from this site, not a CDN. Runs before `npm run dev` and `npm run build`.
// The folder is generated (in .gitignore). Only the LSTM cores are copied: the reader runs in
// LSTM-only mode, and the matching language data is the small "best_int" one.
import { copyFile, mkdir, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const root = (pkg) => dirname(require.resolve(`${pkg}/package.json`));
const out = join(process.cwd(), "public", "tesseract");
const files = [
  [join(root("tesseract.js"), "dist", "worker.min.js"), "worker.min.js"],
  ...["tesseract-core-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"]
    .map((f) => [join(root("tesseract.js-core"), f), f]),
  [join(root("@tesseract.js-data/eng"), "4.0.0_best_int", "eng.traineddata.gz"), "eng.traineddata.gz"],
];

await mkdir(out, { recursive: true });
for (const [from, to] of files) {
  const dest = join(out, to);
  const [a, b] = await Promise.all([stat(from), stat(dest).catch(() => null)]);
  if (b && b.size === a.size && b.mtimeMs >= a.mtimeMs) continue;
  await copyFile(from, dest);
}
