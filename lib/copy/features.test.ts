import { describe, expect, it } from "vitest";
import { BRAND } from "../config";
import { FEATURES, HERO_SUBLINE, heroSubline, inSantaSeason } from "./features";
import { LIVE_INTENTS, liveIntents } from "./landing";

const all = { contribution: true, birthday: true, giveaway: true, secretSanta: true };
const none = { contribution: false, birthday: false, giveaway: false, secretSanta: false };

describe("hero subline", () => {
  it("names the live draws after the colon, Secret Santa last and only in season", () => {
    expect(heroSubline(all, true)).toBe(`The fair way to decide for any group: contribution turns, birthday buddies, giveaway winners or Secret Santa. ${BRAND.name} makes the draw, and everyone sees it was fair.`);
    expect(heroSubline(all, false)).toBe(`The fair way to decide for any group: contribution turns, birthday buddies or giveaway winners. ${BRAND.name} makes the draw, and everyone sees it was fair.`);
    expect(heroSubline({ ...none, contribution: true }, false)).toBe(`The fair way to decide for any group: contribution turns. ${BRAND.name} makes the draw, and everyone sees it was fair.`);
  });
  it("with nothing live (or only Secret Santa out of season), the sentence stands on its own", () => {
    const plain = `The fair way to decide for any group. ${BRAND.name} makes the draw, and everyone sees it was fair.`;
    expect(heroSubline(none, true)).toBe(plain);
    expect(heroSubline({ ...none, secretSanta: true }, false)).toBe(plain);
  });
  it("is built from FEATURES", () => {
    expect(HERO_SUBLINE).toEqual({ inSeason: heroSubline(FEATURES, true), outOfSeason: heroSubline(FEATURES, false) });
  });
});

describe("Secret Santa season: 1 November to 25 December, Lagos time", () => {
  it("in season", () => {
    expect(inSantaSeason(new Date("2026-11-01T00:30:00+01:00"))).toBe(true);
    expect(inSantaSeason(new Date("2026-12-25T23:59:00+01:00"))).toBe(true);
    expect(inSantaSeason(new Date("2026-10-31T23:30:00Z"))).toBe(true); // already 1 Nov in Lagos
  });
  it("out of season", () => {
    expect(inSantaSeason(new Date("2026-10-31T23:59:00+01:00"))).toBe(false);
    expect(inSantaSeason(new Date("2026-12-26T00:01:00+01:00"))).toBe(false);
    expect(inSantaSeason(new Date("2027-06-15T12:00:00+01:00"))).toBe(false);
  });
});

describe("the Start a draw picker", () => {
  it("lists only live draws (Find a gift always), Secret Santa last", () => {
    expect(liveIntents(all).map((i) => i.id)).toEqual(["ajo", "birthday", "giveaway", "gifts", "secret-santa"]);
    expect(liveIntents(none).map((i) => i.id)).toEqual(["gifts"]);
    expect(liveIntents({ ...none, giveaway: true }).map((i) => i.id)).toEqual(["giveaway", "gifts"]);
  });
  it("follows FEATURES", () => {
    expect(LIVE_INTENTS).toEqual(liveIntents(FEATURES));
  });
});
