import type { FrameChoice, PermitInfo } from "./spacing";

export type LayerId =
  | "vundament"
  | "porand"
  | "seinad"
  | "lagi"
  | "korrus"
  | "katus"
  | "terrass"
  | "margruum"
  | "aknad"
  | "kiled";

/** Draw bucket. Sheets of a host layer explode a step further than the frame. */
export type Pile =
  | "vundament"
  | "porand"
  | "porand-kile"
  | "seinad"
  | "seinad-kile"
  | "seinad-klaas"
  | "lagi"
  | "lagi-kile"
  | "korrus"
  | "korrus-kile"
  | "katus"
  | "katus-kile"
  | "terrass"
  | "margruum"
  | "aknad";

export type Kind =
  | "timber"
  | "sheet"
  | "membrane"
  | "insulation"
  | "roofing"
  | "concrete"
  | "masonry"
  | "opening";

export type FloorType = "laud" | "parkett" | "laminaat" | "kork" | "plaat";
export type RoofCover = "kivi" | "plekk" | "bituumen";
export type GroundLoop = "horisontaalne" | "vertikaalne";
export type BatteryPlace = "kuur" | "maa";
export type FoundationKind = "post" | "lint" | "plaat";
export type GarageHeat = "kylm" | "soe";
export type GarageFloor = "betoon" | "killustik";

/** A non-load-bearing wall the user added. Millimetres, house axes. */
export interface AddedWall {
  id: string;
  along: "x" | "z";
  at: number;
  from: number;
  to: number;
}

/** Moved position of a built-in interior wall. `at` is the same axis as AddedWall. */
export interface WallPlace {
  id: string;
  at: number;
}

export interface Params {
  /** Maja pikkus, mm, välisseina välispinnast. */
  length: number;
  /** Maja laius, mm. */
  width: number;
  /** Välisseina posti pikkus alumise ja ülemise vöö vahel, mm. */
  wallHeight: number;
  /** Katuse kalle, kraadi. */
  pitch: number;
  /** Räästa horisontaalne üleulatus, mm. */
  eaveOverhang: number;
  /** Viilu horisontaalne üleulatus, mm. */
  vergeOverhang: number;
  studCC: number;
  joistCC: number;
  rafterCC: number;
  floor: FloorType;
  /** Piers, a hollow strip, or a slab. */
  foundation: FoundationKind;
  /** Generic fasteners and seals. Off until the user asks to see the joints. */
  showJoints: boolean;
  /** Bed and wardrobe in the ground-floor bedroom. */
  showBedroom: boolean;
  /** Supply and extract ducts under the ceiling. */
  showVent: boolean;
  /** Cavity insulation. On by default; turning it off removes the batts from the model and the cut list. */
  showInsulation: boolean;
  /** One ordinary socket in each room. */
  showOutlets: boolean;
  /** Colored floor patches that name the rooms. */
  showLayout: boolean;
  /** Split the living room with one extra partition. */
  extraRoom: boolean;
  /** A second exterior door on the back wall, with its own framing. */
  showExtraDoor: boolean;
  /** Unheated garage, or insulation in the garage walls. */
  garageHeat: GarageHeat;
  /** Garage floor: a concrete slab or a gravel bed. */
  garageFloor: GarageFloor;
  /** Interior wall ids the user has removed. */
  removedWalls: string[];
  /** Partitions the user has added. */
  addedWalls: AddedWall[];
  /** New position of a built-in interior wall. */
  wallPlaces: WallPlace[];
  /** Outer roof covering. The layers under it stay the same. */
  roofCover: RoofCover;
  /** Standard modules on the front slope, which faces south when the front faces south. */
  showSolar: boolean;
  /** Heat-storing masonry stove at the chimney, electric heat only in the wet room. */
  showStove: boolean;
  /** Draw the wet-room fall steeper so it can be seen. The real slope stays 1:100 and 1:50. */
  slopeExaggerated: boolean;
  /** Cold and hot pipes, drains, and a water heater in the technical room. */
  showPlumbing: boolean;
  /** Perimeter drainage and inspection wells. */
  showDrainage: boolean;
  /** Gutters, downspouts and an underground rain collector. */
  showRain: boolean;
  /** A shelf indoors and a separate timber tool shed. */
  showStorage: boolean;
  showSauna: boolean;
  showGarage: boolean;
  showGuest: boolean;
  /** Pipes, a septic tank and a stormwater well under the plot. */
  showServices: boolean;
  /** Typical soil layers, gravel and a drainage pipe under and around the house. */
  showSoil: boolean;
  /** A groundwater sheet and a drilled well. */
  showWell: boolean;
  /** A schematic ground-source loop in the yard or a shortened borehole. */
  showGroundHeat: boolean;
  groundLoop: GroundLoop;
  /** Floor heat on cheap hours, and an outdoor battery with a little house air. */
  showSmart: boolean;
  batteryPlace: BatteryPlace;
}

export interface BoxPart {
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number, number];
  color: string;
  glass?: boolean;
}

export interface PrismPart {
  position: [number, number, number];
  rotation: [number, number, number];
  /** Meters. Base along local X, height along local Y, thickness along local Z. */
  base: number;
  height: number;
  depth: number;
  color: string;
}

export interface Member {
  id: string;
  /** Exact Estonian label from the diagram, or a documented addition. */
  name: string;
  layer: LayerId;
  pile: Pile;
  kind: Kind;
  /** Cross-section "50x150" or opening "900×2100". */
  section: string;
  lengthMm?: number;
  areaM2?: number;
  volumeM3: number;
  treated?: boolean;
  note?: string;
  /** Stable id for an editable window, so the editor survives a rebuild. */
  ref?: string;
  color: string;
  boxes: BoxPart[];
  prisms: PrismPart[];
}

export type WallId = "ees" | "taga" | "vasak" | "parem";

export interface HouseStats {
  ridgeHeightMm: number;
  floorToCeilingMm: number;
  rafterLengthMm: number;
  floorSpanMm: number;
  studSpacingMm: number;
  joistSpacingMm: number;
  rafterSpacingMm: number;
  kneeHeightMm: number;
  collarHeightMm: number;
  memberCount: number;
  timberVolumeM3: number;
}

export interface StairInfo {
  riseMm: number;
  goingMm: number;
  twoRPlusG: number;
  pitchDeg: number;
  headroomMm: number;
  steps: number;
  layout: string;
  warning?: string;
}

export interface WindowInfo {
  id: string;
  wall: WallId;
  floor: string;
  room: string;
  at: number;
  widthMm: number;
  heightMm: number;
  sillMm: number;
  unit: string;
  rough: string;
  role?: "erker" | "viil" | "kulg";
  editable: boolean;
  minAt: number;
  maxAt: number;
}

export interface DaylightWindow {
  wall: WallId;
  widthMm: number;
  heightMm: number;
  sillMm: number;
  depthMm: number;
}

export interface DaylightRoom {
  name: string;
  floor: "1" | "2";
  areaM2: number;
  windows: DaylightWindow[];
}

export interface JointFocus {
  id: string;
  label: string;
  text: string;
  /** Metres in house space, before the facing rotation. */
  target: [number, number, number];
  eye: [number, number, number];
  /** Member names to keep. A piece must also sit near the target. */
  keep: string[];
}

export interface HouseModel {
  members: Member[];
  params: Params;
  camera: [number, number, number];
  target: [number, number, number];
  warnings: string[];
  stats: HouseStats;
  stair: StairInfo;
  windows: WindowInfo[];
  daylight: DaylightRoom[];
  joints: JointFocus[];
  /** How many 1134×1722 mm modules fit on the front slope, chimney avoided. */
  solarCount: number;
  /** False when the stair and the attic rooms do not fit. The roof stays. */
  upperStorey: boolean;
  upperNote: string;
  permit: PermitInfo;
  frame: FrameChoice;
  stove: {
    lengthMm: number;
    depthMm: number;
    heightMm: number;
    massTonnes: number;
    brickCount: number;
    chimneyM: number;
    brackets: number;
  } | null;
  /** Interior walls that can be drawn, moved, removed or put back. */
  interiorWalls: Array<{
    id: string;
    label: string;
    bearing: boolean;
    present: boolean;
    along: "x" | "z";
    at: number;
    from: number;
    to: number;
  }>;
}

export const LAYER_ORDER: { id: LayerId; label: string; short: string }[] = [
  { id: "vundament", label: "Vundament ja alustala", short: "Vundament" },
  { id: "porand", label: "Põrand", short: "Põrand" },
  { id: "seinad", label: "Seinad", short: "Seinad" },
  { id: "lagi", label: "Lagi", short: "Lagi" },
  { id: "korrus", label: "Teine korrus", short: "2. korrus" },
  { id: "katus", label: "Katus", short: "Katus" },
  { id: "terrass", label: "Terrass", short: "Terrass" },
  { id: "margruum", label: "Märgruum", short: "Märgruum" },
  { id: "aknad", label: "Aknad", short: "Aknad" },
  { id: "kiled", label: "Plaadid ja kiled", short: "Plaadid" },
];

export const PILE_OFFSET: Record<Pile, [number, number, number]> = {
  vundament: [0, 0, 0],
  porand: [0, 0.55, 0],
  "porand-kile": [0, 0.28, 0],
  seinad: [0, 1.2, 0],
  "seinad-kile": [0, 1.7, 0],
  "seinad-klaas": [0, 1.2, 0],
  lagi: [0, 1.85, 0],
  "lagi-kile": [0, 2.15, 0],
  korrus: [0, 2.7, 0],
  "korrus-kile": [0, 3.05, 0],
  katus: [0, 3.7, 0],
  "katus-kile": [0, 4.25, 0],
  terrass: [-0.85, 0.55, -0.35],
  margruum: [0.55, 1.35, 0.35],
  aknad: [0, 1.2, 0],
};

export const PILE_OPACITY: Record<Pile, number> = {
  vundament: 0.82,
  porand: 0.55,
  "porand-kile": 0.22,
  seinad: 0.5,
  "seinad-kile": 0.18,
  "seinad-klaas": 0.34,
  lagi: 0.5,
  "lagi-kile": 0.18,
  korrus: 0.55,
  "korrus-kile": 0.2,
  katus: 0.52,
  "katus-kile": 0.22,
  terrass: 0.58,
  margruum: 0.72,
  aknad: 0.85,
};
