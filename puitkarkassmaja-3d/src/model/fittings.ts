import type { ModelBuilder } from "./builder";
import { addPiece, addRun } from "./pieces";

/** Simple bed and wardrobe in the ground-floor bedroom, against the back wall. */
export function buildBedroom(b: ModelBuilder, L: number, bath1: number, W: number, yFloor: number) {
  const x0 = Math.min(L - 1900, Math.max(bath1 + 180, L * 0.62));
  const x1 = L - 200;
  const bedW = Math.max(900, Math.min(1600, x1 - x0 - 80));
  const z1 = W - 160;
  const z0 = z1 - Math.min(2100, Math.max(900, W / 2 - 200));
  addPiece(b, {
    name: "Voodiraam",
    section: "90x200",
    color: "#6b422c",
    layer: "korrus",
    pile: "korrus",
    kind: "sheet",
    note: "Magamistoa voodi, selg tagaseina poole",
    cx: x0 + bedW / 2,
    cy: yFloor + 180,
    cz: (z0 + 400 + z1 - 200) / 2,
    sx: bedW,
    sy: 280,
    sz: Math.max(900, z1 - z0 - 600),
  });
  addPiece(b, {
    name: "Madrats",
    section: "1600x2000",
    color: "#f4f1ea",
    layer: "korrus",
    pile: "korrus",
    kind: "sheet",
    note: "Magamistoa madrats",
    cx: x0 + bedW / 2,
    cy: yFloor + 340,
    cz: z0 + 400 + Math.max(900, z1 - z0 - 600) / 2,
    sx: bedW - 100,
    sy: 180,
    sz: Math.max(800, z1 - z0 - 700),
  });
  addPiece(b, {
    name: "Riidekapp",
    section: "600x2200",
    color: "#c4a574",
    layer: "korrus",
    pile: "korrus",
    kind: "sheet",
    note: "Magamistoa kapp tagaseinas",
    cx: x1 - 300,
    cy: yFloor + 1100,
    cz: z1 - 320,
    sx: 600,
    sy: 2100,
    sz: 580,
  });
}

/** Simple balanced ventilation: supply toward bedrooms, extract from the wet rooms. */
export function buildVent(b: ModelBuilder, L: number, W: number, yCeiling: number) {
  const y = yCeiling - 80;
  addRun(b, {
    name: "Sissepuhke kanal",
    section: "Ø125",
    color: "#d7dde0",
    layer: "kiled",
    pile: "lagi-kile",
    kind: "sheet",
    note: "Värske õhk elu- ja magamistubadesse. Üldine toru, mitte nimeline seade.",
    axis: "x",
    from: 400,
    to: L * 0.55,
    cx: 0,
    cy: y,
    cz: W * 0.25,
    sx: 1,
    sy: 125,
    sz: 125,
  });
  addRun(b, {
    name: "Väljatõmbe kanal",
    section: "Ø125",
    color: "#b7c3c8",
    layer: "kiled",
    pile: "lagi-kile",
    kind: "sheet",
    note: "Väljatõmme vannitoast ja kööginurgast. Ventilatsioon kuivatab ka märga ruumi.",
    axis: "x",
    from: L * 0.4,
    to: L - 400,
    cx: 0,
    cy: y,
    cz: W * 0.72,
    sx: 1,
    sy: 125,
    sz: 125,
  });
  for (const [x, z, name] of [
    [900, W * 0.25, "Sissepuhke plaat"],
    [L * 0.45, W * 0.25, "Sissepuhke plaat"],
    [L * 0.55, W * 0.72, "Väljatõmbe plaat"],
    [L - 800, W * 0.72, "Väljatõmbe plaat"],
  ] as const) {
    addPiece(b, {
      name,
      section: "Ø125",
      color: "#eef2f3",
      layer: "kiled",
      pile: "lagi-kile",
      kind: "sheet",
      note: "Lae plafoon",
      cx: x,
      cy: y - 40,
      cz: z,
      sx: 180,
      sy: 20,
      sz: 180,
    });
  }
}

/** One 230 V socket per room, 300 mm above the floor. No prices, no brand. */
export function buildOutlets(b: ModelBuilder, L: number, W: number, yFloor: number, yAttic: number, hallEnd: number) {
  const spots: Array<[number, number, number, string]> = [
    [700, yFloor, 180, "Esik, 1. korrus"],
    [Math.min(L - 800, hallEnd + 1200), yFloor, 180, "Elutuba, 1. korrus"],
    [L - 900, yFloor, W - 180, "Magamistuba, 1. korrus"],
    [Math.min(L - 1600, hallEnd + 800), yFloor, W - 180, "Vannituba, 1. korrus"],
    [900, yFloor, W - 180, "Tehnoruum, 1. korrus"],
    [800, yAttic, W * 0.5, "Esik, 2. korrus"],
    [L - 900, yAttic, W * 0.5, "Magamistuba, 2. korrus"],
  ];
  for (const [x, y, z, room] of spots) {
    addPiece(b, {
      name: "Pistikupesa",
      section: "230 V",
      color: "#f4f1ea",
      layer: "seinad",
      pile: "seinad",
      kind: "sheet",
      note: `${room}. Tavaline süvispesa, maandusega. Hinda ei ole.`,
      cx: x,
      cy: y + 300,
      cz: z,
      sx: z < 400 || z > W - 400 ? 70 : 14,
      sy: 80,
      sz: z < 400 || z > W - 400 ? 14 : 70,
    });
  }
}

const ROOM_COLOR: Record<string, string> = {
  Esik: "#e7c84a",
  Elutuba: "#8fbf78",
  Magamistuba: "#8eadd4",
  Vannituba: "#6fbfb6",
  Tehnoruum: "#c4b5a4",
  Kabinet: "#c9a0e0",
};

/** Flat colored patches on the ground floor, plus an optional study wall. */
export function buildLayout(
  b: ModelBuilder,
  L: number,
  W: number,
  yFloor: number,
  wallHeight: number,
  hallEnd: number,
  bath: { x0: number; x1: number },
  extra: boolean,
  patches: boolean,
  studyWall = true,
  studyAt?: number,
) {
  const mid = W / 2;
  const split = Math.min(L - 1800, hallEnd + 1800);
  const livingEnd = extra && split > hallEnd + 900 ? (studyAt ?? split) : L - 150;
  const rooms: Array<[string, number, number, number, number]> = [
    ["Esik", 180, hallEnd - 40, 160, mid - 40],
    ["Elutuba", hallEnd + 40, livingEnd - 40, 160, mid - 40],
    ["Tehnoruum", 180, bath.x0 - 40, mid + 40, W - 160],
    ["Vannituba", bath.x0 + 40, bath.x1 - 40, mid + 40, W - 160],
    ["Magamistuba", bath.x1 + 40, L - 180, mid + 40, W - 160],
  ];
  if (extra && livingEnd < L - 400) {
    rooms.push(["Kabinet", livingEnd + 40, L - 180, 160, mid - 40]);
  }
  for (const [name, x0, x1, z0, z1] of rooms) {
    if (!patches) break;
    if (x1 - x0 < 200 || z1 - z0 < 200) continue;
    addPiece(b, {
      name: `Paigutus: ${name}`,
      section: "põrand",
      color: ROOM_COLOR[name] ?? "#e8e4dc",
      layer: "porand",
      pile: "porand-kile",
      kind: "sheet",
      note: "Ruumi paigutus põrandal. See on joonis, mitte kate.",
      cx: (x0 + x1) / 2,
      cy: yFloor + 18,
      cz: (z0 + z1) / 2,
      sx: x1 - x0,
      sy: 24,
      sz: z1 - z0,
    });
  }
  if (extra && studyWall && livingEnd < L - 400) {
    addPiece(b, {
      name: "Kabineti vahesein",
      section: "45x95",
      color: "#f0d2a4",
      layer: "seinad",
      pile: "seinad",
      note: "Lisatud ruum elutoa otsas. Uks on avatud paigutus, mitte eraldi leng.",
      ref: "sein-kabinet",
      cx: livingEnd,
      cy: yFloor + Math.min(2200, wallHeight - 200) / 2,
      cz: mid / 2,
      sx: 95,
      sy: Math.min(2200, wallHeight - 200),
      sz: mid - 280,
    });
  }
}

/** Brick stove on the right gable, flue out to an outdoor sandwich chimney. */
export function buildStove(
  b: ModelBuilder,
  L: number,
  W: number,
  yFloor: number,
  yRidge: number,
  bath: { x0: number; x1: number },
): { lengthMm: number; depthMm: number; heightMm: number; massTonnes: number; brickCount: number; chimneyM: number; brackets: number } {
  const length = Math.round(Math.min(1100, Math.max(860, W * 0.24)));
  const depth = 600;
  const height = 1680;
  const z0 = Math.max(240, Math.min(W * 0.32, W / 2 - length - 240));
  const z1 = z0 + length;
  const cz = (z0 + z1) / 2;
  const xBack = L - 190;
  const xFront = xBack - depth;
  const cx = (xFront + xBack) / 2;
  const solidM3 = (length * depth * height) / 1e9 * 0.72;
  const massTonnes = (solidM3 * 1800) / 1000;
  const brickCount = Math.round(solidM3 / (0.25 * 0.12 * 0.065));
  const colors = ["#b55245", "#a3483c", "#c25e50", "#9a4036"];
  const courses = [];
  for (let y = yFloor + 8, i = 0; y + 58 < yFloor + height; y += 72, i += 1) {
    courses.push({
      cx, cy: y + 29, cz,
      sx: depth - 8, sy: 58, sz: length - (i % 2 ? 28 : 8),
      color: colors[i % colors.length],
    });
  }
  addPiece(b, {
    name: "Ahju vundament",
    section: "betoon",
    color: "#9aa3a6",
    layer: "vundament",
    pile: "vundament",
    kind: "concrete",
    note: "Ahju oma tald. Ei toetu põrandataladele.",
    cx, cy: yFloor / 2, cz,
    sx: depth + 80, sy: Math.max(80, yFloor), sz: length + 80,
  });
  addPiece(b, {
    name: "Tulekaitseplaat",
    section: "mittepõlev",
    color: "#d9d6d0",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Mittepõlev plaat. Plaadi ja puitposti vahel on umbes 30 mm.",
    cx: xBack + 8, cy: yFloor + height / 2, cz,
    sx: 16, sy: height + 40, sz: length + 60,
  });
  b.add({
    name: "Ahju keha",
    section: "ahjutellis",
    color: colors[0],
    layer: "seinad",
    pile: "seinad",
    kind: "masonry",
    volumeM3: solidM3,
    note: `Ahi parema viilu vastas. Hinnang ${brickCount} tellist, umbes ${massTonnes.toFixed(1).replace(".", ",")} t.`,
    boxes: courses,
  });
  b.add({
    name: "Šamottellis",
    section: "šamott",
    color: "#e6d3b0",
    layer: "seinad",
    pile: "seinad",
    kind: "masonry",
    volumeM3: 0.02,
    note: "Kolde vooder. Hinnang 0,02 m³.",
    boxes: [{ cx: xFront + 70, cy: yFloor + 420, cz, sx: 36, sy: 320, sz: 340 }],
  });
  addPiece(b, {
    name: "Ahjuuks",
    section: "malm",
    color: "#2c2a28",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Koldeuks umbes 400 mm põrandast.",
    cx: xFront - 14, cy: yFloor + 430, cz, sx: 24, sy: 340, sz: 300,
  });
  addPiece(b, {
    name: "Tuhauks",
    section: "malm",
    color: "#3a3836",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Tuhauks kolde all.",
    cx: xFront - 12, cy: yFloor + 150, cz, sx: 20, sy: 120, sz: 240,
  });
  const flueY = yFloor + height - 240;
  addPiece(b, {
    name: "Seinaläbiviik",
    section: "tulekindel",
    color: "#efeae2",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Isoleeritud läbiviik viiluseinas.",
    cx: L - 60, cy: flueY, cz, sx: 200, sy: 300, sz: 300,
  });
  const pipeX = L + 220;
  const yTop = yRidge + 800;
  const vertical = Math.max(800, yTop - flueY);
  const horizontal = pipeX - xBack;
  b.add({
    name: "Sandwich-korsten",
    section: "Ø150/250",
    color: "#c5ccd1",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    lengthMm: Math.round(vertical + horizontal),
    note: `Topeltsein, sisemõõt Ø150. Pikkus umbes ${((vertical + horizontal) / 1000).toFixed(1).replace(".", ",")} m. Ots on harjast 800 mm kõrgemal.`,
    boxes: [
      { cx: (xBack + pipeX) / 2, cy: flueY, cz, sx: horizontal, sy: 250, sz: 250 },
      { cx: pipeX, cy: flueY + vertical / 2, cz, sx: 250, sy: vertical, sz: 250 },
    ],
  });
  addPiece(b, {
    name: "Korstnamüts",
    section: "müts",
    color: "#b7c0c6",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Vihmamüts.",
    cx: pipeX, cy: yTop + 24, cz, sx: 400, sy: 30, sz: 400,
  });
  let brackets = 0;
  for (let y = flueY + 400; y < yTop - 200; y += 1400) {
    brackets += 1;
    addPiece(b, {
      name: "Korstnaklamber",
      section: "seinakinnitus",
      color: "#8e979c",
      layer: "seinad",
      pile: "seinad",
      kind: "sheet",
      note: "Korsten on kinnitatud viilu välisküljele.",
      cx: (L + 40 + pipeX) / 2, cy: y, cz, sx: pipeX - L - 40, sy: 30, sz: 70,
    });
  }
  addPiece(b, {
    name: "Elektriradiaator",
    section: "230 V",
    color: "#f7f7f5",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Elekter kütteks ainult märjas ruumis. Ülejäänud maja kütab ahi.",
    cx: (bath.x0 + bath.x1) / 2,
    cy: yFloor + 500,
    cz: W - 80,
    sx: 500,
    sy: 400,
    sz: 60,
  });
  return {
    lengthMm: length,
    depthMm: depth,
    heightMm: height,
    massTonnes,
    brickCount,
    chimneyM: (vertical + horizontal) / 1000,
    brackets,
  };
}
