import type { BoxPart, Kind, LayerId, Member, Pile, PrismPart } from "./types";

export interface BoxMm {
  cx: number;
  cy: number;
  cz: number;
  sx: number;
  sy: number;
  sz: number;
  rot?: [number, number, number];
  color?: string;
  glass?: boolean;
}

export interface PrismMm {
  cx: number;
  cy: number;
  cz: number;
  base: number;
  height: number;
  depth: number;
  rot?: [number, number, number];
  color?: string;
}

export interface AddOpts {
  name: string;
  layer: LayerId;
  pile: Pile;
  kind: Kind;
  section: string;
  color: string;
  boxes?: BoxMm[];
  prisms?: PrismMm[];
  lengthMm?: number;
  areaM2?: number;
  volumeM3?: number;
  treated?: boolean;
  note?: string;
  ref?: string;
}

export interface ModelBuilder {
  add: (opts: AddOpts) => void;
  members: Member[];
}

function tint(hex: string, n: number): string {
  const c = hex.replace("#", "");
  if (c.length !== 6) return hex;
  const d = (n % 11) - 5;
  const ch = (i: number) => {
    const v = Math.max(0, Math.min(255, parseInt(c.slice(i, i + 2), 16) + d));
    return v.toString(16).padStart(2, "0");
  };
  return `#${ch(0)}${ch(2)}${ch(4)}`;
}

function dominantLength(boxes: BoxMm[]): number | undefined {
  let m = 0;
  for (const b of boxes) m = Math.max(m, b.sx, b.sy, b.sz);
  return m > 0 ? Math.round(m) : undefined;
}

export function createModel(shift: { x: number; y: number; z: number }): ModelBuilder {
  const members: Member[] = [];
  let n = 0;
  let tintN = 0;

  function add(opts: AddOpts) {
    const boxes: BoxPart[] = [];
    let vol = 0;
    for (const b of opts.boxes ?? []) {
      if (b.sx < 2 || b.sy < 2 || b.sz < 2) continue;
      vol += (b.sx * b.sy * b.sz) / 1e9;
      const vary = opts.kind === "timber" || opts.kind === "opening";
      boxes.push({
        position: [(b.cx + shift.x) / 1000, (b.cy + shift.y) / 1000, (b.cz + shift.z) / 1000],
        rotation: b.rot ?? [0, 0, 0],
        size: [b.sx / 1000, b.sy / 1000, b.sz / 1000],
        color: vary ? tint(b.color ?? opts.color, tintN++) : (b.color ?? opts.color),
        glass: b.glass,
      });
    }
    const prisms: PrismPart[] = [];
    for (const p of opts.prisms ?? []) {
      if (p.base < 2 || p.height < 2 || p.depth < 2) continue;
      prisms.push({
        position: [(p.cx + shift.x) / 1000, (p.cy + shift.y) / 1000, (p.cz + shift.z) / 1000],
        rotation: p.rot ?? [0, 0, 0],
        base: p.base / 1000,
        height: p.height / 1000,
        depth: p.depth / 1000,
        color: p.color ?? opts.color,
      });
    }
    if (boxes.length === 0 && prisms.length === 0) return;
    const structural =
      opts.kind === "timber" ||
      opts.kind === "insulation" ||
      opts.kind === "concrete" ||
      opts.kind === "masonry";
    members.push({
      id: `m${n++}`,
      name: opts.name,
      layer: opts.layer,
      pile: opts.pile,
      kind: opts.kind,
      section: opts.section,
      lengthMm: opts.lengthMm ?? (opts.kind === "timber" ? dominantLength(opts.boxes ?? []) : undefined),
      areaM2: opts.areaM2,
      volumeM3: opts.volumeM3 ?? (structural ? vol : 0),
      treated: opts.treated,
      note: opts.note,
      ref: opts.ref,
      color: opts.color,
      boxes,
      prisms,
    });
  }

  return { add, members };
}
