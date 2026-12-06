import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS } from "./constants";
import { generateHouse } from "./generate";
import { computeQuantities, withWaste } from "./quantities";

const NAMES = [
  "Katusesarikad 50x150",
  "Aluskate",
  "Latt 25x50",
  "Roovlatt 50x50",
  "Katusekate",
  "Tuuletõke",
  "Pruss 50x50",
  "Sisevoodrilaud",
  "Laetalad 50x200",
  "Terassi sarikad 50x100",
  "Uksed, Aknad",
  "Pruss 100x100",
  "Põranda alustoed 50x100 immutatud puidust",
  "Põrandalaud 28x95 immutatud puidust",
  "Välisvoodrilaud",
  "Tuuletõkkeplaat",
  "Pruss 50x100",
  "Aurutõkkepaber",
  "Pruss 50x150",
  "Alustala 100x200",
  "Põrandalaud 28x95",
  "Soojustusmaterjalid",
  "Põrandatalad 63x200",
  "Laud 25x100",
];

describe("generateHouse", () => {
  const model = generateHouse(DEFAULT_PARAMS);

  it("includes every labelled member from the diagram", () => {
    const have = new Set(model.members.map((m) => m.name));
    for (const name of NAMES) expect(have.has(name), name).toBe(true);
  });

  it("keeps every box finite and positive", () => {
    for (const m of model.members) {
      expect(Number.isFinite(m.volumeM3)).toBe(true);
      for (const box of m.boxes) {
        for (const n of [...box.position, ...box.size, ...box.rotation]) {
          expect(Number.isFinite(n)).toBe(true);
        }
        for (const s of box.size) expect(s).toBeGreaterThan(0);
      }
      for (const prism of m.prisms) {
        expect(prism.base).toBeGreaterThan(0);
        expect(prism.height).toBeGreaterThan(0);
        expect(prism.depth).toBeGreaterThan(0);
      }
    }
  });

  it("derives the cut list from the same members", () => {
    const q = computeQuantities(model.members);
    const direct = model.members.filter((m) => m.kind === "timber").reduce((s, m) => s + m.volumeM3, 0);
    expect(q.timberVolumeM3).toBeCloseTo(direct, 6);
    for (const group of q.timber) {
      const rowVolume = group.rows.reduce((sum, row) => sum + row.volumeM3, 0);
      expect(rowVolume).toBeCloseTo(group.volumeM3, 6);
    }
    expect(q.timberCount).toBeGreaterThan(100);
    expect(q.areas.find((a) => a.name === "Katusekate")!.areaM2).toBeGreaterThan(20);
    expect(q.areas.find((a) => a.name === "Soojustusmaterjalid")!.volumeM3).toBeGreaterThan(5);
    expect(q.openings.some((o) => o.note.includes("3 ruutu"))).toBe(true);
    expect(q.openings.some((o) => o.note.includes("Välisuks"))).toBe(true);
    expect(withWaste(10, 10)).toBeCloseTo(11, 6);
  });

  it("rebuilds when the length changes", () => {
    const longer = generateHouse({ ...DEFAULT_PARAMS, length: 12000 });
    expect(longer.stats.memberCount).not.toBe(model.stats.memberCount);
    expect(longer.stats.rafterLengthMm).toBe(model.stats.rafterLengthMm);
  });

  it("places the house above the ground and keeps the terrace on the left", () => {
    let minY = Infinity;
    let minX = Infinity;
    for (const m of model.members) {
      for (const box of m.boxes) {
        minY = Math.min(minY, box.position[1] - box.size[1] / 2);
        minX = Math.min(minX, box.position[0] - box.size[0] / 2);
      }
    }
    expect(minY).toBeGreaterThan(-0.05);
    expect(minX).toBeLessThan(-model.params.length / 2000);
  });
});
