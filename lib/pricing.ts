// Which price a draw of N people pays. Pure: used by the server to set every amount, and by
// the browser only to label things (the server re-checks everything).
import { PRICING } from "./config";

export type Tier = (typeof PRICING.TIERS)[number];
export type TierId = Tier["id"];

/** null = free (up to FREE_MAX people). Throws above the top tier. */
export function tierFor(people: number): Tier | null {
  if (!Number.isInteger(people) || people < 0) throw new RangeError("people must be a whole number");
  if (people <= PRICING.FREE_MAX) return null;
  const t = PRICING.TIERS.find((x) => people >= x.min && people <= x.max);
  if (!t) throw new RangeError(`at most ${PRICING.TIERS[PRICING.TIERS.length - 1].max} people per draw`);
  return t;
}

export const tierById = (id: string): Tier | null => PRICING.TIERS.find((t) => t.id === id) ?? null;

/** Paystack amounts are in kobo. */
export const kobo = (naira: number) => naira * 100;

// ---- Giveaway picker ----
/**
 * What a giveaway costs, by how many entries are in the final list (after duplicates and
 * exclusions). PLACEHOLDER prices, still to be confirmed: change them here only. `price` is
 * in naira; 0 is free. Lists above the last tier's maxEntries are refused. The Year pass
 * covers a giveaway of any size (one of its draws).
 */
export const GIVEAWAY_TIERS = [
  { maxEntries: 300, price: 0 }, // free
  { maxEntries: 3000, price: 1500 },
  { maxEntries: 30000, price: 7500 },
] as const;
export type GiveawayTier = (typeof GIVEAWAY_TIERS)[number] & { id: string };

/** The most entries one giveaway can have. */
export const GIVEAWAY_MAX = GIVEAWAY_TIERS[GIVEAWAY_TIERS.length - 1].maxEntries;

/** The tier a list of `entries` falls in (price 0 = free), or null above GIVEAWAY_MAX. The id ("gw-3000") goes in the payments table. */
export function giveawayTierFor(entries: number): GiveawayTier | null {
  if (!Number.isInteger(entries) || entries < 1) return null;
  const t = GIVEAWAY_TIERS.find((x) => entries <= x.maxEntries);
  return t ? { ...t, id: `gw-${t.maxEntries}` } : null;
}
