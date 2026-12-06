import type { ModelBuilder } from "./builder";
import { C } from "./constants";
import { addPiece, addRun } from "./pieces";

export interface WetBox {
  name: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  yFloor: number;
  height: number;
}

/** Layered wet-room build-up inside an already framed timber room. */
export function buildWetRoom(b: ModelBuilder, room: WetBox) {
  const { x0, x1, z0, z1, yFloor } = room;
  const height = Math.max(0, room.height);
  if (x1 - x0 < 700 || z1 - z0 < 700 || height < 400) return;
  const note = room.name;
  nogginRun(b, x0, x1, z0 + 50, yFloor, height, "x", note);
  nogginRun(b, x0, x1, z1 - 50, yFloor, height, "x", note);
  nogginRun(b, z0, z1, x0 + 50, yFloor, height, "z", note);
  nogginRun(b, z0, z1, x1 - 50, yFloor, height, "z", note);

  sheet(b, "Märgruumiplaat", "12 mm", "sheet", C.lining, x0, x1, z0 + 16, yFloor, height, "x", 12, note);
  sheet(b, "Märgruumiplaat", "12 mm", "sheet", C.lining, x0, x1, z1 - 16, yFloor, height, "x", 12, note);
  sheet(b, "Märgruumiplaat", "12 mm", "sheet", C.lining, z0, z1, x0 + 16, yFloor, height, "z", 12, note);
  sheet(b, "Märgruumiplaat", "12 mm", "sheet", C.lining, z0, z1, x1 - 16, yFloor, height, "z", 12, note);
  sheet(b, "Krunt", "1 kiht", "sheet", "#efe6c9", x0, x1, z0 + 22, yFloor, height, "x", 2, `${note}, alus`);
  sheet(b, "Krunt", "1 kiht", "sheet", "#efe6c9", x0, x1, z1 - 22, yFloor, height, "x", 2, `${note}, alus`);
  sheet(b, "Krunt", "1 kiht", "sheet", "#efe6c9", z0, z1, x0 + 22, yFloor, height, "z", 2, `${note}, alus`);
  sheet(b, "Krunt", "1 kiht", "sheet", "#efe6c9", z0, z1, x1 - 22, yFloor, height, "z", 2, `${note}, alus`);

  const floorArea = ((x1 - x0) * (z1 - z0)) / 1e6;
  b.add({
    name: "Aluspõrand",
    section: "22 mm",
    color: C.osb,
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    areaM2: floorArea,
    volumeM3: 0,
    note: `${note}, jäik teine plaat`,
    boxes: [{ cx: (x0 + x1) / 2, cy: yFloor + 11, cz: (z0 + z1) / 2, sx: x1 - x0, sy: 22, sz: z1 - z0 }],
  });

  const bands = [
    { t: 36, z0, z1: z0 + (z1 - z0) * 0.34 },
    { t: 24, z0: z0 + (z1 - z0) * 0.34, z1: z0 + (z1 - z0) * 0.67 },
    { t: 14, z0: z0 + (z1 - z0) * 0.67, z1 },
  ];
  let y = yFloor + 22;
  for (const band of bands) {
    const area = ((x1 - x0) * (band.z1 - band.z0)) / 1e6;
    b.add({
      name: "Kaldevalu",
      section: `${band.t} mm`,
      color: C.screed,
      layer: "margruum",
      pile: "margruum",
      kind: "sheet",
      areaM2: area,
      volumeM3: (area * band.t) / 1000,
      note: `${note}, kalle trapi poole`,
      boxes: [{ cx: (x0 + x1) / 2, cy: y + band.t / 2, cz: (band.z0 + band.z1) / 2, sx: x1 - x0 - 20, sy: band.t, sz: band.z1 - band.z0 }],
    });
  }

  const hydroFloor = y + 16;
  b.add({
    name: "Hüdroisolatsioon",
    section: "kile",
    color: "#3d6f8f",
    layer: "margruum",
    pile: "margruum",
    kind: "membrane",
    areaM2: floorArea,
    volumeM3: 0,
    note: `${note}, põrand, esimene kiht`,
    boxes: [{ cx: (x0 + x1) / 2, cy: hydroFloor, cz: (z0 + z1) / 2, sx: x1 - x0, sy: 4, sz: z1 - z0 }],
  });
  b.add({
    name: "Hüdroisolatsioon",
    section: "kile",
    color: "#4e86ab",
    layer: "margruum",
    pile: "margruum",
    kind: "membrane",
    areaM2: floorArea,
    volumeM3: 0,
    note: `${note}, põrand, teine kiht`,
    boxes: [{ cx: (x0 + x1) / 2, cy: hydroFloor + 5, cz: (z0 + z1) / 2, sx: x1 - x0 - 10, sy: 4, sz: z1 - z0 - 10 }],
  });
  const tileY = hydroFloor + 16;
  b.add({
    name: "Plaadiliim",
    section: "3 mm",
    color: "#d9d3c8",
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    areaM2: floorArea,
    volumeM3: 0,
    note: `${note}, põrand`,
    boxes: [{ cx: (x0 + x1) / 2, cy: tileY, cz: (z0 + z1) / 2, sx: x1 - x0 - 16, sy: 3, sz: z1 - z0 - 16 }],
  });
  b.add({
    name: "Märgruumi plaat",
    section: "8 mm",
    color: "#f4f1ea",
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    areaM2: floorArea,
    volumeM3: 0,
    note: `${note}, põrandaplaat`,
    boxes: [{ cx: (x0 + x1) / 2, cy: tileY + 6, cz: (z0 + z1) / 2, sx: x1 - x0 - 16, sy: 8, sz: z1 - z0 - 16 }],
  });
  b.add({
    name: "Vuugitäide",
    section: "vuuk",
    color: "#cfc8bc",
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    areaM2: floorArea * 0.04,
    volumeM3: 0,
    note: `${note}, põranda vuugid`,
    boxes: [{ cx: (x0 + x1) / 2, cy: tileY + 11, cz: (z0 + z1) / 2, sx: x1 - x0 - 16, sy: 2, sz: z1 - z0 - 16 }],
  });
  sheet(b, "Plaadiliim", "3 mm", "sheet", "#d9d3c8", x0, x1, z0 + 28, yFloor, height - 40, "x", 3, `${note}, sein`);
  sheet(b, "Märgruumi plaat", "8 mm", "sheet", "#f7f4ee", x0, x1, z0 + 34, yFloor, height - 40, "x", 8, `${note}, seinaplaat`);
  addRun(b, {
    name: "Silikoonhermeetik",
    section: "300 ml",
    color: "#f3f3f3",
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    note: `${note}, põranda ja seina vuuk. Märjas ruumis silikoon, kuivas ruumis akrüül.`,
    axis: "x",
    from: x0 + 20,
    to: x1 - 20,
    cx: 0,
    cy: yFloor + 14,
    cz: z0 + 24,
    sx: 1,
    sy: 8,
    sz: 8,
  });
  upturn(b, x0, x1, z0, yFloor, 100, "x", note);
  upturn(b, x0, x1, z1, yFloor, 100, "x", note);
  upturn(b, z0, z1, x0, yFloor, 100, "z", note);
  upturn(b, z0, Math.min(z1, z0 + 900), x1, yFloor, Math.min(2000, height), "z", `${note}, dušinurk`);

  const tape = (axis: "x" | "z", from: number, to: number, cx: number, cz: number) => {
    const len = Math.abs(to - from);
    addRun(b, {
      name: "Tugevduslint",
      section: "100 mm",
      color: "#6aa0c8",
      layer: "margruum",
      pile: "margruum",
      kind: "membrane",
      areaM2: (len * 100) / 1e6,
      note: `${note}, nurgad ja ülespööre`,
      axis,
      from,
      to,
      cx,
      cy: yFloor + 40,
      cz,
      sx: axis === "x" ? 1 : 8,
      sy: 80,
      sz: axis === "z" ? 1 : 8,
    });
  };
  tape("x", x0, x1, 0, z0 + 20);
  tape("x", x0, x1, 0, z1 - 20);
  tape("z", z0, z1, x0 + 20, 0);
  tape("z", z0, z1, x1 - 20, 0);

  const drainX = x1 - 180;
  const drainZ = z1 - 180;
  addPiece(b, {
    name: "Põrandatrapp",
    section: "Ø110",
    color: "#4c5558",
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    note: `${note}, kinnitusäärik`,
    cx: drainX,
    cy: yFloor + 30,
    cz: drainZ,
    sx: 150,
    sy: 40,
    sz: 150,
  });
  addPiece(b, {
    name: "Põrandatrapp",
    section: "Ø110",
    color: "#2e3538",
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    note: `${note}, äravool`,
    cx: drainX,
    cy: yFloor - 40,
    cz: drainZ,
    sx: 70,
    sy: 120,
    sz: 70,
  });

  const collars: Array<[number, number, string]> = [
    [x0 + 280, z0 + 220, "külm vesi"],
    [x0 + 400, z0 + 220, "soe vesi"],
    [x0 + 700, z1 - 280, "WC äravool"],
    [x1 - 420, z0 + 360, "valamu äravool"],
  ];
  for (const [x, z, what] of collars) {
    const cx = Math.min(x1 - 80, Math.max(x0 + 80, x));
    const cz = Math.min(z1 - 80, Math.max(z0 + 80, z));
    addPiece(b, {
      name: "Tihenduskrae",
      section: "Ø120",
      color: "#8eb4cc",
      layer: "margruum",
      pile: "margruum",
      kind: "sheet",
      note: `${note}, ${what}`,
      cx,
      cy: yFloor + 28,
      cz,
      sx: 120,
      sy: 16,
      sz: 120,
    });
  }

  addPiece(b, {
    name: "Ventilatsioonikanal",
    section: "Ø125",
    color: "#d7dde0",
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    note,
    cx: x0 + 200,
    cy: yFloor + height / 2,
    cz: z0 + 200,
    sx: 125,
    sy: height,
    sz: 125,
  });
}

function nogginRun(b: ModelBuilder, a: number, c: number, fixed: number, yFloor: number, height: number, axis: "x" | "z", note: string) {
  for (const h of [450, 1100, 1700]) {
    if (h > height - 100) continue;
    const span = Math.abs(c - a);
    const n = Math.max(1, Math.round(span / 550));
    const step = (c - a) / n;
    for (let i = 0; i < n; i++) {
      const s = a + step * i + 20;
      const e = a + step * (i + 1) - 20;
      if (e - s < 80) continue;
      addRun(b, {
        name: "Kinnituspruss 50x100",
        section: "50x100",
        color: C.nog,
        layer: "margruum",
        pile: "margruum",
        note: `${note}, sanitaarkinnitus`,
        axis,
        from: s,
        to: e,
        cx: axis === "x" ? 0 : fixed,
        cy: yFloor + h,
        cz: axis === "z" ? 0 : fixed,
        sx: axis === "x" ? 1 : 50,
        sy: 100,
        sz: axis === "z" ? 1 : 50,
      });
    }
  }
}

function sheet(
  b: ModelBuilder,
  name: string,
  section: string,
  kind: "sheet",
  color: string,
  a: number,
  c: number,
  fixed: number,
  yFloor: number,
  height: number,
  axis: "x" | "z",
  thick: number,
  note: string,
) {
  const len = Math.abs(c - a);
  const area = (len * height) / 1e6;
  b.add({
    name,
    section,
    color,
    layer: "margruum",
    pile: "margruum",
    kind,
    areaM2: area,
    volumeM3: 0,
    note,
    boxes: [
      {
        cx: axis === "x" ? (a + c) / 2 : fixed,
        cy: yFloor + height / 2,
        cz: axis === "z" ? (a + c) / 2 : fixed,
        sx: axis === "x" ? len : thick,
        sy: height,
        sz: axis === "z" ? len : thick,
      },
    ],
  });
}

function upturn(b: ModelBuilder, a: number, c: number, fixed: number, yFloor: number, up: number, axis: "x" | "z", note: string) {
  const len = Math.abs(c - a);
  b.add({
    name: "Hüdroisolatsioon",
    section: "kile",
    color: "#3d6f8f",
    layer: "margruum",
    pile: "margruum",
    kind: "membrane",
    areaM2: (len * up) / 1e6,
    volumeM3: 0,
    note: `${note}, ülespööre ${up} mm`,
    boxes: [
      {
        cx: axis === "x" ? (a + c) / 2 : fixed,
        cy: yFloor + up / 2,
        cz: axis === "z" ? (a + c) / 2 : fixed,
        sx: axis === "x" ? len : 6,
        sy: up,
        sz: axis === "z" ? len : 6,
      },
    ],
  });
}
