import { expect, test, type Page } from "@playwright/test";

// The giveaway picker end to end: setup (/giveaway), the draw, the public result (/g/[id]),
// "Check this draw", the redraw counter and the share image. Payments are off on the test
// server (no Paystack keys), so lists over the free tier are refused.

// One handle unique to each run, so the redraw count starts at 1 (the test server's memory is
// shared by every project).
const RUN = `@run${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const comments = (run: string) => [
  "myshop Love this! @ada.obi @tolu_k",
  "DONE @kemi.bakes @ADA.OBI",
  "done @bola.b and @staff.one",
  "I'm in @chidi",
  `DONE @funmi_x @zainab.k @myshop ${run}`,
].join("\n");

async function shot(page: Page, name: string) {
  await page.waitForTimeout(400);
  await page.screenshot({ path: `e2e/screens/${test.info().project.name}/${name}.png`, fullPage: true });
}

/** Records every request body the page sends. */
function captureBodies(page: Page) {
  const bodies: string[] = [];
  page.on("request", (r) => { const b = r.postData(); if (b) bodies.push(`${r.url()} ${b}`); });
  return bodies;
}

async function setUp(page: Page, run: string) {
  await page.goto("/giveaway");
  await expect(page.getByRole("heading", { level: 1, name: "Giveaway picker" })).toBeVisible();
  // the choice answers once the page has hydrated
  await expect(async () => {
    await page.getByRole("radio", { name: /An Instagram post/ }).click();
    await expect(page.getByRole("radio", { name: /An Instagram post/ })).toHaveAttribute("aria-checked", "true", { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await page.getByRole("button", { name: /Next/ }).click();
  await page.getByLabel("Comments").fill(comments(run));
  // 11 handles: ada.obi twice (any case), myshop and staff.one to leave out
  await expect(page.getByText("We found 11 entries.")).toBeVisible();
  await page.getByRole("button", { name: /Next/ }).click();
  await expect(page.getByText("11 → 10 after duplicates")).toBeVisible();
  await page.getByLabel("Leave out these accounts").fill("@myshop, staff.one");
  await expect(page.getByText("2 accounts left out")).toBeVisible();
  await page.getByLabel("Must include a keyword").fill("done");
  // only lines with "done": kemi.bakes, ada.obi, bola.b, staff.one, funmi_x, zainab.k, myshop, the run → minus 2 = 6
  await expect(page.getByText("6 entries in the draw")).toBeVisible();
  await page.getByRole("button", { name: /Next/ }).click();
  await page.locator(".sel-trigger").first().click();
  await page.getByRole("listbox", { name: "Winners" }).getByRole("option", { name: "2", exact: true }).click();
  await page.locator(".sel-trigger").nth(1).click();
  await page.getByRole("listbox", { name: /Pick backups/ }).getByRole("option", { name: "1", exact: true }).click();
  await page.getByRole("button", { name: /Next/ }).click();
  await page.getByLabel(/Prize/).fill("Perfume set");
  await page.getByRole("button", { name: /Next/ }).click();
  await expect(page.getByTestId("gw-summary")).toHaveText("6 entries · 2 winners + 1 backup · Prize: Perfume set");
}

test("giveaway: paste, rules, draw, a public result anyone can check, and an honest redraw count", async ({ page }) => {
  const bodies = captureBodies(page);
  await setUp(page, RUN + test.info().project.name.replace(/\W/g, ""));
  if (test.info().project.name === "desktop") await shot(page, "giveaway-summary");
  await page.getByRole("button", { name: "Draw", exact: true }).click();
  await page.waitForURL(/\/g\/[A-Za-z0-9_-]{10}$/);
  const url = page.url();

  await expect(page.getByTestId("gw-winners").locator("li")).toHaveCount(2);
  const winners = await page.getByTestId("gw-winners").locator("li").allTextContents();
  const backups = await page.getByTestId("gw-backups").locator("li").allTextContents();
  expect(winners).toHaveLength(2);
  expect(backups).toHaveLength(1);
  const run = (RUN + test.info().project.name.replace(/\W/g, "")).toLowerCase();
  const entries = ["@ada.obi", "@bola.b", "@funmi_x", "@kemi.bakes", "@zainab.k", run].sort();
  for (const w of [...winners, ...backups]) expect(entries).toContain(w);
  await expect(page.getByTestId("gw-times")).toContainText("drawn 1 time");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Perfume set");

  // The entry list never reached the server: the handles that weren't picked appear in no request.
  const notPicked = entries.filter((e) => !winners.includes(e) && !backups.includes(e));
  expect(notPicked).toHaveLength(3);
  for (const b of bodies) for (const e of notPicked) expect(b).not.toContain(e);
  expect(bodies.some((b) => b.includes("/api/giveaway/draw") && b.includes('"listHash"'))).toBe(true);

  // The vendor's device kept the list; the shared file checks out, and a changed one doesn't.
  const list = await page.evaluate((id) => localStorage.getItem(`kdr-gw-list:${id}`), url.split("/").pop()!);
  expect(list?.trim().split("\n")).toEqual(entries);
  await expect(page.getByRole("button", { name: "Download the entry list" })).toBeVisible();
  await page.getByLabel("Entry list").fill([...entries].reverse().join("\n"));
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByTestId("gw-verdict")).toContainText("Matches: this draw is genuine.");
  if (test.info().project.name.startsWith("desktop") || test.info().project.name.startsWith("phone")) await shot(page, "giveaway-result");
  await page.getByLabel("Entry list").fill(entries.join("\n").replace("@bola.b", "@bola.c"));
  await page.getByRole("button", { name: "Check", exact: true }).click();
  await expect(page.getByTestId("gw-verdict")).toContainText("This list doesn't match.");

  // Someone else's device (no saved list) sees the result but no download.
  const other = await page.context().browser()!.newPage();
  await other.goto(url);
  await expect(other.getByTestId("gw-winners")).toBeVisible();
  await expect(other.getByRole("button", { name: "Download the entry list" })).toHaveCount(0);
  const meta = await other.locator('meta[name="robots"]').getAttribute("content");
  expect(meta).toMatch(/noindex/);
  await other.close();

  // The share image is a 1080 × 1350 PNG.
  const img = await page.request.get(`${url}/share.png`);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");
  const png = await img.body();
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1350);

  // Drawing the same list again shows up on both results.
  await setUp(page, RUN + test.info().project.name.replace(/\W/g, ""));
  await page.getByRole("button", { name: "Draw", exact: true }).click();
  await page.waitForURL((u) => /\/g\//.test(u.pathname) && u.href !== url);
  // (an array waits out the page transition, while the outgoing page is briefly still there)
  await expect(page.getByTestId("gw-times")).toHaveText([/drawn 2 times/]);
  await page.goto(url);
  await expect(page.getByTestId("gw-times")).toHaveText([/drawn 2 times/]);
});

test("giveaway: typed names and a CSV column both work", async ({ page }) => {
  await page.goto("/giveaway");
  await expect(async () => {
    await page.getByRole("radio", { name: /WhatsApp/ }).click();
    await expect(page.getByRole("radio", { name: /WhatsApp/ })).toHaveAttribute("aria-checked", "true", { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await page.getByRole("button", { name: /Next/ }).click();
  await page.getByLabel("Names, one per line").fill("1. Ada Obi\n2. Tolu\nada obi\nKemi");
  await expect(page.getByText("We found 4 entries.")).toBeVisible();

  await page.getByRole("tab", { name: "Upload CSV or Excel" }).click();
  await page.getByLabel("CSV or Excel (.xlsx) file").setInputFiles({ name: "entries.csv", mimeType: "text/csv", buffer: Buffer.from("Name,Instagram\nAda,@ada\nTolu,@tolu\nKemi,@KEMI\nBola,@bola\n") });
  await expect(page.locator(".sel-trigger")).toContainText("Column B: Instagram");
  await expect(page.getByText("We found 4 entries.")).toBeVisible();
  await page.getByRole("button", { name: /Next/ }).click();
  await expect(page.getByText("4 entries in the draw")).toBeVisible();
});

test("giveaway: a list over the free tier needs payment (refused while payments are off)", async ({ page }) => {
  await page.goto("/giveaway");
  await expect(async () => {
    await page.getByRole("radio", { name: /WhatsApp/ }).click();
    await expect(page.getByRole("radio", { name: /WhatsApp/ })).toHaveAttribute("aria-checked", "true", { timeout: 1000 });
  }).toPass({ timeout: 20_000 });
  await page.getByRole("button", { name: /Next/ }).click();
  await page.getByLabel("Names, one per line").fill(Array.from({ length: 301 }, (_, i) => `@fan${i}`).join("\n"));
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: /Next/ }).click();
  await expect(page.getByText("₦1,500 for up to 3,000 entries, paid once for this draw.")).toBeVisible();
  await page.getByRole("button", { name: "Pay ₦1,500 and draw" }).click();
  await expect(page.getByRole("dialog")).toContainText("Payments are paused right now");
});
