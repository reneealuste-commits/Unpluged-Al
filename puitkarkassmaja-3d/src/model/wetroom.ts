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
  /** 1 keeps the real fall. Above 1 stretches the drawing so the slope can be seen. */
  slopeScale?: number;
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

  const depth = z1 - z0;
  const shower = Math.min(900, Math.max(400, depth * 0.4));
  const general = Math.max(200, depth - shower);
  const scale = Math.max(1, room.slopeScale ?? 1);
  const dropGeneral = (general / 100) * scale;
  const dropShower = (shower / 50) * scale;
  const low = 18;
  const high = low + dropGeneral + dropShower;
  const bands: Array<{ z0: number; z1: number; t: number; shower: boolean }> = [];
  for (let i = 0; i < 3; i++) {
    const a = z0 + (general * i) / 3;
    const c = z0 + (general * (i + 1)) / 3;
    bands.push({ z0: a, z1: c, t: high - dropGeneral * ((i + 0.5) / 3), shower: false });
  }
  for (let i = 0; i < 2; i++) {
    const a = z0 + general + (shower * i) / 2;
    const c = i === 1 ? z1 : z0 + general + (shower * (i + 1)) / 2;
    bands.push({ z0: a, z1: c, t: high - dropGeneral - dropShower * ((i + 0.5) / 2), shower: true });
  }
  let yTop = yFloor + 22;
  for (const band of bands) {
    const t = Math.max(12, band.t);
    const realT = t / scale;
    const area = ((x1 - x0) * (band.z1 - band.z0)) / 1e6;
    const slopeNote = band.shower
      ? `dušiala kalle 1:50${scale > 1 ? `, joonis ${scale} korda järsem` : ""}`
      : `põranda kalle 1:100${scale > 1 ? `, joonis ${scale} korda järsem` : ""}`;
    b.add({
      name: "Kaldevalu",
      section: scale > 1 ? `${Math.round(realT)} mm` : `${Math.round(t)} mm`,
      color: band.shower && scale > 1 ? "#b7c4c2" : C.screed,
      layer: "margruum",
      pile: "margruum",
      kind: "sheet",
      areaM2: area,
      volumeM3: (area * realT) / 1000,
      note: `${note}, ${slopeNote}, trapi poole`,
      boxes: [{ cx: (x0 + x1) / 2, cy: yFloor + 22 + t / 2, cz: (band.z0 + band.z1) / 2, sx: x1 - x0 - 20, sy: t, sz: band.z1 - band.z0 }],
    });
    const top = yFloor + 22 + t;
    yTop = Math.max(yTop, top);
    const finish = (name: string, section: string, color: string, kind: "membrane" | "sheet", thick: number, lift: number, extra: string) => {
      b.add({
        name,
        section,
        color,
        layer: "margruum",
        pile: "margruum",
        kind,
        areaM2: area,
        volumeM3: 0,
        note: `${note}, ${extra}`,
        boxes: [{ cx: (x0 + x1) / 2, cy: top + lift, cz: (band.z0 + band.z1) / 2, sx: x1 - x0 - 16, sy: thick, sz: Math.max(8, band.z1 - band.z0 - 4) }],
      });
    };
    finish("Krunt", "1 kiht", "#efe6c9", "sheet", 2, 2, "põranda krunt enne veetõket");
    finish("Hüdroisolatsioon", "kile", "#3d6f8f", "membrane", 3, 5, "põrand, esimene kiht, järgib kallet");
    finish("Hüdroisolatsioon", "kile", "#4e86ab", "membrane", 3, 8, "põrand, teine kiht, järgib kallet");
    finish("Plaadiliim", "C2, 3 mm", "#d9d3c8", "sheet", 3, 12, "põrand, vähemalt C2");
    const tile = scale > 1 ? (band.shower ? "#3f8f86" : "#e7c9a0") : "#f4f1ea";
    const tileNote = scale > 1
      ? "põrandaplaat. Värv näitab kallet: hele on ukse pool, tumedam on trapi pool. Päris plaat on ühtlane."
      : "põrandaplaat, kate ei ole veetõke";
    finish("Märgruumi plaat", "8 mm", tile, "sheet", 8, 18, tileNote);
    finish("Vuugitäide", "CG2", "#cfc8bc", "sheet", 2, 23, "põranda vuugid, klass CG2");
  }
  addPiece(b, {
    name: "Künnis",
    section: "40 mm",
    color: "#d7c4a8",
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    note: `${note}, ukse all. Kõrgus on plaadi ja liimi mõõt, veetõke tõuseb künnise servale.`,
    cx: (x0 + x1) / 2,
    cy: yFloor + 22 + high + 8,
    cz: z0 + 24,
    sx: x1 - x0 - 20,
    sy: Math.max(16, high + 14),
    sz: 40,
  });
  void yTop;
  sheet(b, "Plaadiliim", "3 mm", "sheet", "#d9d3c8", x0, x1, z0 + 28, yFloor, height - 40, "x", 3, `${note}, sein`);
  sheet(b, "Märgruumi plaat", "8 mm", "sheet", "#f7f4ee", x0, x1, z0 + 34, yFloor, height - 40, "x", 8, `${note}, seinaplaat`);
  addRun(b, {
    name: "Silikoonhermeetik",
    section: "300 ml",
    color: "#f3f3f3",
    layer: "margruum",
    pile: "margruum",
    kind: "sheet",
    note: `${note}, seina ja põranda elastne vuuk. Silikoon ei ole veetõke; vee peab kinni hüdroisolatsioon plaadi all.`,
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
    note: `${note}, ääriktrapp nõrgumisvõimalusega. Plaadi alla sattunud vesi jõuab veetõkke pealt trappi.`,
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
        name: "Kinnituspruss 45x95",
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
