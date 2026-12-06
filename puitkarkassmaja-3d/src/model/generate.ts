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
import { groundFinishMm, addFloorFinish, atticFinishMm } from "./floorFinish";
import { cutSpan, gridCenters, overlaps, subtractRects } from "./geom";
import { makeLevels } from "./levels";
import { addPiece, addRun } from "./pieces";
import { buildRoof } from "./roof";
import type { BaySpec, Chase, Hole } from "./shared";
import { designStair, buildStair } from "./stair";
import { buildTerrace } from "./terrace";
import type { HouseModel, Params, WindowInfo } from "./types";
import { buildWetRoom } from "./wetroom";
import { buildWall, type OpeningIn as WallOpening } from "./walls";

export function generateHouse(raw: Params): HouseModel {
  const p = clampParams(raw);
  const L = p.length;
  const W = p.width;
  const lv = makeLevels(p.wallHeight, groundFinishMm(p.floor));
  const pitchRad = (p.pitch * Math.PI) / 180;
  const mid = W / 2;
  const chase = chimneyChase(L, W, p.rafterCC, p.vergeOverhang);
  const yAttic = lv.yWallTop + atticFinishMm(p.floor);
  const stair = designStair(L, W, lv.yFl1, yAttic, lv.yWallTop, pitchRad);
  const hallEnd = Math.min(L - 3600, stair.well.x1 + 480);
  const bay = layoutBay(L, W, p.wallHeight, hallEnd + 300);
  const attic = planAttic(L, W, pitchRad, lv.yWallTop, p.floor, chase, hallEnd, stair.well);
  const doorH = Math.min(2100, p.wallHeight - 180);
  const winH = Math.min(1100, p.wallHeight - 800);
  const shift = { x: -L / 2, y: -lv.yFound0, z: -W / 2 };
  const b = createModel(shift);
  const warnings: string[] = [];

  addFoundations(b, L, W, mid, chase);
  const joistStep = addFloor(b, p, L, W, mid, chase, lv);
  const walls = addWalls(b, p, L, W, mid, chase, bay, doorH, winH, lv, pitchRad, hallEnd, yAttic);
  const studStep = walls.studStep;
  warnings.push(...walls.warnings);
  addCeiling(b, p.joistCC, L, W, mid, lv, [stair.well, { x0: chase.x0, x1: chase.x1, z0: chase.z0, z1: chase.z1 }]);
  buildAttic(b, L, W, pitchRad, attic, p.floor, chase, p.joistCC, p.vergeOverhang, p.rafterCC);
  buildStair(b, stair);
  buildWetRoom(b, {
    name: "Alumine vannituba",
    x0: walls.bath.x0 + 40,
    x1: walls.bath.x1 - 40,
    z0: mid + 90,
    z1: W - 180,
    yFloor: lv.yFl1,
    height: Math.min(2200, p.wallHeight - 200),
  });
  const upBath = attic.rooms.find((room) => room.note === "Vannituba");
  if (upBath) {
    let x0 = upBath.x0 + 40;
    let x1 = upBath.x1 - 40;
    if (x1 > chase.x0 && x0 < chase.x1) {
      if (chase.x0 - x0 >= x1 - chase.x1) x1 = chase.x0 - 40;
      else x0 = chase.x1 + 40;
    }
    buildWetRoom(b, {
      name: "Ülemine vannituba",
      x0,
      x1,
      z0: attic.kneeD + 80,
      z1: W - attic.kneeD - 80,
      yFloor: attic.yFloor,
      height: Math.min(2100, Math.max(900, attic.collarH - 150)),
    });
  }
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
  if (stair.warning) warnings.push(stair.warning);
  if (stair.well.x1 > hallEnd + 40) {
    warnings.push("Trepiava on esikust pikem, sest maja on trepi jaoks lühike. Tõus ja kõnd jäävad mugavusvahemikku.");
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
    stair: {
      riseMm: stair.riseMm,
      goingMm: stair.goingMm,
      twoRPlusG: stair.twoRPlusG,
      pitchDeg: stair.pitchDeg,
      headroomMm: stair.headroomMm,
      steps: stair.steps,
      layout: stair.layout,
      warning: stair.warning,
    },
    windows: walls.windows,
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

function windowInfo(room: string, floor: string, width: number, height: number, sillMm: number): WindowInfo {
  return {
    room,
    floor,
    unit: `${Math.round(width)}×${Math.round(height)}`,
    rough: `${Math.round(width + 80)}×${Math.round(height + 80)}`,
    sillMm: Math.round(sillMm),
  };
}

function layoutBay(L: number, W: number, wallH: number, minX = 0): BaySpec {
  void W;
  const inner0 = 152;
  const inner1 = L - 152;
  const avail = inner1 - inner0;
  let bayW = Math.min(2100, Math.max(1400, avail * 0.26));
  let winReserve = Math.min(1000, Math.max(700, avail * 0.12));
  let bayAt = Math.max(minX, inner1 - Math.max(260, avail * 0.07) - bayW);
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
  hallEnd: number,
  yAttic: number,
) {
  const common = {
    cc: p.studCC,
    levels: lv,
    pitchRad,
    studT: STUD_T_MM,
  };
  const windows: WindowInfo[] = [];
  const warnings: string[] = [];
  const bath1 = Math.min(chase.x0 - 160, hallEnd + 1680);
  const bath0 = Math.max(900, bath1 - 1400);
  const bath = { x0: bath0, x1: Math.max(bath0 + 800, bath1) };
  const windowOpening = (x0: number, x1: number, want: number, sill: number, height: number, room: string, floor: string): WallOpening | null => {
    const span = x1 - x0;
    const width = Math.min(want, span - 200);
    const head = Math.min(height, p.wallHeight - sill - 220);
    if (width < 420 || head < 360) return null;
    const at = x0 + (span - width) / 2;
    const info = windowInfo(room, floor, width, head, sill);
    windows.push(info);
    return {
      at,
      width,
      sill,
      height: head,
      label: info.unit,
      panes: width >= 1400 ? 2 : 1,
      unitLayer: "aknad",
      note: `${room}, ${floor}. korrus, ava ${info.rough}, piirdelaud ${info.sillMm}`,
    };
  };
  const hallWindow = windowOpening(280, Math.min(hallEnd, bay.x) - 160, 1000, 900, Math.min(1100, winH), "Esik", "1");
  const bedWindow = windowOpening(240, bath.x0 - 80, 1200, 800, 1200, "Magamistuba", "1");
  const bathWindow = windowOpening(bath.x0 + 80, bath.x1 - 80, 600, 1500, 500, "Vannituba", "1");
  const techWindow = windowOpening(mid + 280, W - 280, 800, 1100, 700, "Tehnoruum", "1");
  const bayInfo = windowInfo("Elutuba", "1", bay.w, bay.height, bay.sill);
  windows.push(bayInfo, windowInfo("Elutuba, erkrikülg", "1", Math.max(400, bay.d - 80), bay.height, bay.sill), windowInfo("Elutuba, erkrikülg", "1", Math.max(400, bay.d - 80), bay.height, bay.sill));
  const leftGable = gableWin(W, pitchRad, lv.yWallTop, yAttic, 800, 1000, 800, "Esik", "2");
  const rightGable = gableWin(W, pitchRad, lv.yWallTop, yAttic, 900, 1100, 700, "Magamistuba", "2");
  windows.push(leftGable.info, rightGable.info);
  if (rightGable.info.unit.split("×").map(Number)[1] < 1000) {
    warnings.push("Katusekorruse magamistoa aken jääb madala kalde all pääsuakna soovitud kõrgusest madalamaks.");
  }
  const door: WallOpening = {
    at: 160,
    width: 860,
    sill: 0,
    height: doorH,
    label: `860×${doorH}`,
    door: true,
    note: "Välisuks",
  };
  const bayHole: WallOpening = {
    at: bay.x,
    width: bay.w,
    sill: bay.sill,
    height: bay.height,
    label: `${Math.round(bay.w)}×${Math.round(bay.height)}`,
    panes: 3,
    bare: true,
    note: "Elutuba, erker",
  };
  const placeDoor = (x0: number, x1: number, note: string): WallOpening | null => {
    if (x1 - x0 < 860) return null;
    let at = x0 + (x1 - x0 - 800) / 2;
    if (at + 800 > chase.x0 - 60 && at < chase.x1 + 60) {
      const before = chase.x0 - 860;
      const after = chase.x1 + 60;
      if (before >= x0) at = before;
      else if (after + 800 <= x1) at = after;
      else return null;
    }
    if (at < 180 || at + 800 > L - 180) return null;
    return { at, width: 800, sill: 0, height: doorH, label: `800×${doorH}`, door: true, note };
  };
  const present = (items: Array<WallOpening | null>) =>
    items.filter((item): item is WallOpening => item != null).sort((a, c) => a.at - c.at);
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
    gableWindows: [leftGable.opening],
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
    gableWindows: [rightGable.opening],
    openings: present([techWindow]),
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
    openings: present([hallWindow, bayHole]),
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
    openings: present([bedWindow, bathWindow]),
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
    openings: present([
      placeDoor(360, Math.min(hallEnd - 40, bath.x0), "Esikust magamistuppa"),
      placeDoor(bath.x0 + 40, bath.x1 - 40, "Vannituppa"),
      placeDoor(Math.max(bath.x1, chase.x1) + 80, L - 240, "Tehnoruumi"),
      chimneyHole,
    ]),
  });
  for (const x of [bath.x0, bath.x1]) {
    if (x < 500 || x > L - 500 || (x > chase.x0 - 40 && x < chase.x1 + 40)) continue;
    buildWall(b, {
      ...common,
      along: "z",
      outer: x,
      inward: 1,
      a: mid + 40,
      b: W - 150,
      name: "Pruss 50x100",
      section: "50x100",
      studD: INT_D_MM,
      color: C.studIn,
      layer: "seinad",
      pile: "seinad",
      kilePile: "seinad-kile",
      exterior: false,
      openings: [],
    });
  }
  return { studStep: left.studStep, windows, warnings, bath };
}

function gableWin(
  W: number,
  pitchRad: number,
  yWallTop: number,
  yFloor: number,
  width: number,
  height: number,
  sillAboveFloor: number,
  room: string,
  floor: string,
): { opening: WallOpening; info: WindowInfo } {
  const edgeRise = Math.tan(pitchRad) * Math.max(200, W / 2 - width / 2 - 80);
  const available = yWallTop + edgeRise - yFloor - 80;
  let sill = Math.min(sillAboveFloor, Math.max(150, available - height));
  let h = Math.min(height, available - sill);
  if (h < 400) {
    sill = Math.max(120, available - 420);
    h = Math.max(280, available - sill);
  }
  const info = windowInfo(room, floor, width, h, sill);
  return {
    info,
    opening: {
      at: W / 2 - width / 2,
      width,
      sill: Math.max(80, sill + (yFloor - yWallTop)),
      height: h,
      label: info.unit,
      panes: width >= 900 ? 2 : 1,
      unitLayer: "aknad",
      note: `${room}, ${floor}. korrus, ava ${info.rough}, piirdelaud ${info.sillMm}${room === "Magamistuba" ? ", pääsuaken" : ""}`,
    },
  };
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
