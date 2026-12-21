import { describe, expect, it } from "vitest";
import { counts, daysUntil, giftDayLabel, lagosDay, peopleRows, progressByDay, statusOf, timeLabel, towardsGiftDay } from "./status";
import type { Board } from "./types";

const person = (n: number) => `Person ${n}`;
const board = (statuses: Board["statuses"], createdAt = "2026-12-15T10:00:00Z"): Board => ({ people: statuses.length, createdAt, statuses });

describe("dates (Lagos, UTC+1)", () => {
  it("lagosDay rolls over at 23:00 UTC", () => {
    expect(lagosDay("2026-12-20T22:59:00Z")).toBe("2026-12-20");
    expect(lagosDay("2026-12-20T23:00:00Z")).toBe("2026-12-21");
  });
  it("daysUntil counts calendar days in Lagos", () => {
    const now = new Date("2026-12-21T10:00:00Z");
    expect(daysUntil("2026-12-27", now)).toBe(6);
    expect(daysUntil("2026-12-21", now)).toBe(0);
    expect(daysUntil("2026-12-20", now)).toBe(-1);
  });
  it("giftDayLabel reads like the cards", () => {
    expect(giftDayLabel("2026-12-26")).toBe("Sat, 26 Dec");
    expect(giftDayLabel("")).toBe("");
    expect(giftDayLabel("27/12/2026")).toBe("");
  });
  it("timeLabel is Lagos time", () => {
    expect(timeLabel("2026-12-21T13:05:00Z")).toBe("21 Dec, 14:05");
    expect(timeLabel("nonsense")).toBe("");
  });
});

describe("statuses", () => {
  it("gift ready beats opened beats sent", () => {
    expect(statusOf({ openedAt: null, giftReadyAt: null })).toBe("sent");
    expect(statusOf({ openedAt: "x", giftReadyAt: null })).toBe("opened");
    expect(statusOf({ openedAt: "x", giftReadyAt: "y" })).toBe("ready");
    expect(statusOf({ openedAt: null, giftReadyAt: "y" })).toBe("ready");
  });

  it("names come from this device, in link order; missing ones are Person n", () => {
    const b = board([
      { i: 0, openedAt: null, giftReadyAt: null },
      { i: 1, openedAt: "2026-12-16T10:00:00Z", giftReadyAt: null },
      { i: 2, openedAt: "2026-12-16T10:00:00Z", giftReadyAt: "2026-12-18T10:00:00Z" },
    ]);
    const rows = peopleRows(b, ["Adaeze", "Tolu"], person);
    expect(rows.map((r) => [r.name, r.status])).toEqual([["Adaeze", "sent"], ["Tolu", "opened"], ["Person 3", "ready"]]);
    expect(peopleRows(b, [], person).map((r) => r.name)).toEqual(["Person 1", "Person 2", "Person 3"]);
    expect(counts(rows)).toEqual({ people: 3, opened: 2, ready: 1 });
  });
});

describe("the chart", () => {
  it("running totals per Lagos day, from the draw's day to today", () => {
    const b = board([
      { i: 0, openedAt: "2026-12-15T12:00:00Z", giftReadyAt: "2026-12-17T09:00:00Z" },
      { i: 1, openedAt: "2026-12-16T23:30:00Z", giftReadyAt: null }, // 17 Dec in Lagos
      { i: 2, openedAt: null, giftReadyAt: null },
    ]);
    expect(progressByDay(b, new Date("2026-12-18T08:00:00Z"))).toEqual([
      { date: "2026-12-15", opened: 1, ready: 0 },
      { date: "2026-12-16", opened: 1, ready: 0 },
      { date: "2026-12-17", opened: 2, ready: 1 },
      { date: "2026-12-18", opened: 2, ready: 1 },
    ]);
  });
  it("one point on the draw's own day (the chart then waits for tomorrow)", () => {
    expect(progressByDay(board([{ i: 0, openedAt: null, giftReadyAt: null }]), new Date("2026-12-15T20:00:00Z"))).toHaveLength(1);
  });
  it("towardsGiftDay goes from 0 on the draw's day to 100 on gift day", () => {
    expect(towardsGiftDay("2026-12-15T10:00:00Z", "2026-12-25", new Date("2026-12-15T12:00:00Z"))).toBe(0);
    expect(towardsGiftDay("2026-12-15T10:00:00Z", "2026-12-25", new Date("2026-12-20T12:00:00Z"))).toBe(50);
    expect(towardsGiftDay("2026-12-15T10:00:00Z", "2026-12-25", new Date("2026-12-30T12:00:00Z"))).toBe(100);
    expect(towardsGiftDay("2026-12-15T10:00:00Z", "", new Date())).toBeNull();
  });
});
