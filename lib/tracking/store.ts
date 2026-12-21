// SERVER ONLY. Storage for the organiser dashboard: per draw, its id, the hash of the
// organiser's key and how many people; per link, when it was opened and when its person
// said "I've got my gift". No names, matches, tokens or links: a link is only its position
// in the organiser's own list, which stays on the organiser's device.
// Production: Supabase (service-role key, server only). Local development and automated
// tests: in memory, only with AJO_STORE=memory (the same switch as ajo). With neither,
// tracking is off and draws work exactly as before, without a dashboard.

export type TrackDrawRow = {
  draw_id: string;
  organiser_key_hash: string;
  people: number;
  created_at: string;
  delete_after: string;
};
export type TrackStatusRow = { draw_id: string; link_index: number; opened_at: string | null; gift_ready_at: string | null };

export interface TrackStore {
  createDraw(row: Omit<TrackDrawRow, "created_at">, at: string): Promise<void>;
  getDraw(drawId: string): Promise<TrackDrawRow | null>;
  /** Sets opened_at for (draw, link) unless it's already set. Fails if the draw doesn't exist. */
  markOpened(drawId: string, index: number, at: string): Promise<void>;
  /** Sets gift_ready_at (and opened_at, if it's empty) unless already set. Fails if the draw doesn't exist. */
  markReady(drawId: string, index: number, at: string): Promise<void>;
  statuses(drawId: string): Promise<TrackStatusRow[]>;
  /** Deletes the draws whose delete_after has passed, with their statuses. Returns how many went. */
  deleteExpired(at: string): Promise<number>;
}

let store: TrackStore | null | undefined;

export async function getTrackStore(): Promise<TrackStore | null> {
  if (store !== undefined) return store;
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { SupabaseTrackStore } = await import("./store-supabase");
    store = new SupabaseTrackStore(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  } else if (process.env.AJO_STORE === "memory") {
    const { memoryTrackStore } = await import("./store-memory");
    store = memoryTrackStore();
  } else {
    store = null;
  }
  return store;
}

/** Tests only: pick the store again from the environment. */
export function resetTrackStore() {
  store = undefined;
}
