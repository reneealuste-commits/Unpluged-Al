import { describe, expect, it } from "vitest";
import { clampWallAt, lockEnd, snapAxis, wallFromEnds, wallLength } from "./wallEdit";

describe("wall editing", () => {
  it("snaps to the 100 mm grid and to a nearby wall", () => {
    expect(snapAxis(149, [])).toBe(100);
    expect(snapAxis(240, [250])).toBe(250);
    expect(snapAxis(400, [250])).toBe(400);
  });

  it("locks a new wall to horizontal or vertical", () => {
    const start = { x: 1000, z: 2000 };
    expect(lockEnd(start, { x: 3200, z: 2300 }, [], [])).toEqual({ x: 3200, z: 2000 });
    expect(lockEnd(start, { x: 1100, z: 3600 }, [], [])).toEqual({ x: 1000, z: 3600 });
    const horizontal = wallFromEnds(start, { x: 3200, z: 2000 });
    expect(horizontal).toEqual({ along: "x", at: 2000, from: 1000, to: 3200 });
    expect(wallLength(horizontal!)).toBe(2200);
    expect(wallFromEnds(start, { x: 1100, z: 2000 })).toBeNull();
  });

  it("keeps a nudged wall inside the outer walls", () => {
    expect(clampWallAt("z", 50, 5000, 4000)).toBe(180);
    expect(clampWallAt("z", 4900, 5000, 4000)).toBe(4820);
    expect(clampWallAt("x", 2000, 5000, 4000)).toBe(2000);
  });
});
