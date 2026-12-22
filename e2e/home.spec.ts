import { expect, test, type Page } from "@playwright/test";

// The landing hero: the words and draw buttons on the left, the made-up WhatsApp group chat over a
// photo card on the right (stacked on phones), the story playing once, and the content still
// sliding up over the hero as before. Runs on all four projects (desktop, phone, and both with
// reduced motion); see playwright.config.ts.

const reduced = () => test.info().project.name.endsWith("reduced");
const phone = () => test.info().project.name.startsWith("phone");
const box = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;

test("landing hero: the words and buttons on the left, the group chat beside them (under them on phones)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Fair draws, for whatever needs one.");

  const copy = page.locator(".hero-copy");
  for (const [name, href] of [["Start a Secret Santa", "/draw"], ["Draw an ajo order", "/ajo"]] as const) {
    const link = copy.getByRole("link", { name });
    await expect(link).toHaveAttribute("href", href);
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }

  // A picture of a conversation: the caption is read, the bubbles aren't, and nothing in it can be focused.
  const chat = page.getByRole("figure", { name: /^Example group chat: .+ link\.$/ });
  await expect(chat).toBeVisible();
  await expect(chat.locator(".hchat-thread")).toHaveAttribute("aria-hidden", "true");
  await expect(chat.locator("a, button, input, [tabindex]")).toHaveCount(0);

  const c = await box(page, ".hero-copy"), f = await box(page, ".hchat");
  if (phone()) expect(f.y).toBeGreaterThanOrEqual(c.y + c.height);
  else expect(f.x).toBeGreaterThanOrEqual(c.x + c.width);

  // Phones keep every bubble and avatar inside the card; wider screens hang them off its edges.
  await chat.scrollIntoViewIfNeeded();
  const card = await box(page, ".hchat-card");
  for (const sel of [".is-in .hchat-bubble", ".is-out .hchat-bubble", ".is-in .hchat-av", ".is-out .hchat-av"]) {
    const b = await box(page, sel);
    if (phone()) {
      expect(b.x, sel).toBeGreaterThanOrEqual(card.x);
      expect(b.x + b.width, sel).toBeLessThanOrEqual(card.x + card.width);
    } else if (sel.startsWith(".is-in")) expect(b.x, sel).toBeLessThan(card.x);
    else expect(b.x + b.width, sel).toBeGreaterThan(card.x + card.width);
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

test("landing hero: the chat plays once and then stays put; with reduced motion it's all there at once", async ({ page }) => {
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

  // Scroll down and back up: the story doesn't play again.
  await page.evaluate(() => window.scrollTo(0, innerHeight * 2));
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(2000);
  await expect(page.locator(".hchat-typing")).toHaveCount(0);
  for (let i = 0; i < 5; i++) await expect(bubbles.nth(i)).toHaveCSS("opacity", "1");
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
