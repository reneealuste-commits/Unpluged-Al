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
