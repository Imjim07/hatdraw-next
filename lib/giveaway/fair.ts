// The giveaway picker's fair draw, run in the browser with Web Crypto (also in Node, for the
// tests). Anyone with the entry list can run it again and get the same winners.
//
//   listHash = SHA-256 of the sorted list joined by "\n" (UTF-8), as lowercase hex.
//   The server makes the seed (32 random bytes, hex) after it has the hash, so the vendor
//   can't choose a seed that suits a favourite.
//   Random numbers: HMAC-SHA256(key = seed bytes, message = the counter as decimal text,
//   "0", "1", "2"…); the first 4 bytes, big-endian, as a whole number. Each number uses the
//   next counter. To pick below n, numbers at or above the largest multiple of n under 2^32
//   are thrown away and the next counter is used (no bias towards the start of the list).
//   The pick: a Fisher–Yates shuffle from the front. For position k = 0, 1, 2…, swap entry
//   k with entry k + rand(n − k); entry k is then the next pick. An entry equal to one
//   already picked (possible only when duplicates were kept) is skipped. The first picks
//   are the winners, in order; the next are the backups, in order.

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string) => new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)));
const subtle = () => globalThis.crypto.subtle;

export const HASH = /^[0-9a-f]{64}$/;

/** The list's fingerprint. `list` must already be sorted (lib/giveaway/entries.ts). */
export async function listHash(list: string[]): Promise<string> {
  return hex(await subtle().digest("SHA-256", enc.encode(list.join("\n"))));
}

/** How many winners and backups a list of `n` entries can give. */
export function pickCounts(n: number, winners: number, backups: number) {
  const w = Math.min(winners, n);
  return { winners: w, backups: Math.min(backups, n - w) };
}

/** A stream of fair whole numbers below a bound, from the seed. */
async function randomStream(seed: string) {
  if (!HASH.test(seed)) throw new Error("bad seed");
  const key = await subtle().importKey("raw", fromHex(seed), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  let counter = 0;
  return async function below(n: number): Promise<number> {
    const limit = 2 ** 32 - (2 ** 32 % n);
    for (;;) {
      const mac = new DataView(await subtle().sign("HMAC", key, enc.encode(String(counter++))));
      const v = mac.getUint32(0, false);
      if (v < limit) return v % n;
    }
  };
}

/** The winners and backups for a sorted list and a seed. */
export async function pick(list: string[], seed: string, winners: number, backups: number): Promise<{ winners: string[]; backups: string[] }> {
  const want = pickCounts(new Set(list).size, winners, backups);
  const total = want.winners + want.backups;
  const below = await randomStream(seed);
  const a = [...list];
  const picked: string[] = [];
  const taken = new Set<string>();
  for (let k = 0; k < a.length && picked.length < total; k++) {
    const j = k + (await below(a.length - k));
    [a[k], a[j]] = [a[j], a[k]];
    if (taken.has(a[k])) continue;
    taken.add(a[k]);
    picked.push(a[k]);
  }
  return { winners: picked.slice(0, want.winners), backups: picked.slice(want.winners) };
}

export type Draw = { listHash: string; entryCount: number; seed: string; winners: string[]; backups: string[] };
export type Check =
  | { ok: true }
  | { ok: false; reason: "list" | "count" | "winners" };

/**
 * "Check this draw": is `list` (sorted) the list this draw was made from, and are the
 * published winners the ones it gives? A changed, added or missing entry changes the hash.
 */
export async function checkDraw(list: string[], d: Draw): Promise<Check> {
  if ((await listHash(list)) !== d.listHash) return { ok: false, reason: "list" };
  if (list.length !== d.entryCount) return { ok: false, reason: "count" };
  const p = await pick(list, d.seed, d.winners.length, d.backups.length);
  const same = (x: string[], y: string[]) => x.length === y.length && x.every((v, i) => v === y[i]);
  if (!same(p.winners, d.winners) || !same(p.backups, d.backups)) return { ok: false, reason: "winners" };
  return { ok: true };
}
