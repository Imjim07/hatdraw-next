import { describe, expect, it } from "vitest";
import { christmasIsClose } from "./weather";

describe("snow near Christmas (Lagos time)", () => {
  it("snows from 1 to 26 December", () => {
    expect(christmasIsClose(new Date("2026-12-01T00:30:00+01:00"))).toBe(true);
    expect(christmasIsClose(new Date("2026-12-25T12:00:00+01:00"))).toBe(true);
    expect(christmasIsClose(new Date("2026-12-26T23:59:00+01:00"))).toBe(true);
  });
  it("not in November, after Boxing Day, or mid-year", () => {
    expect(christmasIsClose(new Date("2026-11-30T23:59:00+01:00"))).toBe(false);
    expect(christmasIsClose(new Date("2026-12-27T00:01:00+01:00"))).toBe(false);
    expect(christmasIsClose(new Date("2027-01-05T12:00:00+01:00"))).toBe(false);
    expect(christmasIsClose(new Date("2027-07-15T12:00:00+01:00"))).toBe(false);
  });
  it("uses Lagos time, not the server's: 23:30 UTC on 30 Nov is already 1 Dec in Lagos", () => {
    expect(christmasIsClose(new Date("2026-11-30T23:30:00Z"))).toBe(true);
  });
});
