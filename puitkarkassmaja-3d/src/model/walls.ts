import type { BoxMm, ModelBuilder } from "./builder";
import {
  CLADDING_T_MM,
  C,
  LINING_T_MM,
  STOCK_MM,
  VENT_MM,
  WIND_BOARD_T_MM,
} from "./constants";
import { cutSpan, gridCenters, overlaps, runs, subtractRects, type Rect } from "./geom";
import type { Levels } from "./levels";
import type { LayerId, Pile } from "./types";

export interface OpeningIn {
  at: number;
  width: number;
  /** Sill height from the finished floor. 0 for a door. */
  sill: number;
  height: number;
  label: string;
  panes?: number;
  door?: boolean;
  /** Full-height shaft with no window mesh (chimney). */
  chase?: boolean;
  /** Frame the opening but do not add a window or door mesh. */
  bare?: boolean;
  note?: string;
  /** Window unit layer. Framing stays on the wall. */
  unitLayer?: LayerId;
  /** Stable id of an editable window. */
  ref?: string;
}

export interface WallIn {
  along: "x" | "z";
  /** Outer face coordinate on the thickness axis. */
  outer: number;
  /** +1 if the interior is toward increasing coordinates. */
  inward: 1 | -1;
  a: number;
  b: number;
  name: string;
  section: string;
  studT: number;
  studD: number;
  color: string;
  layer: LayerId;
  pile: Pile;
  kilePile: Pile;
  exterior: boolean;
  /** Isosceles gable triangle above the wall. `base` is the full roof span. */
  gable?: { baseStart: number; base: number };
  /** Windows in the gable triangle, sill measured above the wall top. */
  gableWindows?: OpeningIn[];
  openings: OpeningIn[];
  cc: number;
  levels: Levels;
  pitchRad: number;
}

export function buildWall(b: ModelBuilder, w: WallIn): { studStep: number } {
  const lv = w.levels;
  const yFloor = lv.yFl1;
  const fitted = gridCenters(w.a + w.studT / 2, w.b - w.studT / 2, w.cc);
  const studStep = fitted.step;

  const blocked = (c: number) =>
    w.openings.some((o) => c > o.at - 3 * w.studT && c < o.at + o.width + 3 * w.studT);

  const full: number[] = [];
  const placeFull = (c: number) => {
    if (c < w.a + w.studT * 0.4 || c > w.b - w.studT * 0.4) return;
    if (full.some((x) => Math.abs(x - c) < w.studT * 0.85)) return;
    full.push(c);
    stud(c, lv.yStud0, lv.yStud1);
  };

  for (const c of fitted.centers) {
    if (!blocked(c)) placeFull(c);
  }

  for (const o of w.openings) {
    const leftKing = o.at - 1.5 * w.studT;
    const rightKing = o.at + o.width + 1.5 * w.studT;
    placeFull(leftKing);
    placeFull(rightKing);

    if (o.chase) continue;

    const headerBot = yFloor + o.sill + o.height;
    const headerTopWanted = headerBot + w.studD;
    const headerTop = Math.min(headerTopWanted, lv.yStud1);
    const jackTop = Math.min(headerBot, lv.yStud1);
    const leftJack = o.at - 0.5 * w.studT;
    const rightJack = o.at + o.width + 0.5 * w.studT;
    if (jackTop - lv.yStud0 > 40) {
      stud(leftJack, lv.yStud0, jackTop);
      stud(rightJack, lv.yStud0, jackTop);
    }
    if (headerTop - headerBot > 40 && headerBot < lv.yStud1 - 10) {
      header(o, headerBot, headerTop);
    }
    if (!o.door && o.sill > 80) {
      const sillTop = yFloor + o.sill;
      const sillBot = Math.max(lv.yStud0, sillTop - w.studT);
      platePiece(o.at, o.at + o.width, sillBot, sillTop);
      cripples(o.at + w.studT, o.at + o.width - w.studT, lv.yStud0, sillBot);
    }
    if (headerTop < lv.yStud1 - 60) {
      cripples(leftKing + w.studT, rightKing - w.studT, headerTop, lv.yStud1);
    }
    if (!o.bare) openingMesh(o);
  }

  plates();
  noggings();
  if (w.exterior) {
    insulation();
    skins();
    liningBattens();
  }
  if (w.gable) gable();

  return { studStep };

  function depthCenter(extra = 0): number {
    return w.outer + w.inward * (w.studD / 2 + extra);
  }

  function stud(c: number, y0: number, y1: number, name = w.name, section = w.section, color = w.color) {
    const h = y1 - y0;
    if (h < 30 || c < w.a - 5 || c > w.b + 5) return;
    const dc = depthCenter();
    const y = (y0 + y1) / 2;
    if (w.along === "x") {
      b.add({
        name,
        section,
        color,
        layer: w.layer,
        pile: w.pile,
        kind: "timber",
        boxes: [{ cx: c, cy: y, cz: dc, sx: w.studT, sy: h, sz: w.studD }],
      });
    } else {
      b.add({
        name,
        section,
        color,
        layer: w.layer,
        pile: w.pile,
        kind: "timber",
        boxes: [{ cx: dc, cy: y, cz: c, sx: w.studD, sy: h, sz: w.studT }],
      });
    }
  }

  function platePiece(a: number, b0: number, y0: number, y1: number) {
    const h = y1 - y0;
    if (h < 8 || b0 - a < 20) return;
    const dc = depthCenter();
    for (const [s, e] of runs(a, b0, STOCK_MM)) {
      const len = e - s;
      const mid = (s + e) / 2;
      const y = (y0 + y1) / 2;
      if (w.along === "x") {
        b.add({
          name: w.name,
          section: w.section,
          color: w.color,
          layer: w.layer,
          pile: w.pile,
          kind: "timber",
          boxes: [{ cx: mid, cy: y, cz: dc, sx: len, sy: h, sz: w.studD }],
        });
      } else {
        b.add({
          name: w.name,
          section: w.section,
          color: w.color,
          layer: w.layer,
          pile: w.pile,
          kind: "timber",
          boxes: [{ cx: dc, cy: y, cz: mid, sx: w.studD, sy: h, sz: len }],
        });
      }
    }
  }

  function plates() {
    let bottom: Array<[number, number]> = [[w.a, w.b]];
    let top: Array<[number, number]> = [[w.a, w.b]];
    for (const o of w.openings) {
      if (o.door || o.chase) {
        bottom = bottom.flatMap(([s, e]) => cutSpan(s, e, o.at, o.at + o.width));
      }
      if (o.chase) {
        top = top.flatMap(([s, e]) => cutSpan(s, e, o.at - w.studT, o.at + o.width + w.studT));
      }
    }
    for (const [s, e] of bottom) platePiece(s, e, lv.yBp0, lv.yBp1);
    for (const [s, e] of top) {
      platePiece(s, e, lv.yStud1, lv.yStud1 + 50);
      platePiece(s, e, lv.yStud1 + 50, lv.yWallTop);
    }
  }

  function header(o: OpeningIn, y0: number, y1: number) {
    const plies = Math.max(1, Math.round(w.studD / w.studT));
    const len = o.width + 2 * w.studT;
    const depth = o.width > 1800 ? 250 : o.width > 1200 ? 200 : 150;
    const name = `Sillus 50x${depth}`;
    const section = `50x${depth}`;
    const mid = o.at + o.width / 2;
    const h = Math.min(y1 - y0, depth);
    const y = y0 + h / 2;
    for (let i = 0; i < plies; i++) {
      const dc = w.outer + w.inward * (w.studT / 2 + i * w.studT);
      if (w.along === "x") {
        b.add({
          name,
          section,
          color: w.color,
          layer: w.layer,
          pile: w.pile,
          kind: "timber",
          note: `Sillus, ava ${Math.round(o.width)} mm`,
          boxes: [{ cx: mid, cy: y, cz: dc, sx: len, sy: h, sz: w.studT }],
        });
      } else {
        b.add({
          name,
          section,
          color: w.color,
          layer: w.layer,
          pile: w.pile,
          kind: "timber",
          note: `Sillus, ava ${Math.round(o.width)} mm`,
          boxes: [{ cx: dc, cy: y, cz: mid, sx: w.studT, sy: h, sz: len }],
        });
      }
    }
  }

  function cripples(a: number, b0: number, y0: number, y1: number) {
    if (b0 - a < w.studT * 1.2 || y1 - y0 < 50) return;
    const n = Math.max(1, Math.round((b0 - a) / w.cc));
    const step = (b0 - a) / (n + 1);
    for (let i = 1; i <= n; i++) stud(a + i * step, y0, y1);
  }

  function noggings() {
    const xs = [...full].sort((p, q) => p - q);
    const y = (lv.yStud0 + lv.yStud1) / 2;
    for (let i = 0; i < xs.length - 1; i++) {
      const c1 = xs[i];
      const c2 = xs[i + 1];
      const gap = c2 - c1 - w.studT;
      if (gap < 80) continue;
      if (w.openings.some((o) => overlaps(c1, c2, o.at, o.at + o.width))) continue;
      const mid = (c1 + c2) / 2;
      const dc = depthCenter();
      if (w.along === "x") {
        b.add({
          name: "Pruss 50x50",
          section: "50x50",
          color: C.nog,
          layer: w.layer,
          pile: w.pile,
          kind: "timber",
          note: "Sidetala",
          boxes: [{ cx: mid, cy: y, cz: dc, sx: gap, sy: 50, sz: 50 }],
        });
      } else {
        b.add({
          name: "Pruss 50x50",
          section: "50x50",
          color: C.nog,
          layer: w.layer,
          pile: w.pile,
          kind: "timber",
          note: "Sidetala",
          boxes: [{ cx: dc, cy: y, cz: mid, sx: 50, sy: 50, sz: gap }],
        });
      }
    }
  }

  function addInsul(a: number, b0: number, y0: number, y1: number) {
    const gap = b0 - a;
    const h = y1 - y0;
    if (gap < 30 || h < 30) return;
    const dc = depthCenter();
    const mid = (a + b0) / 2;
    const y = (y0 + y1) / 2;
    const depth = Math.max(20, w.studD - 8);
    const area = (gap * h) / 1e6;
    if (w.along === "x") {
      b.add({
        name: "Soojustusmaterjalid",
        section: `${w.studD} mm`,
        color: C.insul,
        layer: "kiled",
        pile: w.kilePile,
        kind: "insulation",
        areaM2: area,
        boxes: [{ cx: mid, cy: y, cz: dc, sx: gap, sy: h, sz: depth }],
      });
    } else {
      b.add({
        name: "Soojustusmaterjalid",
        section: `${w.studD} mm`,
        color: C.insul,
        layer: "kiled",
        pile: w.kilePile,
        kind: "insulation",
        areaM2: area,
        boxes: [{ cx: dc, cy: y, cz: mid, sx: depth, sy: h, sz: gap }],
      });
    }
  }

  function insulation() {
    const xs = [...full].sort((p, q) => p - q);
    for (let i = 0; i < xs.length - 1; i++) {
      const c1 = xs[i];
      const c2 = xs[i + 1];
      if (w.openings.some((o) => overlaps(c1, c2, o.at - 10, o.at + o.width + 10))) continue;
      addInsul(c1 + w.studT / 2, c2 - w.studT / 2, lv.yStud0, lv.yStud1);
    }
    for (const o of w.openings) {
      if (o.chase) continue;
      const headerBot = yFloor + o.sill + o.height;
      const headerTop = Math.min(headerBot + w.studD, lv.yStud1);
      addInsul(o.at, o.at + o.width, headerTop, lv.yStud1);
      if (!o.door && o.sill > 80) {
        addInsul(o.at, o.at + o.width, lv.yStud0, yFloor + o.sill - w.studT);
      }
    }
  }

  function sheetBoxes(rects: Rect[], name: string, section: string, color: string, kind: "sheet" | "membrane", thick: number, center: number) {
    for (const r of rects) {
      const area = (r.w * r.h) / 1e6;
      const midA = r.x + r.w / 2;
      const midY = r.y + r.h / 2;
      const box =
        w.along === "x"
          ? { cx: midA, cy: midY, cz: center, sx: r.w, sy: r.h, sz: thick }
          : { cx: center, cy: midY, cz: midA, sx: thick, sy: r.h, sz: r.w };
      b.add({
        name,
        section,
        color,
        layer: "kiled",
        pile: w.kilePile,
        kind,
        areaM2: area,
        volumeM3: 0,
        boxes: [box],
      });
    }
  }

  function elevationRects(): Rect[] {
    const holes: Rect[] = w.openings.map((o) => {
      if (o.chase) return { x: o.at, y: lv.yBp0, w: o.width, h: lv.yWallTop - lv.yBp0 };
      return { x: o.at, y: yFloor + o.sill, w: o.width, h: o.height };
    });
    return subtractRects({ x: w.a, y: lv.yBp0, w: Math.max(0, w.b - w.a), h: lv.yWallTop - lv.yBp0 }, holes);
  }

  function skins() {
    const rects = elevationRects();
    const windC = w.outer - w.inward * (WIND_BOARD_T_MM / 2);
    const cladC = w.outer - w.inward * (WIND_BOARD_T_MM + VENT_MM + CLADDING_T_MM / 2);
    const inside = w.outer + w.inward * w.studD;
    const vapC = inside + w.inward * 4;
    const linC = inside + w.inward * (25 + LINING_T_MM / 2);
    sheetBoxes(rects, "Tuuletõkkeplaat", "25 mm", C.windBoard, "sheet", WIND_BOARD_T_MM, windC);
    sheetBoxes(rects, "Välisvoodrilaud", "21 mm", C.cladding, "sheet", CLADDING_T_MM, cladC);
    sheetBoxes(rects, "Aurutõkkepaber", "kile", C.vapour, "membrane", 6, vapC);
    sheetBoxes(rects, "Sisevoodrilaud", "15 mm", C.lining, "sheet", LINING_T_MM, linC);
  }

  function liningBattens() {
    const inside = w.outer + w.inward * w.studD;
    const c = inside + w.inward * 12.5;
    for (let y = lv.yFl1 + 350; y < lv.yCeil0 - 80; y += 600) {
      let spans: Array<[number, number]> = [[w.a, w.b]];
      for (const o of w.openings) {
        const o0 = o.chase ? lv.yBp0 : yFloor + o.sill;
        const o1 = o.chase ? lv.yWallTop : o0 + o.height;
        if (y > o0 - 20 && y < o1 + 20) {
          spans = spans.flatMap(([s, e]) => cutSpan(s, e, o.at, o.at + o.width));
        }
      }
      for (const [s, e] of spans) {
        for (const [u, v] of runs(s, e, STOCK_MM)) {
          const len = v - u;
          const mid = (u + v) / 2;
          if (len < 40) continue;
          const box =
            w.along === "x"
              ? { cx: mid, cy: y, cz: c, sx: len, sy: 50, sz: 25 }
              : { cx: c, cy: y, cz: mid, sx: 25, sy: 50, sz: len };
          b.add({
            name: "Latt 25x50",
            section: "25x50",
            color: C.batten,
            layer: "seinad",
            pile: w.pile,
            kind: "timber",
            note: "Sisevoodri kinnituslatt",
            boxes: [box],
          });
        }
      }
    }
  }

  function gable() {
    const g = w.gable!;
    const riseAt = (z: number) => {
      const half = g.base / 2;
      const fromMid = Math.abs(z - (g.baseStart + half));
      return Math.tan(w.pitchRad) * Math.max(0, half - fromMid);
    };
    const gableWindows = w.gableWindows ?? [];
    for (const c of full) {
      if (gableWindows.some((win) => c > win.at + 10 && c < win.at + win.width - 10)) continue;
      const zLow = c < g.baseStart + g.base / 2 ? c - w.studT / 2 : c + w.studT / 2;
      const h = riseAt(zLow) - 35;
      if (h > 90) stud(c, lv.yWallTop, lv.yWallTop + h);
    }
    for (const win of gableWindows) {
      const sillY = lv.yWallTop + win.sill;
      const headY = sillY + win.height;
      const depth = win.width > 1800 ? 250 : win.width > 1200 ? 200 : 150;
      const room = Math.max(40, riseAt(win.at + win.width / 2) - win.sill - win.height);
      stud(win.at - 1.5 * w.studT, lv.yWallTop, headY + Math.min(depth, room));
      stud(win.at + win.width + 1.5 * w.studT, lv.yWallTop, headY + Math.min(depth, room));
      stud(win.at - 0.5 * w.studT, lv.yWallTop, headY);
      stud(win.at + win.width + 0.5 * w.studT, lv.yWallTop, headY);
      platePiece(win.at, win.at + win.width, sillY - 50, sillY);
      if (sillY - lv.yWallTop > 120) cripples(win.at + w.studT, win.at + win.width - w.studT, lv.yWallTop, sillY - 50);
      header(win, headY, headY + Math.min(depth, room));
      openingMesh({ ...win, sill: (sillY - yFloor) });
    }
    const rise = Math.tan(w.pitchRad) * (g.base / 2);
    if (rise < 100) return;
    const holes = gableWindows.map((win) => ({ z0: win.at - 30, z1: win.at + win.width + 30, y0: win.sill - 20, y1: win.sill + win.height + 30 }));
    let holeArea = 0;
    for (const win of gableWindows) holeArea += win.width * win.height;
    const area = Math.max(0, (g.base * rise) / 2 - holeArea) / 1e6;
    const memX = w.outer - w.inward * 8;
    const cladX = w.outer - w.inward * (12 + 16 + CLADDING_T_MM / 2);
    const bands: BoxMm[] = [];
    const membranes: BoxMm[] = [];
    for (let y0 = 0; y0 < rise - 30; y0 += 260) {
      const y1 = Math.min(rise, y0 + 260);
      const half = (g.base / 2) * (1 - y1 / rise);
      if (half < 50) continue;
      const midZ = g.baseStart + g.base / 2;
      let spans: Array<[number, number]> = [[midZ - half, midZ + half]];
      for (const hole of holes) {
        if (y1 <= hole.y0 || y0 >= hole.y1) continue;
        spans = spans.flatMap(([a, c]) => cutSpan(a, c, hole.z0, hole.z1));
      }
      const cy = lv.yWallTop + (y0 + y1) / 2;
      const sy = y1 - y0;
      for (const [a, c] of spans) {
        if (c - a < 40) continue;
        membranes.push({ cx: memX, cy, cz: (a + c) / 2, sx: 12, sy, sz: c - a });
        bands.push({ cx: cladX, cy, cz: (a + c) / 2, sx: CLADDING_T_MM, sy, sz: c - a });
      }
    }
    b.add({
      name: "Tuuletõke",
      section: "kile",
      color: C.windMem,
      layer: "kiled",
      pile: w.kilePile,
      kind: "membrane",
      areaM2: area,
      volumeM3: 0,
      note: "Viil",
      boxes: membranes,
    });
    b.add({
      name: "Välisvoodrilaud",
      section: "21 mm",
      color: C.cladding,
      layer: "kiled",
      pile: w.kilePile,
      kind: "sheet",
      areaM2: area,
      volumeM3: 0,
      note: "Viil",
      boxes: bands,
    });
  }

  function openingMesh(o: OpeningIn) {
    const y0 = yFloor + o.sill;
    const y1 = y0 + o.height;
    const a0 = o.at;
    const a1 = o.at + o.width;
    const ft = 56;
    const fd = 70;
    const fc = w.outer - w.inward * 8;
    const boxes: import("./builder").BoxMm[] = [];
    const push = (alongC: number, y: number, sa: number, sh: number, color: string, glass = false, depth = fd, face = fc) => {
      if (sa < 8 || sh < 8) return;
      if (w.along === "x") boxes.push({ cx: alongC, cy: y, cz: face, sx: sa, sy: sh, sz: depth, color, glass });
      else boxes.push({ cx: face, cy: y, cz: alongC, sx: depth, sy: sh, sz: sa, color, glass });
    };
    const frameColor = o.door ? C.doorFrame : C.frame;
    const glassH0 = o.door ? y0 + (y1 - y0) * 0.45 : y0 + ft;
    const glassH1 = y1 - ft;
    push(a0 + ft / 2, (y0 + y1) / 2, ft, y1 - y0, frameColor);
    push(a1 - ft / 2, (y0 + y1) / 2, ft, y1 - y0, frameColor);
    push((a0 + a1) / 2, y1 - ft / 2, Math.max(20, a1 - a0 - ft), ft, frameColor);
    if (!o.door) push((a0 + a1) / 2, y0 + ft / 2, Math.max(20, a1 - a0 - ft), ft, frameColor);

    if (o.door) {
      const leafFace = w.outer + w.inward * (w.studD * 0.55);
      push((a0 + a1) / 2, y0 + (y1 - y0) * 0.42, Math.max(20, a1 - a0 - ft - 16), (y1 - y0) * 0.84, C.door, false, 40, leafFace);
      push((a0 + a1) / 2, (glassH0 + glassH1) / 2, Math.max(20, (a1 - a0) * 0.55), Math.max(20, glassH1 - glassH0), C.glass, true, 10, fc - w.inward * 6);
    } else {
      const gw = Math.max(20, a1 - a0 - ft * 2);
      const gh = Math.max(20, glassH1 - glassH0);
      push((a0 + a1) / 2, (glassH0 + glassH1) / 2, gw, gh, C.glass, true, 10, fc - w.inward * 4);
      const panes = o.panes ?? 1;
      if (panes > 1) {
        const pane = gw / panes;
        for (let i = 1; i < panes; i++) {
          push(a0 + ft + pane * i, (glassH0 + glassH1) / 2, 28, gh, frameColor, false, 28, fc - w.inward * 2);
        }
      }
    }

    b.add({
      name: "Uksed, Aknad",
      section: o.label,
      color: o.door ? C.door : C.frame,
      layer: o.door ? "seinad" : (o.unitLayer ?? "aknad"),
      pile: "seinad",
      kind: "opening",
      volumeM3: 0,
      note: o.note ?? (o.panes && o.panes > 1 ? `${o.panes} ruutu` : o.door ? "Uks" : "Aken"),
      ref: o.ref,
      boxes,
    });
  }
}
