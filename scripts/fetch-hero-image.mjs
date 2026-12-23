// Downloads the photo behind the hero's group chat from Unsplash and saves it, cropped to the
// card's 3:4, as public/brand/hero-wallpaper.jpg. Run: node scripts/fetch-hero-image.mjs
//
// A wallpaper with no people in it, quiet enough for the bubbles to read on: blue ink cross-hatching
// on paper. The
// photo's page is checked for "Free to use under the Unsplash License" (never Unsplash+); the id,
// photographer and page are in public/brand/CREDITS.md. Change both together.
//
// As scripts/fetch-how-it-works-images.mjs: Unsplash answers scripts with a browser check, so this
// opens the page in Chrome (Playwright), reads the photo's address and photographer, fetches it at
// 2000 px, and sharp crops it to 900 × 1200 (the card is at most 420 px wide, so this covers 2x
// screens), JPEG, at most 220 KB (fine hatching compresses poorly, hence not larger).
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const ID = "JQcMFXSj6XY";
const OUT = new URL("../public/brand/hero-wallpaper.jpg", import.meta.url);
const W = 900, H = 1200, MAX_BYTES = 220 * 1024;

await mkdir(new URL(".", OUT), { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--headless=new"] });
const ctx = await browser.newContext({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" });
const page = await ctx.newPage();
try {
  await page.goto(`https://unsplash.com/photos/${ID}`, { waitUntil: "commit" }).catch(() => {});
  await page.waitForLoadState("domcontentloaded").catch(() => {});
  await page.waitForTimeout(4000); // the licence line renders after load
  const og = await page.locator('meta[property="og:image"]').first().getAttribute("content", { timeout: 30000 });
  if (!og?.startsWith("https://images.unsplash.com/photo-")) throw new Error(`${ID}: no photo address on the page (Unsplash+ photos are on plus.unsplash.com)`);
  const text = await page.locator("body").innerText();
  if (!/Free to use under the\s+Unsplash License/i.test(text)) throw new Error(`${ID}: not marked "Free to use under the Unsplash License"`);
  const title = (await page.title()).replace(/\s*-\s*Free Photo on Unsplash.*$/, "");
  const by = await page.evaluate(() => { const a = [...document.querySelectorAll('a[href^="/@"]')].find((x) => x.textContent?.trim()); return a?.textContent?.trim() ?? ""; });
  const src = new URL(og);
  src.search = "";
  for (const [k, v] of [["w", "2000"], ["q", "90"], ["fm", "jpg"], ["fit", "max"]]) src.searchParams.set(k, v);
  const get = () => ctx.request.get(src.href, { timeout: 120_000 });
  const res = await get().catch(get);
  const type = res.headers()["content-type"] ?? "";
  if (!res.ok() || !type.startsWith("image/")) throw new Error(`${ID}: got ${res.status()} ${type}`);
  const source = await res.body();
  let out, q;
  for (q of [76, 72, 68, 64, 60, 56]) {
    out = await sharp(source).rotate().resize(W, H, { fit: "cover", position: "attention" }).jpeg({ quality: q, mozjpeg: true }).toBuffer();
    if (out.length <= MAX_BYTES) break;
  }
  if (out.length > MAX_BYTES) throw new Error(`still ${(out.length / 1024).toFixed(0)} KB`);
  await writeFile(OUT, out);
  console.log(`hero-wallpaper.jpg  ${ID}  ${(out.length / 1024).toFixed(0)} KB  q${q}  | ${by} | ${title} | ${page.url()}`);
} finally {
  await browser.close();
}
