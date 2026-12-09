import type { ModelBuilder } from "./builder";
import { BOARD_W_MM, C } from "./constants";
import { cutSpan, overlaps, subtractRects, type Rect } from "./geom";
import { addPiece, addRun } from "./pieces";
import type { Hole } from "./shared";
import type { FloorType, Kind, LayerId, Pile } from "./types";

export const FLOOR_CHOICES: { id: FloorType; label: string; hint: string }[] = [
  { id: "laud", label: "Laudpõrand talastikul", hint: "Latt 25×50 ja laud 28×95 otse taladel" },
  { id: "parkett", label: "Parkett / liimpuitpõrand", hint: "OSB, aluskate ja 14 mm parkett" },
  { id: "laminaat", label: "Laminaat ujuvana", hint: "OSB, niiskustõke, aluskate ja laminaat" },
  { id: "kork", label: "Korkpõrand", hint: "OSB, aluskate ja korkkate" },
  { id: "plaat", label: "Plaat betoonvalul", hint: "OSB, niiskustõke, tasandusvalu ja plaat" },
];

interface FinishLayer {
  name: string;
  section: string;
  thick: number;
  kind: Kind;
  color: string;
  mode: "batten" | "boards" | "sheet";
  /** Screed is reported as volume as well as area. */
  volume?: boolean;
}

function groundStack(type: FloorType): FinishLayer[] {
  switch (type) {
    case "laud":
      return [
        { name: "Latt 25x50", section: "25x50", thick: 25, kind: "timber", color: C.batten, mode: "batten" },
        { name: "Põrandalaud 28x95", section: "28x95", thick: 28, kind: "timber", color: C.board, mode: "boards" },
      ];
    case "parkett":
      return [
        { name: "Aluspõrand", section: "22 mm", thick: 22, kind: "sheet", color: C.osb, mode: "sheet" },
        { name: "Põranda aluskate", section: "3 mm", thick: 3, kind: "membrane", color: C.vapour, mode: "sheet" },
        { name: "Parkett", section: "14 mm", thick: 14, kind: "sheet", color: C.parquet, mode: "sheet" },
      ];
    case "laminaat":
      return [
        { name: "Aluspõrand", section: "22 mm", thick: 22, kind: "sheet", color: C.osb, mode: "sheet" },
        { name: "Niiskustõke", section: "kile", thick: 4, kind: "membrane", color: "#d5dde6", mode: "sheet" },
        { name: "Põranda aluskate", section: "3 mm", thick: 3, kind: "membrane", color: C.vapour, mode: "sheet" },
        { name: "Laminaat", section: "8 mm", thick: 8, kind: "sheet", color: C.laminate, mode: "sheet" },
      ];
    case "kork":
      return [
        { name: "Aluspõrand", section: "22 mm", thick: 22, kind: "sheet", color: C.osb, mode: "sheet" },
        { name: "Põranda aluskate", section: "3 mm", thick: 3, kind: "membrane", color: C.vapour, mode: "sheet" },
        { name: "Korkpõrand", section: "6 mm", thick: 6, kind: "sheet", color: C.cork, mode: "sheet" },
      ];
    case "plaat":
      return [
        { name: "Aluspõrand", section: "22 mm", thick: 22, kind: "sheet", color: C.osb, mode: "sheet" },
        { name: "Niiskustõke", section: "kile", thick: 4, kind: "membrane", color: "#d5dde6", mode: "sheet" },
        { name: "Tasandusvalu", section: "40 mm", thick: 40, kind: "sheet", color: C.screed, mode: "sheet", volume: true },
        { name: "Põrandaplaat", section: "10 mm", thick: 10, kind: "sheet", color: C.floorTile, mode: "sheet" },
      ];
  }
}

/** Layers above a structural subfloor. Boards lie directly on it; other finishes skip the OSB. */
function finishOnSubfloor(type: FloorType): FinishLayer[] {
  if (type === "laud") {
    return [{ name: "Põrandalaud 28x95", section: "28x95", thick: 28, kind: "timber", color: C.board, mode: "boards" }];
  }
  return groundStack(type).filter((layer) => layer.name !== "Aluspõrand");
}

export function groundFinishMm(type: FloorType): number {
  return groundStack(type).reduce((sum, layer) => sum + layer.thick, 0);
}

export function atticFinishMm(type: FloorType): number {
  return 22 + finishOnSubfloor(type).reduce((sum, layer) => sum + layer.thick, 0);
}

export function floorAssumption(type: FloorType): string {
  switch (type) {
    case "laud":
      return "Valitud põrand on laudpõrand talastikul: talade peal latt 25×50 ja põrandalaud 28×95. Ahonen 1999 (lk 20) järgi on 600 mm talasammul laud vähemalt 28 mm. Talade all on laud 25×100 ja alumine ruum on eeldatud õhutatuna, mitte kinnise niiske õõnsusena.";
    case "parkett":
      return "Valitud põrand on parkett ehk liimpuitpõrand: taladel OSB-aluspõrand 22 mm, õhuke põranda aluskate ja parkett 14 mm. 22 mm plaat on paksem kui Ahoneni vineeri miinimum 15 mm 600 mm sammul (lk 20). Põrandalaudu 28×95 selle tüübi puhul ei ole. Parketti märgruumi ei panda.";
    case "laminaat":
      return "Valitud põrand on ujuv laminaat: OSB 22 mm, niiskustõkkekile, 3 mm aluskate ja laminaat 8 mm. Laminaat ei ole talade külge naelutatud.";
    case "kork":
      return "Valitud põrand on korkpõrand: OSB 22 mm, aluskate ja korkkate 6 mm.";
    case "plaat":
      return "Valitud põrand on keraamiline plaat kuivas ruumis: OSB 22 mm, niiskustõke, 40 mm tasandusvalu ja plaat 10 mm. Tasandusvalu on põranda pealiskiht, mitte vundament. Märgruumis on eraldi kaldpõrand ja veetõke plaadi all.";
  }
}

interface Region {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

function panels(region: Region, holes: Hole[]): Region[] {
  let rects: Rect[] = [{ x: region.x0, y: region.z0, w: region.x1 - region.x0, h: region.z1 - region.z0 }];
  for (const hole of holes) {
    const next: Rect[] = [];
    for (const rect of rects) {
      next.push(...subtractRects(rect, [{ x: hole.x0, y: hole.z0, w: hole.x1 - hole.x0, h: hole.z1 - hole.z0 }]));
    }
    rects = next;
  }
  return rects
    .filter((rect) => rect.w > 20 && rect.h > 20)
    .map((rect) => ({ x0: rect.x, x1: rect.x + rect.w, z0: rect.y, z1: rect.y + rect.h }));
}

export function addSubfloor(
  b: ModelBuilder,
  opts: {
    region: { x0: number; x1: number; z0: number; z1: number };
    holes: Hole[];
    yBase: number;
    layer: LayerId;
    pile: Pile;
    note?: string;
  },
): number {
  for (const panel of panels(opts.region, opts.holes)) {
    const area = ((panel.x1 - panel.x0) * (panel.z1 - panel.z0)) / 1e6;
    b.add({
      name: "Aluspõrand",
      section: "22 mm",
      color: C.osb,
      layer: opts.layer,
      pile: opts.pile,
      kind: "sheet",
      areaM2: area,
      volumeM3: 0,
      note: opts.note ?? "OSB",
      boxes: [
        {
          cx: (panel.x0 + panel.x1) / 2,
          cy: opts.yBase + 11,
          cz: (panel.z0 + panel.z1) / 2,
          sx: panel.x1 - panel.x0,
          sy: 22,
          sz: panel.z1 - panel.z0,
        },
      ],
    });
  }
  return opts.yBase + 22;
}

export function addFloorFinish(
  b: ModelBuilder,
  opts: {
    type: FloorType;
    region: Region;
    holes: Hole[];
    /** Top of joists, or top of an already placed subfloor when onSubfloor is set. */
    yBase: number;
    onSubfloor?: boolean;
    layer: LayerId;
    pile: Pile;
    note?: string;
    /** Joist centre-lines, required for the batten layer of a boarded floor. */
    joistXs?: number[];
    joistSpans?: Array<[number, number]>;
  },
): number {
  const layers = opts.onSubfloor ? finishOnSubfloor(opts.type) : groundStack(opts.type);
  let y = opts.yBase;
  for (const layer of layers) {
    const y0 = y;
    const y1 = y + layer.thick;
    const midY = (y0 + y1) / 2;
    if (layer.mode === "batten" && opts.joistXs && opts.joistSpans) {
      for (const x of opts.joistXs) {
        for (const [z0, z1] of cutSpans(x, opts.joistSpans, opts.holes)) {
          if (z1 - z0 < 80) continue;
          addPiece(b, {
            name: layer.name,
            section: layer.section,
            color: layer.color,
            layer: opts.layer,
            pile: opts.pile,
            kind: "timber",
            note: opts.note ?? "Põranda tasanduslatt",
            cx: x,
            cy: midY,
            cz: (z0 + z1) / 2,
            sx: 50,
            sy: layer.thick,
            sz: z1 - z0,
          });
        }
      }
    } else if (layer.mode === "boards") {
      addBoards(b, opts, layer, midY);
    } else {
      for (const panel of panels(opts.region, opts.holes)) {
        const area = ((panel.x1 - panel.x0) * (panel.z1 - panel.z0)) / 1e6;
        const volume = layer.volume ? (area * layer.thick) / 1000 : 0;
        b.add({
          name: layer.name,
          section: layer.section,
          color: layer.color,
          layer: opts.layer,
          pile: opts.pile,
          kind: layer.kind,
          areaM2: area,
          volumeM3: volume,
          note: opts.note,
          boxes: [
            {
              cx: (panel.x0 + panel.x1) / 2,
              cy: midY,
              cz: (panel.z0 + panel.z1) / 2,
              sx: panel.x1 - panel.x0,
              sy: layer.thick,
              sz: panel.z1 - panel.z0,
            },
          ],
        });
      }
    }
    y = y1;
  }
  return y - opts.yBase;
}

function cutSpans(x: number, spans: Array<[number, number]>, holes: Hole[]): Array<[number, number]> {
  let parts = spans;
  for (const hole of holes) {
    if (x <= hole.x0 - 30 || x >= hole.x1 + 30) continue;
    parts = parts.flatMap(([a, c]) => cutSpan(a, c, hole.z0, hole.z1));
  }
  return parts;
}

function addBoards(
  b: ModelBuilder,
  opts: { region: Region; holes: Hole[]; layer: LayerId; pile: Pile; note?: string },
  layer: FinishLayer,
  midY: number,
) {
  let z = opts.region.z0;
  while (z < opts.region.z1 - 2) {
    const width = Math.min(BOARD_W_MM, opts.region.z1 - z);
    if (width < 22) break;
    let spans: Array<[number, number]> = [[opts.region.x0, opts.region.x1]];
    for (const hole of opts.holes) {
      if (overlaps(z, z + width, hole.z0, hole.z1)) {
        spans = spans.flatMap(([a, c]) => cutSpan(a, c, hole.x0, hole.x1));
      }
    }
    for (const [x0, x1] of spans) {
      if (x1 - x0 < 80) continue;
      addRun(b, {
        name: layer.name,
        section: width >= 90 ? layer.section : `28x${Math.round(width)}`,
        color: layer.color,
        layer: opts.layer,
        pile: opts.pile,
        note: opts.note,
        axis: "x",
        from: x0,
        to: x1,
        cx: 0,
        cy: midY,
        cz: z + width / 2,
        sx: 1,
        sy: layer.thick,
        sz: width,
      });
    }
    z += width;
  }
}
