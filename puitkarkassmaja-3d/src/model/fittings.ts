import type { ModelBuilder } from "./builder";
import { addPiece } from "./pieces";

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
