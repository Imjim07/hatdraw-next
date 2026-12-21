// SERVER ONLY. The organiser dashboard: which reveal links have been opened, and who has
// said "I've got my gift". "We don't keep your list. Even you can't see who got who." still
// holds: nothing here is a name, a match, a token or a link. A link is only its position
// (0..n-1) in the organiser's list, which stays on the organiser's device; the organiser's
// key is stored only as a SHA-256 hash. Statuses go 60 days after the gift day.
// Recording never throws: tracking must never break a draw or a reveal.
import type { Board } from "@/lib/dashboard/types";
import type { DrawTrack } from "@/lib/types";
import { DRAW_ID, hashKey, keyMatches, newDrawId, newOrganiserKey } from "./ids";
import { getTrackStore } from "./store";

export const KEEP_DAYS = 60;
const DAY = 864e5;
const MAX_LINKS = 500;

/** When a draw's statuses are deleted: 60 days after its gift day (the end of that day in
 *  Lagos), or 60 days after the draw when it has no date. A date more than a year ahead
 *  counts as a year ahead. */
export function deleteAfter(giftDate: string, now: Date): string {
  const end = /^\d{4}-\d{2}-\d{2}$/.test(giftDate) ? Date.parse(`${giftDate}T23:59:59+01:00`) : NaN;
  const base = Number.isNaN(end) ? now.getTime() : Math.min(end, now.getTime() + 366 * DAY);
  return new Date(base + KEEP_DAYS * DAY).toISOString();
}

const validLink = (drawId: unknown, index: unknown): index is number =>
  typeof drawId === "string" && DRAW_ID.test(drawId) && Number.isInteger(index) && (index as number) >= 0 && (index as number) < MAX_LINKS;

/** A new draw for the dashboard, or null when tracking storage isn't available (the draw goes ahead untracked). */
export async function startTracking(people: number, giftDate: string, now = new Date()): Promise<DrawTrack | null> {
  try {
    const s = await getTrackStore();
    if (!s) return null;
    const drawId = newDrawId(), organiserKey = newOrganiserKey();
    await s.createDraw({ draw_id: drawId, organiser_key_hash: hashKey(organiserKey), people, delete_after: deleteAfter(giftDate, now) }, now.toISOString());
    return { drawId, organiserKey };
  } catch {
    console.error("[track] start_failed"); // a fixed code: never ids, keys or anything from the request
    return null;
  }
}

/** A reveal link was opened (the first time is kept). */
export async function recordOpened(drawId: unknown, index: unknown, at = new Date()): Promise<void> {
  if (!validLink(drawId, index)) return;
  try {
    const s = await getTrackStore();
    if (s) await s.markOpened(drawId as string, index, at.toISOString());
  } catch {
    console.error("[track] open_failed");
  }
}

/** "I've got my gift" (marks the link opened too). False if it couldn't be saved. */
export async function recordReady(drawId: unknown, index: unknown, at = new Date()): Promise<boolean> {
  if (!validLink(drawId, index)) return false;
  try {
    const s = await getTrackStore();
    if (!s) return false;
    await s.markReady(drawId as string, index, at.toISOString());
    return true;
  } catch {
    console.error("[track] ready_failed");
    return false;
  }
}

/** The dashboard for a draw, or null when the id or the key is wrong (the API answers 404 for both).
 *  A Board is counts and times by position: nothing else leaves the server. */
export async function readBoard(drawId: string, key: string): Promise<Board | null> {
  if (!DRAW_ID.test(drawId)) return null;
  const s = await getTrackStore();
  if (!s) return null;
  const d = await s.getDraw(drawId);
  if (!d || !keyMatches(d.organiser_key_hash, key)) return null;
  const by = new Map((await s.statuses(drawId)).map((r) => [r.link_index, r]));
  return {
    people: d.people,
    createdAt: d.created_at,
    statuses: Array.from({ length: d.people }, (_, i) => ({ i, openedAt: by.get(i)?.opened_at ?? null, giftReadyAt: by.get(i)?.gift_ready_at ?? null })),
  };
}

/** For the daily cleanup cron: deletes draws 60 days after their gift day. */
export async function cleanupTracking(at = new Date()): Promise<number> {
  const s = await getTrackStore();
  return s ? s.deleteExpired(at.toISOString()) : 0;
}
