import type { ModelBuilder } from "./builder";
import { C } from "./constants";
import { addPiece, addRun } from "./pieces";
import type { Hole } from "./shared";
import type { StairInfo } from "./types";

export interface StairDesign extends StairInfo {
  well: Hole;
  width: number;
  yBottom: number;
  yTop: number;
  lower: Hole;
  landing: Hole;
  upper: Hole;
  lowerGoings: number;
  upperGoings: number;
}

export function designStair(
  L: number,
  W: number,
  yBottom: number,
  yTop: number,
  yWallTop: number,
  pitchRad: number,
): StairDesign {
  const height = Math.max(1800, yTop - yBottom);
  let steps = Math.round(height / 180);
  let rise = height / steps;
  while (rise > 190 && steps < 24) {
    steps += 1;
    rise = height / steps;
  }
  while (rise < 170 && steps > 12) {
    steps -= 1;
    rise = height / steps;
  }
  let going = Math.round(630 - 2 * rise);
  if (going < 250) going = 250;
  const twoRPlusG = 2 * rise + going;
  const lowerRises = Math.ceil(steps / 2);
  const upperRises = steps - lowerRises;
  const lowerGoings = Math.max(1, lowerRises - 1);
  const upperGoings = Math.max(1, upperRises - 1);
  const width = 900;
  const lowerRun = lowerGoings * going;
  const upperRun = upperGoings * going;

  let x0 = 620;
  let z0 = Math.max(280, W / 2 - width - upperRun);
  let warning: string | undefined;
  if (z0 < 220) {
    z0 = 220;
    warning = "Trepp ei mahu harja alla nii, et ülemine marss jääks kõrge katuse alla. Paigutus on surutud esiküljele.";
  }
  if (x0 + lowerRun + width > L - 2800) {
    warning = "Esik on trepi jaoks kitsas. Tõusu ja kõndi suhe on alles, aga toad jäävad lühemaks.";
  }

  const lower: Hole = { x0, x1: x0 + lowerRun, z0, z1: z0 + width };
  const landing: Hole = { x0: lower.x1, x1: lower.x1 + width, z0, z1: z0 + width };
  const upper: Hole = { x0: landing.x0, x1: landing.x1, z0: landing.z1, z1: landing.z1 + upperRun };
  const well: Hole = { x0: lower.x0, x1: landing.x1, z0: lower.z0, z1: upper.z1 };

  const roofAt = (z: number) => yWallTop + Math.tan(pitchRad) * Math.min(Math.max(z, 0), Math.max(W - z, 0));
  let headroom = Infinity;
  for (let i = 0; i <= lowerGoings; i++) {
    const y = yBottom + i * rise;
    headroom = Math.min(headroom, roofAt((lower.z0 + lower.z1) / 2) - y);
  }
  const landingY = yBottom + lowerRises * rise;
  headroom = Math.min(headroom, roofAt((landing.z0 + landing.z1) / 2) - landingY);
  for (let i = 0; i <= upperGoings; i++) {
    const y = landingY + i * rise;
    const z = upper.z0 + i * going;
    headroom = Math.min(headroom, roofAt(z) - y);
  }
  if (!Number.isFinite(headroom)) headroom = 0;
  if (headroom < 2000) {
    warning = `Trepi vaba kõrgus on ${Math.round(headroom)} mm. Madala kalde või madala seina korral jääb katusekalle trepi kohale; 2000 mm täitub järsema katusega.`;
  }
  if (twoRPlusG < 600 || twoRPlusG > 650 || rise < 170 || rise > 190 || going < 250) {
    warning = `Trepi mõõt 2R+G = ${Math.round(twoRPlusG)} mm ei püsi mugavusvahemikus 600–650. Kontrolli seina kõrgust.`;
  }

  const pitchDeg = (Math.atan(rise / going) * 180) / Math.PI;
  return {
    riseMm: rise,
    goingMm: going,
    twoRPlusG,
    pitchDeg,
    headroomMm: headroom,
    steps,
    layout: "L-kujuline, vahepodestiga",
    warning,
    well,
    width,
    yBottom,
    yTop,
    lower,
    landing,
    upper,
    lowerGoings,
    upperGoings,
  };
}

export function buildStair(b: ModelBuilder, stair: StairDesign) {
  const note = `Tõus ${Math.round(stair.riseMm)} mm, kõnd ${Math.round(stair.goingMm)} mm, kalle ${stair.pitchDeg.toFixed(1)}°, vaba kõrgus ${Math.round(stair.headroomMm)} mm`;
  const landingY = landingLevel(stair);
  flight(b, stair.lower, stair.yBottom, stair.yBottom + stair.lowerGoings * stair.riseMm, "x", stair.lowerGoings, stair, note);
  landingDeck(b, stair, landingY);
  flight(b, stair.upper, landingY, landingY + stair.upperGoings * stair.riseMm, "z", stair.upperGoings, stair, note);
  guardWell(b, stair);
}

function flight(
  b: ModelBuilder,
  box: Hole,
  y0: number,
  y1: number,
  axis: "x" | "z",
  goings: number,
  stair: StairDesign,
  note: string,
) {
  const rise = stair.riseMm;
  const going = stair.goingMm;
  const run = axis === "x" ? box.x1 - box.x0 : box.z1 - box.z0;
  const len = Math.hypot(run, y1 - y0);
  const rot: [number, number, number] = axis === "x" ? [0, 0, Math.atan2(y1 - y0, run)] : [Math.atan2(-(y1 - y0) / len, run / len), 0, 0];
  const sides = axis === "x" ? [box.z0 + 40, box.z1 - 40] : [box.x0 + 40, box.x1 - 40];
  for (const side of sides) {
    addPiece(b, {
      name: "Trepi põsk 45x195",
      section: "50x200",
      color: C.joistF,
      layer: "korrus",
      pile: "korrus",
      note,
      cx: axis === "x" ? (box.x0 + box.x1) / 2 : side,
      cy: (y0 + y1) / 2,
      cz: axis === "x" ? side : (box.z0 + box.z1) / 2,
      sx: axis === "x" ? len : 45,
      sy: 195,
      sz: axis === "x" ? 45 : len,
      rot,
    });
  }
  for (let i = 1; i <= goings; i++) {
    const t = i / goings;
    const x = axis === "x" ? box.x0 + run * t : (box.x0 + box.x1) / 2;
    const z = axis === "z" ? box.z0 + run * t : (box.z0 + box.z1) / 2;
    const y = y0 + (y1 - y0) * t;
    addPiece(b, {
      name: "Trepiaste",
      section: `40x${Math.round(going)}`,
      color: C.board,
      layer: "korrus",
      pile: "korrus",
      note,
      cx: x,
      cy: y,
      cz: z,
      sx: axis === "x" ? going : box.x1 - box.x0 - 80,
      sy: 40,
      sz: axis === "x" ? box.z1 - box.z0 - 80 : going,
    });
    addPiece(b, {
      name: "Tõusulaud",
      section: `20x${Math.round(rise)}`,
      color: C.boardUnder,
      layer: "korrus",
      pile: "korrus",
      note,
      cx: axis === "x" ? x - going / 2 : x,
      cy: y - rise / 2,
      cz: axis === "z" ? z - going / 2 : z,
      sx: axis === "x" ? 20 : box.x1 - box.x0 - 80,
      sy: rise - 10,
      sz: axis === "x" ? box.z1 - box.z0 - 80 : 20,
    });
  }
  railAlong(b, box, y0, y1, axis, 900, note);
}

function landingLevel(stair: StairDesign) {
  return stair.yBottom + (stair.steps - stair.upperGoings - 1) * stair.riseMm;
}

function landingDeck(b: ModelBuilder, stair: StairDesign, y: number) {
  const box = stair.landing;
  addPiece(b, {
    name: "Trepi podest",
    section: "22 mm",
    color: C.osb,
    layer: "korrus",
    pile: "korrus",
    kind: "sheet",
    note: "Vahepodest",
    areaM2: ((box.x1 - box.x0) * (box.z1 - box.z0)) / 1e6,
    cx: (box.x0 + box.x1) / 2,
    cy: y,
    cz: (box.z0 + box.z1) / 2,
    sx: box.x1 - box.x0,
    sy: 22,
    sz: box.z1 - box.z0,
  });
  railSpan(b, box.x0, box.x1, box.z0 + 30, y, 900, "x", "Podesti käsipuu");
  railSpan(b, box.z0, box.z1, box.x1 - 30, y, 900, "z", "Podesti käsipuu");
}

function railAlong(b: ModelBuilder, box: Hole, y0: number, y1: number, axis: "x" | "z", height: number, note: string) {
  const sides = axis === "x" ? [box.z0 + 20, box.z1 - 20] : [box.x0 + 20, box.x1 - 20];
  const run = axis === "x" ? box.x1 - box.x0 : box.z1 - box.z0;
  const len = Math.hypot(run, y1 - y0);
  const rot: [number, number, number] = axis === "x" ? [0, 0, Math.atan2(y1 - y0, run)] : [Math.atan2(-(y1 - y0) / len, run / len), 0, 0];
  for (const side of sides) {
    addPiece(b, {
      name: "Käsipuu 45x70",
      section: "45x70",
      color: C.door,
      layer: "korrus",
      pile: "korrus",
      note,
      cx: axis === "x" ? (box.x0 + box.x1) / 2 : side,
      cy: (y0 + y1) / 2 + height,
      cz: axis === "x" ? side : (box.z0 + box.z1) / 2,
      sx: axis === "x" ? len : 45,
      sy: 70,
      sz: axis === "x" ? 45 : len,
      rot,
    });
    const count = Math.max(2, Math.floor(run / 120));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const x = axis === "x" ? box.x0 + run * t : side;
      const z = axis === "z" ? box.z0 + run * t : side;
      const y = y0 + (y1 - y0) * t;
      addPiece(b, {
        name: "Trepi pulk 30x30",
        section: "30x30",
        color: C.studIn,
        layer: "korrus",
        pile: "korrus",
        note: "Vahe kuni 90 mm",
        cx: x,
        cy: y + height / 2,
        cz: z,
        sx: 30,
        sy: height,
        sz: 30,
      });
    }
  }
}

function railSpan(b: ModelBuilder, a: number, c: number, fixed: number, y: number, height: number, axis: "x" | "z", note: string) {
  addRun(b, {
    name: "Käsipuu 45x70",
    section: "45x70",
    color: C.door,
    layer: "korrus",
    pile: "korrus",
    note,
    axis,
    from: a,
    to: c,
    cx: axis === "x" ? 0 : fixed,
    cy: y + height,
    cz: axis === "z" ? 0 : fixed,
    sx: axis === "x" ? 1 : 45,
    sy: 70,
    sz: axis === "z" ? 1 : 45,
  });
  const count = Math.max(2, Math.floor(Math.abs(c - a) / 120));
  for (let i = 0; i <= count; i++) {
    const t = a + ((c - a) * i) / count;
    addPiece(b, {
      name: "Trepi pulk 30x30",
      section: "30x30",
      color: C.studIn,
      layer: "korrus",
      pile: "korrus",
      note: "Ava piire",
      cx: axis === "x" ? t : fixed,
      cy: y + height / 2,
      cz: axis === "z" ? t : fixed,
      sx: 30,
      sy: height,
      sz: 30,
    });
  }
}

function guardWell(b: ModelBuilder, stair: StairDesign) {
  const y = stair.yTop;
  const w = stair.well;
  const arrival = stair.upper.x0;
  railSpan(b, w.x0, w.x1, w.z0, y, 950, "x", "Trepiava piire");
  if (arrival - w.x0 > 180) railSpan(b, w.x0, arrival, w.z1, y, 950, "x", "Trepiava piire");
  railSpan(b, w.z0, w.z1, w.x0, y, 950, "z", "Trepiava piire");
  railSpan(b, w.z0, w.z1, w.x1, y, 950, "z", "Trepiava piire");
  for (const [x, z] of [
    [w.x0, w.z0],
    [w.x1, w.z0],
    [w.x0, w.z1],
    [w.x1, w.z1],
    [arrival, w.z1],
  ] as const) {
    addPiece(b, {
      name: "Pöörepost 90x90",
      section: "90x90",
      color: C.door,
      layer: "korrus",
      pile: "korrus",
      note: "Trepi piire",
      cx: x,
      cy: y + 500,
      cz: z,
      sx: 90,
      sy: 1000,
      sz: 90,
    });
  }
}
