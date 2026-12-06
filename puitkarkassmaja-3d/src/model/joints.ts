import type { ModelBuilder } from "./builder";
import { addPiece, addRun } from "./pieces";
import { rafterXs } from "./roof";
import type { Chase } from "./shared";

/** Generic budget fixings. No brand names. Sections are common shop sizes. */
export function buildJoints(
  b: ModelBuilder,
  L: number,
  W: number,
  yWallTop: number,
  yFloor: number,
  chase: Chase,
  rafterCC: number,
  verge: number,
  windowAt: number,
  windowWidth: number,
  windowSill: number,
) {
  const bolt = (x: number, z: number) => {
    addPiece(b, {
      name: "Ankrupolt M12",
      section: "M12x180",
      color: "#8d9398",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Alustala kinnitus betooni. Aluse all on niiskustõke.",
      cx: x,
      cy: 40,
      cz: z,
      sx: 16,
      sy: 180,
      sz: 16,
    });
  };
  for (let x = 400; x < L - 200; x += 1000) {
    bolt(x, 70);
    bolt(x, W - 70);
    if (x < chase.x0 - 80 || x > chase.x1 + 80) bolt(x, W / 2);
  }
  for (let z = 400; z < W - 200; z += 1000) {
    bolt(70, z);
    bolt(L - 70, z);
  }

  const dpc = (x0: number, x1: number, z: number, axis: "x" | "z") => {
    addRun(b, {
      name: "Niiskustõke vundamendil",
      section: "riba",
      color: "#2c2a28",
      layer: "vundament",
      pile: "vundament",
      kind: "membrane",
      note: "Bituumen- või kummiriba betooni ja alustala vahel",
      axis,
      from: x0,
      to: x1,
      cx: axis === "z" ? z : 0,
      cy: 8,
      cz: axis === "x" ? z : 0,
      sx: axis === "x" ? 1 : 120,
      sy: 4,
      sz: axis === "z" ? 1 : 120,
    });
  };
  dpc(80, L - 80, 40, "x");
  dpc(80, L - 80, W - 40, "x");
  dpc(80, W - 80, 40, "z");
  dpc(80, W - 80, L - 40, "z");

  const { xs } = rafterXs(L, verge, rafterCC, chase);
  for (const x of xs) {
    if (x < 40 || x > L - 40) continue;
    for (const z of [40, W - 40]) {
      addPiece(b, {
        name: "Naelutusnurk",
        section: "90x90",
        color: "#b9c0c4",
        layer: "katus",
        pile: "katus",
        kind: "sheet",
        note: "Sarikas ülemise vöö külge. Kruvid 5×40, tsingitud.",
        cx: x,
        cy: yWallTop + 40,
        cz: z,
        sx: 90,
        sy: 90,
        sz: 3,
      });
      addPiece(b, {
        name: "Puidukruvi 5x40",
        section: "5x40",
        color: "#d7dbde",
        layer: "katus",
        pile: "katus",
        kind: "sheet",
        note: "Nurgiku kinnitus. Sisevuugis akrüül, märjas ruumis silikoon.",
        cx: x,
        cy: yWallTop + 20,
        cz: z,
        sx: 5,
        sy: 40,
        sz: 5,
      });
    }
  }

  const yFlash = yWallTop + 400;
  for (const [sx, sz, cx, cz] of [
    [chase.sx + 160, 40, chase.cx, chase.z0 - 20],
    [chase.sx + 160, 40, chase.cx, chase.z1 + 20],
    [40, chase.sz + 80, chase.x0 - 20, chase.cz],
    [40, chase.sz + 80, chase.x1 + 20, chase.cz],
  ] as const) {
    addPiece(b, {
      name: "Korstnaplekk",
      section: "plekk",
      color: "#9aa3a8",
      layer: "katus",
      pile: "katus",
      kind: "sheet",
      note: "Ülespööre korstna küljes, vesi jookseb aluskattele. Üldine plekktöö, mitte nimeline toode.",
      cx,
      cy: yFlash,
      cz,
      sx,
      sy: 180,
      sz,
    });
  }

  addRun(b, {
    name: "Aurutõkke teip",
    section: "60 mm",
    color: "#f2e7a4",
    layer: "kiled",
    pile: "seinad-kile",
    kind: "membrane",
    note: "Ülekate vähemalt 100 mm, teip katab jätku",
    axis: "x",
    from: 500,
    to: Math.min(L - 500, 2200),
    cx: 0,
    cy: yFloor + 1400,
    cz: 170,
    sx: 1,
    sy: 8,
    sz: 60,
  });
  addPiece(b, {
    name: "Aknatihend",
    section: "akrüül",
    color: "#f7f7f5",
    layer: "aknad",
    pile: "aknad",
    kind: "sheet",
    note: "Akna lengi ja seina vahe. Kuivas ruumis akrüül, märjas ruumis silikoon.",
    cx: windowAt + windowWidth / 2,
    cy: yFloor + windowSill + 8,
    cz: 36,
    sx: Math.max(200, windowWidth - 40),
    sy: 8,
    sz: 12,
  });
}
