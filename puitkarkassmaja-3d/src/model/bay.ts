import type { ModelBuilder } from "./builder";
import type { BoxMm } from "./builder";
import { C } from "./constants";
import { gridCenters } from "./geom";
import type { Levels } from "./levels";
import { addPiece } from "./pieces";
import type { BaySpec } from "./shared";

/** Projecting three-pane bay on the front wall. Glass lives here; the main wall opening is bare. */
export function buildBay(b: ModelBuilder, bay: BaySpec, lv: Levels) {
  const x0 = bay.x;
  const x1 = bay.x + bay.w;
  const z0 = -bay.d;
  const yF = lv.yFl1;
  const ySill = yF + bay.sill;
  const yHead = ySill + bay.height;
  const studT = 50;
  const studD = 150;

  const { centers } = gridCenters(x0 + 70, x1 - 70, 600);
  for (const x of centers) {
    const zA = z0 + 40;
    const zB = 200;
    addPiece(b, {
      name: "Põrandatalad 63x200",
      section: "63x200",
      color: C.joistF,
      layer: "porand",
      pile: "porand",
      note: "Erkripõrand",
      cx: x,
      cy: (lv.yJoist0 + lv.yJoist1) / 2,
      cz: (zA + zB) / 2,
      sx: 63,
      sy: lv.yJoist1 - lv.yJoist0,
      sz: zB - zA,
    });
  }
  addPiece(b, {
    name: "Põrandatalad 63x200",
    section: "63x200",
    color: C.joistF,
    layer: "porand",
    pile: "porand",
    note: "Erkripõranda otsatala",
    cx: (x0 + x1) / 2,
    cy: (lv.yJoist0 + lv.yJoist1) / 2,
    cz: z0 + 36,
    sx: x1 - x0,
    sy: lv.yJoist1 - lv.yJoist0,
    sz: 63,
  });

  let z = z0;
  while (z < -8) {
    const w = Math.min(95, -8 - z);
    if (w >= 24) {
      addPiece(b, {
        name: "Põrandalaud 28x95",
        section: w >= 90 ? "28x95" : `28x${Math.round(w)}`,
        color: C.board,
        layer: "porand",
        pile: "porand",
        cx: (x0 + x1) / 2,
        cy: (lv.yFl0 + lv.yFl1) / 2,
        cz: z + w / 2,
        sx: x1 - x0,
        sy: 28,
        sz: w,
      });
    }
    z += Math.max(w, 1);
  }

  const plate = (xA: number, xB: number, zc: number, y0: number, y1: number, along: "x" | "z", depthAxis: number) => {
    const len = Math.abs(xB - xA);
    const mid = (xA + xB) / 2;
    const y = (y0 + y1) / 2;
    if (along === "x") {
      addPiece(b, timber(mid, y, zc, len, y1 - y0, depthAxis));
    } else {
      addPiece(b, timber(zc, y, mid, depthAxis, y1 - y0, len));
    }
  };
  const timber = (cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) => ({
    name: "Pruss 50x150",
    section: "50x150",
    color: C.stud,
    layer: "seinad" as const,
    pile: "seinad" as const,
    cx,
    cy,
    cz,
    sx,
    sy,
    sz,
  });

  // Front knee wall, outer face at z0, thickness toward the house.
  plate(x0, x1, z0 + studD / 2, yF, yF + studT, "x", studD);
  plate(x0, x1, z0 + studD / 2, ySill - studT, ySill, "x", studD);
  const frontStuds = gridCenters(x0 + studT, x1 - studT, 600).centers;
  for (const x of frontStuds) {
    if (x < x0 + studT * 2 || x > x1 - studT * 2) continue;
    addPiece(b, timber(x, (yF + studT + ySill - studT) / 2, z0 + studD / 2, studT, ySill - yF - 2 * studT, studD));
  }
  // Corner posts up to the bay roof plate.
  for (const x of [x0 + studT / 2, x1 - studT / 2]) {
    addPiece(b, timber(x, (yF + studT + yHead + 160) / 2, z0 + studD / 2, studT, yHead + 160 - (yF + studT), studD));
  }
  // Header, 3 plies.
  for (let i = 0; i < 3; i++) {
    addPiece(
      b,
      timber((x0 + x1) / 2, yHead + 75, z0 + studT / 2 + i * studT, x1 - x0 - studT, 150, studT),
    );
  }

  // Side returns.
  for (const side of [-1, 1] as const) {
    const outer = side < 0 ? x0 : x1;
    const inward = side < 0 ? 1 : -1;
    const dc = outer + inward * (studD / 2);
    const zA = z0 + studD;
    const zB = -4;
    plate(zA, zB, dc, yF, yF + studT, "z", studD);
    plate(zA, zB, dc, ySill - studT, ySill, "z", studD);
    const zs = gridCenters(zA + 30, zB - 30, 500).centers;
    for (const zz of zs) {
      addPiece(b, timber(dc, (yF + studT + ySill - studT) / 2, zz, studD, Math.max(40, ySill - yF - 2 * studT), studT));
    }
    addPiece(b, timber(dc, (yF + studT + yHead + 120) / 2, zA + 20, studD, yHead + 120 - yF - studT, studT));
  }

  const kneeH = Math.max(40, ySill - yF - 2 * studT);
  if (kneeH > 40) {
    b.add({
      name: "Soojustusmaterjalid",
      section: "150 mm",
      color: C.insul,
      layer: "kiled",
      pile: "seinad-kile",
      kind: "insulation",
      areaM2: ((x1 - x0) * kneeH) / 1e6,
      boxes: [{ cx: (x0 + x1) / 2, cy: yF + studT + kneeH / 2, cz: z0 + studD / 2, sx: x1 - x0 - 80, sy: kneeH, sz: studD - 10 }],
    });
    b.add({
      name: "Välisvoodrilaud",
      section: "21 mm",
      color: C.cladding,
      layer: "kiled",
      pile: "seinad-kile",
      kind: "sheet",
      areaM2: ((x1 - x0) * (ySill - yF)) / 1e6,
      volumeM3: 0,
      boxes: [{ cx: (x0 + x1) / 2, cy: (yF + ySill) / 2, cz: z0 - 34, sx: x1 - x0, sy: ySill - yF, sz: 21 }],
    });
    b.add({
      name: "Tuuletõkkeplaat",
      section: "25 mm",
      color: C.windBoard,
      layer: "kiled",
      pile: "seinad-kile",
      kind: "sheet",
      areaM2: ((x1 - x0) * (ySill - yF)) / 1e6,
      volumeM3: 0,
      boxes: [{ cx: (x0 + x1) / 2, cy: (yF + ySill) / 2, cz: z0 - 12, sx: x1 - x0, sy: ySill - yF, sz: 25 }],
    });
  }

  windowUnit(b, {
    x0: x0 + 70,
    x1: x1 - 70,
    y0: ySill,
    y1: yHead,
    z: z0 - 48,
    depth: 70,
    panes: 3,
    label: `${Math.round(bay.w)}×${Math.round(bay.height)}`,
    note: "Elutuba, erker, 3 ruutu",
    along: "x",
    ref: "w-erker",
  });

  const sideH = bay.height;
  for (const side of [-1, 1] as const) {
    const outer = side < 0 ? x0 : x1;
    const face = outer + (side < 0 ? -48 : 48);
    windowUnit(b, {
      x0: z0 + 80,
      x1: -70,
      y0: ySill,
      y1: ySill + sideH,
      z: face,
      depth: 64,
      panes: 1,
      label: `${Math.round(bay.d - 80)}×${Math.round(sideH)}`,
      note: "Elutuba, erkrikülg",
      along: "z",
    });
  }

  // Shed roof, falling toward the front.
  const yHigh = yHead + 220;
  const yLow = yHead + 80;
  const zA = z0 - 90;
  const zB = 30;
  const dy = yHigh - yLow;
  const dz = zB - zA;
  const len = Math.hypot(dy, dz);
  const alongY = dy / len;
  const alongZ = dz / len;
  const rotX = Math.atan2(-alongY, alongZ);
  const { centers: rx } = gridCenters(x0 + 40, x1 - 40, 520);
  for (const x of rx) {
    addPiece(b, {
      name: "Katusesarikad 50x150",
      section: "50x150",
      color: C.rafter,
      layer: "katus",
      pile: "katus",
      note: "Erkrikatus",
      cx: x,
      cy: (yLow + yHigh) / 2,
      cz: (zA + zB) / 2,
      sx: 50,
      sy: 150,
      sz: len,
      rot: [rotX, 0, 0],
    });
  }
  const coverW = x1 - x0 + 80;
  const area = (coverW * len) / 1e6;
  const cover = (name: string, section: string, color: string, kind: "membrane" | "roofing", thick: number, lift: number) => {
    b.add({
      name,
      section,
      color,
      layer: "kiled",
      pile: "katus-kile",
      kind,
      areaM2: area,
      volumeM3: 0,
      note: "Erkrikatus",
      boxes: [
        {
          cx: (x0 + x1) / 2,
          cy: (yLow + yHigh) / 2 + lift,
          cz: (zA + zB) / 2,
          sx: coverW,
          sy: thick,
          sz: len,
          rot: [rotX, 0, 0],
        },
      ],
    });
  };
  cover("Aluskate", "kile", C.underlay, "membrane", 8, 90);
  cover("Katusekate", "kivi", C.tile, "roofing", 18, 120);
}

function windowUnit(
  b: ModelBuilder,
  o: {
    x0: number;
    x1: number;
    y0: number;
    y1: number;
    z: number;
    depth: number;
    panes: number;
    label: string;
    note: string;
    along: "x" | "z";
    ref?: string;
  },
) {
  const ft = 52;
  const boxes: BoxMm[] = [];
  const push = (alongC: number, y: number, sa: number, sh: number, color: string, glass = false, depth = o.depth) => {
    if (sa < 12 || sh < 12) return;
    if (o.along === "x") boxes.push({ cx: alongC, cy: y, cz: o.z, sx: sa, sy: sh, sz: depth, color, glass });
    else boxes.push({ cx: o.z, cy: y, cz: alongC, sx: depth, sy: sh, sz: sa, color, glass });
  };
  const a0 = Math.min(o.x0, o.x1);
  const a1 = Math.max(o.x0, o.x1);
  const mid = (a0 + a1) / 2;
  const yc = (o.y0 + o.y1) / 2;
  push(a0 + ft / 2, yc, ft, o.y1 - o.y0, C.frame);
  push(a1 - ft / 2, yc, ft, o.y1 - o.y0, C.frame);
  push(mid, o.y1 - ft / 2, a1 - a0, ft, C.frame);
  push(mid, o.y0 + ft / 2, a1 - a0, ft, C.frame);
  const gw = a1 - a0 - ft * 2;
  const gh = o.y1 - o.y0 - ft * 2;
  push(mid, yc, gw, gh, C.glass, true, 12);
  if (o.panes > 1 && gw > 40) {
    const pane = gw / o.panes;
    for (let i = 1; i < o.panes; i++) push(a0 + ft + pane * i, yc, 26, gh, C.frame, false, 30);
  }
  b.add({
    name: "Uksed, Aknad",
    section: o.label,
    color: C.frame,
    layer: "aknad",
    pile: "seinad",
    kind: "opening",
    volumeM3: 0,
    note: o.note,
    ref: o.ref,
    boxes,
  });
}
