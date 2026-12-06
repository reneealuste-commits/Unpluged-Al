import * as THREE from "three";
import type { ModelBuilder } from "./builder";
import { BATTEN_CC_MM, C, RAFTER_D_MM } from "./constants";
import { cutSpan, gridCenters } from "./geom";
import { addPiece, addRun } from "./pieces";
import type { Chase } from "./shared";
import type { RoofCover } from "./types";

export const ROOF_CHOICES: Array<{ id: RoofCover; label: string; hint: string }> = [
  { id: "kivi", label: "Kivi", hint: "Betoonkivi roovil. Tavaline kate." },
  { id: "plekk", label: "Plekk", hint: "Profiilplekk roovil. Õhuke kate." },
  { id: "bituumen", label: "Bituumen", hint: "Sindel plaadil. Vajab täisalust." },
];

const COVERS: Record<RoofCover, { name: string; section: string; color: string; thick: number; note: string }> = {
  kivi: { name: "Katusekate", section: "kivi", color: C.tile, thick: 22, note: "Betoonkivi ühtlase kihina, mitte üksikute kividena." },
  plekk: { name: "Katuseplekk", section: "plekk", color: "#8e98a1", thick: 6, note: "Profiilplekk. Odav ja kerge kate roovil." },
  bituumen: { name: "Bituumensindel", section: "sindel", color: "#3e3b37", thick: 8, note: "Sindel täisalusel. Odav kate, vajab plaati roovi asemel." },
};

/** A common framed module, millimetres. */
const PANEL_W = 1134;
const PANEL_L = 1722;

export interface Slope {
  eaveY: number;
  eaveZ: number;
  alongY: number;
  alongZ: number;
  nY: number;
  nZ: number;
  length: number;
  rotX: number;
}

export function makeSlope(
  side: "front" | "back",
  W: number,
  wallTop: number,
  pitchRad: number,
  eave: number,
  ridgeGap: number,
): Slope {
  const zEave = side === "front" ? -eave : W + eave;
  const zRidge = side === "front" ? W / 2 - ridgeGap : W / 2 + ridgeGap;
  const yEave = wallTop - Math.tan(pitchRad) * eave;
  const yRidge = wallTop + Math.tan(pitchRad) * (W / 2 - ridgeGap);
  const dy = yRidge - yEave;
  const dz = zRidge - zEave;
  const length = Math.hypot(dy, dz);
  const alongY = dy / length;
  const alongZ = dz / length;
  let nY = alongZ;
  let nZ = -alongY;
  if (nY < 0) {
    nY = -nY;
    nZ = -nZ;
  }
  return {
    eaveY: yEave,
    eaveZ: zEave,
    alongY,
    alongZ,
    nY,
    nZ,
    length,
    rotX: Math.atan2(-alongY, alongZ),
  };
}

function point(sl: Slope, t: number, dist: number, x: number) {
  return {
    x,
    y: sl.eaveY + sl.alongY * t + sl.nY * dist,
    z: sl.eaveZ + sl.alongZ * t + sl.nZ * dist,
  };
}

export interface RoofResult {
  rafterLengthMm: number;
  ridgeY: number;
  rafterStep: number;
  solarCount: number;
}

export function rafterXs(L: number, verge: number, rafterCC: number, chase: Chase): { xs: number[]; step: number } {
  const { centers, step } = gridCenters(-verge + 25, L + verge - 25, rafterCC);
  return {
    xs: centers.filter((x) => Math.abs(x - chase.cx) > chase.sx / 2 + 40),
    step,
  };
}

export function buildRoof(
  b: ModelBuilder,
  L: number,
  W: number,
  wallTop: number,
  pitchRad: number,
  rafterCC: number,
  chase: Chase,
  yBottom: number,
  eave: number,
  verge: number,
  cover: RoofCover,
  solar: boolean,
): RoofResult {
  const ridgeGap = 25;
  const front = makeSlope("front", W, wallTop, pitchRad, eave, ridgeGap);
  const back = makeSlope("back", W, wallTop, pitchRad, eave, ridgeGap);
  const ridgeY = wallTop + Math.tan(pitchRad) * (W / 2);
  const rafters = rafterXs(L, verge, rafterCC, chase);
  const step = rafters.step;

  for (const sl of [front, back]) {
    for (const x of rafters.xs) {
      const p = point(sl, sl.length / 2, RAFTER_D_MM / 2, x);
      addPiece(b, {
        name: "Katusesarikad 45x145",
        section: "50x150",
        color: C.rafter,
        layer: "katus",
        pile: "katus",
        cx: p.x,
        cy: p.y,
        cz: p.z,
        sx: 45,
        sy: RAFTER_D_MM,
        sz: sl.length,
        rot: [sl.rotX, 0, 0],
      });
      const c = point(sl, sl.length / 2, RAFTER_D_MM + 30, x);
      addPiece(b, {
        name: "Latt 25x50",
        section: "25x50",
        color: C.batten,
        layer: "katus",
        pile: "katus",
        note: "Tuulutuslatt katusel",
        cx: c.x,
        cy: c.y,
        cz: c.z,
        sx: 50,
        sy: 25,
        sz: sl.length - 40,
        rot: [sl.rotX, 0, 0],
      });
    }
    addCover(b, sl, L, verge, "Tuuletõke", "kile", C.windMem, "membrane", 8, RAFTER_D_MM + 4, "katus-kile");
    addCover(b, sl, L, verge, "Aluskate", "kile", C.underlay, "membrane", 8, RAFTER_D_MM + 12, "katus-kile");
    const spec = COVERS[cover];
    if (cover === "bituumen") {
      addCover(b, sl, L, verge, "Katuse alusplaat", "OSB 22", C.osb, "sheet", 22, RAFTER_D_MM + 70, "katus-kile", 0, "Täisalus sindli all. Roovi selle katte juures ei ole.");
    } else {
      addBattens(b, sl, L, verge, chase);
    }
    addCover(b, sl, L, verge, spec.name, spec.section, spec.color, "roofing", spec.thick, RAFTER_D_MM + 112, "katus-kile", (chase.sx * chase.sz) / 2e6, spec.note);
    addWindBraces(b, sl, L, chase);
  }
  const panels = solarSpots(front, L, verge, chase);
  if (solar) addPanels(b, front, panels);

  const xRuns = cutSpan(-verge, L + verge, chase.x0 - 10, chase.x1 + 10);
  for (const [s, e] of xRuns) {
    addRun(b, {
      name: "Harjapruss 45x195",
      section: "50x200",
      color: C.ridge,
      layer: "katus",
      pile: "katus",
      note: "Eeldatud harjalaud",
      axis: "x",
      from: s,
      to: e,
      cx: 0,
      cy: ridgeY + 10,
      cz: W / 2,
      sx: 1,
      sy: 195,
      sz: 45,
    });
  }

  addPiece(b, {
    name: "Korsten",
    section: "480×380",
    color: C.chimney,
    layer: "katus",
    pile: "katus",
    kind: "masonry",
    note: "Telliskorsten harjal",
    cx: chase.cx,
    cy: (yBottom + ridgeY + 820) / 2,
    cz: chase.cz,
    sx: chase.sx,
    sy: ridgeY + 820 - yBottom,
    sz: chase.sz,
  });

  return { rafterLengthMm: Math.round(front.length), ridgeY, rafterStep: step, solarCount: panels.length };
}

function addCover(
  b: ModelBuilder,
  sl: Slope,
  L: number,
  verge: number,
  name: string,
  section: string,
  color: string,
  kind: "membrane" | "roofing" | "sheet",
  thick: number,
  dist: number,
  pile: "katus-kile",
  deductM2 = 0,
  note?: string,
) {
  const width = L + verge * 2;
  const p = point(sl, sl.length / 2, dist, L / 2);
  const area = Math.max(0, (width * sl.length) / 1e6 - deductM2);
  b.add({
    name,
    section,
    color,
    layer: "kiled",
    pile,
    kind,
    note,
    areaM2: area,
    volumeM3: 0,
    boxes: [
      {
        cx: p.x,
        cy: p.y,
        cz: p.z,
        sx: width,
        sy: thick,
        sz: sl.length,
        rot: [sl.rotX, 0, 0],
      },
    ],
  });
}

function addWindBraces(b: ModelBuilder, sl: Slope, L: number, chase: Chase) {
  const pairs: Array<[number, number]> = [
    [420, Math.min(L * 0.34, chase.x0 - 360)],
    [Math.max(L * 0.66, chase.x1 + 360), L - 420],
  ];
  for (const [x0, x1] of pairs) {
    if (x1 - x0 < 700) continue;
    const t0 = Math.min(700, sl.length * 0.18);
    const t1 = Math.min(sl.length - 500, sl.length * 0.62);
    brace(b, sl, x0, t0, x1, t1);
    brace(b, sl, x1, t0, x0, t1);
  }
}

function brace(b: ModelBuilder, sl: Slope, x0: number, t0: number, x1: number, t1: number) {
  const a = point(sl, t0, -30, x0);
  const c = point(sl, t1, -30, x1);
  const dx = c.x - a.x;
  const dy = c.y - a.y;
  const dz = c.z - a.z;
  const len = Math.hypot(dx, dy, dz);
  if (len < 500) return;
  const rot = new THREE.Euler().setFromQuaternion(
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(dx, dy, dz).normalize()),
  );
  addPiece(b, {
    name: "Tuulepuu 22x100",
    section: "22x100",
    color: C.board,
    layer: "katus",
    pile: "katus",
    note: "Katuse tuuleside sarikate all",
    cx: (a.x + c.x) / 2,
    cy: (a.y + c.y) / 2,
    cz: (a.z + c.z) / 2,
    sx: 22,
    sy: 100,
    sz: len,
    rot: [rot.x, rot.y, rot.z],
  });
}

function solarSpots(sl: Slope, L: number, verge: number, chase: Chase) {
  const portrait = packPanels(sl, L, verge, chase, PANEL_L, PANEL_W);
  const landscape = packPanels(sl, L, verge, chase, PANEL_W, PANEL_L);
  return portrait.length >= landscape.length ? portrait : landscape;
}

function packPanels(sl: Slope, L: number, verge: number, chase: Chase, along: number, across: number) {
  const gap = 40;
  const t0 = 400;
  const t1 = sl.length - 500;
  const x0 = -verge + 200;
  const x1 = L + verge - 200;
  const rows = Math.floor((t1 - t0) / (along + gap));
  const cols = Math.floor((x1 - x0) / (across + gap));
  const spots: Array<{ x: number; y: number; z: number; sx: number; sz: number }> = [];
  if (rows < 1 || cols < 1) return spots;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const t = t0 + row * (along + gap) + along / 2;
      const x = x0 + col * (across + gap) + across / 2;
      const p = point(sl, t, RAFTER_D_MM + 155, x);
      const hitsChimney = p.x > chase.x0 - across / 2 && p.x < chase.x1 + across / 2 && p.z > chase.z0 - 300 && p.z < chase.z1 + 300;
      if (hitsChimney) continue;
      spots.push({ x: p.x, y: p.y, z: p.z, sx: across, sz: along });
    }
  }
  return spots;
}

function addPanels(b: ModelBuilder, sl: Slope, spots: Array<{ x: number; y: number; z: number; sx: number; sz: number }>) {
  for (const spot of spots) {
    addPiece(b, {
      name: "Päikesepaneel",
      section: "1134x1722",
      color: "#1d3c66",
      layer: "katus",
      pile: "katus-kile",
      kind: "sheet",
      note: "Tavaline moodul 1134×1722 mm esikülje kaldpinnal. See kalle on lõuna poole, kui esikülg vaatab lõunasse.",
      cx: spot.x,
      cy: spot.y,
      cz: spot.z,
      sx: spot.sx,
      sy: 35,
      sz: spot.sz,
      rot: [sl.rotX, 0, 0],
    });
  }
}

function addBattens(b: ModelBuilder, sl: Slope, L: number, verge: number, chase: Chase) {
  // Fixed gauge from the eave, so dragging the pitch does not slide every batten.
  const margin = 140;
  for (let t = margin; t < sl.length - 80; t += BATTEN_CC_MM) {
    const p = point(sl, t, RAFTER_D_MM + 68, 0);
    const hits = p.z > chase.z0 - 30 && p.z < chase.z1 + 30;
    const spans = hits ? cutSpan(-verge, L + verge, chase.x0 - 20, chase.x1 + 20) : [[-verge, L + verge] as [number, number]];
    for (const [s, e] of spans) {
      addRun(b, {
        name: "Roovlatt 50x50",
        section: "50x50",
        color: C.batten,
        layer: "katus",
        pile: "katus",
        axis: "x",
        from: s,
        to: e,
        cx: 0,
        cy: p.y,
        cz: p.z,
        sx: 1,
        sy: 50,
        sz: 50,
        rot: [sl.rotX, 0, 0],
      });
    }
  }
}
