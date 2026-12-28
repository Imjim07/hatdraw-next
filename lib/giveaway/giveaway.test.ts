import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanEntries, columnValues, extractHandles, listFile, listFromText, parseCsv, parseExclusions, parseLines } from "./entries";
import { checkDraw, listHash, pick } from "./fair";
import { drawRequest, runGiveaway } from "./client";
import { memoryPayments, resetMemoryPayments } from "../payments";
import { resetGiveawayStore, memoryGiveawayDb } from "./store";
import { GIVEAWAY_TIERS, giveawayTierFor } from "../pricing";

const SEED = "a".repeat(64);
const handles = (n: number) => Array.from({ length: n }, (_, i) => `@user${String(i).padStart(4, "0")}`);

describe("entries", () => {
  it("pulls every @handle out of pasted comments, lowercased, without trailing full stops", () => {
    const text = "ada.obi 2w\nDONE @Tolu_K and @kemi.bakes.\nReply\n@ADA.OBI I'm in! @x\nsee you@me";
    expect(extractHandles(text)).toEqual(["@tolu_k", "@kemi.bakes", "@ada.obi", "@x", "@me"]);
  });

  it("with a keyword, only counts comments that contain it (any case)", () => {
    const text = "@ada done! @tolu\n@kemi I'm in\n@bola DONE";
    expect(extractHandles(text, "DONE")).toEqual(["@ada", "@tolu", "@bola"]);
  });

  it("reads typed names, one per line, dropping numbering", () => {
    expect(parseLines("1. Ada  Obi\n\n2) Tolu\n@Kemi.Bakes\n  ")).toEqual(["Ada Obi", "Tolu", "@kemi.bakes"]);
  });

  it("counts duplicates and exclusions, and the result doesn't depend on paste order", () => {
    const raw = ["@ada", "@tolu", "@ADA", "@kemi", "@myshop", "@tolu", "@staff.one"];
    const ex = parseExclusions("@MyShop, staff.one");
    const a = cleanEntries(raw, { dedupe: true, exclude: ex });
    expect(a).toEqual({ found: 7, afterDuplicates: 5, excluded: 2, list: ["@ada", "@kemi", "@tolu"] });
    expect(cleanEntries([...raw].reverse(), { dedupe: true, exclude: ex })).toEqual(a);
    expect(cleanEntries(raw, { dedupe: false })).toMatchObject({ found: 7, afterDuplicates: 7, excluded: 0 });
  });

  it("dedupes names in any case, keeping the same spelling whatever the order", () => {
    expect(cleanEntries(["ada obi", "Ada Obi"], { dedupe: true }).list).toEqual(["Ada Obi"]);
    expect(cleanEntries(["Ada Obi", "ada obi"], { dedupe: true }).list).toEqual(["Ada Obi"]);
  });

  it("reads CSV (quotes, semicolons, a header row) and picks a column", () => {
    const rows = parseCsv('Name,Handle\r\n"Obi, Ada",@ada\r\nTolu,"@tolu_k"\r\n\r\n');
    expect(rows).toEqual([["Name", "Handle"], ["Obi, Ada", "@ada"], ["Tolu", "@tolu_k"]]);
    expect(columnValues(rows, 1, true)).toEqual(["@ada", "@tolu_k"]);
    expect(parseCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("the shared list file reads back to the same list", () => {
    const list = cleanEntries(handles(50), { dedupe: true }).list;
    expect(listFromText(listFile(list))).toEqual(list);
    expect(listFromText([...list].reverse().join("\r\n"))).toEqual(list);
  });
});

describe("the fair pick", () => {
  it("is the same every time for the same list and seed, and changes with the seed", async () => {
    const list = handles(300);
    const a = await pick(list, SEED, 3, 2), b = await pick(list, SEED, 3, 2);
    expect(a).toEqual(b);
    expect(a.winners).toHaveLength(3);
    expect(a.backups).toHaveLength(2);
    expect(new Set([...a.winners, ...a.backups]).size).toBe(5);
    expect(await pick(list, "b".repeat(64), 3, 2)).not.toEqual(a);
  });

  it("never picks the same entry twice, even with duplicates kept", async () => {
    const list = cleanEntries(["@a", "@a", "@a", "@b", "@c"], { dedupe: false }).list;
    const p = await pick(list, SEED, 2, 5);
    expect(new Set([...p.winners, ...p.backups]).size).toBe(3);
    expect(p.winners).toHaveLength(2);
    expect(p.backups).toHaveLength(1);
  });

  it("gives every entry a fair chance (each of 5 entries wins about 1 in 5 of 2,000 seeds)", async () => {
    const list = ["@a", "@b", "@c", "@d", "@e"];
    const wins = new Map<string, number>();
    for (let i = 0; i < 2000; i++) {
      const seed = i.toString(16).padStart(64, "0");
      const w = (await pick(list, seed, 1, 0)).winners[0];
      wins.set(w, (wins.get(w) ?? 0) + 1);
    }
    for (const e of list) expect(wins.get(e)!).toBeGreaterThan(330); // expected 400
  });

  it("fingerprints the sorted list (SHA-256 of the lines joined by \\n)", async () => {
    const { createHash } = await import("node:crypto");
    expect(await listHash(["@a", "@b"])).toBe(createHash("sha256").update("@a\n@b").digest("hex"));
  });
});

describe("Check this draw", () => {
  async function aDraw(list: string[]) {
    const p = await pick(list, SEED, 2, 1);
    return { listHash: await listHash(list), entryCount: list.length, seed: SEED, ...p };
  }

  it("confirms the genuine list, pasted in any order", async () => {
    const list = handles(120);
    const d = await aDraw(list);
    expect(await checkDraw(listFromText([...list].reverse().join("\n")), d)).toEqual({ ok: true });
  });

  it("rejects a list with one handle changed, added or removed", async () => {
    const list = handles(120);
    const d = await aDraw(list);
    const changed = [...list]; changed[57] = "@someone.else";
    expect(await checkDraw(listFromText(changed.join("\n")), d)).toEqual({ ok: false, reason: "list" });
    expect(await checkDraw(listFromText([...list, "@extra"].join("\n")), d)).toEqual({ ok: false, reason: "list" });
    expect(await checkDraw(list.slice(1), d)).toEqual({ ok: false, reason: "list" });
  });

  it("rejects published winners that aren't the ones the list gives", async () => {
    const list = handles(120);
    const d = await aDraw(list);
    const favourite = list.find((h) => !d.winners.includes(h) && !d.backups.includes(h))!;
    expect(await checkDraw(list, { ...d, winners: [favourite, d.winners[1]] })).toEqual({ ok: false, reason: "winners" });
  });

  it("rejects an entry count the organiser understated (to pay a lower tier)", async () => {
    const list = handles(120);
    const d = await aDraw(list);
    expect(await checkDraw(list, { ...d, entryCount: 100 })).toEqual({ ok: false, reason: "count" });
  });
});

describe("tiers", () => {
  it("come from GIVEAWAY_TIERS", () => {
    expect(giveawayTierFor(1)).toMatchObject({ price: 0 });
    expect(giveawayTierFor(GIVEAWAY_TIERS[0].maxEntries)).toMatchObject({ price: 0 });
    expect(giveawayTierFor(GIVEAWAY_TIERS[0].maxEntries + 1)).toMatchObject({ price: GIVEAWAY_TIERS[1].price, id: `gw-${GIVEAWAY_TIERS[1].maxEntries}` });
    expect(giveawayTierFor(GIVEAWAY_TIERS[2].maxEntries + 1)).toBeNull();
  });
});

// ---- the API, with the in-memory stores ----
const paidKobo = new Map<string, number>();
beforeEach(() => {
  vi.stubEnv("AJO_STORE", "memory"); vi.stubEnv("SUPABASE_URL", ""); vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_x"); vi.stubEnv("NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY", "pk_test_x"); vi.stubEnv("VERCEL_ENV", "");
  resetGiveawayStore(); resetMemoryPayments(); paidKobo.clear();
  vi.stubGlobal("fetch", async (url: string) => {
    const ref = decodeURIComponent(String(url).split("/").pop() ?? "");
    const amount = paidKobo.get(ref);
    return new Response(JSON.stringify(amount == null ? { status: false } : { status: true, data: { status: "success", currency: "NGN", amount } }), { status: amount == null ? 404 : 200 });
  });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

async function routes() {
  vi.resetModules();
  const draw = (await import("@/app/api/giveaway/draw/route")).POST;
  const winners = (await import("@/app/api/giveaway/[id]/winners/route")).POST;
  const pay = (await import("@/app/api/pay/start/route")).POST;
  const sent: { path: string; body: string }[] = [];
  const post = async (path: string, body: object) => {
    const raw = JSON.stringify(body);
    sent.push({ path, body: raw });
    const req = new Request(`https://x.test${path}`, { method: "POST", body: raw });
    const m = path.match(/^\/api\/giveaway\/([^/]+)\/winners$/);
    const res = path === "/api/giveaway/draw" ? await draw(req)
      : path === "/api/pay/start" ? await pay(req)
      : m ? await winners(req, { params: Promise.resolve({ id: decodeURIComponent(m[1]) }) })
      : new Response("{}", { status: 404 });
    return { status: res.status, body: await res.json() };
  };
  return { post, sent };
}
const SETTINGS = { winners: 2, backups: 1, prize: "Perfume set", platform: "instagram" as const };

describe("the giveaway API", () => {
  it("never receives the entry list", async () => {
    const { post, sent } = await routes();
    const list = cleanEntries(["@ada.secret", "@tolu.secret", "@kemi.secret", "@bola.secret"], { dedupe: true }).list;
    const r = await runGiveaway(list, SETTINGS, {}, post);
    expect(r.ok).toBe(true);
    const losers = list.filter((h) => r.ok && !r.winners.includes(h) && !r.backups.includes(h));
    expect(losers.length).toBe(1);
    for (const s of sent) expect(s.body).not.toContain(losers[0]);
    expect(Object.keys(drawRequest("x", 1, SETTINGS)).sort()).toEqual(["backups", "entryCount", "listHash", "platform", "prize", "winners"]);
    expect(sent[0].body).not.toMatch(/secret/);
    const stored = [...memoryGiveawayDb().values()][0];
    expect(JSON.stringify(stored)).not.toContain(losers[0]);
  });

  it("records winners once; a second call is refused", async () => {
    const { post } = await routes();
    const list = handles(10);
    const r = await runGiveaway(list, SETTINGS, {}, post);
    if (!r.ok) throw new Error(r.error);
    const again = await post(`/api/giveaway/${r.id}/winners`, { winners: ["@user0001", "@user0002"], backups: [] });
    expect(again).toMatchObject({ status: 409, body: { error: "already_set" } });
    expect(memoryGiveawayDb().get(r.id)!.winners).toEqual(r.winners);
  });

  it("refuses picks that can't be right (too many, repeated)", async () => {
    const { post } = await routes();
    const s = await post("/api/giveaway/draw", drawRequest(await listHash(handles(5)), 5, SETTINGS));
    const id = String(s.body!.id);
    expect((await post(`/api/giveaway/${id}/winners`, { winners: ["@a", "@b", "@c"], backups: [] })).status).toBe(400);
    expect((await post(`/api/giveaway/${id}/winners`, { winners: ["@a", "@a"], backups: [] })).status).toBe(400);
  });

  it("counts how many times the same list has been drawn", async () => {
    const { post } = await routes();
    const list = handles(20);
    const hash = await listHash(list);
    const counts = [];
    for (let i = 0; i < 3; i++) counts.push((await post("/api/giveaway/draw", drawRequest(hash, 20, SETTINGS))).body!.drawNumberForList);
    expect(counts).toEqual([1, 2, 3]);
    const other = await post("/api/giveaway/draw", drawRequest(await listHash(handles(21)), 21, SETTINGS));
    expect(other.body!.drawNumberForList).toBe(1);
    const { getGiveaway } = await import("./server");
    const id = String((await post("/api/giveaway/draw", drawRequest(hash, 20, SETTINGS))).body!.id);
    expect((await getGiveaway(id))!.drawsForList).toBe(4);
  });

  it("over the free tier, asks for payment; a paid reference for the tier unlocks one draw", async () => {
    const { post } = await routes();
    const n = GIVEAWAY_TIERS[0].maxEntries + 1;
    const hash = await listHash(handles(n));
    expect(await post("/api/giveaway/draw", drawRequest(hash, n, SETTINGS))).toMatchObject({ status: 402, body: { error: "payment_required" } });

    const q = await post("/api/pay/start", { kind: "giveaway", entryCount: n });
    expect(q.body).toMatchObject({ ok: true, amountKobo: GIVEAWAY_TIERS[1].price * 100 });
    const reference = String(q.body!.reference);
    expect(memoryPayments().pay.get(reference)).toMatchObject({ kind: "giveaway", tier: `gw-${GIVEAWAY_TIERS[1].maxEntries}`, max_people: GIVEAWAY_TIERS[1].maxEntries });

    expect((await post("/api/giveaway/draw", drawRequest(hash, n, SETTINGS, { reference }))).body).toMatchObject({ error: "payment_not_verified" });
    paidKobo.set(reference, GIVEAWAY_TIERS[1].price * 100);
    expect((await post("/api/giveaway/draw", drawRequest(hash, n, SETTINGS, { reference }))).body).toMatchObject({ ok: true });
    expect(await post("/api/giveaway/draw", drawRequest(hash, n, SETTINGS, { reference }))).toMatchObject({ status: 409, body: { error: "payment_already_used" } });
  });

  it("a smaller tier's payment can't unlock a bigger list, and a Secret Santa payment can't unlock a giveaway", async () => {
    const { post } = await routes();
    const mid = GIVEAWAY_TIERS[1].maxEntries, big = mid + 1;
    const q = await post("/api/pay/start", { kind: "giveaway", entryCount: mid });
    const reference = String(q.body!.reference);
    paidKobo.set(reference, GIVEAWAY_TIERS[1].price * 100);
    expect((await post("/api/giveaway/draw", drawRequest("c".repeat(64), big, SETTINGS, { reference }))).body).toMatchObject({ error: "payment_too_small" });

    const santa = await post("/api/pay/start", { kind: "draw", peopleCount: 20 });
    paidKobo.set(String(santa.body!.reference), 150_000);
    expect((await post("/api/giveaway/draw", drawRequest("c".repeat(64), mid, SETTINGS, { reference: String(santa.body!.reference) }))).body).toMatchObject({ error: "payment_not_verified" });
  });

  it("the Year pass covers a giveaway of any size", async () => {
    const { post } = await routes();
    const q = await post("/api/pay/start", { kind: "pass" });
    paidKobo.set(String(q.body!.reference), Number(q.body!.amountKobo));
    const { issuePass } = await import("../paywall");
    const p = await issuePass(String(q.body!.reference));
    if (!p.ok) throw new Error("no pass");
    const n = GIVEAWAY_TIERS[2].maxEntries;
    expect((await post("/api/giveaway/draw", drawRequest("d".repeat(64), n, SETTINGS, { passCode: p.code }))).body).toMatchObject({ ok: true });
    expect(memoryPayments().pass[0].draws_used).toBe(1);
    expect((await post("/api/giveaway/draw", drawRequest("d".repeat(64), n, SETTINGS, { passCode: "KDR-AAAA-AAAA-AAAA-AAAA" }))).status).toBe(403);
  });

  it("without payment keys, free giveaways still work and paid ones are refused", async () => {
    vi.stubEnv("PAYSTACK_SECRET_KEY", "");
    const { post } = await routes();
    expect((await post("/api/giveaway/draw", drawRequest("e".repeat(64), 10, SETTINGS))).body).toMatchObject({ ok: true });
    expect((await post("/api/giveaway/draw", drawRequest("e".repeat(64), GIVEAWAY_TIERS[0].maxEntries + 1, SETTINGS))).status).toBe(503);
  });

  it("refuses bad requests", async () => {
    const { post } = await routes();
    expect((await post("/api/giveaway/draw", { listHash: "nope", entryCount: 3, winners: 1 })).status).toBe(400);
    expect((await post("/api/giveaway/draw", drawRequest("f".repeat(64), 3, { ...SETTINGS, winners: 4 }))).status).toBe(400);
    expect((await post("/api/giveaway/draw", drawRequest("f".repeat(64), 3, { ...SETTINGS, winners: 21 }))).status).toBe(400);
    expect((await post("/api/giveaway/draw", drawRequest("f".repeat(64), GIVEAWAY_TIERS[2].maxEntries + 1, SETTINGS))).body).toMatchObject({ error: "too_many" });
  });

  it("the cleanup removes draws older than 90 days", async () => {
    const { post } = await routes();
    await post("/api/giveaway/draw", drawRequest("1".repeat(64), 5, SETTINGS));
    const { cleanupGiveaways } = await import("./server");
    expect(await cleanupGiveaways(new Date(Date.now() + 89 * 86_400_000))).toBe(0);
    expect(await cleanupGiveaways(new Date(Date.now() + 91 * 86_400_000))).toBe(1);
  });
});
