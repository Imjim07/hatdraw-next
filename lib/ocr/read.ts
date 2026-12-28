// BROWSER ONLY. Reads the text in screenshots, on this device: the images are never uploaded.
// Tesseract.js runs in a Web Worker (the page stays usable). Its files come from this site
// (/tesseract/, copied there by scripts/copy-tesseract.mjs), not a CDN; the language data is
// kept in the browser's IndexedDB after the first time. This module is only imported by the
// screenshot import panel, which is itself loaded only when someone opens it.
import type { OcrPage } from "./extract";

/** Phone screenshots are 1080–1290 px wide; anything far bigger only slows the reader down. */
const MAX_W = 2000;
/** Small images (a cropped screenshot) read better a little bigger. */
const MIN_W = 900;

export class UnsupportedImage extends Error {}

/** Decodes a file. iPhone photos (HEIC) only decode in Safari: elsewhere this throws UnsupportedImage. */
async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try { return await createImageBitmap(file); } catch {}
  // Safari decodes HEIC through <img>, not always through createImageBitmap.
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch { throw new UnsupportedImage(file.name); } finally { URL.revokeObjectURL(url); }
}

/**
 * Scaled to 900–2000 px wide, greyscale, contrast stretched; dark-mode screenshots (light text
 * on dark) are inverted, since the reader does best with dark text on a light background.
 */
export async function prepare(file: File): Promise<HTMLCanvasElement> {
  const img = await decode(file);
  const w0 = img.width, h0 = img.height;
  if (!w0 || !h0) throw new UnsupportedImage(file.name);
  const scale = w0 > MAX_W ? MAX_W / w0 : w0 < MIN_W ? Math.min(2, MIN_W / w0) : 1;
  const w = Math.round(w0 * scale), h = Math.round(h0 * scale);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  if ("close" in img) img.close();
  const data = ctx.getImageData(0, 0, w, h), px = data.data;
  // Greyscale, and find the 2nd and 98th percentile of brightness for the stretch.
  const hist = new Uint32Array(256);
  let sum = 0;
  for (let i = 0; i < px.length; i += 4) {
    const y = (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8;
    px[i] = y; hist[y]++; sum += y;
  }
  const n = px.length / 4, mean = sum / n;
  let lo = 0, hi = 255, acc = 0;
  for (; lo < 255 && (acc += hist[lo]) < n * 0.02; lo++);
  acc = 0;
  for (; hi > 0 && (acc += hist[hi]) < n * 0.02; hi--);
  // A mostly white page with little text puts the 2nd percentile near white: stretching from
  // there would turn the letters' soft edges black. Keep the stretch within sensible bounds.
  lo = Math.min(lo, 96); hi = Math.max(hi, 160);
  const span = Math.max(1, hi - lo), dark = mean < 110;
  for (let i = 0; i < px.length; i += 4) {
    let y = Math.min(255, Math.max(0, ((px[i] - lo) * 255) / span));
    if (dark) y = 255 - y;
    px[i] = px[i + 1] = px[i + 2] = y;
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

type Line = { text: string; confidence: number; words?: { text: string; confidence: number }[] };
type Block = { paragraphs?: { lines?: Line[] }[] };
type Worker = {
  recognize(image: HTMLCanvasElement, opts?: object, output?: object): Promise<{ data: { blocks: Block[] | null; text: string } }>;
  terminate(): Promise<unknown>;
};

export type Reader = { read(file: File): Promise<OcrPage>; close(): Promise<void> };

/** Starts the reader: fetches the worker, the core and the English data (first time only, then cached). */
export async function startReader(onProgress?: (p: number) => void): Promise<Reader> {
  const { createWorker, OEM } = await import("tesseract.js");
  const base = `${window.location.origin}/tesseract`;
  const worker = (await createWorker("eng", OEM.LSTM_ONLY, {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    langPath: base,
    logger: (m: { status: string; progress: number }) => { if (/load/i.test(m.status)) onProgress?.(m.progress); },
  })) as unknown as Worker & { setParameters(p: object): Promise<unknown> };
  // Keep the spaces between words as they are (a username's line vs a comment's).
  await worker.setParameters({ preserve_interword_spaces: "1" });
  return {
    async read(file) {
      const canvas = await prepare(file);
      const { data } = await worker.recognize(canvas, {}, { blocks: true, text: true });
      const lines: Line[] = [];
      for (const b of data.blocks ?? []) for (const p of b.paragraphs ?? []) for (const l of p.lines ?? []) {
        const text = l.text.replace(/\s+$/, "");
        if (text.trim()) lines.push({ text, confidence: l.confidence, words: l.words?.map((w) => ({ text: w.text, confidence: w.confidence })) });
      }
      canvas.width = canvas.height = 0; // let the memory go
      return { lines };
    },
    async close() { await worker.terminate(); },
  };
}
