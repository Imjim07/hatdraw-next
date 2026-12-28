import { BRAND } from "../config";

/**
 * Which draws are live. Turn one on here and the hero's subline (HERO_SUBLINE) and the Start a
 * draw picker (LIVE_INTENTS in ./landing) pick it up with no other change. Re-exported from
 * lib/copy.ts. It lives in its own small module, not in that index, because the hero and the
 * picker would otherwise pull every page's words into their pages.
 */
export const FEATURES = { contribution: true, birthday: false, giveaway: false, secretSanta: true };
export type Feature = keyof typeof FEATURES;

/** Secret Santa season, Lagos time: the only time the hero names Secret Santa. */
export const SANTA_SEASON = { from: { month: 11, day: 1 }, until: { month: 12, day: 25 } };

/** 1 November to 25 December, Lagos time (UTC+1 all year). */
export function inSantaSeason(now: Date): boolean {
  const lagos = new Date(now.getTime() + 3_600_000);
  const at = (lagos.getUTCMonth() + 1) * 100 + lagos.getUTCDate();
  return at >= SANTA_SEASON.from.month * 100 + SANTA_SEASON.from.day && at <= SANTA_SEASON.until.month * 100 + SANTA_SEASON.until.day;
}

/** How each live draw is named in the subline, in the picker's order (Secret Santa last). */
const NAMES: [Feature, string][] = [
  ["contribution", "contribution turns"],
  ["birthday", "birthday buddies"],
  ["giveaway", "giveaway winners"],
  ["secretSanta", "Secret Santa"],
];

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} or ${xs[xs.length - 1]}`);

/**
 * The hero's subline: "The fair way to decide for any group: contribution turns or Secret Santa.
 * <brand> makes the draw, and everyone sees it was fair." The live draws go after the colon;
 * Secret Santa only in season. With none live, the sentence stands on its own.
 */
export function heroSubline(features: Record<Feature, boolean>, santaSeason: boolean): string {
  const live = NAMES.filter(([f]) => features[f] && (f !== "secretSanta" || santaSeason)).map(([, n]) => n);
  return `The fair way to decide for any group${live.length ? `: ${list(live)}` : ""}. ${BRAND.name} makes the draw, and everyone sees it was fair.`;
}

/**
 * Both versions, built from FEATURES. The page shows `inSeason` from 1 November to 25 December
 * (Lagos time) and `outOfSeason` otherwise; a script sets <html data-santa-season> before the
 * first paint (app/layout.tsx), so the right one shows with no flash on a cached page.
 */
export const HERO_SUBLINE = {
  inSeason: heroSubline(FEATURES, true),
  outOfSeason: heroSubline(FEATURES, false),
};
