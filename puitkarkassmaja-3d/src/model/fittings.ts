import type { ModelBuilder } from "./builder";
import { addPiece, addRun } from "./pieces";

/** Simple bed and wardrobe in the ground-floor bedroom, against the back wall. */
export function buildBedroom(b: ModelBuilder, bath0: number, W: number, yFloor: number) {
  const x0 = 420;
  const x1 = Math.max(x0 + 1400, Math.min(bath0 - 180, 2600));
  const z1 = W - 160;
  const z0 = z1 - 2100;
  addPiece(b, {
    name: "Voodiraam",
    section: "90x200",
    color: "#6b422c",
    layer: "korrus",
    pile: "korrus",
    kind: "sheet",
    note: "Magamistoa voodi, selg tagaseina poole",
    cx: (x0 + x0 + 1600) / 2,
    cy: yFloor + 180,
    cz: (z0 + 400 + z1 - 200) / 2,
    sx: 1600,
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
    cx: x0 + 800,
    cy: yFloor + 340,
    cz: z0 + 400 + Math.max(900, z1 - z0 - 600) / 2,
    sx: 1500,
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
    [1100, yFloor, W - 180, "Magamistuba, 1. korrus"],
    [Math.min(L - 1600, hallEnd + 800), yFloor, W - 180, "Vannituba, 1. korrus"],
    [L - 700, yFloor, W * 0.72, "Tehnoruum, 1. korrus"],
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
) {
  const mid = W / 2;
  const split = Math.min(L - 1800, hallEnd + 1800);
  const livingEnd = extra && split > hallEnd + 900 ? split : L - 150;
  const rooms: Array<[string, number, number, number, number]> = [
    ["Esik", 180, hallEnd - 40, 160, mid - 40],
    ["Elutuba", hallEnd + 40, livingEnd - 40, 160, mid - 40],
    ["Magamistuba", 180, bath.x0 - 40, mid + 40, W - 160],
    ["Vannituba", bath.x0 + 40, bath.x1 - 40, mid + 40, W - 160],
    ["Tehnoruum", bath.x1 + 40, L - 180, mid + 40, W - 160],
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
  if (extra && livingEnd < L - 400) {
    addPiece(b, {
      name: "Kabineti vahesein",
      section: "45x95",
      color: "#f0d2a4",
      layer: "seinad",
      pile: "seinad",
      note: "Lisatud ruum elutoa otsas. Uks on avatud paigutus, mitte eraldi leng.",
      cx: livingEnd,
      cy: yFloor + Math.min(2200, wallHeight - 200) / 2,
      cz: mid / 2,
      sx: 95,
      sy: Math.min(2200, wallHeight - 200),
      sz: mid - 280,
    });
  }
}

/** Masonry stove against the chimney, facing the open hall and living room. */
export function buildStove(
  b: ModelBuilder,
  chase: { cx: number; z0: number },
  yFloor: number,
  bath: { x0: number; x1: number },
  W: number,
) {
  const depth = 820;
  const width = 1100;
  const height = 1700;
  const z = chase.z0 - depth / 2 - 30;
  addPiece(b, {
    name: "Ahju keha",
    section: "müüritis",
    color: "#c4b2a2",
    layer: "seinad",
    pile: "seinad",
    kind: "masonry",
    note: "Soojust salvestav ahi maja südames, korstna vastas. Põletab jämedat odavat puitu. Elutuba ja esik on selle ümber avatud.",
    cx: chase.cx,
    cy: yFloor + height / 2,
    cz: z,
    sx: width,
    sy: height,
    sz: depth,
  });
  addPiece(b, {
    name: "Ahju suu",
    section: "kolle",
    color: "#2a2420",
    layer: "seinad",
    pile: "seinad",
    kind: "opening",
    note: "Kolle elutoa poole. Uksed teistes tubades jäävad suletavaks.",
    cx: chase.cx,
    cy: yFloor + 420,
    cz: z - depth / 2 + 20,
    sx: 420,
    sy: 360,
    sz: 40,
  });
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
}
