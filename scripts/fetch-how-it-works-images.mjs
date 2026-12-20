// Downloads the "How it works" placeholder photos from Unsplash and saves them, cropped to
// the video slot's 9:16, in public/how-it-works/. Run: node scripts/fetch-how-it-works-images.mjs
//
// They stand in for the screen recordings until those are made (README.md there). Each
// photo's page is checked here for "Free to use under the Unsplash License" (never
// Unsplash+); ids, photographers and pages are in public/how-it-works/CREDITS.md. Change
// both together.
//
// As scripts/fetch-use-case-images.mjs: Unsplash answers scripts with a browser check, so
// this opens each page in a real Chrome window (Playwright), reads the photo's address and
// photographer from the page, and fetches it at 2000 px. sharp (bundled with Next) crops each
// to a 9:16 cover, 720 × 1280 (twice the slot's largest width), JPEG, at most 140 KB.
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const PHOTOS = [
  { file: "santa.jpg", id: "RbXL80stdnI" },
  { file: "ajo.jpg", id: "mtxAknmiGBg" },
  { file: "gifts.jpg", id: "GIImjW5MzAA" },
  // a wide photo: the 9:16 crop is centred (focusX, from the left) between the phone she
  // holds up and her face, so both stay in
  { file: "giveaway.jpg", id: "_ooDzeJjIEg", focusX: 0.405 },
];
const OUT = new URL("../public/how-it-works/", import.meta.url);
const W = 720, H = 1280, MAX_BYTES = 140 * 1024;

await mkdir(OUT, { recursive: true });
// Chrome's new headless mode with an ordinary user agent passes the check without a window.
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--headless=new"] });
const ctx = await browser.newContext({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" });
const page = await ctx.newPage();

try {
  for (const { file, id, focusX } of PHOTOS) {
    await page.goto(`https://unsplash.com/photos/${id}`, { waitUntil: "commit" }).catch(() => {});
    await page.waitForLoadState("domcontentloaded").catch(() => {});
    await page.waitForTimeout(4000); // the licence line renders after load
    const og = await page.locator('meta[property="og:image"]').first().getAttribute("content", { timeout: 30000 });
    if (!og?.startsWith("https://images.unsplash.com/photo-")) throw new Error(`${id}: no photo address on the page (Unsplash+ photos are on plus.unsplash.com)`);
    const text = await page.locator("body").innerText();
    if (!/Free to use under the\s+Unsplash License/i.test(text)) throw new Error(`${id}: not marked "Free to use under the Unsplash License"`);
    const title = (await page.title()).replace(/\s*-\s*Free Photo on Unsplash.*$/, "");
    const by = await page.evaluate(() => { const a = [...document.querySelectorAll('a[href^="/@"]')].find((x) => x.textContent?.trim()); return a?.textContent?.trim() ?? ""; });
    const src = new URL(og);
    src.search = "";
    for (const [k, v] of [["w", "2000"], ["q", "90"], ["fm", "jpg"], ["fit", "max"]]) src.searchParams.set(k, v);
    const get = () => ctx.request.get(src.href, { timeout: 120_000 });
    const res = await get().catch(get);
    const type = res.headers()["content-type"] ?? "";
    if (!res.ok() || !type.startsWith("image/")) throw new Error(`${id}: got ${res.status()} ${type}`);
    let source = await res.body();
    if (focusX !== undefined) {
      // full height, 9:16 wide, centred on focusX
      const { width = 0, height = 0 } = await sharp(source).rotate().metadata();
      const cw = Math.min(width, Math.round((height * W) / H));
      const left = Math.max(0, Math.min(width - cw, Math.round(width * focusX - cw / 2)));
      source = await sharp(source).rotate().extract({ left, top: 0, width: cw, height }).toBuffer();
    }
    let out, q;
    for (q of [74, 70, 66, 62, 58, 54]) {
      out = await sharp(source).rotate().resize(W, H, { fit: "cover", position: "attention" }).jpeg({ quality: q, mozjpeg: true }).toBuffer();
      if (out.length <= MAX_BYTES) break;
    }
    if (out.length > MAX_BYTES) throw new Error(`${file}: still ${(out.length / 1024).toFixed(0)} KB`);
    await writeFile(new URL(file, OUT), out);
    console.log(`${file}  ${id}  ${(out.length / 1024).toFixed(0)} KB  q${q}  | ${by} | ${title} | ${page.url()}`);
  }
} finally {
  await browser.close();
}
