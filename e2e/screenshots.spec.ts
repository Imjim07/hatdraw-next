import { expect, test, type Page } from "@playwright/test";

// "Add from screenshots": the text reader runs in the browser, the organiser checks the names,
// and nothing about the images or the names read from them leaves the device.
// Fixtures: e2e/fixtures/*.png (mock-ups of a WhatsApp list message and an Instagram thread).
const WA = ["Ada Obi", "Tolu Bello", "Kemi Adeyemi", "Chidi Okeke", "Bola Ade", "Ngozi Eze", "Femi Adebayo", "Halima Bello", "Seun Ogun", "Emeka Nwosu", "Ifeoma Uche", "Yusuf Sani"];

/** Every request: method, address and body. Only the reader's own files should be fetched. */
function capture(page: Page) {
  const reqs: { method: string; url: string; body: string }[] = [];
  page.on("request", (r) => reqs.push({ method: r.method(), url: r.url(), body: r.postData() ?? "" }));
  return reqs;
}

test("Secret Santa: names from a WhatsApp list, checked, then added; nothing uploaded", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/draw");
  await page.locator("#ev-name").fill("Office party");
  await page.getByRole("button", { name: /Next: add names/ }).click();
  const reqs = capture(page);
  await page.getByRole("button", { name: "Add from screenshots" }).click();
  await expect(page.getByText("Your screenshots stay on your phone.", { exact: false })).toBeVisible();
  await page.getByLabel("Screenshots to read").setInputFiles("e2e/fixtures/whatsapp-list.png");
  await expect(page.getByText(/^Found 12/)).toBeVisible({ timeout: 90_000 });
  await expect(page.getByText(/Accents may be missed/)).toBeVisible();

  // The review: edit one, remove one, add one
  const rows = page.locator(".shots-rows input[aria-label^='Entry']");
  await expect(rows).toHaveCount(12);
  await rows.nth(0).fill("Ada Obi-Okafor");
  await page.getByRole("button", { name: "Remove Yusuf Sani" }).click();
  await page.getByLabel("Add a name").fill("Zainab Musa");
  await page.getByRole("button", { name: "Add", exact: true }).last().click();
  await page.getByRole("button", { name: "Use these 12 names" }).click();

  const board = page.getByRole("list", { name: /names/i }).first();
  for (const n of ["Ada Obi-Okafor", ...WA.slice(1, 11), "Zainab Musa"]) await expect(board.getByText(n, { exact: true })).toBeVisible();
  await expect(board.getByText("Yusuf Sani", { exact: true })).toHaveCount(0);

  // Only GETs for the site's own files (the reader's worker, core and English data among them).
  const origin = new URL(page.url()).origin;
  const own = reqs.filter((r) => r.url.startsWith(origin) || r.url.startsWith("blob:") || r.url.startsWith("data:"));
  expect(own.filter((r) => r.method !== "GET")).toEqual([]);
  expect(own.some((r) => r.url.includes("/tesseract/eng.traineddata.gz"))).toBe(true);
  for (const r of reqs) for (const n of WA) expect(`${r.url} ${r.body}`, r.url).not.toContain(n);
});

test("giveaway: handles from an Instagram thread; the result page says how entries were added", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/giveaway");
  await page.getByRole("radio", { name: /instagram/i }).click();
  await page.getByRole("button", { name: /next/i }).click();
  await page.getByRole("tab", { name: "Screenshots" }).click();
  await page.getByRole("button", { name: "Add from screenshots" }).click();
  await page.getByLabel("Screenshots to read").setInputFiles("e2e/fixtures/instagram-comments.png");
  await expect(page.getByText(/^Found 10/)).toBeVisible({ timeout: 90_000 });
  // The post's own caption (the shop) isn't an entry; interface text isn't either.
  const values = await page.locator(".shots-rows input[aria-label^='Entry']").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  expect(values).toContain("@tolu_k");
  expect(values).not.toContain("@lagos.cakes");
  expect(values.some((v) => /reply|translation/i.test(v))).toBe(false);
  // The last comment is cut off at the bottom: it's marked to check.
  const unsure = await page.locator(".shots-rows li.unsure input").evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  expect(unsure).toContain("@halima_b");
  await page.getByRole("button", { name: "Use these 10 entries" }).click();
  await expect(page.getByText("10 entries from 1 screenshot, checked by you.")).toBeVisible();
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: /next/i }).last().click();
  await page.getByRole("button", { name: /^Draw/ }).last().click();
  await page.waitForURL(/\/g\//);
  await expect(page.getByTestId("gw-source")).toHaveText("Entries imported from 1 screenshot and checked by the organiser");
});
