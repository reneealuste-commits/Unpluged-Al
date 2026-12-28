import { chooseFrame } from "./spacing";
import type { AddedWall, BatteryPlace, FloorType, FoundationKind, GroundLoop, Params, RoofCover, WallPlace } from "./types";

export const DEFAULT_PARAMS: Params = {
  length: 5000,
  width: 4000,
  wallHeight: 2300,
  pitch: 40,
  eaveOverhang: 450,
  vergeOverhang: 300,
  studCC: 600,
  joistCC: 600,
  rafterCC: 900,
  floor: "laud",
  foundation: "post",
  showJoints: false,
  showBedroom: false,
  showVent: true,
  showInsulation: true,
  showOutlets: true,
  showLayout: false,
  extraRoom: false,
  showExtraDoor: false,
  garageHeat: "kylm",
  garageFloor: "betoon",
  removedWalls: [],
  addedWalls: [],
  wallPlaces: [],
  roofCover: "kivi",
  showSolar: false,
  showStove: false,
  slopeExaggerated: false,
  showPlumbing: true,
  showDrainage: true,
  showRain: true,
  showStorage: false,
  showSauna: false,
  showGarage: false,
  showGuest: false,
  showServices: false,
  showSoil: false,
  showWell: false,
  showGroundHeat: false,
  groundLoop: "horisontaalne",
  showSmart: false,
  batteryPlace: "kuur",
};

export const LIMITS = {
  length: [4800, 15000],
  width: [4000, 12000],
  wallHeight: [2300, 3200],
  pitch: [25, 52],
  eaveOverhang: [200, 800],
  vergeOverhang: [100, 600],
  rafterCC: [400, 1200],
} as const;

const FLOOR_TYPES: FloorType[] = ["laud", "parkett", "laminaat", "kork", "plaat"];
const FOUNDATIONS: FoundationKind[] = ["post", "lint", "plaat"];
const ROOF_COVERS: RoofCover[] = ["kivi", "plekk", "bituumen"];
const GROUND_LOOPS: GroundLoop[] = ["horisontaalne", "vertikaalne"];
const BATTERY_PLACES: BatteryPlace[] = ["kuur", "maa"];

/** Longest single piece before an axis-aligned member is split. */
export const STOCK_MM = 5400;

export const EAVE_MM = 450;
export const VERGE_MM = 300;
export const BATTEN_CC_MM = 340;
export const FOUNDATION_W_MM = 300;
export const FOUNDATION_D_MM = 500;
export const FOUNDATION_OUT_MM = 40;
export const ALUSTALA_H_MM = 45;
export const ALUSTALA_W_MM = 195;
export const STUD_T_MM = 45;
export const STUD_D_MM = 145;
export const INT_D_MM = 95;
export const FLOOR_JOIST_T_MM = 45;
export const FLOOR_JOIST_H_MM = 220;
export const CEIL_JOIST_H_MM = 195;
export const RAFTER_D_MM = 145;
export const BOARD_T_MM = 28;
export const BOARD_W_MM = 95;
export const CLADDING_T_MM = 21;
export const LINING_T_MM = 15;
export const WIND_BOARD_T_MM = 25;
export const VENT_MM = 25;
export const INSUL_WALL_MM = 145;

export const C = {
  concrete: "#aeb6bb",
  alu: "#6b4330",
  stud: "#e0b56e",
  studIn: "#f0d2a4",
  nog: "#c48a4a",
  joistF: "#a86b3d",
  joistC: "#c4844f",
  rafter: "#d4894a",
  batten: "#efd3aa",
  board: "#f4e2c6",
  boardUnder: "#d7b48a",
  treated: "#7f8f5e",
  treatedDark: "#5e6c46",
  cladding: "#f7f3ec",
  lining: "#fffaf3",
  windBoard: "#c9d6a6",
  vapour: "#f4e7b5",
  windMem: "#6e8c99",
  underlay: "#3c4b5a",
  tile: "#9d4036",
  floorTile: "#c9bfb4",
  osb: "#dcc7a4",
  parquet: "#c4894a",
  laminate: "#e7d7b8",
  cork: "#c4a06a",
  screed: "#c5c8c6",
  insul: "#ffe08a",
  glass: "#c5eaf2",
  frame: "#f6f3ed",
  door: "#6b422c",
  doorFrame: "#8d5a3a",
  chimney: "#8a403c",
  ridge: "#8d5a34",
  post: "#6a5038",
};

function cleanPlaces(list: WallPlace[] | undefined, length: number, width: number): WallPlace[] {
  if (!Array.isArray(list)) return [];
  const out: WallPlace[] = [];
  for (const place of list) {
    if (!place || typeof place.id !== "string" || !place.id.startsWith("sein-") || place.id.startsWith("sein-lisa")) continue;
    const alongZ = place.id !== "sein-kesk";
    const cross = alongZ ? length : width;
    const at = Math.min(cross - 180, Math.max(180, Math.round(Number(place.at) || 0)));
    out.push({ id: place.id.slice(0, 40), at });
    if (out.length >= 8) break;
  }
  return out;
}

function cleanIds(ids: string[] | undefined): string[] {
  if (!Array.isArray(ids)) return [];
  return ids.filter((id) => typeof id === "string" && id.startsWith("sein-")).slice(0, 24);
}

function cleanWalls(list: AddedWall[] | undefined, length: number, width: number): AddedWall[] {
  if (!Array.isArray(list)) return [];
  const out: AddedWall[] = [];
  for (const wall of list) {
    if (!wall || (wall.along !== "x" && wall.along !== "z")) continue;
    const id = String(wall.id ?? "");
    if (!id.startsWith("sein-")) continue;
    const span = wall.along === "z" ? width : length;
    const cross = wall.along === "z" ? length : width;
    const from = Math.max(80, Math.min(Number(wall.from) || 80, span - 500));
    const to = Math.max(from + 400, Math.min(Number(wall.to) || span, span - 80));
    const at = Math.max(180, Math.min(Number(wall.at) || cross / 2, cross - 180));
    out.push({ id: id.slice(0, 40), along: wall.along, at, from, to });
    if (out.length >= 8) break;
  }
  return out;
}

export function clampParams(p: Params): Params {
  const n = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Math.round(Number.isFinite(v) ? v : a)));
  const width = n(p.width, LIMITS.width[0], LIMITS.width[1]);
  const floor = FLOOR_TYPES.includes(p.floor) ? p.floor : "laud";
  const frame = chooseFrame(width, floor);
  return {
    length: n(p.length, LIMITS.length[0], LIMITS.length[1]),
    width,
    wallHeight: n(p.wallHeight, LIMITS.wallHeight[0], LIMITS.wallHeight[1]),
    pitch: n(p.pitch, LIMITS.pitch[0], LIMITS.pitch[1]),
    eaveOverhang: n(p.eaveOverhang, LIMITS.eaveOverhang[0], LIMITS.eaveOverhang[1]),
    vergeOverhang: n(p.vergeOverhang, LIMITS.vergeOverhang[0], LIMITS.vergeOverhang[1]),
    floor,
    foundation: FOUNDATIONS.includes(p.foundation) ? p.foundation : "post",
    showDrainage: p.showDrainage !== false,
    showRain: p.showRain !== false,
    studCC: frame.studCc,
    joistCC: frame.joistCc,
    rafterCC: n(p.rafterCC, LIMITS.rafterCC[0], LIMITS.rafterCC[1]),
    showJoints: Boolean(p.showJoints),
    showBedroom: Boolean(p.showBedroom),
    showVent: Boolean(p.showVent),
    showInsulation: p.showInsulation !== false,
    showOutlets: Boolean(p.showOutlets),
    showLayout: Boolean(p.showLayout),
    extraRoom: Boolean(p.extraRoom),
    showExtraDoor: Boolean(p.showExtraDoor),
    garageHeat: p.garageHeat === "soe" ? "soe" : "kylm",
    garageFloor: p.garageFloor === "killustik" ? "killustik" : "betoon",
    removedWalls: cleanIds(p.removedWalls),
    addedWalls: cleanWalls(p.addedWalls, n(p.length, LIMITS.length[0], LIMITS.length[1]), width),
    wallPlaces: cleanPlaces(p.wallPlaces, n(p.length, LIMITS.length[0], LIMITS.length[1]), width),
    roofCover: ROOF_COVERS.includes(p.roofCover) ? p.roofCover : "kivi",
    showSolar: Boolean(p.showSolar),
    showStove: Boolean(p.showStove),
    slopeExaggerated: Boolean(p.slopeExaggerated),
    showPlumbing: Boolean(p.showPlumbing),
    showStorage: Boolean(p.showStorage),
    showSauna: Boolean(p.showSauna),
    showGarage: Boolean(p.showGarage),
    showGuest: Boolean(p.showGuest),
    showServices: Boolean(p.showServices),
    showSoil: Boolean(p.showSoil),
    showWell: Boolean(p.showWell),
    showGroundHeat: Boolean(p.showGroundHeat),
    groundLoop: GROUND_LOOPS.includes(p.groundLoop) ? p.groundLoop : "horisontaalne",
    showSmart: Boolean(p.showSmart),
    batteryPlace: BATTERY_PLACES.includes(p.batteryPlace) ? p.batteryPlace : "kuur",
  };
}
