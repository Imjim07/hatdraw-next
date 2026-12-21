// SERVER ONLY. In-memory TrackStore for local development and automated tests
// (AJO_STORE=memory). Data lives in this server process and vanishes on restart.
import type { TrackDrawRow, TrackStatusRow, TrackStore } from "./store";

type Db = { draws: Map<string, TrackDrawRow>; statuses: Map<string, TrackStatusRow> };
const g = globalThis as unknown as { __trackMemoryDb?: Db };

/** The whole in-memory database, for tests that check what was stored. */
export const memoryTrackDb = (): Db => (g.__trackMemoryDb ??= { draws: new Map(), statuses: new Map() });

export function memoryTrackStore(): TrackStore {
  const db = memoryTrackDb();
  const k = (d: string, i: number) => `${d}:${i}`;
  // Like the foreign key in the database: statuses only for draws that exist.
  const row = (d: string, i: number) => {
    if (!db.draws.has(d)) throw new Error("draw not found");
    let r = db.statuses.get(k(d, i));
    if (!r) db.statuses.set(k(d, i), (r = { draw_id: d, link_index: i, opened_at: null, gift_ready_at: null }));
    return r;
  };
  return {
    async createDraw(r, at) {
      if (db.draws.has(r.draw_id)) throw new Error("duplicate draw");
      db.draws.set(r.draw_id, { ...r, created_at: at });
    },
    async getDraw(d) {
      const r = db.draws.get(d);
      return r ? { ...r } : null;
    },
    async markOpened(d, i, at) {
      const r = row(d, i);
      r.opened_at ??= at;
    },
    async markReady(d, i, at) {
      const r = row(d, i);
      r.opened_at ??= at;
      r.gift_ready_at ??= at;
    },
    async statuses(d) {
      return [...db.statuses.values()].filter((r) => r.draw_id === d).map((r) => ({ ...r }));
    },
    async deleteExpired(at) {
      let n = 0;
      for (const [id, r] of db.draws) {
        if (r.delete_after >= at) continue;
        db.draws.delete(id);
        for (const [key, s] of db.statuses) if (s.draw_id === id) db.statuses.delete(key);
        n++;
      }
      return n;
    },
  };
}
