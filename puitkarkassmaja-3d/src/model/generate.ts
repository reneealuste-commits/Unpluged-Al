import type { ModelBuilder } from "./builder";
import { createModel } from "./builder";
import { planAttic, buildAttic } from "./attic";
import { buildBay } from "./bay";
import {
  ALUSTALA_H_MM,
  ALUSTALA_W_MM,
  C,
  CEIL_JOIST_H_MM,
  clampParams,
  FLOOR_JOIST_H_MM,
  FLOOR_JOIST_T_MM,
  FOUNDATION_D_MM,
  FOUNDATION_OUT_MM,
  FOUNDATION_W_MM,
  INT_D_MM,
  STUD_D_MM,
  STUD_T_MM,
} from "./constants";
import { groundFinishMm, addFloorFinish } from "./floorFinish";
import { cutSpan, gridCenters, overlaps, subtractRects } from "./geom";
import { makeLevels } from "./levels";
import { addPiece, addRun } from "./pieces";
import { buildRoof } from "./roof";
import type { BaySpec, Chase, Hole } from "./shared";
import { buildTerrace } from "./terrace";
import type { HouseModel, Params } from "./types";
import { buildWall, type OpeningIn as WallOpening } from "./walls";

export function generateHouse(raw: Params): HouseModel {
  const p = clampParams(raw);
  const L = p.length;
  const W = p.width;
  const lv = makeLevels(p.wallHeight, groundFinishMm(p.floor));
  const pitchRad = (p.pitch * Math.PI) / 180;
  const mid = W / 2;
  const chase = chimneyChase(L, W, p.rafterCC, p.vergeOverhang);
  const bay = layoutBay(L, W, p.wallHeight);
  const attic = planAttic(L, W, pitchRad, lv.yWallTop, p.floor, chase);
  const doorH = Math.min(2100, p.wallHeight - 180);
  const winH = Math.min(1100, p.wallHeight - 800);
  const shift = { x: -L / 2, y: -lv.yFound0, z: -W / 2 };
  const b = createModel(shift);
  const warnings: string[] = [];

  addFoundations(b, L, W, mid, chase);
  const joistStep = addFloor(b, p, L, W, mid, chase, lv);
  const studStep = addWalls(b, p, L, W, mid, chase, bay, doorH, winH, lv, pitchRad);
  addCeiling(b, p.joistCC, L, W, mid, lv, [attic.stair, { x0: chase.x0, x1: chase.x1, z0: chase.z0, z1: chase.z1 }]);
  buildAttic(b, L, W, pitchRad, attic, p.floor, chase, p.joistCC, p.vergeOverhang, p.rafterCC, lv.yFl1);
  const roof = buildRoof(b, L, W, lv.yWallTop, pitchRad, p.rafterCC, chase, lv.yFound0, p.eaveOverhang, p.vergeOverhang);
  buildBay(b, bay, lv);
  buildTerrace(b, L, W, lv);

  const members = b.members;
  const joistLengths = members
    .filter((m) => m.name === "Põrandatalad 63x200" && (m.lengthMm ?? 0) > 1500)
    .map((m) => m.lengthMm ?? 0)
    .sort((a, c) => a - c);
  const floorSpan = joistLengths.length ? joistLengths[Math.floor(joistLengths.length / 2)] : Math.round(mid - 180);
  if (floorSpan > 4200) {
    warnings.push(
      `Põrandatala sille on ${floorSpan} mm. 63×200 talale on see pikk; päris majas kontrolli kandevõimet või tihenda sammu.`,
    );
  }
  if (roof.rafterLengthMm > 5400) {
    warnings.push(
      `Sarika pikkus on ${roof.rafterLengthMm} mm, üle 5400 mm laomõõdu. Mudelis on see üks tükk; ehitusel jätkatakse.`,
    );
  }

  const timberVolumeM3 = members.filter((m) => m.kind === "timber").reduce((s, m) => s + m.volumeM3, 0);
  const reach = Math.max(L, W) / 1000;
  const floorToCeiling = Math.round(lv.yCeil0 - lv.yFl1);

  return {
    members,
    params: p,
    camera: [-reach * 1.48, reach * 0.92, -reach * 1.62],
    target: [0, 2.05, 0],
    warnings,
    stats: {
      ridgeHeightMm: Math.round(roof.ridgeY - lv.yFound0),
      floorToCeilingMm: floorToCeiling,
      rafterLengthMm: roof.rafterLengthMm,
      floorSpanMm: floorSpan,
      studSpacingMm: Math.round(studStep),
      joistSpacingMm: Math.round(joistStep),
      rafterSpacingMm: Math.round(roof.rafterStep),
      kneeHeightMm: Math.round(attic.kneeH),
      collarHeightMm: Math.round(attic.collarH),
      memberCount: members.length,
      timberVolumeM3,
    },
  };
}

function chimneyChase(L: number, W: number, rafterCC: number, verge: number): Chase {
  const { centers } = gridCenters(-verge + 25, L + verge - 25, rafterCC);
  const desired = L * 0.64;
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < centers.length - 1; i++) {
    const mid = (centers[i] + centers[i + 1]) / 2;
    const d = Math.abs(mid - desired);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  const cx = centers.length > 1 ? (centers[best] + centers[best + 1]) / 2 : desired;
  const sx = 480;
  const sz = 380;
  return { cx, cz: W / 2, sx, sz, x0: cx - sx / 2, x1: cx + sx / 2, z0: W / 2 - sz / 2, z1: W / 2 + sz / 2 };
}

function layoutBay(L: number, W: number, wallH: number): BaySpec {
  void W;
  const inner0 = 152;
  const inner1 = L - 152;
  const avail = inner1 - inner0;
  let bayW = Math.min(2100, Math.max(1400, avail * 0.26));
  let winReserve = Math.min(1000, Math.max(700, avail * 0.12));
  let bayAt = inner1 - Math.max(260, avail * 0.07) - bayW;
  const winAt = inner0 + Math.max(260, avail * 0.08);
  if (winAt + winReserve + 320 > bayAt) {
    const space = avail - 700;
    winReserve = Math.max(640, Math.min(winReserve, space * 0.24));
    bayW = Math.max(1200, Math.min(bayW, space * 0.42));
    bayAt = winAt + winReserve + 320;
    if (bayAt + bayW > inner1 - 140) bayW = Math.max(1000, inner1 - 140 - bayAt);
  }
  void winReserve;
  return {
    x: bayAt,
    w: bayW,
    d: 680,
    sill: 720,
    height: Math.min(1350, wallH - 920),
  };
}

function addFoundations(b: ModelBuilder, L: number, W: number, mid: number, chase: Chase) {
  const y0 = -FOUNDATION_D_MM;
  const y1 = 0;
  const yc = (y0 + y1) / 2;
  const fw = FOUNDATION_W_MM;
  const out = FOUNDATION_OUT_MM;
  const sideInner = -out + fw;
  const concrete = (x0: number, x1: number, z0: number, z1: number) => {
    addPiece(b, {
      name: "Vundament",
      section: `${fw}×${FOUNDATION_D_MM}`,
      color: C.concrete,
      layer: "vundament",
      pile: "vundament",
      kind: "concrete",
      cx: (x0 + x1) / 2,
      cy: yc,
      cz: (z0 + z1) / 2,
      sx: x1 - x0,
      sy: y1 - y0,
      sz: z1 - z0,
    });
  };
  concrete(-out, sideInner, -out, W + out);
  concrete(L - sideInner, L + out, -out, W + out);
  concrete(sideInner, L - sideInner, -out, -out + fw);
  concrete(sideInner, L - sideInner, W + out - fw, W + out);
  for (const [x0, x1] of cutSpan(sideInner, L - sideInner, chase.x0 - 20, chase.x1 + 20)) {
    concrete(x0, x1, mid - fw / 2, mid + fw / 2);
  }

  const beam = (nameNote: string, x0: number, x1: number, z0: number, z1: number, axis: "x" | "z") => {
    addRun(b, {
      name: "Alustala 100x200",
      section: "100x200",
      color: C.alu,
      layer: "vundament",
      pile: "vundament",
      note: nameNote,
      axis,
      from: axis === "x" ? x0 : z0,
      to: axis === "x" ? x1 : z1,
      cx: (x0 + x1) / 2,
      cy: ALUSTALA_H_MM / 2,
      cz: (z0 + z1) / 2,
      sx: axis === "x" ? 1 : x1 - x0,
      sy: ALUSTALA_H_MM,
      sz: axis === "z" ? 1 : z1 - z0,
    });
  };
  beam("Vasakul", 0, ALUSTALA_W_MM, 0, W, "z");
  beam("Paremal", L - ALUSTALA_W_MM, L, 0, W, "z");
  beam("Ees", ALUSTALA_W_MM, L - ALUSTALA_W_MM, 0, ALUSTALA_W_MM, "x");
  beam("Taga", ALUSTALA_W_MM, L - ALUSTALA_W_MM, W - ALUSTALA_W_MM, W, "x");
  for (const [x0, x1] of cutSpan(ALUSTALA_W_MM, L - ALUSTALA_W_MM, chase.x0 - 10, chase.x1 + 10)) {
    beam("Keskel", x0, x1, mid - ALUSTALA_W_MM / 2, mid + ALUSTALA_W_MM / 2, "x");
  }
}

function addFloor(
  b: ModelBuilder,
  p: Params,
  L: number,
  W: number,
  mid: number,
  chase: Chase,
  lv: ReturnType<typeof makeLevels>,
) {
  const cc = p.joistCC;
  const { centers, step } = gridCenters(STUD_D_MM + 40, L - STUD_D_MM - 40, cc);
  const spans: Array<[number, number]> = [
    [90, mid - 2],
    [mid + 2, W - 90],
  ];
  for (const x of centers) {
    const hit = x > chase.x0 - 40 && x < chase.x1 + 40;
    for (const [z0, z1] of spans) {
      const parts = hit ? cutSpan(z0, z1, chase.z0 - 30, chase.z1 + 30) : [[z0, z1] as [number, number]];
      for (const [a, c] of parts) {
        if (c - a < 80) continue;
        addPiece(b, {
          name: "Põrandatalad 63x200",
          section: "63x200",
          color: C.joistF,
          layer: "porand",
          pile: "porand",
          cx: x,
          cy: (lv.yJoist0 + lv.yJoist1) / 2,
          cz: (a + c) / 2,
          sx: FLOOR_JOIST_T_MM,
          sy: FLOOR_JOIST_H_MM,
          sz: c - a,
        });
      }
    }
  }

  addFloorFinish(b, {
    type: p.floor,
    region: { x0: 0, x1: L, z0: 0, z1: W },
    holes: [{ x0: chase.x0, x1: chase.x1, z0: chase.z0, z1: chase.z1 }],
    yBase: lv.yJoist1,
    layer: "porand",
    pile: "porand",
    joistXs: centers,
    joistSpans: spans,
  });

  for (let i = 0; i < centers.length - 1; i++) {
    const x0 = centers[i] + FLOOR_JOIST_T_MM / 2;
    const x1 = centers[i + 1] - FLOOR_JOIST_T_MM / 2;
    if (x1 - x0 < 40) continue;
    for (const [z0, z1] of spans) {
      const hit = overlaps(x0, x1, chase.x0, chase.x1);
      const parts = hit ? cutSpan(z0, z1, chase.z0, chase.z1) : [[z0, z1] as [number, number]];
      for (const [a, c] of parts) {
        if (c - a < 40) continue;
        const area = ((x1 - x0) * (c - a)) / 1e6;
        b.add({
          name: "Soojustusmaterjalid",
          section: "200 mm",
          color: C.insul,
          layer: "kiled",
          pile: "porand-kile",
          kind: "insulation",
          areaM2: area,
          boxes: [
            {
              cx: (x0 + x1) / 2,
              cy: (lv.yJoist0 + lv.yJoist1) / 2,
              cz: (a + c) / 2,
              sx: x1 - x0,
              sy: FLOOR_JOIST_H_MM - 6,
              sz: c - a,
            },
          ],
        });
      }
    }
  }

  const underZ = gridCenters(360, W - 360, 600).centers;
  for (const zz of underZ) {
    if (zz > chase.z0 - 60 && zz < chase.z1 + 60) continue;
    addRun(b, {
      name: "Laud 25x100",
      section: "25x100",
      color: C.boardUnder,
      layer: "porand",
      pile: "porand",
      note: "Talade alune laudis",
      axis: "x",
      from: 280,
      to: L - 280,
      cx: 0,
      cy: lv.yJoist0 - 14,
      cz: zz,
      sx: 1,
      sy: 25,
      sz: 100,
    });
  }
  return step;
}

function addWalls(
  b: ModelBuilder,
  p: Params,
  L: number,
  W: number,
  mid: number,
  chase: Chase,
  bay: BaySpec,
  doorH: number,
  winH: number,
  lv: ReturnType<typeof makeLevels>,
  pitchRad: number,
) {
  const common = {
    cc: p.studCC,
    levels: lv,
    pitchRad,
    studT: STUD_T_MM,
  };
  const door: WallOpening = {
    at: 300,
    width: 900,
    sill: 0,
    height: doorH,
    label: `900×${doorH}`,
    door: true,
    note: "Välisuks",
  };
  const winAt = 152 + Math.max(280, (L - 300) * 0.1);
  const winW = Math.min(1000, Math.max(700, (L - 300) * 0.12));
  const window: WallOpening = {
    at: Math.min(winAt, bay.x - winW - 280),
    width: winW,
    sill: 900,
    height: winH,
    label: `${Math.round(winW)}×${winH}`,
    panes: 1,
    note: "Aken",
  };
  const bayHole: WallOpening = {
    at: bay.x,
    width: bay.w,
    sill: bay.sill,
    height: bay.height,
    label: `${Math.round(bay.w)}×${Math.round(bay.height)}`,
    panes: 3,
    bare: true,
    note: "Erkriava",
  };
  let interiorAt = Math.max(420, L * 0.28);
  if (interiorAt + 900 > chase.x0 - 500) interiorAt = Math.max(400, chase.x0 - 1600);
  const interiorDoor: WallOpening = {
    at: interiorAt,
    width: 900,
    sill: 0,
    height: doorH,
    label: `900×${doorH}`,
    door: true,
    note: "Siseuks",
  };
  const chimneyHole: WallOpening = {
    at: chase.x0 - 15,
    width: chase.sx + 30,
    sill: 0,
    height: p.wallHeight,
    label: "šaht",
    chase: true,
  };

  const left = buildWall(b, {
    ...common,
    along: "z",
    outer: 0,
    inward: 1,
    a: 0,
    b: W,
    name: "Pruss 50x150",
    section: "50x150",
    studD: STUD_D_MM,
    color: C.stud,
    layer: "seinad",
    pile: "seinad",
    kilePile: "seinad-kile",
    exterior: true,
    gable: { baseStart: 0, base: W },
    openings: [door],
  });
  buildWall(b, {
    ...common,
    along: "z",
    outer: L,
    inward: -1,
    a: 0,
    b: W,
    name: "Pruss 50x150",
    section: "50x150",
    studD: STUD_D_MM,
    color: C.stud,
    layer: "seinad",
    pile: "seinad",
    kilePile: "seinad-kile",
    exterior: true,
    gable: { baseStart: 0, base: W },
    openings: [],
  });
  buildWall(b, {
    ...common,
    along: "x",
    outer: 0,
    inward: 1,
    a: 152,
    b: L - 152,
    name: "Pruss 50x150",
    section: "50x150",
    studD: STUD_D_MM,
    color: C.stud,
    layer: "seinad",
    pile: "seinad",
    kilePile: "seinad-kile",
    exterior: true,
    openings: [window, bayHole].sort((a, c) => a.at - c.at),
  });
  buildWall(b, {
    ...common,
    along: "x",
    outer: W,
    inward: -1,
    a: 152,
    b: L - 152,
    name: "Pruss 50x150",
    section: "50x150",
    studD: STUD_D_MM,
    color: C.stud,
    layer: "seinad",
    pile: "seinad",
    kilePile: "seinad-kile",
    exterior: true,
    openings: [],
  });
  buildWall(b, {
    ...common,
    along: "x",
    outer: mid - INT_D_MM / 2,
    inward: 1,
    a: 152,
    b: L - 152,
    name: "Pruss 50x100",
    section: "50x100",
    studD: INT_D_MM,
    color: C.studIn,
    layer: "seinad",
    pile: "seinad",
    kilePile: "seinad-kile",
    exterior: false,
    openings: [interiorDoor, chimneyHole].sort((a, c) => a.at - c.at),
  });
  return left.studStep;
}

function addCeiling(
  b: ModelBuilder,
  cc: number,
  L: number,
  W: number,
  mid: number,
  lv: ReturnType<typeof makeLevels>,
  holes: Hole[],
) {
  const { centers } = gridCenters(STUD_D_MM + 30, L - STUD_D_MM - 30, cc);
  const spans: Array<[number, number]> = [
    [STUD_D_MM + 8, mid - INT_D_MM / 2 - 6],
    [mid + INT_D_MM / 2 + 6, W - STUD_D_MM - 8],
  ];
  const y0 = lv.yCeil0;
  const y1 = lv.yCeil1;
  const cutAt = (x: number, z0: number, z1: number) => {
    let parts: Array<[number, number]> = [[z0, z1]];
    for (const hole of holes) {
      if (x > hole.x0 - 36 && x < hole.x1 + 36) {
        parts = parts.flatMap(([a, c]) => cutSpan(a, c, hole.z0 - 20, hole.z1 + 20));
      }
    }
    return parts;
  };
  for (const x of centers) {
    for (const [z0, z1] of spans) {
      const parts = cutAt(x, z0, z1);
      for (const [a, c] of parts) {
        if (c - a < 80) continue;
        addPiece(b, {
          name: "Laetalad 50x200",
          section: "50x200",
          color: C.joistC,
          layer: "korrus",
          pile: "korrus",
          note: "Vahelagi",
          cx: x,
          cy: (y0 + y1) / 2,
          cz: (a + c) / 2,
          sx: 50,
          sy: CEIL_JOIST_H_MM,
          sz: c - a,
        });
      }
    }
  }
  for (let i = 0; i < centers.length - 1; i++) {
    const x0 = centers[i] + 25;
    const x1 = centers[i + 1] - 25;
    if (x1 - x0 < 30) continue;
    for (const [z0, z1] of spans) {
      let parts: Array<[number, number]> = [[z0, z1]];
      for (const hole of holes) {
        if (overlaps(x0, x1, hole.x0, hole.x1)) parts = parts.flatMap(([a, c]) => cutSpan(a, c, hole.z0, hole.z1));
      }
      for (const [a, c] of parts) {
        if (c - a < 40) continue;
        b.add({
          name: "Soojustusmaterjalid",
          section: "200 mm",
          color: C.insul,
          layer: "kiled",
          pile: "korrus-kile",
          kind: "insulation",
          areaM2: ((x1 - x0) * (c - a)) / 1e6,
          boxes: [
            {
              cx: (x0 + x1) / 2,
              cy: (y0 + y1) / 2,
              cz: (a + c) / 2,
              sx: x1 - x0,
              sy: CEIL_JOIST_H_MM - 8,
              sz: c - a,
            },
          ],
        });
      }
    }
  }

  for (const [z0, z1] of spans) {
    const rects = subtractRects(
      { x: STUD_D_MM, y: z0, w: L - STUD_D_MM * 2, h: z1 - z0 },
      holes.map((hole) => ({ x: hole.x0, y: hole.z0, w: hole.x1 - hole.x0, h: hole.z1 - hole.z0 })),
    );
    for (const rect of rects) {
      const area = (rect.w * rect.h) / 1e6;
      b.add({
        name: "Aurutõkkepaber",
        section: "kile",
        color: C.vapour,
        layer: "kiled",
        pile: "lagi-kile",
        kind: "membrane",
        areaM2: area,
        volumeM3: 0,
        note: "Lagi",
        boxes: [{ cx: rect.x + rect.w / 2, cy: y0 - 4, cz: rect.y + rect.h / 2, sx: rect.w, sy: 6, sz: rect.h }],
      });
      b.add({
        name: "Sisevoodrilaud",
        section: "15 mm",
        color: C.lining,
        layer: "kiled",
        pile: "lagi-kile",
        kind: "sheet",
        areaM2: area,
        volumeM3: 0,
        note: "Lagi",
        boxes: [{ cx: rect.x + rect.w / 2, cy: y0 - 16, cz: rect.y + rect.h / 2, sx: rect.w, sy: 15, sz: rect.h }],
      });
    }
  }
}
