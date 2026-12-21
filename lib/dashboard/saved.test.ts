import { describe, expect, it } from "vitest";
import { cleanDraw, savedFromDraw } from "./saved";

// What the organiser's device keeps (localStorage "kdr-my-draws"): never tokens, links or matches.
describe("saved draws", () => {
  const response = {
    ok: true,
    givers: [{ name: "Adaeze", token: "SECRET-TOKEN-1" }, { name: "Tolu", token: "SECRET-TOKEN-2" }],
    pairs: [["Adaeze", "Tolu"]],
    track: { drawId: "AbCdEfGhIjKlMnOp", organiserKey: "k".repeat(32) },
  };

  it("savedFromDraw keeps only the event, the names in link order, the id and the key", () => {
    const d = savedFromDraw({
      // a careless caller passing the whole response still can't leak tokens or pairs
      ...(response as unknown as { track: typeof response.track }),
      event: { name: "Office party", budget: "₦10,000", date: "2026-12-27", where: "Lekki" },
      names: response.givers.map((g) => g.name),
      plan: { kind: "tier", label: "Mid circle" },
      now: new Date("2026-12-21T10:00:00Z"),
    });
    expect(Object.keys(d).sort()).toEqual(["budget", "createdAt", "drawId", "eventName", "giftDate", "names", "organiserKey", "place", "plan"]);
    expect(d).toMatchObject({ drawId: "AbCdEfGhIjKlMnOp", eventName: "Office party", budget: "10000", giftDate: "2026-12-27", place: "Lekki", names: ["Adaeze", "Tolu"], createdAt: "2026-12-21T10:00:00.000Z" });
    const json = JSON.stringify(d);
    expect(json).not.toContain("SECRET-TOKEN");
    expect(json).not.toMatch(/pairs|token|https?:|\/r#/);
  });

  it("cleanDraw drops anything it doesn't know and refuses a bad id or key", () => {
    expect(cleanDraw({ drawId: "../etc", organiserKey: "" })).toBeNull();
    expect(cleanDraw({ drawId: "abc", organiserKey: "has spaces" })).toBeNull();
    expect(cleanDraw(null)).toBeNull();
    const d = cleanDraw({ drawId: "abc", organiserKey: "", token: "x", giftDate: "tomorrow", names: ["A", 3], plan: { kind: "gold" } })!;
    expect(d).not.toHaveProperty("token");
    expect(d.giftDate).toBe("");
    expect(d.names).toEqual(["A", ""]);
    expect(d.plan).toBeNull();
  });
});
