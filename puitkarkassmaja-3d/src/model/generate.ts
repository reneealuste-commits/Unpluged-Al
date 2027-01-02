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
  FLOOR_JOIST_T_MM,
  FOUNDATION_D_MM,
  FOUNDATION_OUT_MM,
  FOUNDATION_W_MM,
  INT_D_MM,
  STUD_D_MM,
  STUD_T_MM,
} from "./constants";
import { buildBedroom, buildLayout, buildOutlets, buildStove, buildVent } from "./fittings";
import { buildGroundHeat, buildPlot, buildPlumbing, buildSmart, buildSoil, buildStorage, buildWell } from "./services";
import { buildDrainage, buildHeatPlant, buildPower, buildRain } from "./utilities";
import { groundFinishMm, addFloorFinish, atticFinishMm } from "./floorFinish";
import { buildJoints } from "./joints";
import { cutSpan, gridCenters, overlaps, subtractRects } from "./geom";
import { makeLevels } from "./levels";
import { addPiece, addRun } from "./pieces";
import { buildRoof } from "./roof";
import type { BaySpec, Chase, Hole } from "./shared";
import { designStair, buildStair } from "./stair";
import { buildTerrace } from "./terrace";
import type { DaylightRoom, HouseModel, Params, WallId, WindowInfo } from "./types";
import { clampAlong, defaultWindows, wallSpan, windowInfoOf, type PlacedWindow } from "./windows";
import { chooseFrame, permitOf } from "./spacing";
import { buildWetRoom } from "./wetroom";
import { buildWall, type OpeningIn as WallOpening } from "./walls";

export function generateHouse(raw: Params, edits?: PlacedWindow[] | null): HouseModel {
  const p = clampParams(raw);
  const L = p.length;
  const W = p.width;
  const frame = chooseFrame(W, p.floor);
  const lv = makeLevels(p.wallHeight, groundFinishMm(p.floor), frame.joistDepth);
  const pitchRad = (p.pitch * Math.PI) / 180;
  const mid = W / 2;
  const chase = chimneyChase(L, W, p.rafterCC, p.vergeOverhang);
  const yAttic = lv.yWallTop + atticFinishMm(p.floor);
  const stair = designStair(L, W, lv.yFl1, yAttic, lv.yWallTop, pitchRad);
  const hallIfStair = Math.min(L - 3600, stair.well.x1 + 480);
  const attic = planAttic(L, W, pitchRad, lv.yWallTop, p.floor, chase, hallIfStair, stair.well);
  const upper = upperStoreyFits(L, stair, attic);
  const upperNote = upper
    ? ""
    : "Teist korrust, treppi ja ülemisi tube ei ole, sest trepp või katusealune tuba ei mahu sellesse pikkusesse ja laiusesse. Katus jääb alles ja toad on ühel korrusel.";
  const hallEnd = upper ? hallIfStair : Math.min(L - 2200, Math.max(1400, Math.round(L * 0.36)));
  const erkerAt = edits?.find((win) => win.id === "w-erker")?.at;
  const bay = layoutBay(L, W, p.wallHeight, hallEnd + 300, erkerAt);
  const doorH = Math.min(2100, p.wallHeight - 180);
  const winH = Math.min(1100, p.wallHeight - 800);
  const shift = { x: -L / 2, y: -lv.yFound0, z: -W / 2 };
  const b = createModel(shift);
  const warnings: string[] = [];

  addFoundations(b, L, W, mid, chase, p.foundation);
  const joistStep = addFloor(b, p, L, W, mid, chase, lv, frame.joistName, frame.joistDepth);
  const walls = addWalls(b, p, L, W, mid, chase, bay, doorH, winH, lv, pitchRad, hallEnd, yAttic, edits ?? null, stair.well, upper);
  const studStep = walls.studStep;
  warnings.push(...walls.warnings);
  const ceilingHoles = upper
    ? [stair.well, { x0: chase.x0, x1: chase.x1, z0: chase.z0, z1: chase.z1 }]
    : [{ x0: chase.x0, x1: chase.x1, z0: chase.z0, z1: chase.z1 }];
  addCeiling(b, p.joistCC, L, W, mid, lv, ceilingHoles);
  if (upper) {
    buildAttic(b, L, W, pitchRad, attic, p.floor, chase, p.joistCC, p.vergeOverhang, p.rafterCC);
    buildStair(b, stair);
  }
  const slopeScale = p.slopeExaggerated ? 10 : 1;
  buildWetRoom(b, {
    name: "Alumine vannituba",
    x0: walls.bath.x0 + 40,
    x1: walls.bath.x1 - 40,
    z0: mid + 90,
    z1: W - 180,
    yFloor: lv.yFl1,
    height: Math.min(2200, p.wallHeight - 200),
    slopeScale,
  });
  const upBath = upper ? attic.rooms.find((room) => room.note === "Vannituba") : undefined;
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
      slopeScale,
    });
  }
  const roof = buildRoof(b, L, W, lv.yWallTop, pitchRad, p.rafterCC, chase, lv.yFound0, p.eaveOverhang, p.vergeOverhang, p.roofCover, p.showSolar);
  buildBay(b, bay, lv);
  buildTerrace(b, L, W, lv);
  const esikWin = walls.windows.find((win) => win.id === "w-esik");
  if (p.showBedroom) buildBedroom(b, L, walls.bath.x1, W, lv.yFl1);
  if (p.showVent) buildVent(b, L, W, lv.yCeil0);
  if (p.showOutlets) buildOutlets(b, L, W, lv.yFl1, yAttic, hallEnd);
  if (p.showLayout || p.extraRoom) {
    buildLayout(
      b, L, W, lv.yFl1, p.wallHeight, hallEnd, walls.bath, p.extraRoom, p.showLayout,
      !p.removedWalls.includes("sein-kabinet"),
      p.wallPlaces.find((place) => place.id === "sein-kabinet")?.at,
    );
  }
  const stove = p.showStove ? buildStove(b, L, W, lv.yFl1, roof.ridgeY, walls.bath) : null;
  if (p.showPlumbing) buildPlumbing(b, L, W, lv.yFl1, hallEnd, walls.bath);
  if (p.showStorage) buildStorage(b, L, W, lv.yFl1, lv.yFound0);
  if (p.showSauna || p.showGarage || p.showGuest || p.showServices) {
    buildPlot(b, L, W, lv.yFound0, {
      sauna: p.showSauna,
      garage: p.showGarage,
      guest: p.showGuest,
      services: p.showServices,
      garageHeat: p.garageHeat,
      garageFloor: p.garageFloor,
    });
  }
  if (p.showSoil) buildSoil(b, L, W, lv.yFound0);
  if (p.showWell) buildWell(b, L, W, lv.yFound0);
  if (p.showGroundHeat) buildGroundHeat(b, L, W, lv.yFound0, p.groundLoop);
  if (p.showSmart) buildSmart(b, L, W, lv.yFl1, lv.yFound0, p.batteryPlace);
  if (p.showRain) buildRain(b, L, W, lv.yWallTop, pitchRad, p.eaveOverhang, p.vergeOverhang, lv.yFound0);
  if (p.showDrainage && !p.showSoil) buildDrainage(b, L, W, lv.yFound0);
  if (p.showOutlets) buildPower(b, L, W, lv.yFl1, lv.yCeil0);
  if (p.showVent) buildHeatPlant(b, L, W, lv.yFl1, lv.yFound0);
  if (frame.spanMm > 4200) {
    warnings.push(`Põrandatala sille on ${frame.spanMm} mm. Üle 4,2 m vajab lisakandeseina või suuremat tala.`);
  }
  if (p.removedWalls.includes("sein-kesk") && W > 4200) {
    warnings.push("Kandesein on eemaldatud. Põrandatala sille on üle 4,2 m. Taasta sein või lisa tala ja postid.");
  }
  if (p.showJoints) {
    buildJoints(
      b, L, W, lv.yWallTop, lv.yFl1, chase, p.rafterCC, p.vergeOverhang,
      esikWin?.at ?? 700, esikWin?.widthMm ?? 1000, esikWin?.sillMm ?? 900,
    );
  }

  const members = p.showInsulation ? b.members : b.members.filter((member) => member.name !== "Soojustusmaterjalid");
  const joistLengths = members
    .filter((m) => m.name.startsWith("Põrandatalad") && (m.lengthMm ?? 0) > 1500)
    .map((m) => m.lengthMm ?? 0)
    .sort((a, c) => a - c);
  const floorSpan = joistLengths.length ? joistLengths[Math.floor(joistLengths.length / 2)] : frame.spanMm;
  if (!upper) warnings.push(upperNote);
  if (roof.rafterLengthMm > 5400) {
    warnings.push(
      `Sarika pikkus on ${roof.rafterLengthMm} mm, üle 5400 mm laomõõdu. Mudelis on see üks tükk; ehitusel jätkatakse.`,
    );
  }
  if (upper && stair.warning) warnings.push(stair.warning);
  if (upper && stair.well.x1 > hallEnd + 40) {
    warnings.push("Trepiava on esikust pikem, sest maja on trepi jaoks lühike. Tõus ja kõnd jäävad mugavusvahemikku.");
  }

  const timberVolumeM3 = members.filter((m) => m.kind === "timber").reduce((s, m) => s + m.volumeM3, 0);
  const reach = Math.max(L, W) / 1000;
  const floorToCeiling = Math.round(lv.yCeil0 - lv.yFl1);

  return {
    members,
    params: p,
    camera: [-reach * 0.15, Math.max(3.6, ((roof.ridgeY - lv.yFound0) / 1000) * 1.05), -Math.max(13, reach * 2.7)],
    target: [0, Math.max(1.1, ((roof.ridgeY - lv.yFound0) / 1000) * 0.32), 0],
    warnings,
    stats: {
      ridgeHeightMm: Math.round(roof.ridgeY - lv.yFound0),
      floorToCeilingMm: floorToCeiling,
      rafterLengthMm: roof.rafterLengthMm,
      floorSpanMm: floorSpan,
      studSpacingMm: Math.round(studStep),
      joistSpacingMm: Math.round(joistStep),
      rafterSpacingMm: Math.round(roof.rafterStep),
      kneeHeightMm: upper ? Math.round(attic.kneeH) : 0,
      collarHeightMm: upper ? Math.round(attic.collarH) : 0,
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
    daylight: upper ? walls.daylight : walls.daylight.filter((room) => room.floor === "1"),
    joints: jointViews(L, lv.yWallTop, lv.yFl1, shift, esikWin, {
      x: (walls.bath.x0 + walls.bath.x1) / 2,
      z: (mid + W - 90) / 2,
      y: lv.yFl1,
    }),
    solarCount: roof.solarCount,
    upperStorey: upper,
    upperNote,
    permit: permitOf(L, W, Math.round(roof.ridgeY - lv.yFound0)),
    frame,
    stove,
    interiorWalls: interiorWallList(p, L, W, walls.bath, hallEnd),
  };
}

function placedAt(p: Params, id: string, fallback: number): number {
  return p.wallPlaces.find((place) => place.id === id)?.at ?? fallback;
}

function interiorWallList(
  p: Params,
  L: number,
  W: number,
  bath: { x0: number; x1: number },
  hallEnd: number,
): HouseModel["interiorWalls"] {
  const gone = new Set(p.removedWalls);
  const split = Math.min(L - 1800, hallEnd + 1800);
  const fixed = [
    { id: "sein-kesk", label: "Keskmine sein", bearing: true, along: "x" as const, at: W / 2, from: 152, to: L - 152 },
    { id: "sein-vann-v", label: "Vannitoa lääne sein", bearing: false, along: "z" as const, at: bath.x0, from: W / 2 + 40, to: W - 150 },
    { id: "sein-vann-i", label: "Vannitoa ida sein", bearing: false, along: "z" as const, at: bath.x1, from: W / 2 + 40, to: W - 150 },
    ...(p.extraRoom && split > hallEnd + 900
      ? [{ id: "sein-kabinet", label: "Kabineti sein", bearing: false, along: "z" as const, at: split, from: 160, to: W / 2 }]
      : []),
  ];
  return [
    ...fixed.map((wall) => ({ ...wall, at: placedAt(p, wall.id, wall.at), present: !gone.has(wall.id) })),
    ...p.addedWalls.map((wall, index) => ({
      id: wall.id,
      label: `Lisasein ${index + 1}`,
      bearing: false,
      present: !gone.has(wall.id),
      along: wall.along,
      at: wall.at,
      from: wall.from,
      to: wall.to,
    })),
  ];
}

function upperStoreyFits(
  L: number,
  stair: { warning?: string; headroomMm: number; well: { x1: number } },
  attic: { collarH: number; kneeH: number },
): boolean {
  if (stair.warning) return false;
  if (stair.headroomMm < 2000) return false;
  if (stair.well.x1 > L - 2200) return false;
  if (attic.collarH < 1700 || attic.kneeH < 700) return false;
  return true;
}

function jointViews(
  L: number,
  yWallTop: number,
  yFloor: number,
  shift: { x: number; y: number; z: number },
  esik: { at: number; widthMm: number; sillMm: number } | undefined,
  bath: { x: number; z: number; y: number },
): import("./types").JointFocus[] {
  const p = (x: number, y: number, z: number): [number, number, number] => [
    (x + shift.x) / 1000,
    (y + shift.y) / 1000,
    (z + shift.z) / 1000,
  ];
  const look = (target: [number, number, number], dx: number, dy: number, dz: number): [number, number, number] => [
    target[0] + dx, target[1] + dy, target[2] + dz,
  ];
  const sill = p(120, 30, 120);
  const rafter = p(L * 0.32, yWallTop + 40, 50);
  const vapour = p(1400, yFloor + 1400, 180);
  const win = p((esik?.at ?? 700) + (esik?.widthMm ?? 1000) / 2, yFloor + (esik?.sillMm ?? 900), 40);
  const wet = p(bath.x, bath.y + 60, bath.z);
  return [
    { id: "sill", label: "Alustala vundamendil", text: "Niiskustõke betooni ja puidu vahel, ankrupolt läbi alustala.", target: sill, eye: look(sill, 0.85, 0.45, 0.7), keep: ["Alustala", "Vundament", "Ankrupolt", "Niiskustõke"] },
    { id: "rafter", label: "Sarikas ülemise vöö küljes", text: "Naelutusnurk ja puidukruvid seovad sarika ülemise vööga.", target: rafter, eye: look(rafter, 0.7, 0.35, -0.85), keep: ["Katusesarikad", "Naelutusnurk", "Puidukruvi", "Pruss 45x145"] },
    { id: "vapour", label: "Aurutõkke ülekate", text: "Kaks kileriba kattuvad ja teip sulgeb jätku soojal poolel.", target: vapour, eye: look(vapour, 0.2, 0.15, 0.9), keep: ["Aurutõkkepaber", "Aurutõkke teip"] },
    { id: "sillwin", label: "Akna piirdelaud", text: "Lengi ja seina vahe on tihendatud. Kuivas ruumis akrüül.", target: win, eye: look(win, 0.15, 0.25, -0.9), keep: ["Uksed, Aknad", "Sillus", "Aknatihend"] },
    { id: "wetfloor", label: "Märja põranda kalle", text: "Ukse pool on kõrgem, trapp on madalam. Venitatud joonisel on kalle kümme korda järsem. Päris kalle on 1:100 ja dušis 1:50.", target: wet, eye: look(wet, 1.7, 0.7, 0.15), keep: ["Kaldevalu", "Krunt", "Hüdroisolatsioon", "Plaadiliim", "Märgruumi", "Vuugitäide", "Künnis", "Aluspõrand", "Põrandatrapp", "Tugevduslint", "Tihenduskrae", "Silikoon"] },
  ];
}

function chimneyChase(_L: number, _W: number, _rafterCC: number, _verge: number): Chase {
  return { cx: -1e6, cz: -1e6, sx: 0, sz: 0, x0: -1e6, x1: -1e6, z0: -1e6, z1: -1e6 };
}

function layoutBay(L: number, W: number, wallH: number, minX = 0, fixedX?: number): BaySpec {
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
  if (fixedX != null) bayAt = Math.min(Math.max(fixedX, inner0 + 200), Math.max(inner0 + 200, inner1 - bayW - 140));
  return {
    x: bayAt,
    w: bayW,
    d: 680,
    sill: 720,
    height: Math.min(1350, wallH - 920),
  };
}

function addFoundations(b: ModelBuilder, L: number, W: number, mid: number, chase: Chase, foundation: "post" | "lint" | "plaat") {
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
  if (foundation === "lint") {
    concrete(-out, sideInner, -out, W + out);
    concrete(L - sideInner, L + out, -out, W + out);
    concrete(sideInner, L - sideInner, -out, -out + fw);
    concrete(sideInner, L - sideInner, W + out - fw, W + out);
    for (const [x0, x1] of cutSpan(sideInner, L - sideInner, chase.x0 - 20, chase.x1 + 20)) {
      concrete(x0, x1, mid - fw / 2, mid + fw / 2);
    }
  }

  const beam = (nameNote: string, x0: number, x1: number, z0: number, z1: number, axis: "x" | "z") => {
    addRun(b, {
      name: "Alustala 45x195",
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
  if (foundation === "post") {
    const spots: Array<[number, number]> = [];
    const xs: number[] = [];
    for (let x = 0; x < L - 400; x += 2200) xs.push(x);
    xs.push(L);
    const zs = [0, mid, W];
    for (const z of zs) for (const x of xs) spots.push([x, z]);
    for (let z = 2200; z < W - 400; z += 2200) {
      if (Math.abs(z - mid) < 400) continue;
      spots.push([0, z], [L, z]);
    }
    for (const [x, z] of spots) {
      addPiece(b, {
        name: "Kruvivai",
        section: "Ø76",
        color: "#5c656b",
        layer: "vundament",
        pile: "vundament",
        kind: "sheet",
        note: "Kruvivai postvundamendis. Samm umbes 2,2 m, ka kandeseina all.",
        cx: x,
        cy: -420,
        cz: z,
        sx: 76,
        sy: 700,
        sz: 76,
      });
      addPiece(b, {
        name: "Postvundament",
        section: "300×300",
        color: C.concrete,
        layer: "vundament",
        pile: "vundament",
        kind: "concrete",
        note: "Betoonpost vaiade peal. Põranda all on tuulutatav tühi ruum, mitte betoonplaat.",
        cx: x,
        cy: -40,
        cz: z,
        sx: 300,
        sy: 160,
        sz: 300,
      });
    }
    addPiece(b, {
      name: "Kandur 45x195",
      section: "45x195",
      color: C.alu,
      layer: "vundament",
      pile: "vundament",
      kind: "timber",
      note: "Topeltkandur postide peal.",
      cx: L / 2,
      cy: ALUSTALA_H_MM / 2,
      cz: mid,
      sx: L,
      sy: ALUSTALA_H_MM,
      sz: 45,
    });
  }
  if (foundation === "lint") {
    const ring = (x0: number, x1: number, z0: number, z1: number) => {
      addPiece(b, {
        name: "Vundament",
        section: "400 mm",
        color: "#9aa3a8",
        layer: "vundament",
        pile: "vundament",
        kind: "concrete",
        note: "Lintvundamendi tald. Põranda all on tühi ruum, mitte täis betoonplokk.",
        cx: (x0 + x1) / 2,
        cy: y0 - 200,
        cz: (z0 + z1) / 2,
        sx: x1 - x0,
        sy: 400,
        sz: z1 - z0,
      });
    };
    ring(-out, sideInner, -out, W + out);
    ring(L - sideInner, L + out, -out, W + out);
    ring(sideInner, L - sideInner, -out, sideInner);
    ring(sideInner, L - sideInner, W + out - fw, W + out);
  }
  if (foundation === "plaat") {
    addPiece(b, {
      name: "Plaatvundament",
      section: "180 mm",
      color: C.concrete,
      layer: "vundament",
      pile: "vundament",
      kind: "concrete",
      note: "Plaatvundament. Paksus 180 mm, mitte pool meetrit täisplokki.",
      cx: L / 2,
      cy: -90,
      cz: W / 2,
      sx: L + 200,
      sy: 180,
      sz: W + 200,
    });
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
  joistName: string,
  joistH: number,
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
          name: joistName,
          section: `45x${joistH}`,
          color: C.joistF,
          layer: "porand",
          pile: "porand",
          cx: x,
          cy: (lv.yJoist0 + lv.yJoist1) / 2,
          cz: (a + c) / 2,
          sx: FLOOR_JOIST_T_MM,
          sy: joistH,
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
              sy: joistH - 6,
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

function withRef(b: ModelBuilder, ref: string): ModelBuilder {
  return {
    get members() {
      return b.members;
    },
    add(opts) {
      b.add({ ...opts, ref: opts.ref ?? ref });
    },
  };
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
  edits: PlacedWindow[] | null,
  stairWell: { x0: number; x1: number; z0: number; z1: number },
  upper: boolean,
) {
  const common = {
    cc: p.studCC,
    levels: lv,
    pitchRad,
    studT: STUD_T_MM,
  };
  const warnings: string[] = [];
  const bath1 = Math.min(L - 1500, Math.max(2200, hallEnd + 1500));
  const bath0 = Math.max(900, bath1 - 1400);
  const bath = { x0: bath0, x1: Math.max(bath0 + 800, bath1) };
  const defaults = defaultWindows({
    L, W, hallEnd, bayX: bay.x, bayW: bay.w, bayH: bay.height, baySill: bay.sill,
    bath0: bath.x0, bath1: bath.x1, wallH: p.wallHeight, winH,
  });
  const byWall = new Map<string, PlacedWindow[]>();
  const placed: PlacedWindow[] = [];
  for (const win of edits ?? defaults) {
    if (!upper && win.floor === 2) continue;
    if (win.role === "erker") {
      placed.push({ ...win, at: bay.x, width: bay.w, height: bay.height, sill: bay.sill, room: "Elutuba" });
      continue;
    }
    const length = wallSpan(win.wall, L, W);
    const blocks: Array<{ at: number; width: number }> = [];
    if (win.wall === "vasak" && win.floor === 1) blocks.push({ at: 160, width: 860 });
    if (win.wall === "vasak" && win.floor === 1 && stairWell.x0 < 480) {
      blocks.push({ at: stairWell.z0 - 40, width: stairWell.z1 - stairWell.z0 + 80 });
    }
    if (win.wall === "ees" && win.floor === 1) blocks.push({ at: bay.x, width: bay.w });
    for (const other of byWall.get(`${win.wall}:${win.floor}`) ?? []) blocks.push({ at: other.at, width: other.width });
    const at = clampAlong(win.at, win.width, 200, length - 200, blocks);
    const head = win.floor === 1 ? Math.min(win.height, p.wallHeight - win.sill - 200) : win.height;
    if (head < 280 || at + win.width > length - 80) continue;
    const next = {
      ...win,
      at,
      height: head,
      room: roomName(win.wall, win.floor, at, win.width, hallEnd, bath, W),
    };
    placed.push(next);
    const key = `${win.wall}:${win.floor}`;
    byWall.set(key, [...(byWall.get(key) ?? []), next]);
  }
  const windows: WindowInfo[] = placed.map((win) => windowInfoOf(win, wallSpan(win.wall, L, W)));
  const sideW = Math.max(400, bay.d - 80);
  const side = (id: string, at: number): WindowInfo => ({
    ...windowInfoOf({ id, wall: "ees", floor: 1, at, width: sideW, height: bay.height, sill: bay.sill, room: "Elutuba, erkrikülg" }, L, false),
    role: "kulg",
  });
  windows.push(side("w-erker-v", bay.x), side("w-erker-p", bay.x + bay.w));
  const asOpening = (win: PlacedWindow): WallOpening => {
    const info = windows.find((item) => item.id === win.id)!;
    return {
      at: win.at,
      width: win.width,
      sill: win.sill,
      height: win.height,
      label: info.unit,
      panes: win.width >= 1400 ? 2 : 1,
      unitLayer: "aknad",
      ref: win.id,
      note: `${info.room}, ${info.floor}. korrus, ava ${info.rough}, piirdelaud ${info.sillMm}`,
    };
  };
  const onWall = (wall: WallId, floor: 1 | 2) => placed.filter((win) => win.wall === wall && win.floor === floor && win.role !== "erker").map(asOpening);
  const leftGable = gableFit(W, pitchRad, lv.yWallTop, yAttic, placed.filter((win) => win.wall === "vasak" && win.floor === 2));
  const rightGable = gableFit(W, pitchRad, lv.yWallTop, yAttic, placed.filter((win) => win.wall === "parem" && win.floor === 2));
  for (const fitted of [...leftGable, ...rightGable]) {
    const index = windows.findIndex((item) => item.id === fitted.ref);
    if (index >= 0) {
      windows[index] = {
        ...windows[index],
        heightMm: Math.round(fitted.height),
        unit: fitted.label,
        rough: `${Math.round(fitted.width + 80)}×${Math.round(fitted.height + 80)}`,
      };
    }
  }
  if (rightGable.some((win) => win.ref === "w-viil-p" && win.height < 1000)) {
    warnings.push("Katusekorruse magamistoa aken jääb madala kalde all pääsuakna soovitud kõrgusest madalamaks.");
  }
  void mid;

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
  const left = buildWall(b, {
    ...common,
    along: "z",
    outer: 0,
    inward: 1,
    a: 0,
    b: W,
    name: "Pruss 45x145",
    section: "50x150",
    studD: STUD_D_MM,
    color: C.stud,
    layer: "seinad",
    pile: "seinad",
    kilePile: "seinad-kile",
    exterior: true,
    gable: { baseStart: 0, base: W },
    gableWindows: leftGable,
    openings: present([door, ...onWall("vasak", 1)]),
  });
  buildWall(b, {
    ...common,
    along: "z",
    outer: L,
    inward: -1,
    a: 0,
    b: W,
    name: "Pruss 45x145",
    section: "50x150",
    studD: STUD_D_MM,
    color: C.stud,
    layer: "seinad",
    pile: "seinad",
    kilePile: "seinad-kile",
    exterior: true,
    gable: { baseStart: 0, base: W },
    gableWindows: rightGable,
    openings: present(onWall("parem", 1)),
  });
  buildWall(b, {
    ...common,
    along: "x",
    outer: 0,
    inward: 1,
    a: 152,
    b: L - 152,
    name: "Pruss 45x145",
    section: "50x150",
    studD: STUD_D_MM,
    color: C.stud,
    layer: "seinad",
    pile: "seinad",
    kilePile: "seinad-kile",
    exterior: true,
    openings: present([...onWall("ees", 1), bayHole]),
  });
  buildWall(b, {
    ...common,
    along: "x",
    outer: W,
    inward: -1,
    a: 152,
    b: L - 152,
    name: "Pruss 45x145",
    section: "50x150",
    studD: STUD_D_MM,
    color: C.stud,
    layer: "seinad",
    pile: "seinad",
    kilePile: "seinad-kile",
    exterior: true,
    openings: present([
      ...onWall("taga", 1),
      p.showExtraDoor
        ? { at: Math.max(200, L - 1200), width: 860, sill: 0, height: doorH, label: `860×${doorH}`, door: true, note: "Tagauks" }
        : null,
    ]),
  });
  const gone = new Set(p.removedWalls);
  if (!gone.has("sein-kesk")) {
    buildWall(withRef(b, "sein-kesk"), {
      ...common,
      along: "x",
      outer: placedAt(p, "sein-kesk", mid) - INT_D_MM / 2,
      inward: 1,
      a: 152,
      b: L - 152,
      name: "Pruss 45x95",
      section: "50x100",
      studD: INT_D_MM,
      color: C.studIn,
      layer: "seinad",
      pile: "seinad",
      kilePile: "seinad-kile",
      exterior: false,
      openings: present([
        placeDoor(360, Math.min(hallEnd - 40, bath.x0), "Esikust tehnoruumi"),
        placeDoor(bath.x0 + 40, bath.x1 - 40, "Vannituppa"),
        placeDoor(bath.x1 + 80, L - 240, "Magamistuppa"),
      ]),
    });
  }
  const bathIds = ["sein-vann-v", "sein-vann-i"] as const;
  [bath.x0, bath.x1].forEach((x, index) => {
    const id = bathIds[index];
    if (gone.has(id)) return;
    const at = placedAt(p, id, x);
    if (at < 180 || at > L - 180 || (at > chase.x0 - 40 && at < chase.x1 + 40)) return;
    buildWall(withRef(b, id), {
      ...common,
      along: "z",
      outer: at,
      inward: 1,
      a: mid + 40,
      b: W - 150,
      name: "Pruss 45x95",
      section: "50x100",
      studD: INT_D_MM,
      color: C.studIn,
      layer: "seinad",
      pile: "seinad",
      kilePile: "seinad-kile",
      exterior: false,
      openings: [],
    });
  });
  for (const wall of p.addedWalls) {
    if (gone.has(wall.id)) continue;
    buildWall(withRef(b, wall.id), {
      ...common,
      along: wall.along,
      outer: wall.at,
      inward: 1,
      a: wall.from,
      b: wall.to,
      name: "Lisasein 45x95",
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
  const daylight = daylightRooms(L, W, mid, hallEnd, bath, placed);
  return { studStep: left.studStep, windows, warnings, bath, daylight };
}

function roomName(wall: WallId, floor: 1 | 2, at: number, width: number, hallEnd: number, bath: { x0: number; x1: number }, W: number): string {
  const mid = at + width / 2;
  if (floor === 2) return wall === "vasak" ? "Esik" : "Magamistuba";
  if (wall === "ees") return mid < hallEnd ? "Esik" : "Elutuba";
  if (wall === "taga") {
    if (mid < bath.x0) return "Tehnoruum";
    if (mid > bath.x1) return "Magamistuba";
    return "Vannituba";
  }
  if (wall === "vasak") return mid < W / 2 ? "Esik" : "Tehnoruum";
  return mid < W / 2 ? "Elutuba" : "Magamistuba";
}

function daylightRooms(L: number, W: number, mid: number, hallEnd: number, bath: { x0: number; x1: number }, placed: PlacedWindow[]): DaylightRoom[] {
  const rooms: Array<DaylightRoom & { x0: number; x1: number; z0: number; z1: number }> = [
    { name: "Esik", floor: "1", areaM2: 0, windows: [], x0: 150, x1: hallEnd, z0: 0, z1: mid },
    { name: "Elutuba", floor: "1", areaM2: 0, windows: [], x0: hallEnd, x1: L - 150, z0: 0, z1: mid },
    { name: "Tehnoruum", floor: "1", areaM2: 0, windows: [], x0: 180, x1: bath.x0, z0: mid, z1: W },
    { name: "Vannituba", floor: "1", areaM2: 0, windows: [], x0: bath.x0, x1: bath.x1, z0: mid, z1: W },
    { name: "Magamistuba", floor: "1", areaM2: 0, windows: [], x0: bath.x1, x1: L - 150, z0: mid, z1: W },
    { name: "Esik", floor: "2", areaM2: 0, windows: [], x0: 200, x1: hallEnd, z0: 400, z1: W - 400 },
    { name: "Magamistuba", floor: "2", areaM2: 0, windows: [], x0: hallEnd, x1: L - 280, z0: 400, z1: W - 400 },
  ];
  for (const room of rooms) {
    room.areaM2 = Math.max(0.4, ((room.x1 - room.x0) * (room.z1 - room.z0)) / 1e6);
  }
  for (const win of placed) {
    const center = win.at + win.width / 2;
    const match = rooms.find((room) => {
      if ((win.floor === 2 ? "2" : "1") !== room.floor) return false;
      if (win.wall === "ees" || win.wall === "taga") return center >= room.x0 && center <= room.x1 && ((win.wall === "ees") === (room.z0 < mid));
      return center >= room.z0 && center <= room.z1 && ((win.wall === "vasak") === (room.x0 < L / 3));
    });
    if (!match) continue;
    const depth = win.wall === "ees" || win.wall === "taga" ? match.z1 - match.z0 : match.x1 - match.x0;
    match.windows.push({ wall: win.wall, widthMm: win.width, heightMm: win.height, sillMm: win.sill, depthMm: Math.max(600, depth) });
  }
  return rooms.filter((room) => room.areaM2 > 0.5).map(({ name, floor, areaM2, windows: wins }) => ({ name, floor, areaM2, windows: wins }));
}

function gableFit(W: number, pitchRad: number, yWallTop: number, yFloor: number, wins: PlacedWindow[]): WallOpening[] {
  return wins.map((win) => {
    const jamb = Math.max(Math.abs(win.at - W / 2), Math.abs(win.at + win.width - W / 2));
    const edgeRise = Math.tan(pitchRad) * Math.max(160, W / 2 - jamb - 40);
    const available = yWallTop + edgeRise - yFloor - 60;
    let sill = Math.min(win.sill, Math.max(120, available - win.height));
    let h = Math.min(win.height, available - sill);
    if (h < 360) {
      sill = Math.max(100, available - 400);
      h = Math.max(280, available - sill);
    }
    const label = `${Math.round(win.width)}×${Math.round(h)}`;
    return {
      at: win.at,
      width: win.width,
      sill: Math.max(60, sill + (yFloor - yWallTop)),
      height: h,
      label,
      panes: win.width >= 900 ? 2 : 1,
      unitLayer: "aknad",
      ref: win.id,
      note: `${win.room}, 2. korrus, ava ${Math.round(win.width + 80)}×${Math.round(h + 80)}, piirdelaud ${Math.round(sill)}${win.room === "Magamistuba" ? ", pääsuaken" : ""}`,
    };
  });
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
          name: "Laetalad 45x195",
          section: "50x200",
          color: C.joistC,
          layer: "lagi",
          pile: "lagi",
          note: "Vahelagi",
          cx: x,
          cy: (y0 + y1) / 2,
          cz: (a + c) / 2,
          sx: 45,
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
        layer: "lagi",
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
        layer: "lagi",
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
