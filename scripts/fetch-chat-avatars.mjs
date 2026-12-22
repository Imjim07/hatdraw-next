// Downloads the profile photos for the hero's group chat (components/home/HeroChat.tsx) from
// Unsplash and saves each as a small square WebP in public/brand/avatars/. Run:
// node scripts/fetch-chat-avatars.mjs
//
// As scripts/fetch-hero-image.mjs: Unsplash answers scripts with a browser check, so this opens each
// photo's page in Chrome (Playwright), checks it says "Free to use under the Unsplash License"
// (never Unsplash+), reads the photo's address and photographer, fetches it cropped to the face,
// and sharp makes a 160 × 160 WebP (the avatars are at most 38 px, so this covers 3x screens with
// room). The ids, photographers and pages are in public/brand/CREDITS.md: change both together.
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

// file name (the chat member, lower case) → Unsplash photo id
const PHOTOS = {
  tolu: "i2hoD-C2RUA",
  chidi: "10fvuGtnoEM",
  you: "9kQBQqY_xrk",
  amaka: "SvOD2p3n_bk",
};
const SIZE = 160;
const DIR = new URL("../public/brand/avatars/", import.meta.url);

await mkdir(DIR, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--headless=new"] });
const ctx = await browser.newContext({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36" });
const page = await ctx.newPage();
try {
  for (const [name, id] of Object.entries(PHOTOS)) {
    await page.goto(`https://unsplash.com/photos/${id}`, { waitUntil: "commit" }).catch(() => {});
    await page.waitForLoadState("domcontentloaded").catch(() => {});
    await page.waitForTimeout(4000); // the licence line renders after load
    const og = await page.locator('meta[property="og:image"]').first().getAttribute("content", { timeout: 30000 });
    if (!og?.startsWith("https://images.unsplash.com/photo-")) throw new Error(`${id}: no photo address on the page (Unsplash+ photos are on plus.unsplash.com)`);
    const text = await page.locator("body").innerText();
    if (!/Free to use under the\s+Unsplash License/i.test(text)) throw new Error(`${id}: not marked "Free to use under the Unsplash License"`);
    const by = await page.evaluate(() => { const a = [...document.querySelectorAll('a[href^="/@"]')].find((x) => x.textContent?.trim()); return a?.textContent?.trim() ?? ""; });
    const src = new URL(og);
    src.search = "";
    for (const [k, v] of [["w", "640"], ["h", "640"], ["fit", "crop"], ["crop", "faces"], ["q", "90"], ["fm", "jpg"]]) src.searchParams.set(k, v);
    const res = await ctx.request.get(src.href, { timeout: 120_000 });
    const type = res.headers()["content-type"] ?? "";
    if (!res.ok() || !type.startsWith("image/")) throw new Error(`${id}: got ${res.status()} ${type}`);
    const out = await sharp(await res.body()).rotate().resize(SIZE, SIZE, { fit: "cover", position: "attention" }).webp({ quality: 72 }).toBuffer();
    await writeFile(new URL(`${name}.webp`, DIR), out);
    console.log(`${name}.webp  ${id}  ${(out.length / 1024).toFixed(1)} KB  | ${by} | ${page.url()}`);
  }
} finally {
  await browser.close();
}
