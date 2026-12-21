// SERVER ONLY. TrackStore backed by Supabase, using the service-role key (the tables have
// RLS on and no policies, so nothing else can read or write them).
// Never import this from a client component: the key bypasses RLS.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { TrackDrawRow, TrackStatusRow, TrackStore } from "./store";

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(`Supabase: ${res.error.message}`);
  return res.data as T;
}

export class SupabaseTrackStore implements TrackStore {
  private db: SupabaseClient;
  constructor(url: string, serviceRoleKey: string) {
    this.db = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  }

  async createDraw(r: Omit<TrackDrawRow, "created_at">, at: string) {
    must(await this.db.from("draws").insert({ ...r, created_at: at }));
  }
  async getDraw(d: string) {
    return must(await this.db.from("draws").select("draw_id,organiser_key_hash,people,created_at,delete_after").eq("draw_id", d).maybeSingle()) as TrackDrawRow | null;
  }
  async markOpened(d: string, i: number, at: string) {
    // Only the first open counts: an existing row is left as it is.
    must(await this.db.from("draw_status").upsert({ draw_id: d, link_index: i, opened_at: at }, { onConflict: "draw_id,link_index", ignoreDuplicates: true }));
  }
  async markReady(d: string, i: number, at: string) {
    await this.markOpened(d, i, at); // the row now exists, with opened_at set
    must(await this.db.from("draw_status").update({ gift_ready_at: at }).eq("draw_id", d).eq("link_index", i).is("gift_ready_at", null));
  }
  async statuses(d: string) {
    return must(await this.db.from("draw_status").select("draw_id,link_index,opened_at,gift_ready_at").eq("draw_id", d)) as TrackStatusRow[];
  }
  async deleteExpired(at: string) {
    const gone = must(await this.db.from("draws").delete().lt("delete_after", at).select("draw_id")) as { draw_id: string }[];
    return gone.length;
  }
}
