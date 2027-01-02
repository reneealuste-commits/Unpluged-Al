import type { AddOpts, ModelBuilder } from "./builder";
import { runs } from "./geom";
import type { Kind, LayerId, Pile } from "./types";

interface Piece {
  name: string;
  section: string;
  color: string;
  layer: LayerId;
  pile: Pile;
  kind?: Kind;
  treated?: boolean;
  note?: string;
  areaM2?: number;
  ref?: string;
  cx: number;
  cy: number;
  cz: number;
  sx: number;
  sy: number;
  sz: number;
  rot?: [number, number, number];
}

export function addPiece(b: ModelBuilder, o: Piece) {
  const opts: AddOpts = {
    name: o.name,
    section: o.section,
    color: o.color,
    layer: o.layer,
    pile: o.pile,
    kind: o.kind ?? "timber",
    treated: o.treated,
    note: o.note,
    areaM2: o.areaM2,
    ref: o.ref,
    boxes: [{ cx: o.cx, cy: o.cy, cz: o.cz, sx: o.sx, sy: o.sy, sz: o.sz, rot: o.rot }],
  };
  b.add(opts);
}

/** Split a long axis-aligned piece into stock lengths. Cross-section sizes stay; `axis` size is the run. */
export function addRun(
  b: ModelBuilder,
  o: Piece & { axis: "x" | "y" | "z"; from: number; to: number },
) {
  const total = Math.abs(o.to - o.from);
  if (total < 2) return;
  for (const [s, e] of runs(o.from, o.to)) {
    const len = e - s;
    const mid = (s + e) / 2;
    const box = { cx: o.cx, cy: o.cy, cz: o.cz, sx: o.sx, sy: o.sy, sz: o.sz };
    if (o.axis === "x") {
      box.cx = mid;
      box.sx = len;
    } else if (o.axis === "y") {
      box.cy = mid;
      box.sy = len;
    } else {
      box.cz = mid;
      box.sz = len;
    }
    b.add({
      name: o.name,
      section: o.section,
      color: o.color,
      layer: o.layer,
      pile: o.pile,
      kind: o.kind ?? "timber",
      treated: o.treated,
      note: o.note,
      lengthMm: o.kind === "membrane" ? Math.round(len) : undefined,
      areaM2: o.areaM2 != null ? (o.areaM2 * len) / total : undefined,
      boxes: [{ ...box, rot: o.rot }],
    });
  }
}
