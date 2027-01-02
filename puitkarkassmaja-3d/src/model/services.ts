import type { ModelBuilder } from "./builder";
import { addPiece, addRun } from "./pieces";
import type { BatteryPlace, GroundLoop } from "./types";

/** Cold and hot supply plus drains. A sketch, not a plumbing design. */
export function buildPlumbing(
  b: ModelBuilder,
  L: number,
  W: number,
  yFloor: number,
  hallEnd: number,
  bath: { x0: number; x1: number },
) {
  const mid = W / 2;
  const y = yFloor + 90;
  const bathX = (bath.x0 + bath.x1) / 2;
  const bathZ = (mid + W) / 2;
  const techX = Math.max(480, Math.min(bath.x0 - 280, 1200));
  const kitchenX = Math.min(L - 1600, Math.max(hallEnd + 800, L * 0.58));
  const kitchenZ = mid - 320;
  const spineZ = bathZ;

  addPiece(b, {
    name: "Veeboiler",
    section: "80 l",
    color: "#f4f1ea",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Odav elektriboiler tehnoruumis. Soojendab tarbevett. Hinda ei ole.",
    cx: techX,
    cy: yFloor + 450,
    cz: spineZ,
    sx: 450,
    sy: 800,
    sz: 450,
  });
  addRun(b, {
    name: "Külmaveetoru",
    section: "Ø20",
    color: "#7ea8c4",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Külm vesi boilerist vannituppa ja kööginurka.",
    axis: "x",
    from: Math.min(kitchenX, bathX),
    to: techX,
    cx: 0,
    cy: y,
    cz: spineZ,
    sx: 1,
    sy: 28,
    sz: 28,
  });
  addRun(b, {
    name: "Soojaveetoru",
    section: "Ø20",
    color: "#d07a62",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Soe vesi boilerist vannituppa ja kööginurka.",
    axis: "x",
    from: Math.min(kitchenX, bathX),
    to: techX,
    cx: 0,
    cy: y + 50,
    cz: spineZ,
    sx: 1,
    sy: 28,
    sz: 28,
  });
  addRun(b, {
    name: "Külmaveetoru",
    section: "Ø20",
    color: "#7ea8c4",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Haru kööginurka.",
    axis: "z",
    from: kitchenZ,
    to: spineZ,
    cx: kitchenX,
    cy: y,
    cz: 0,
    sx: 28,
    sy: 28,
    sz: 1,
  });
  addRun(b, {
    name: "Soojaveetoru",
    section: "Ø20",
    color: "#d07a62",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Soe haru kööginurka.",
    axis: "z",
    from: kitchenZ,
    to: spineZ,
    cx: kitchenX,
    cy: y + 50,
    cz: 0,
    sx: 28,
    sy: 28,
    sz: 1,
  });
  addPiece(b, {
    name: "Köögivalamu",
    section: "üks kauss",
    color: "#d5dde2",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Kööginurk elutoa taganurgas. Valamu, mitte eraldi köögituba.",
    cx: kitchenX,
    cy: yFloor + 420,
    cz: kitchenZ,
    sx: 500,
    sy: 180,
    sz: 420,
  });
  addRun(b, {
    name: "Kanalisatsioonitoru",
    section: "Ø110",
    color: "#5c6468",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Vannitoa trapi äravool väljapoole.",
    axis: "x",
    from: bathX,
    to: L + 280,
    cx: 0,
    cy: yFloor - 40,
    cz: spineZ,
    sx: 1,
    sy: 70,
    sz: 70,
  });
  addRun(b, {
    name: "Kanalisatsioonitoru",
    section: "Ø50",
    color: "#5c6468",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Kööginurga äravool ühisvõrku.",
    axis: "z",
    from: kitchenZ,
    to: spineZ,
    cx: kitchenX,
    cy: yFloor - 40,
    cz: 0,
    sx: 50,
    sy: 50,
    sz: 1,
  });
}

/** A shelf in the technical room and a small timber shed beside the house. */
export function buildStorage(b: ModelBuilder, L: number, W: number, yFloor: number, yGround: number) {
  const mid = W / 2;
  addPiece(b, {
    name: "Panipaiga riiul",
    section: "900x1800",
    color: "#c4a574",
    layer: "seinad",
    pile: "seinad",
    kind: "sheet",
    note: "Riiul tehnoruumis. Hoiukoht majas, mitte tööriistade kuur.",
    cx: L - 220,
    cy: yFloor + 900,
    cz: mid + 500,
    sx: 280,
    sy: 1600,
    sz: 900,
  });

  const x = L + 2100;
  const z = W * 0.68;
  const w = 1800;
  const d = 1400;
  const h = 2100;
  const y0 = yGround + 40;
  addPiece(b, {
    name: "Kuuripõrand",
    section: "28 mm",
    color: "#c9b48a",
    layer: "terrass",
    pile: "terrass",
    kind: "timber",
    note: "Eraldi väike puitkuur tööriistadele, majast eemal paremal.",
    cx: x,
    cy: y0 + 20,
    cz: z,
    sx: w,
    sy: 28,
    sz: d,
  });
  timberFrame(b, "Kuuri", "Eraldi väike puitkuur tööriistadele, majast eemal paremal.", x, z, w, d, h, y0, "Kuurikatus");
  addPiece(b, {
    name: "Töölaud",
    section: "laud",
    color: "#a67c52",
    layer: "terrass",
    pile: "terrass",
    kind: "timber",
    note: "Tööriistade laud kuuris.",
    cx: x,
    cy: y0 + 780,
    cz: z + d / 2 - 180,
    sx: w - 200,
    sy: 40,
    sz: 420,
  });
}

/** Typical Estonian ground under the house. The real layers come from the Maa-amet map. */
export function buildSoil(b: ModelBuilder, L: number, W: number, yGround: number) {
  const top = 250;
  const sand = 700;
  const clay = 900;
  const skirt = 1600;
  addPiece(b, {
    name: "Liiv või moreen",
    section: `${sand} mm`,
    color: "#c4b48a",
    layer: "vundament",
    pile: "vundament",
    kind: "sheet",
    note: "Tüüpiline kandekiht mulla all. Päris pinnas tuleb Maa-ameti mullakaardilt, mitte sellest joonisest.",
    cx: L / 2,
    cy: yGround - top - sand / 2,
    cz: W / 2,
    sx: L + skirt,
    sy: sand,
    sz: W + skirt,
  });
  addPiece(b, {
    name: "Savi",
    section: `${clay} mm`,
    color: "#8d6b55",
    layer: "vundament",
    pile: "vundament",
    kind: "sheet",
    note: "Sügavam tüüpiline kiht. Vesi liigub selles aeglaselt.",
    cx: L / 2,
    cy: yGround - top - sand - clay / 2,
    cz: W / 2,
    sx: L + skirt,
    sy: clay,
    sz: W + skirt,
  });
  const bands: Array<[number, number, number, number]> = [
    [L / 2, -skirt / 2, L + skirt * 2, skirt],
    [L / 2, W + skirt / 2, L + skirt * 2, skirt],
    [-skirt / 2, W / 2, skirt, W],
    [L + skirt / 2, W / 2, skirt, W],
  ];
  for (const [cx, cz, sx, sz] of bands) {
    addPiece(b, {
      name: "Mullakiht",
      section: `${top} mm`,
      color: "#6b5344",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Kasvumuld maja ümber. Maja alt on see ära võetud.",
      cx,
      cy: yGround - top / 2,
      cz,
      sx,
      sy: top,
      sz,
    });
    addPiece(b, {
      name: "Killustik",
      section: "drenaaž",
      color: "#b7b2a8",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Killustik talla kõrval. Drenaažitoru jääb selle sisse.",
      cx: cx < 0 ? 180 : cx > L ? L - 180 : cx,
      cy: yGround - 280,
      cz: cz < 0 ? 180 : cz > W ? W - 180 : cz,
      sx: sx > sz ? L - 200 : 360,
      sy: 280,
      sz: sz > sx ? W - 200 : 360,
    });
  }
  const pipeY = yGround - 360;
  const loop: Array<["x" | "z", number, number, number]> = [
    ["x", 200, L - 200, 220],
    ["x", 200, L - 200, W - 220],
    ["z", 220, W - 220, 200],
    ["z", 220, W - 220, L - 200],
  ];
  for (const [axis, from, to, at] of loop) {
    addRun(b, {
      name: "Drenaažitoru",
      section: "Ø110",
      color: "#3d4a52",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Toru ümber maja, killustikus, kalle eemale. Joonisel on ta loodis.",
      axis,
      from,
      to,
      cx: axis === "z" ? at : 0,
      cy: pipeY,
      cz: axis === "x" ? at : 0,
      sx: 70,
      sy: 70,
      sz: 70,
    });
  }
}

/** Assumed groundwater and a drilled well away from the house. */
export function buildWell(b: ModelBuilder, L: number, W: number, yGround: number) {
  const depth = 4500;
  const x = L * 0.32;
  const z = W + 1700;
  addPiece(b, {
    name: "Põhjavesi",
    section: "pind",
    color: "#3d7ea6",
    layer: "vundament",
    pile: "vundament",
    kind: "sheet",
    note: "Eeldatud põhjavee pind. Päris tase tuleb mõõta, mitte sellelt jooniselt.",
    cx: L / 2,
    cy: yGround - 1600,
    cz: W / 2,
    sx: L + 5000,
    sy: 80,
    sz: W + 5000,
  });
  addPiece(b, {
    name: "Puurkaev",
    section: "Ø160",
    color: "#6d7c86",
    layer: "vundament",
    pile: "vundament",
    kind: "sheet",
    note: "Puurkaev maja taga. Joonis on lühike. Päris kaev ulatub veekihini.",
    cx: x,
    cy: yGround - depth / 2 + 200,
    cz: z,
    sx: 160,
    sy: depth,
    sz: 160,
  });
  addPiece(b, {
    name: "Kaevupea",
    section: "karp",
    color: "#d7dde0",
    layer: "vundament",
    pile: "vundament",
    kind: "sheet",
    note: "Kaevupea maapinnal. Vesi tuleb majja eraldi toruga.",
    cx: x,
    cy: yGround + 180,
    cz: z,
    sx: 500,
    sy: 360,
    sz: 500,
  });
}

/** Schematic ground-source loop. Horizontal in the front yard, or a shortened vertical borehole. */
export function buildGroundHeat(b: ModelBuilder, L: number, W: number, yGround: number, loop: GroundLoop) {
  void W;
  if (loop === "vertikaalne") {
    const x = L * 0.7;
    const z = -1500;
    const depth = 8000;
    for (const dx of [-80, 80]) {
      addPiece(b, {
        name: "Maakütte kontuur",
        section: "vertikaalne",
        color: "#c45a3a",
        layer: "vundament",
        pile: "vundament",
        kind: "sheet",
        note: "Vertikaalne puurauk. Joonis on lühendatud. Päris auk on palju sügavam.",
        cx: x + dx,
        cy: yGround - depth / 2,
        cz: z,
        sx: 50,
        sy: depth,
        sz: 50,
      });
    }
    addPiece(b, {
      name: "Maakütte kontuur",
      section: "vertikaalne",
      color: "#c45a3a",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Kontuuri põhi puuraugus.",
      cx: x,
      cy: yGround - depth,
      cz: z,
      sx: 210,
      sy: 50,
      sz: 50,
    });
    return;
  }
  const y = yGround - 1100;
  for (let i = 0; i < 4; i += 1) {
    const z = -1400 - i * 700;
    addRun(b, {
      name: "Maakütte kontuur",
      section: "horisontaalne",
      color: "#c45a3a",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Horisontaalne maaküte esiväljaku pinnases, umbes meetri sügavusel. Skeem, mitte puurimisprojekt.",
      axis: "x",
      from: 600,
      to: L - 600,
      cx: 0,
      cy: y,
      cz: z,
      sx: 1,
      sy: 40,
      sz: 40,
    });
  }
}

/** Floor heat on cheap hours, and a battery store with a little house air. */
export function buildSmart(b: ModelBuilder, L: number, W: number, yFloor: number, yGround: number, place: BatteryPlace) {
  const y = yFloor + 12;
  for (let i = 0; i < 5; i += 1) {
    addRun(b, {
      name: "Põrandakütte toru",
      section: "Ø16",
      color: "#e07a3d",
      layer: "porand",
      pile: "porand",
      kind: "sheet",
      note: "Põrandaküte eluruumides. See töötab odavatel Nord Pooli tundidel. Mudel ei näita hindu ega kellaaegu.",
      axis: "x",
      from: 400,
      to: L - 400,
      cx: 0,
      cy: y,
      cz: 500 + i * ((W / 2 - 700) / 4),
      sx: 1,
      sy: 28,
      sz: 28,
    });
  }
  const ductNote = "Majast tuleb veidi õhku akuruumi, et see ei jahtuks ega niiskuks läbi.";
  if (place === "maa") {
    const x = L + 1400;
    const z = W * 0.35;
    addPiece(b, {
      name: "Akukamber",
      section: "maa-alune",
      color: "#8a8178",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Aku maa all maja kõrval. " + ductNote,
      cx: x,
      cy: yGround - 700,
      cz: z,
      sx: 1600,
      sy: 900,
      sz: 1200,
    });
    addPiece(b, {
      name: "Aku",
      section: "salvesti",
      color: "#2f3d4a",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Salvesti kambris. Hinda ei ole.",
      cx: x,
      cy: yGround - 700,
      cz: z,
      sx: 900,
      sy: 500,
      sz: 500,
    });
    addRun(b, {
      name: "Õhukanal akule",
      section: "Ø125",
      color: "#d7dde0",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: ductNote,
      axis: "x",
      from: L,
      to: x - 700,
      cx: 0,
      cy: yGround - 200,
      cz: z,
      sx: 1,
      sy: 125,
      sz: 125,
    });
    return;
  }
  const x = L + 2100;
  const z = 1100;
  const y0 = yGround + 40;
  addPiece(b, {
    name: "Akukuur",
    section: "puit",
    color: "#efe6d6",
    layer: "terrass",
    pile: "terrass",
    kind: "sheet",
    note: "Väike puitkuur aku jaoks, tööriistakuurist eraldi. " + ductNote,
    cx: x,
    cy: y0 + 900,
    cz: z,
    sx: 1400,
    sy: 1600,
    sz: 1200,
  });
  addPiece(b, {
    name: "Aku",
    section: "salvesti",
    color: "#2f3d4a",
    layer: "terrass",
    pile: "terrass",
    kind: "sheet",
    note: "Salvesti kuuris. Hinda ei ole.",
    cx: x,
    cy: y0 + 500,
    cz: z,
    sx: 700,
    sy: 600,
    sz: 400,
  });
  addRun(b, {
    name: "Õhukanal akule",
    section: "Ø125",
    color: "#d7dde0",
    layer: "terrass",
    pile: "terrass",
    kind: "sheet",
    note: ductNote,
    axis: "x",
    from: L,
    to: x - 700,
    cx: 0,
    cy: yFloor - 200,
    cz: z,
    sx: 1,
    sy: 125,
    sz: 125,
  });
}

/** Studs, plates and rafters for a small outbuilding. Same 600 mm stud logic as the house. */
function timberFrame(
  b: ModelBuilder,
  name: string,
  note: string,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  y0: number,
  roofName: string,
) {
  const x0 = x - w / 2;
  const x1 = x + w / 2;
  const z0 = z - d / 2;
  const z1 = z + d / 2;
  const plate = 45;
  const timber = (piece: string, section: string, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) => {
    addPiece(b, {
      name: piece,
      section,
      color: "#e7d7b4",
      layer: "terrass",
      pile: "terrass",
      kind: "timber",
      note,
      cx, cy, cz, sx, sy, sz,
    });
  };
  timber(`${name} vöö`, "45x145", x, y0 + plate / 2, z0 + plate / 2, w, plate, plate);
  timber(`${name} vöö`, "45x145", x, y0 + plate / 2, z1 - plate / 2, w, plate, plate);
  timber(`${name} vöö`, "45x145", x0 + plate / 2, y0 + plate / 2, z, plate, plate, d - plate * 2);
  timber(`${name} vöö`, "45x145", x1 - plate / 2, y0 + plate / 2, z, plate, plate, d - plate * 2);
  timber(`${name} vöö`, "45x145", x, y0 + h - plate / 2, z0 + plate / 2, w, plate, plate);
  timber(`${name} vöö`, "45x145", x, y0 + h - plate / 2, z1 - plate / 2, w, plate, plate);
  timber(`${name} vöö`, "45x145", x0 + plate / 2, y0 + h - plate / 2, z, plate, plate, d - plate * 2);
  timber(`${name} vöö`, "45x145", x1 - plate / 2, y0 + h - plate / 2, z, plate, plate, d - plate * 2);
  const corners: Array<[number, number]> = [[x0 + 40, z0 + 40], [x1 - 40, z0 + 40], [x0 + 40, z1 - 40], [x1 - 40, z1 - 40]];
  for (const [px, pz] of corners) {
    timber(`${name} post`, "45x145", px, y0 + h / 2, pz, 45, h - plate * 2, 45);
  }
  const between = (length: number) => Math.max(0, Math.floor(length / 600) - 1);
  for (let i = 1; i <= between(w); i++) {
    const px = x0 + (w * i) / (between(w) + 1);
    timber(`${name} post`, "45x145", px, y0 + h / 2, z0 + 40, 45, h - plate * 2, 45);
    timber(`${name} post`, "45x145", px, y0 + h / 2, z1 - 40, 45, h - plate * 2, 45);
  }
  for (let i = 1; i <= between(d); i++) {
    const pz = z0 + (d * i) / (between(d) + 1);
    timber(`${name} post`, "45x145", x0 + 40, y0 + h / 2, pz, 45, h - plate * 2, 45);
    timber(`${name} post`, "45x145", x1 - 40, y0 + h / 2, pz, 45, h - plate * 2, 45);
  }
  const rafters = Math.max(2, Math.round(w / 900));
  for (let i = 0; i <= rafters; i++) {
    const px = x0 + (w * i) / rafters;
    timber(`${name} sarikas`, "45x145", px, y0 + h + 70, z, 45, 145, d + 120);
  }
  addPiece(b, {
    name: roofName,
    section: "katus",
    color: "#8d4038",
    layer: "terrass",
    pile: "terrass",
    kind: "sheet",
    note,
    cx: x, cy: y0 + h + 150, cz: z, sx: w + 200, sy: 40, sz: d + 200,
  });
}

/** Extra buildings on the plot. Each is a simple frame that casts a shadow. */
export function buildPlot(
  b: ModelBuilder,
  L: number,
  W: number,
  yGround: number,
  which: { sauna: boolean; garage: boolean; guest: boolean; services: boolean; garageHeat: "kylm" | "soe"; garageFloor: "betoon" | "killustik" },
) {
  const y0 = yGround + 40;
  if (which.sauna) {
    timberFrame(b, "Sauna", "Eraldi saun krundil. Keris ja lava on märgid, mitte projekt.", -2800, W * 0.55, 2400, 3000, 2300, y0, "Sauna katus");
  }
  if (which.garage) {
    timberFrame(b, "Garaaži", "Kahe auto garaaž. Töölaud ja rehvirest on sees.", L + 4200, 1400, 6000, 5500, 2600, y0, "Garaaži katus");
    if (which.garageFloor === "killustik") {
      b.add({
        name: "Garaaži killustik",
        section: "200 mm",
        color: "#c4bfb4",
        layer: "terrass",
        pile: "terrass",
        kind: "sheet",
        volumeM3: (5600 * 5100 * 200) / 1e9,
        note: "Garaaži killustikpõrand.",
        boxes: [{ cx: L + 4200, cy: y0 + 40, cz: 1400, sx: 5600, sy: 80, sz: 5100 }],
      });
    } else {
      addPiece(b, {
        name: "Garaaži põrand",
        section: "betoon",
        color: "#b7b8b4",
        layer: "terrass",
        pile: "terrass",
        kind: "concrete",
        note: "Garaaži betoonpõrand.",
        cx: L + 4200, cy: y0 + 40, cz: 1400, sx: 5600, sy: 80, sz: 5100,
      });
    }
    if (which.garageHeat === "soe") {
      const insul = (2 * (6000 + 5500) * 2600 * 145) / 1e9;
      b.add({
        name: "Garaaži soojustus",
        section: "145 mm",
        color: "#ffe08a",
        layer: "terrass",
        pile: "terrass",
        kind: "insulation",
        volumeM3: insul,
        note: "Köetava garaaži seinasoojustus.",
        boxes: [{ cx: L + 4200, cy: y0 + 1300, cz: 1400, sx: 5600, sy: 40, sz: 5100 }],
      });
    }
    addPiece(b, {
      name: "Töölaud",
      section: "laud",
      color: "#a67c52",
      layer: "terrass",
      pile: "terrass",
      kind: "timber",
      note: "Garaaži töölaud.",
      cx: L + 1800, cy: y0 + 800, cz: 3200, sx: 1600, sy: 40, sz: 600,
    });
    addPiece(b, {
      name: "Rehvirest",
      section: "rest",
      color: "#6a5038",
      layer: "terrass",
      pile: "terrass",
      kind: "timber",
      note: "Koht neljale rehvile.",
      cx: L + 6400, cy: y0 + 900, cz: 3200, sx: 400, sy: 1400, sz: 1200,
    });
  }
  if (which.guest) {
    timberFrame(b, "Külalise", "Eraldi sissepääsuga külalistetuba. Parkimiskoht on killustikust.", -2600, -1800, 3600, 3000, 2400, y0, "Külalise katus");
    addPiece(b, {
      name: "Külaliste parkla",
      section: "killustik",
      color: "#c4bfb4",
      layer: "terrass",
      pile: "terrass",
      kind: "sheet",
      note: "Üks külaliste parkimiskoht.",
      cx: -2600, cy: y0, cz: -3600, sx: 2800, sy: 40, sz: 5000,
    });
  }
  if (which.services) {
    const yPipe = yGround - 700;
    const periMm = 2 * (L + W + 1600);
    const sewerMm = 2200 + Math.abs(-2800 - L * 0.3);
    const waterMm = L * 0.2 - (-2200);
    addPiece(b, {
      name: "Septik",
      section: "mahuti",
      color: "#6d7c86",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Omapuhasti või septik. Ühendus võib olla ka ühiskanalisatsioon.",
      cx: L * 0.3, cy: yGround - 1100, cz: W + 2200, sx: 1600, sy: 1200, sz: 1600,
    });
    b.add({
      name: "Kanalisatsioonitoru",
      section: "Ø110",
      color: "#5c6468",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      lengthMm: Math.round(sewerMm),
      note: "Maja ja sauna äravool. Külmumissügavus või soojustatud toru.",
      boxes: [{ cx: L * 0.3, cy: yPipe, cz: W + 1100, sx: 280, sy: 280, sz: 2200 }],
    });
    b.add({
      name: "Veetoru",
      section: "Ø32",
      color: "#7ea8c4",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      lengthMm: Math.round(waterMm),
      note: "Vesi kaevust või trassist. Paigaldus allapoole külma või soojustatult.",
      boxes: [{ cx: (L * 0.2 - 2200) / 2, cy: yPipe - 80, cz: W * 0.4, sx: waterMm, sy: 220, sz: 220 }],
    });
    b.add({
      name: "Drenaažitoru",
      section: "Ø110",
      color: "#6a5c48",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      lengthMm: periMm,
      note: "Ümber talla. Langus eemale, joonisel loodis. Külmumispiir või soojustatud toru.",
      boxes: [
        { cx: L / 2, cy: yPipe, cz: -500, sx: L + 1000, sy: 220, sz: 220 },
        { cx: L / 2, cy: yPipe, cz: W + 500, sx: L + 1000, sy: 220, sz: 220 },
        { cx: -500, cy: yPipe, cz: W / 2, sx: 220, sy: 220, sz: W + 1000 },
        { cx: L + 500, cy: yPipe, cz: W / 2, sx: 220, sy: 220, sz: W + 1000 },
      ],
    });
    addPiece(b, {
      name: "Sadeveekaev",
      section: "kaev",
      color: "#4a5560",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Sadevee kogumine maja ees.",
      cx: L * 0.5, cy: yGround - 900, cz: -1600, sx: 800, sy: 1000, sz: 800,
    });
    addPiece(b, {
      name: "Veekaev",
      section: "kaev",
      color: "#8aa4b0",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      note: "Vesi võib tulla kaevust või trassist. Puurkaevu lüliti näitab sügavamat kaevu.",
      cx: -2200, cy: yGround - 900, cz: W * 0.35, sx: 700, sy: 1400, sz: 700,
    });
    const gravelM3 = (periMm / 1000) * 0.45 * 0.35;
    const sandM3 = ((sewerMm + waterMm) / 1000) * 0.3 * 0.15;
    b.add({
      name: "Kraavi killustik",
      section: "m³",
      color: "#c4bfb4",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      volumeM3: gravelM3,
      note: "Drenaažikraavi täide ümber talla.",
      boxes: [{ cx: L / 2, cy: yPipe - 160, cz: W / 2, sx: L + 1400, sy: 160, sz: W + 1400 }],
    });
    b.add({
      name: "Kraavi liiv",
      section: "m³",
      color: "#e4d7b0",
      layer: "vundament",
      pile: "vundament",
      kind: "sheet",
      volumeM3: sandM3,
      note: "Toru alune liivapeenar.",
      boxes: [{ cx: L * 0.15, cy: yPipe - 280, cz: W * 0.7, sx: Math.max(400, waterMm * 0.4), sy: 120, sz: 400 }],
    });
  }
}
