import { expect, test, type Page } from "@playwright/test";

// The site navbar (components/SiteHeader.tsx on /, /offers and /pricing): a centred, floating pill
// on every screen, the section links inside it on desktops, and on phones and tablets the pop-up
// menu (components/ui/liquid-morph-floating-menu.tsx).

const desktopOnly = () => test.skip(test.info().project.name !== "desktop", "viewport sizes are set here");
const phone = () => test.info().project.name.startsWith("phone");

async function pill(page: Page) {
  return page.evaluate(() => {
    const nav = document.querySelector(".site-head nav.top")!.getBoundingClientRect();
    const parts = [...document.querySelectorAll(".site-head nav.top > *, .site-head .nav-end > *")]
      .filter((e) => getComputedStyle(e).display !== "none")
      .map((e) => e.getBoundingClientRect());
    return {
      left: nav.left, right: innerWidth - nav.right, top: nav.top, height: nav.height,
      rows: new Set(parts.map((r) => Math.round(r.top + r.height / 2))).size,
      inside: parts.every((r) => r.left >= nav.left - 1 && r.right <= nav.right + 1),
      links: getComputedStyle(document.querySelector(".site-head .section-nav")!).display !== "none",
      sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });
}

test("navbar: a centred pill on one row at every width, with the links inside it on desktops", async ({ page }) => {
  desktopOnly();
  for (const [w, h] of [[320, 640], [390, 844], [768, 1024], [1024, 768], [1100, 800], [1440, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/");
    await page.waitForTimeout(300);
    const p = await pill(page);
    expect(Math.abs(p.left - p.right), `${w}px centred`).toBeLessThan(2);
    expect(p.left, `${w}px off the edges`).toBeGreaterThanOrEqual(15);
    expect(p.rows, `${w}px one row`).toBe(1);
    expect(p.inside, `${w}px nothing sticks out`).toBe(true);
    expect(p.sideways, `${w}px no sideways scroll`).toBe(false);
    expect(p.links, `${w}px links`).toBe(w > 1024);
    await expect(page.locator(".site-head .lm-trigger")).toBeVisible({ visible: w <= 1024 });
  }
});

test("navbar: the page link is marked as the current page", async ({ page }) => {
  test.skip(phone(), "the bar's links show on desktops");
  await page.goto("/pricing");
  await expect(page.locator(".site-head").getByRole("link", { name: "Pricing" })).toHaveAttribute("aria-current", "page");
});

test("navbar menu: pops up from the burger, and closes on Escape and on a link", async ({ page }) => {
  test.skip(!phone(), "the menu is for phones and tablets");
  await page.goto("/");
  await page.waitForTimeout(1500); // smooth scrolling (GSAP) loads after the page is interactive
  const button = page.locator(".site-head .lm-trigger");
  await expect(button).toHaveAttribute("aria-label", "Open menu");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toHaveAttribute("aria-controls", "lm-panel");

  await button.click();
  const menu = page.locator("#lm-panel");
  await expect(menu).toHaveClass(/is-open/);
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("html")).toHaveClass(/lm-lock/); // the page behind can't scroll
  await expect(menu.getByRole("link", { name: "How it works" })).toBeFocused();
  // the same links as the bar, plus Ajo and Start a draw ("What we offer" is hidden for now)
  await expect(menu.getByRole("link", { name: "What we offer" })).toHaveCount(0);
  for (const name of ["How it works", "Who it's for", "Pricing", "Ajo payout order", "Gift Finder", "Start a draw"])
    await expect(menu.getByRole("link", { name })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(menu).not.toHaveClass(/is-open/);
  await expect(button).toBeFocused();
  await expect(page.locator("html")).not.toHaveClass(/lm-lock/);

  // a section link closes the menu and brings the section up: below the navbar, near the top
  // (with reduced motion the page scrolls natively and the section sits in the footer's
  // slide-over stack, so it stops a little lower)
  await button.click();
  await expect(menu).toHaveClass(/is-open/);
  await page.waitForTimeout(500);
  await menu.getByRole("link", { name: "Who it's for" }).click();
  await expect(menu).not.toHaveClass(/is-open/);
  const top = () => page.evaluate(() => Math.round(document.getElementById("who-its-for")!.getBoundingClientRect().top));
  await expect.poll(top, { timeout: 5000 }).toBeLessThan(page.viewportSize()!.height / 3);
  const navBottom = await page.evaluate(() => document.querySelector(".site-head nav.top")!.getBoundingClientRect().bottom);
  expect(await top()).toBeGreaterThanOrEqual(navBottom);
  expect(await page.evaluate(() => location.hash)).toBe("#who-its-for");
});
