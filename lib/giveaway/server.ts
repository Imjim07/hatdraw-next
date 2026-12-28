// SERVER ONLY. The giveaway picker's server side: start a draw (seed, record, redraw count)
// and record its winners once. It never sees the entry list: only its fingerprint and size.
import { randomBytes } from "node:crypto";
import { HASH } from "./fair";
import { giveawayStore, type GiveawayRow } from "./store";

export const PLATFORMS = ["instagram", "social", "list"] as const;
export type Platform = (typeof PLATFORMS)[number];
/** How the organiser added the entries: a label for the result page, never the entries. */
export const ENTRY_SOURCES = ["paste", "file", "typed", "screenshots"] as const;
export type EntrySource = (typeof ENTRY_SOURCES)[number];
export const MAX_SCREENSHOTS = 1000;
export const MAX_WINNERS = 20, MAX_BACKUPS = 5;
/** Rows go after 90 days (the daily cleanup cron). */
export const KEEP_DAYS = 90;
/** A short id for the result page's address (/g/xxxxxxxxxx). */
export const GIVEAWAY_ID = /^[A-Za-z0-9_-]{10}$/;
export const newGiveawayId = () => randomBytes(8).toString("base64url").slice(0, 10);

export type PublicGiveaway = {
  id: string; listHash: string; entryCount: number; winnersCount: number; backupsCount: number;
  prize: string | null; platform: Platform | null;
  entrySource: EntrySource | null; screenshotCount: number | null; seed: string; createdAt: string;
  winners: string[] | null; backups: string[] | null;
  /** How many draws have used this same entry list. */
  drawsForList: number;
};

export type NewDraw = { listHash: string; entryCount: number; winners: number; backups: number; prize: string; platform: Platform; entrySource: EntrySource | null; screenshotCount: number | null };

/** Checks what the browser sent. Null if anything is off. */
export function parseNewDraw(b: Record<string, unknown>, maxEntries: number): NewDraw | null {
  const int = (v: unknown) => (typeof v === "number" && Number.isInteger(v) ? v : NaN);
  const entryCount = int(b.entryCount), winners = int(b.winners), backups = int(b.backups ?? 0);
  if (typeof b.listHash !== "string" || !HASH.test(b.listHash)) return null;
  if (!(entryCount >= 1 && entryCount <= maxEntries)) return null;
  if (!(winners >= 1 && winners <= MAX_WINNERS && winners <= entryCount)) return null;
  if (!(backups >= 0 && backups <= MAX_BACKUPS)) return null;
  const platform = PLATFORMS.includes(b.platform as Platform) ? (b.platform as Platform) : "list";
  const prize = typeof b.prize === "string" ? b.prize.normalize("NFC").replace(/\s+/g, " ").trim().slice(0, 80) : "";
  const entrySource = ENTRY_SOURCES.includes(b.entrySource as EntrySource) ? (b.entrySource as EntrySource) : null;
  const shots = int(b.screenshotCount);
  const screenshotCount = entrySource === "screenshots" && shots >= 1 && shots <= MAX_SCREENSHOTS ? shots : null;
  return { listHash: b.listHash, entryCount, winners, backups, prize, platform, entrySource, screenshotCount };
}

export async function createGiveaway(d: NewDraw, at = new Date()) {
  const s = await giveawayStore();
  if (!s) return null;
  const row = {
    id: newGiveawayId(), list_hash: d.listHash, entry_count: d.entryCount, winners_count: d.winners, backups_count: d.backups,
    prize: d.prize || null, platform: d.platform, entry_source: d.entrySource, screenshot_count: d.screenshotCount, seed: randomBytes(32).toString("hex"), created_at: at.toISOString(),
  };
  await s.create(row);
  const drawNumberForList = await s.countForList(d.listHash);
  return { id: row.id, seed: row.seed, createdAt: row.created_at, drawNumberForList };
}

/** A pick is a list of distinct entries, each a short line of text. */
function validPick(v: unknown, max: number): v is string[] {
  return Array.isArray(v) && v.length <= max && v.every((x) => typeof x === "string" && x.length > 0 && x.length <= 80 && !/[\r\n]/.test(x));
}

export type SetResult = "ok" | "not_found" | "already_set" | "invalid";
export async function setGiveawayWinners(id: string, winners: unknown, backups: unknown): Promise<SetResult> {
  const s = await giveawayStore();
  if (!s || !GIVEAWAY_ID.test(id)) return "not_found";
  const row = await s.get(id);
  if (!row) return "not_found";
  if (row.winners) return "already_set";
  const b = backups ?? [];
  if (!validPick(winners, row.winners_count) || !validPick(b, row.backups_count) || winners.length < 1) return "invalid";
  if (new Set([...winners, ...b]).size !== winners.length + b.length || winners.length + b.length > row.entry_count) return "invalid";
  return (await s.setWinners(id, winners, b)) ? "ok" : "already_set";
}

const toPublic = (r: GiveawayRow, drawsForList: number): PublicGiveaway => ({
  id: r.id, listHash: r.list_hash, entryCount: r.entry_count, winnersCount: r.winners_count, backupsCount: r.backups_count,
  prize: r.prize, platform: (r.platform as Platform | null) ?? null,
  entrySource: (r.entry_source as EntrySource | null) ?? null, screenshotCount: r.screenshot_count ?? null, seed: r.seed, createdAt: r.created_at,
  winners: r.winners, backups: r.backups, drawsForList,
});

export async function getGiveaway(id: string): Promise<PublicGiveaway | null> {
  if (!GIVEAWAY_ID.test(id)) return null;
  const s = await giveawayStore();
  if (!s) return null;
  const r = await s.get(id);
  return r ? toPublic(r, await s.countForList(r.list_hash)) : null;
}

export async function cleanupGiveaways(at = new Date()): Promise<number> {
  const s = await giveawayStore();
  if (!s) return 0;
  return s.deleteBefore(new Date(at.getTime() - KEEP_DAYS * 86_400_000).toISOString());
}
