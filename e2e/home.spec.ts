import { expect, test, type Page } from "@playwright/test";

// The landing hero: the words and draw buttons on the left, the made-up WhatsApp group chat over a
// photo card on the right (stacked on phones), the story playing once, and the content still
// sliding up over the hero as before. Runs on all four projects (desktop, phone, and both with
// reduced motion); see playwright.config.ts.

const reduced = () => test.info().project.name.endsWith("reduced");
const phone = () => test.info().project.name.startsWith("phone");
const box = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;

test("landing hero: the words and buttons on the left, the group chat beside them (centred above it on phones)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Fate decides.");

  // One button, Start a draw, which opens the Start a draw page (/offers).
  const copy = page.locator(".hero-copy");
  await expect(copy.getByRole("link")).toHaveCount(1);
  const start = copy.getByRole("link", { name: "Start a draw" });
  await expect(start).toHaveAttribute("href", "/offers");
  expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  // A picture of a conversation: the caption is read, the bubbles aren't, and nothing in it can be focused.
  const chat = page.getByRole("figure", { name: /^Example group chat: .+ link( [^.]+)?\.$/ });
  await expect(chat).toBeVisible();
  await expect(chat.locator(".hchat-thread")).toHaveAttribute("aria-hidden", "true");
  await expect(chat.locator("a, button, input, [tabindex]")).toHaveCount(0);

  const c = await box(page, ".hero-copy"), f = await box(page, ".hchat");
  if (phone()) expect(f.y).toBeGreaterThanOrEqual(c.y + c.height);
  else expect(f.x).toBeGreaterThanOrEqual(c.x + c.width);

  // The avatars sit off the card's edges (the group's on the left, yours on the right; on phones the
  // card is full width and everything sits inside it), and nothing in the chat leaves the screen.
  await chat.scrollIntoViewIfNeeded();
  const card = await box(page, ".hchat-card");
  const vw = page.viewportSize()!.width;
  for (const sel of [".is-in .hchat-bubble", ".is-out .hchat-bubble", ".is-in .hchat-av", ".is-out .hchat-av"]) {
    const b = await box(page, sel);
    expect(b.x, sel).toBeGreaterThanOrEqual(0);
    expect(b.x + b.width, sel).toBeLessThanOrEqual(vw);
    if (!phone()) {
      if (sel.startsWith(".is-in")) expect(b.x, sel).toBeLessThan(card.x);
      else expect(b.x + b.width, sel).toBeGreaterThan(card.x + card.width);
    } else {
      expect(b.x, sel).toBeGreaterThanOrEqual(card.x);
      expect(b.x + b.width, sel).toBeLessThanOrEqual(card.x + card.width);
    }
  }
  // Phones: the words and the one button are centred.
  if (phone()) {
    const s = await box(page, ".hero-cta .btn-primary");
    expect(Math.abs(s.x + s.width / 2 - vw / 2)).toBeLessThan(3);
  }
});

test("landing hero: no sideways scroll from 320px phones to wide desktops", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop", "viewport sizes are set here");
  for (const [w, h] of [[320, 640], [360, 740], [390, 844], [430, 932], [640, 900], [768, 1024], [1024, 768], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/");
    await page.waitForTimeout(300);
    const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(sw, `${w}px`).toBeLessThanOrEqual(cw);
  }
});

test("landing hero: the chat plays on a loop with time to read; with reduced motion it's all there at once", async ({ page }) => {
  await page.goto("/");
  const bubbles = page.locator(".hchat-bubble");
  await expect(bubbles).toHaveCount(5);

  if (reduced()) {
    for (let i = 0; i < 5; i++) await expect(bubbles.nth(i)).toHaveCSS("opacity", "1", { timeout: 1000 });
    await page.waitForTimeout(6500);
    await expect(page.locator(".hchat-typing")).toHaveCount(0);
    return;
  }

  expect(Number(await bubbles.last().evaluate((b) => getComputedStyle(b).opacity))).toBeLessThan(0.5);
  await expect(page.locator(".hchat-typing")).toHaveCount(1, { timeout: 8000 }); // "typing…" before a message
  for (let i = 0; i < 5; i++) await expect(bubbles.nth(i)).toHaveCSS("opacity", "1", { timeout: 10_000 });
  await expect(page.locator(".hchat-typing")).toHaveCount(0);

  // The finished chat stays up for a few seconds to be read...
  await page.waitForTimeout(3000);
  for (let i = 0; i < 5; i++) await expect(bubbles.nth(i)).toHaveCSS("opacity", "1");
  // ...then clears and plays again from the top.
  await expect.poll(() => bubbles.last().evaluate((b) => getComputedStyle(b).opacity), { timeout: 6000 }).toBe("0");
  await expect(page.locator(".hchat-typing")).toHaveCount(1, { timeout: 4000 });
  await expect(bubbles.first()).toHaveCSS("opacity", "1", { timeout: 4000 });
});

test("landing hero: the next section still slides up over the hero, which can't be used once covered", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(1500); // smooth scrolling (GSAP) loads after the page is interactive
  const top = await page.locator(".hc-card").evaluate((n) => n.getBoundingClientRect().top + window.scrollY);
  const vh = page.viewportSize()!.height;

  await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, top - vh / 2));
  await page.waitForTimeout(1500);
  const fade = Number(await page.locator(".hc-hero-in").evaluate((n) => getComputedStyle(n).opacity));
  if (reduced()) expect(fade).toBe(1); // nothing shrinks or fades
  else { expect(fade).toBeLessThan(0.95); expect(fade).toBeGreaterThan(0.3); }
  await expect(page.locator(".hc-hero")).toHaveJSProperty("inert", false);

  await page.evaluate((y) => window.scrollTo(0, y), top + 20);
  await page.waitForTimeout(1500);
  await expect(page.locator(".hc-hero")).toHaveJSProperty("inert", true);
});
