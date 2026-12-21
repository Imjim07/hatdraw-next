import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The organiser dashboard, end to end through the real route handlers, on the in-memory store.
// Proves "We don't keep your list. Even you can't see who got who.": the database, the
// dashboard's response and the logs hold positions and times only — never a name, a match,
// a token or a link.

// next/server's after() runs once the response is sent; here it runs straight away and the
// test waits for it.
const pending: Promise<unknown>[] = [];
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void pending.push(Promise.resolve().then(fn)) }));
const settle = async () => { await Promise.all(pending.splice(0)); };

const NAMES = ["Adaeze", "Tolu", "Chinedu", "Funke", "Emeka", "Ngozi"];
const EVENT = { name: "Office party", kind: "company", budget: "10000", date: "2026-12-27", where: "Lekki, Lagos", note: "Bring a smile" };

type Giver = { name: string; token: string };
type Logged = string[];

async function routes() {
  vi.resetModules();
  const tracking = await import("./index");
  const store = await import("./store");
  const memory = await import("./store-memory");
  store.resetTrackStore();
  const db = memory.memoryTrackDb();
  db.draws.clear();
  db.statuses.clear();
  return {
    draw: (await import("@/app/api/draw/route")).POST,
    reveal: (await import("@/app/api/reveal/route")).POST,
    ready: (await import("@/app/api/gift-ready/route")).POST,
    dashboard: (await import("@/app/api/dashboard/[drawId]/route")).GET,
    db,
    tracking,
  };
}
type Routes = Awaited<ReturnType<typeof routes>>;

const post = (url: string, body: object) => new Request(`https://x.test${url}`, { method: "POST", body: JSON.stringify(body) });

async function makeDraw(r: Routes, people = NAMES) {
  const res = await r.draw(post("/api/draw", { event: EVENT, people, ex: [], circle: false, blind: true }));
  const body = await res.json();
  expect(res.status).toBe(200);
  return body as { ok: true; givers: Giver[]; track: { drawId: string; organiserKey: string } };
}

async function board(r: Routes, drawId: string, key: string | null) {
  const headers = key === null ? undefined : { "x-organiser-key": key };
  const res = await r.dashboard(new Request(`https://x.test/api/dashboard/${drawId}`, { headers }), { params: Promise.resolve({ drawId }) });
  const text = await res.text();
  return { status: res.status, text, body: JSON.parse(text) };
}

/** Everything in the memory database, as one string. */
const dump = (r: Routes) => JSON.stringify({ draws: [...r.db.draws.values()], statuses: [...r.db.statuses.values()] });

let logged: Logged;
beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
  vi.stubEnv("PAYSTACK_SECRET_KEY", "");
  vi.stubEnv("AJO_STORE", "memory");
  vi.stubEnv("DRAW_SECRET", "test-draw-secret");
  logged = [];
  for (const m of ["log", "info", "warn", "error", "debug"] as const) {
    vi.spyOn(console, m).mockImplementation((...a: unknown[]) => { logged.push(a.map(String).join(" ")); });
  }
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); pending.splice(0); });

describe("a tracked draw", () => {
  it("stores numbers and times, never names, matches, tokens or links", async () => {
    const r = await routes();
    const d = await makeDraw(r);
    expect(d.track.drawId).toMatch(/^[A-Za-z0-9_-]{16}$/);
    expect(d.track.organiserKey).toMatch(/^[A-Za-z0-9_-]{32}$/);

    for (const g of d.givers) await r.reveal(post("/api/reveal", { token: g.token }));
    await settle();
    await r.ready(post("/api/gift-ready", { token: d.givers[0].token }));

    const stored = dump(r);
    for (const n of NAMES) expect(stored).not.toContain(n);
    for (const g of d.givers) expect(stored).not.toContain(g.token);
    for (const v of [EVENT.name, EVENT.where, EVENT.note, d.track.organiserKey, "http", "/r"]) expect(stored).not.toContain(v);
    // only these columns exist
    expect(Object.keys([...r.db.draws.values()][0]).sort()).toEqual(["created_at", "delete_after", "draw_id", "organiser_key_hash", "people"]);
    expect(Object.keys([...r.db.statuses.values()][0]).sort()).toEqual(["draw_id", "gift_ready_at", "link_index", "opened_at"]);
    expect([...r.db.draws.values()][0].people).toBe(NAMES.length);
  });

  it("a reveal for link 3 updates only index 3, and the reveal never shows the position", async () => {
    const r = await routes();
    const d = await makeDraw(r);
    const res = await r.reveal(post("/api/reveal", { token: d.givers[3].token }));
    const body = await res.json();
    await settle();

    expect(body.ok).toBe(true);
    expect(body.track).toBe(true);
    expect(body.data).not.toHaveProperty("d");
    expect(body.data).not.toHaveProperty("i");
    expect(body.data.g).toBe(NAMES[3]); // the reveal itself still works

    const b = await board(r, d.track.drawId, d.track.organiserKey);
    expect(b.body.statuses.filter((s: { openedAt: string | null }) => s.openedAt).map((s: { i: number }) => s.i)).toEqual([3]);
    expect(b.body.statuses.every((s: { giftReadyAt: string | null }) => s.giftReadyAt === null)).toBe(true);
  });

  it("the first opening is kept; the organiser's preview records nothing", async () => {
    const r = await routes();
    const d = await makeDraw(r);
    await r.reveal(post("/api/reveal", { token: d.givers[1].token, preview: true }));
    await settle();
    expect(r.db.statuses.size).toBe(0);

    await r.reveal(post("/api/reveal", { token: d.givers[1].token }));
    await settle();
    const first = (await board(r, d.track.drawId, d.track.organiserKey)).body.statuses[1].openedAt;
    await new Promise((ok) => setTimeout(ok, 5));
    await r.reveal(post("/api/reveal", { token: d.givers[1].token }));
    await settle();
    expect((await board(r, d.track.drawId, d.track.organiserKey)).body.statuses[1].openedAt).toBe(first);
  });

  it("\"I've got my gift\" marks only that link ready (and opened)", async () => {
    const r = await routes();
    const d = await makeDraw(r);
    const res = await r.ready(post("/api/gift-ready", { token: d.givers[4].token }));
    expect(await res.json()).toEqual({ ok: true });
    const s = (await board(r, d.track.drawId, d.track.organiserKey)).body.statuses;
    expect(s.filter((x: { giftReadyAt: string | null }) => x.giftReadyAt).map((x: { i: number }) => x.i)).toEqual([4]);
    expect(s[4].openedAt).not.toBeNull();
  });

  it("gift-ready refuses a broken or untracked token", async () => {
    const r = await routes();
    expect((await r.ready(post("/api/gift-ready", { token: "nope" }))).status).toBe(400);
    expect((await r.ready(post("/api/gift-ready", {}))).status).toBe(400);
  });
});

describe("the dashboard API", () => {
  it("returns positions and times only: no names, matches, tokens or links", async () => {
    const r = await routes();
    const d = await makeDraw(r);
    for (const g of d.givers.slice(0, 3)) await r.reveal(post("/api/reveal", { token: g.token }));
    await settle();
    await r.ready(post("/api/gift-ready", { token: d.givers[2].token }));

    const b = await board(r, d.track.drawId, d.track.organiserKey);
    expect(b.status).toBe(200);
    expect(Object.keys(b.body).sort()).toEqual(["createdAt", "ok", "people", "statuses"]);
    expect(b.body.people).toBe(NAMES.length);
    expect(b.body.statuses).toHaveLength(NAMES.length);
    for (const s of b.body.statuses) expect(Object.keys(s).sort()).toEqual(["giftReadyAt", "i", "openedAt"]);
    for (const n of NAMES) expect(b.text).not.toContain(n);
    for (const g of d.givers) expect(b.text).not.toContain(g.token);
    for (const v of [EVENT.name, EVENT.where, d.track.organiserKey, "http"]) expect(b.text).not.toContain(v);
  });

  it("answers 404 to a wrong key, a missing key or an unknown draw", async () => {
    const r = await routes();
    const d = await makeDraw(r);
    const other = await makeDraw(r, ["Kunle", "Aisha", "Ifeoma"]);
    expect((await board(r, d.track.drawId, other.track.organiserKey)).status).toBe(404);
    expect((await board(r, d.track.drawId, "x".repeat(32))).status).toBe(404);
    expect((await board(r, d.track.drawId, "")).status).toBe(404);
    expect((await board(r, d.track.drawId, null)).status).toBe(404);
    expect((await board(r, "AAAAAAAAAAAAAAAA", d.track.organiserKey)).status).toBe(404);
    expect((await board(r, "../../etc", d.track.organiserKey)).status).toBe(404);
    const wrong = await board(r, d.track.drawId, other.track.organiserKey);
    expect(wrong.body).toEqual({ ok: false, error: "not_found" });
  });

  it("never logs names, tokens or keys", async () => {
    const r = await routes();
    const d = await makeDraw(r);
    for (const g of d.givers) await r.reveal(post("/api/reveal", { token: g.token }));
    await settle();
    await r.ready(post("/api/gift-ready", { token: d.givers[0].token }));
    await board(r, d.track.drawId, d.track.organiserKey);
    await board(r, d.track.drawId, "wrong");
    const all = logged.join("\n");
    for (const v of [...NAMES, ...d.givers.map((g) => g.token), d.track.organiserKey, d.track.drawId, EVENT.name]) expect(all).not.toContain(v);
  });
});

describe("without tracking storage", () => {
  it("draws, reveals and gift links work as before, with no dashboard", async () => {
    vi.stubEnv("AJO_STORE", "");
    const r = await routes();
    const res = await r.draw(post("/api/draw", { event: EVENT, people: NAMES, ex: [], circle: false, blind: true }));
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body).not.toHaveProperty("track");
    const rv = await (await r.reveal(post("/api/reveal", { token: body.givers[0].token }))).json();
    expect(rv.ok).toBe(true);
    expect(rv).not.toHaveProperty("track");
    expect((await r.ready(post("/api/gift-ready", { token: body.givers[0].token }))).status).toBe(400);
  });
});

describe("cleanup", () => {
  it("deletes a draw and its statuses 60 days after its gift day", async () => {
    const r = await routes();
    const d = await makeDraw(r);
    await r.reveal(post("/api/reveal", { token: d.givers[0].token }));
    await settle();
    expect(await r.tracking.cleanupTracking(new Date("2027-02-24T12:00:00Z"))).toBe(0); // 59 days after
    expect(await r.tracking.cleanupTracking(new Date("2027-02-26T12:00:00Z"))).toBe(1); // 61 days after
    expect(r.db.draws.size).toBe(0);
    expect(r.db.statuses.size).toBe(0);
    expect((await board(r, d.track.drawId, d.track.organiserKey)).status).toBe(404);
  });

  it("deleteAfter: the end of the gift day in Lagos plus 60 days; no date: 60 days from now", async () => {
    const { deleteAfter } = await import("./index");
    const now = new Date("2026-12-21T09:00:00Z");
    expect(deleteAfter("2026-12-27", now)).toBe("2027-02-25T22:59:59.000Z");
    expect(deleteAfter("", now)).toBe("2027-02-19T09:00:00.000Z");
    // a date years ahead counts as a year ahead
    expect(Date.parse(deleteAfter("2099-01-01", now))).toBeLessThanOrEqual(now.getTime() + (366 + 60) * 864e5);
  });
});
