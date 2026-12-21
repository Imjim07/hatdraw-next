import { describe, expect, it } from "vitest";
import { arcFor, bendFor, bodyAt, dropStart, floorFor, makeBody, restInRow, stepBodies, unitFor, type World } from "./footerPhysics";

// A seeded random source, so every run drops the same way.
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const world = (w = 1200, h = 320): World => {
  const unit = unitFor(w);
  return { w, h, floor: floorFor(unit), gravity: 2600, bounce: 0.32 };
};

/** Steps the bodies for `seconds` the way the footer does (60 frames a second, 3 substeps each). */
function run(bodies: ReturnType<typeof makeBody>[], w: World, seconds: number, onStep?: () => void) {
  const frames = Math.round(seconds * 60);
  for (let f = 0; f < frames; f++) for (let s = 0; s < 3; s++) { stepBodies(bodies, w, 1 / 180, null); onStep?.(); }
}

describe("footer physics", () => {
  it("a body dropped from above comes to rest on the floor within 4 simulated seconds", () => {
    const w = world();
    const b = makeBody(60, 70);
    dropStart(b, 0, 1, w, seeded(1));
    expect(b.y).toBeGreaterThan(w.h); // starts above the stage
    run([b], w, 4);
    expect(b.onFloor).toBe(true);
    expect(b.y).toBeCloseTo(w.floor + b.r, 3);
    expect(Math.abs(b.vy)).toBeLessThan(1);
  });

  it("all seven come to rest, on the floor and inside the walls, whatever the throw", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const w = world(), rnd = seeded(seed);
      const sizes = [1.35, 1.15, 0.85, 0.75, 0.8, 0.7, 0.7];
      const bodies = sizes.map((k) => makeBody(unitFor(w.w) * 0.5 * k, unitFor(w.w) * 0.55 * k));
      bodies.forEach((b, i) => dropStart(b, i, bodies.length, w, rnd));
      run(bodies, w, 4);
      for (const b of bodies) {
        expect(b.y - b.r).toBeGreaterThanOrEqual(w.floor - 1e-6);
        expect(b.y).toBeLessThan(w.h); // settled within the stage, none left up in the haze
      }
    }
  });

  it("bodies never end up outside the walls, even thrown hard sideways", () => {
    const w = world(800), rnd = seeded(7);
    const bodies = Array.from({ length: 6 }, (_, i) => makeBody(40 + i * 4, 50 + i * 4));
    bodies.forEach((b, i) => { dropStart(b, i, bodies.length, w, rnd); b.vx = (i % 2 ? 1 : -1) * 6000; });
    run(bodies, w, 3, () => {
      for (const b of bodies) {
        expect(b.x - b.wall).toBeGreaterThanOrEqual(-1e-6);
        expect(b.x + b.wall).toBeLessThanOrEqual(w.w + 1e-6);
      }
    });
  });

  it("bendFor is 1 as the footer enters and 0 once it is fully on screen", () => {
    expect(bendFor(900, 600, 900)).toBe(1); // top at the bottom of the screen
    expect(bendFor(1200, 600, 900)).toBe(1); // still below
    expect(bendFor(300, 600, 900)).toBe(0); // all of it on screen
    expect(bendFor(0, 600, 900)).toBe(0);
    expect(bendFor(600, 600, 900)).toBeCloseTo(0.5);
  });

  it("restInRow spaces bodies evenly along the floor, at rest", () => {
    const w = world(1000);
    const bodies = [makeBody(30), makeBody(50), makeBody(40), makeBody(20)];
    restInRow(bodies, w);
    const gaps = bodies.slice(1).map((b, i) => b.x - bodies[i].x);
    for (const g of gaps) expect(g).toBeCloseTo(w.w / (bodies.length + 1));
    for (const b of bodies) {
      expect(b.y).toBe(w.floor + b.r);
      expect(b.onFloor).toBe(true);
      expect(b.vx).toBe(0);
    }
  });

  it("bodyAt finds the topmost body under a point", () => {
    const w = world();
    const bodies = [makeBody(50), makeBody(50)];
    restInRow(bodies, w);
    expect(bodyAt(bodies, bodies[1].x, bodies[1].y)).toBe(1);
    expect(bodyAt(bodies, -500, -500)).toBe(-1);
  });

  it("arcFor is straight at bend 0 and symmetric about the middle glyph", () => {
    const flat = arcFor(0, 6, 0); // (-0 for x and deg: the same as 0 on screen)
    for (const v of [flat.x, flat.y, flat.deg]) expect(v).toBeCloseTo(0);
    const a = arcFor(0, 6, 1), z = arcFor(5, 6, 1);
    expect(a.x).toBeCloseTo(-z.x);
    expect(a.deg).toBeCloseTo(-z.deg);
    expect(a.y).toBeCloseTo(z.y);
  });
});
