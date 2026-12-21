import { expect, test, type Page } from "@playwright/test";

// The Secret Santa organiser dashboard, end to end (see playwright.config.ts: a production
// build on the in-memory store). The organiser draws on /draw, opens the dashboard from the
// results, and watches a link get opened and a gift marked ready, without the server ever
// seeing a name. Screenshots go to e2e/screens/<project>/.
const NAMES = ["Adaeze", "Tolu", "Chinedu", "Funke", "Emeka"];
type Drawn = { givers: { name: string; token: string }[]; track: { drawId: string; organiserKey: string } };

async function shot(page: Page, name: string) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `e2e/screens/${test.info().project.name}/${name}.png`, fullPage: true });
}

/** The page never scrolls sideways (320–430px phones included). */
async function noSideScroll(page: Page) {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  expect(sw).toBeLessThanOrEqual(cw);
}

/** Draws through the real form and returns what /api/draw answered. */
async function drawOnPage(page: Page): Promise<Drawn> {
  await page.goto("/draw");
  await page.locator("#ev-name").fill("Office party");
  await page.locator("#ev-where").fill("Lekki, Lagos");
  await page.getByRole("button", { name: /next: add names/i }).click();
  const box = page.getByRole("textbox", { name: "Name", exact: true });
  await box.fill(NAMES.join(", "));
  await box.press("Enter");
  await page.getByRole("button", { name: /next: house rules/i }).click();
  const answer = page.waitForResponse((r) => r.url().endsWith("/api/draw") && r.request().method() === "POST");
  await page.getByRole("button", { name: /^Shake the/ }).click();
  const drawn = (await (await answer).json()) as Drawn;
  expect(drawn.track?.drawId).toMatch(/^[A-Za-z0-9_-]{16}$/);
  await expect(page.getByRole("heading", { name: `${NAMES.length} names drawn` })).toBeVisible({ timeout: 20_000 });
  return drawn;
}

test("organiser: draw, open the dashboard, see a link opened and a gift ready", async ({ page, context }) => {
  // Every dashboard response, to prove no name, token or link is ever in one.
  const answers: string[] = [];
  page.on("response", async (r) => { if (r.url().includes("/api/dashboard/")) answers.push(await r.text().catch(() => "")); });
  await page.clock.install(); // so the 30-second refresh can be fast-forwarded

  const drawn = await drawOnPage(page);
  await page.getByRole("link", { name: "Track who's opened their link" }).click();
  await page.waitForURL(`**/dashboard/${drawn.track.drawId}`);

  // Saved on this device: names and the key, never tokens, links or matches.
  const saved = await page.evaluate(() => localStorage.getItem("kdr-my-draws") ?? "");
  expect(saved).toContain("Adaeze");
  for (const g of drawn.givers) expect(saved).not.toContain(g.token);
  expect(saved).not.toMatch(/\/r#|https?:/);

  const opened = page.getByTestId("card-opened");
  await expect(page.getByRole("heading", { level: 1, name: "Office party" })).toBeVisible();
  await expect(opened).toContainText(`0 / ${NAMES.length}`);
  await expect(page.getByText("Check back tomorrow to see progress over time.")).toBeVisible();
  await noSideScroll(page);
  await shot(page, "dash-01-new");

  // Link 4 (index 3) is opened somewhere else; within 30 seconds the dashboard shows it.
  const four = drawn.givers[3];
  expect((await page.request.post("/api/reveal", { data: { token: four.token } })).ok()).toBe(true);
  await page.clock.fastForward(31_000);
  await expect(opened).toContainText(`1 / ${NAMES.length}`);
  const people = page.locator("#people");
  // a person's status badge, in the table (desktop) or the stacked list (phones)
  const statusOf = (name: string) => people.locator("tr, li").filter({ hasText: name }).filter({ visible: true }).locator('[data-slot="badge"]');
  await expect(statusOf(four.name)).toHaveText("Opened");
  await expect(statusOf(NAMES[0])).toHaveText("Sent");

  // A nudge for someone who hasn't opened theirs: WhatsApp, with their name and nothing else of ours.
  const nudge = people.getByRole("link", { name: "Nudge Adaeze on WhatsApp" }).filter({ visible: true });
  const href = (await nudge.getAttribute("href"))!;
  expect(href.startsWith("https://wa.me/?text=")).toBe(true);
  expect(decodeURIComponent(href)).toContain("Hi Adaeze, quick reminder to open your");

  // "I've got my gift" on the reveal page.
  const reveal = await context.newPage();
  await reveal.goto(`/r#${four.token}`);
  const cloth = reveal.locator("button.cloth");
  for (let k = 0; k < 3; k++) await cloth.click(); // three taps open the cloth and show the match
  await reveal.getByRole("button", { name: "I've got my gift" }).click();
  await expect(reveal.getByText("Nice. Your organiser can see you're ready (not who you're gifting).")).toBeVisible();
  await reveal.close();

  await page.clock.fastForward(31_000);
  await expect(page.getByTestId("card-ready")).toContainText(`1 / ${NAMES.length}`);
  await expect(statusOf(four.name)).toHaveText("Gift ready");
  await people.getByRole("tab", { name: /^Ready/ }).click();
  await expect(people.getByText(four.name).filter({ visible: true })).toBeVisible();
  await expect(people.getByText(NAMES[0]).filter({ visible: true })).toHaveCount(0);
  await shot(page, "dash-02-ready");

  // The server's answers held positions and times only.
  expect(answers.length).toBeGreaterThan(1);
  for (const a of answers) {
    for (const n of NAMES) expect(a).not.toContain(n);
    for (const g of drawn.givers) expect(a).not.toContain(g.token);
    expect(a).not.toContain("Office party");
  }
});

test("another device: numbered people, the key leaves the address bar; a wrong key is refused", async ({ page, browser }) => {
  const drawn = await drawOnPage(page);

  const other = await browser.newContext({ viewport: page.viewportSize() ?? undefined });
  const p2 = await other.newPage();
  await p2.goto(`/dashboard/${drawn.track.drawId}#k=${drawn.track.organiserKey}`);
  await expect(p2.getByText("Names stay on the device you set up the draw on.")).toBeVisible();
  await expect(p2.locator("#people").getByText("Person 1", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(p2.locator("#people").getByText("Adaeze")).toHaveCount(0);
  expect(new URL(p2.url()).hash).toBe("");
  await noSideScroll(p2);

  const p3 = await other.newPage();
  await p3.goto(`/dashboard/${drawn.track.drawId}#k=${"x".repeat(32)}`);
  await expect(p3.getByText("We couldn't open this draw")).toBeVisible();
  await other.close();
});

test("no draws on this device: the empty state", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "No draws on this device" })).toBeVisible();
  await expect(page.getByText("Your draws live on the device you created them on. Start a new Secret Santa, or open this page on that device.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Start a Secret Santa" })).toHaveAttribute("href", "/draw");
  await noSideScroll(page);
  await shot(page, "dash-00-empty");
});
