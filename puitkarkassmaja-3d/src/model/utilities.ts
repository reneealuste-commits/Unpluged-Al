import type { ModelBuilder } from "./builder";
import { addPiece, addRun } from "./pieces";

/** Rain gutters, downspouts, a collector and a soakaway. Sizes follow the house. */
export function buildRain(b: ModelBuilder, L: number, W: number, wallTop: number, pitchRad: number, eave: number, verge: number, yGround: number) {
  const yEave = wallTop - Math.tan(pitchRad) * eave - 40;
  const gutter = (z: number, note: string) => {
    addRun(b, {
      name: "Vihmaveerenn",
      section: "Ø125",
      color: "#6d7c86",
      layer: "katus",
      pile: "katus",
      kind: "sheet",
      note,
      axis: "x",
      from: -verge,
      to: L + verge,
      cx: 0,
      cy: yEave,
      cz: z,
      sx: 140,
      sy: 110,
      sz: 140,
    });
  };
  gutter(-eave - 40, "Renn esikülje räästa all.");
  gutter(W + eave + 40, "Renn tagakülje räästa all.");
  const corners: Array<[number, number]> = [
    [-verge + 80, -eave - 40],
    [L + verge - 80, -eave - 40],
    [-verge + 80, W + eave + 40],
    [L + verge - 80, W + eave + 40],
  ];
  for (const [x, z] of corners) {
    addPiece(b, {
      name: "Allavoolutoru",
      section: "Ø90",
      color: "#6d7c86",
      layer: "katus",
      pile: "katus",
      kind: "sheet",
      note: "Allavoolutoru nurgas, koos põlvega renni all.",
      cx: x,
      cy: (yEave + yGround) / 2,
      cz: z,
      sx: 110,
      sy: Math.max(400, yEave - yGround),
      sz: 110,
    });
    addPiece(b, {
      name: "Sadeveelehter",
      section: "karp",
      color: "#8a949c",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Sadeveelehter allavoolutoru all.",
      cx: x,
      cy: yGround - 80,
      cz: z,
      sx: 220,
      sy: 160,
      sz: 220,
    });
  }
  addRun(b, {
    name: "Sadevee kollektor",
    section: "Ø110",
    color: "#4e6a78",
    layer: "vundament",
    pile: "vundament",
    kind: "sheet",
    note: "Maa-alune kollektor immutuseni. Kalle on joonisel nähtav.",
    axis: "x",
    from: -verge,
    to: L + 1800,
    cx: 0,
    cy: yGround - 350,
    cz: -eave - 400,
    sx: 80,
    sy: 80,
    sz: 80,
  });
  addPiece(b, {
    name: "Immutus",
    section: "kaev",
    color: "#8d867c",
    layer: "vundament",
    pile: "vundament",
    kind: "sheet",
    note: "Sadevee immutus maja kõrval.",
    cx: L + 2200,
    cy: yGround - 500,
    cz: -eave - 400,
    sx: 700,
    sy: 700,
    sz: 700,
  });
}

/** Perimeter drain, corner wells and a discharge line. */
export function buildDrainage(b: ModelBuilder, L: number, W: number, yGround: number) {
  const y = yGround - 280;
  const sides: Array<["x" | "z", number, number, number]> = [
    ["x", -280, L + 280, -280],
    ["x", -280, L + 280, W + 280],
    ["z", -280, W + 280, -280],
    ["z", -280, W + 280, L + 280],
  ];
  for (const [axis, from, to, at] of sides) {
    addRun(b, {
      name: "Drenaažitoru",
      section: "Ø110",
      color: "#8a6a3b",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Perforeeritud toru killustikus, kalle kaevu poole.",
      axis,
      from,
      to,
      cx: axis === "z" ? at : 0,
      cy: y,
      cz: axis === "x" ? at : 0,
      sx: 70,
      sy: 70,
      sz: 70,
    });
  }
  for (const [x, z] of [[-280, -280], [L + 280, -280], [-280, W + 280], [L + 280, W + 280]] as Array<[number, number]>) {
    addPiece(b, {
      name: "Vaatluskaev",
      section: "Ø315",
      color: "#5c5348",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Drenaaži vaatluskaev nurgas.",
      cx: x,
      cy: yGround - 200,
      cz: z,
      sx: 220,
      sy: 500,
      sz: 220,
    });
  }
  addRun(b, {
    name: "Drenaaži äravool",
    section: "Ø110",
    color: "#8a6a3b",
    layer: "vundament",
    pile: "vundament",
    kind: "sheet",
    note: "Äravool viimasest kaevust eemale.",
    axis: "z",
    from: W + 280,
    to: W + 2200,
    cx: L + 280,
    cy: y - 40,
    cz: 0,
    sx: 70,
    sy: 70,
    sz: 70,
  });
}

/** Panel, a ceiling cable, lights and a switch by the door, on top of the room sockets. */
export function buildPower(b: ModelBuilder, L: number, W: number, yFloor: number, yCeil: number) {
  addPiece(b, {
    name: "Elektrikilp",
    section: "karp",
    color: "#d7dde0",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Peakilp tehnoruumis.",
    cx: 280,
    cy: yFloor + 1400,
    cz: W - 180,
    sx: 360,
    sy: 500,
    sz: 120,
  });
  addRun(b, {
    name: "Peakabel",
    section: "5×2,5",
    color: "#e2b100",
    layer: "lagi",
    pile: "lagi",
    kind: "sheet",
    note: "Peakabel kilbist lae alla ja tubadesse.",
    axis: "x",
    from: 280,
    to: L - 280,
    cx: 0,
    cy: yCeil - 40,
    cz: W / 2,
    sx: 30,
    sy: 30,
    sz: 30,
  });
  const rooms = [0.18, 0.42, 0.68, 0.88];
  for (const t of rooms) {
    addPiece(b, {
      name: "Laevalgusti",
      section: "karp",
      color: "#f4f1e6",
      layer: "lagi",
      pile: "lagi",
      kind: "sheet",
      note: "Laevalgusti toa keskel.",
      cx: L * t,
      cy: yCeil - 30,
      cz: W * 0.42,
      sx: 180,
      sy: 40,
      sz: 180,
    });
  }
  addPiece(b, {
    name: "Lüliti",
    section: "karp",
    color: "#f7f7f4",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Lüliti ukse kõrval, umbes 1 m põrandast.",
    cx: 520,
    cy: yFloor + 1000,
    cz: 160,
    sx: 70,
    sy: 70,
    sz: 30,
  });
}

/** Heat pump outdoors and a heat-recovery unit in the technical room. Ducts stay with the ventilation switch. */
export function buildHeatPlant(b: ModelBuilder, L: number, W: number, yFloor: number, yGround: number) {
  addPiece(b, {
    name: "Soojuspump",
    section: "seade",
    color: "#c5ced4",
    layer: "vundament",
    pile: "vundament",
    kind: "sheet",
    note: "Õhk-vesi soojuspumba välisosa maja kõrval.",
    cx: L + 700,
    cy: yGround + 450,
    cz: W * 0.35,
    sx: 900,
    sy: 700,
    sz: 360,
  });
  addPiece(b, {
    name: "Ventilatsiooniseade",
    section: "seade",
    color: "#d5dde2",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Soojustagastusega ventilatsiooniseade tehnoruumis. Sissepuhe ja väljatõmme on eraldi kanalid.",
    cx: 700,
    cy: yFloor + 1600,
    cz: W - 420,
    sx: 700,
    sy: 420,
    sz: 520,
  });
  void L;
}
