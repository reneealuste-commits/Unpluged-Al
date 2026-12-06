import type { ModelBuilder } from "./builder";
import { addPiece, addRun } from "./pieces";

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
  const techX = Math.min(L - 550, Math.max(bath.x1 + 400, L - 900));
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
  for (const [px, pz] of [
    [x - w / 2 + 40, z - d / 2 + 40],
    [x + w / 2 - 40, z - d / 2 + 40],
    [x - w / 2 + 40, z + d / 2 - 40],
    [x + w / 2 - 40, z + d / 2 - 40],
  ] as const) {
    addPiece(b, {
      name: "Kuuripost",
      section: "95x95",
      color: "#6a5038",
      layer: "terrass",
      pile: "terrass",
      kind: "timber",
      note: "Tööriistakuuri nurk",
      cx: px,
      cy: y0 + h / 2,
      cz: pz,
      sx: 95,
      sy: h,
      sz: 95,
    });
  }
  addPiece(b, {
    name: "Kuurilaud",
    section: "21 mm",
    color: "#efe6d6",
    layer: "terrass",
    pile: "terrass",
    kind: "sheet",
    note: "Kuurisein. Uks on lahtine ava esiküljel.",
    cx: x,
    cy: y0 + h / 2,
    cz: z + d / 2,
    sx: w,
    sy: h,
    sz: 21,
  });
  addPiece(b, {
    name: "Kuurilaud",
    section: "21 mm",
    color: "#efe6d6",
    layer: "terrass",
    pile: "terrass",
    kind: "sheet",
    note: "Kuurisein",
    cx: x,
    cy: y0 + h / 2,
    cz: z - d / 2,
    sx: w,
    sy: h,
    sz: 21,
  });
  addPiece(b, {
    name: "Kuurikatus",
    section: "laud",
    color: "#8e98a1",
    layer: "terrass",
    pile: "terrass",
    kind: "sheet",
    note: "Ühepoolne odav kate. Kalle on joonisel lame.",
    cx: x,
    cy: y0 + h + 30,
    cz: z,
    sx: w + 160,
    sy: 24,
    sz: d + 160,
  });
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
