// SERVER ONLY. Storage for giveaway draws: the list's fingerprint, how many entries, the
// seed, the rules' numbers, the prize and (set once) the winners. Never the entry list.
// Production: Supabase (service-role key; the table has RLS on and no policies). Local
// development and automated tests: in memory, only with AJO_STORE=memory (the same switch as
// ajo and the dashboard). With neither, the giveaway picker is off (the API says so).

export type GiveawayRow = {
  id: string;
  list_hash: string;
  entry_count: number;
  winners_count: number;
  backups_count: number;
  prize: string | null;
  platform: string | null;
  entry_source: string | null;
  screenshot_count: number | null;
  seed: string;
  winners: string[] | null;
  backups: string[] | null;
  created_at: string;
};

export interface GiveawayStore {
  create(row: Omit<GiveawayRow, "winners" | "backups">): Promise<void>;
  get(id: string): Promise<GiveawayRow | null>;
  /** Sets the winners and backups only if they aren't set yet. False if they already were (or no such draw). */
  setWinners(id: string, winners: string[], backups: string[]): Promise<boolean>;
  /** How many draws have used this list (this one included). */
  countForList(listHash: string): Promise<number>;
  /** Deletes draws made before `before` (ISO). Returns how many went. */
  deleteBefore(before: string): Promise<number>;
}

const g = globalThis as unknown as { __giveawayDb?: Map<string, GiveawayRow> };
/** The in-memory table, for tests that check what was stored. */
export const memoryGiveawayDb = () => (g.__giveawayDb ??= new Map<string, GiveawayRow>());

function memoryStore(): GiveawayStore {
  const db = () => memoryGiveawayDb();
  return {
    async create(r) { if (db().has(r.id)) throw new Error("duplicate"); db().set(r.id, { ...r, winners: null, backups: null }); },
    async get(id) { const r = db().get(id); return r ? structuredClone(r) : null; },
    async setWinners(id, winners, backups) {
      const r = db().get(id);
      if (!r || r.winners) return false;
      r.winners = [...winners]; r.backups = [...backups];
      return true;
    },
    async countForList(h) { let n = 0; for (const r of db().values()) if (r.list_hash === h) n++; return n; },
    async deleteBefore(before) { let n = 0; for (const [id, r] of db()) if (r.created_at < before) { db().delete(id); n++; } return n; },
  };
}

async function supabaseStore(url: string, key: string): Promise<GiveawayStore> {
  const { createClient } = await import("@supabase/supabase-js");
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const must = <T>(r: { data: T | null; error: { message: string } | null }) => { if (r.error) throw new Error(`Supabase: ${r.error.message}`); return r.data as T; };
  const COLS = "id,list_hash,entry_count,winners_count,backups_count,prize,platform,entry_source,screenshot_count,seed,winners,backups,created_at";
  return {
    async create(r) { must(await db.from("giveaways").insert(r)); },
    async get(id) { return must(await db.from("giveaways").select(COLS).eq("id", id).maybeSingle()) as GiveawayRow | null; },
    async setWinners(id, winners, backups) {
      // Atomic: only the first call finds winners still empty.
      const rows = must(await db.from("giveaways").update({ winners, backups }).eq("id", id).is("winners", null).select("id")) as unknown[];
      return rows.length > 0;
    },
    async countForList(h) {
      const r = await db.from("giveaways").select("id", { count: "exact", head: true }).eq("list_hash", h);
      if (r.error) throw new Error(`Supabase: ${r.error.message}`);
      return r.count ?? 0;
    },
    async deleteBefore(before) {
      const gone = must(await db.from("giveaways").delete().lt("created_at", before).select("id")) as unknown[];
      return gone.length;
    },
  };
}

let store: GiveawayStore | null | undefined;
export async function giveawayStore(): Promise<GiveawayStore | null> {
  if (store !== undefined) return store;
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) store = await supabaseStore(url, key);
  else if (process.env.AJO_STORE === "memory") store = memoryStore();
  else store = null;
  return store;
}
/** Tests only: pick the store again from the environment, and empty the memory table. */
export function resetGiveawayStore() { store = undefined; delete g.__giveawayDb; }
