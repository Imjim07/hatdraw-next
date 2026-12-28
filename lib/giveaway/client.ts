// Browser side of a giveaway draw: what is sent to the server, and the steps in order.
// The request is built here, from the fingerprint and the numbers only, so the entry list
// can't reach the server by accident (lib/giveaway/giveaway.test.ts checks the exact keys).
import { listHash, pick } from "./fair";
import type { EntrySource, Platform } from "./server";

export type DrawSettings = { winners: number; backups: number; prize: string; platform: Platform; entrySource?: EntrySource; screenshotCount?: number };
export type Payment = { reference?: string; passCode?: string };

/** The body of POST /api/giveaway/draw. Never includes the list. */
export function drawRequest(hash: string, entryCount: number, s: DrawSettings, pay: Payment = {}) {
  return {
    listHash: hash, entryCount, winners: s.winners, backups: s.backups, prize: s.prize, platform: s.platform,
    ...(s.entrySource ? { entrySource: s.entrySource } : {}),
    ...(s.entrySource === "screenshots" && s.screenshotCount ? { screenshotCount: s.screenshotCount } : {}),
    ...(pay.reference ? { reference: pay.reference } : {}),
    ...(pay.passCode ? { passCode: pay.passCode } : {}),
  };
}

type Post = (path: string, body: object) => Promise<{ status: number; body: Record<string, unknown> | null }>;
export const postJson: Post = async (path, body) => {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  let j: Record<string, unknown> | null = null;
  try { j = await r.json(); } catch {}
  return { status: r.status, body: j };
};

export type DrawOutcome =
  | { ok: true; id: string; winners: string[]; backups: string[] }
  | { ok: false; error: string; status: number; body: Record<string, unknown> | null };

/**
 * Runs a draw: fingerprint the sorted list, get a seed for it, pick from (list, seed), and
 * post the picks once. `list` must be the final, sorted list (cleanEntries).
 */
export async function runGiveaway(list: string[], s: DrawSettings, pay: Payment = {}, post: Post = postJson): Promise<DrawOutcome> {
  const hash = await listHash(list);
  const started = await post("/api/giveaway/draw", drawRequest(hash, list.length, s, pay));
  const b = started.body;
  if (!b?.ok) return { ok: false, error: String(b?.error ?? "server_error"), status: started.status, body: b };
  const id = String(b.id), seed = String(b.seed);
  const picked = await pick(list, seed, s.winners, s.backups);
  const done = await post(`/api/giveaway/${encodeURIComponent(id)}/winners`, picked);
  if (!done.body?.ok) return { ok: false, error: String(done.body?.error ?? "server_error"), status: done.status, body: done.body };
  return { ok: true, id, ...picked };
}

/** The finished list, kept on this device so the vendor can download and share it later. */
export const listKey = (id: string) => `kdr-gw-list:${id}`;
