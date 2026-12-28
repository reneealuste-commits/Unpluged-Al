import type { FloorType } from "./types";

/** Boards and insulation are 1200 or 600 mm, so studs stay on that module. */
export const STUD_CC_MM = 600;

/**
 * Simple practice spans for a 45×220 floor joist, in millimetres of piece length.
 * Not a Eurocode check. Tile on a screed is the heavy floor; boards are the light one.
 * The 400 mm column is the next step. Beyond that the section becomes 45×245.
 */
const SPAN_600: Record<FloorType, number> = {
  laud: 4200,
  parkett: 4000,
  laminaat: 4000,
  kork: 4100,
  plaat: 3400,
};

const SPAN_400: Record<FloorType, number> = {
  laud: 4800,
  parkett: 4600,
  laminaat: 4600,
  kork: 4700,
  plaat: 4000,
};

const FLOOR_NAME: Record<FloorType, string> = {
  laud: "laudpõrandat",
  parkett: "parketti",
  laminaat: "laminaati",
  kork: "korkpõrandat",
  plaat: "plaati tasandusvaluga",
};

export interface FrameChoice {
  studCc: number;
  studReason: string;
  joistCc: number;
  joistDepth: number;
  joistName: string;
  /** Piece length the table was checked against. */
  spanMm: number;
  joistReason: string;
}

/** Joists run from the outside wall to the centre wall, so the piece is about half the width. */
export function joistSpanMm(widthMm: number): number {
  return Math.round(widthMm / 2 - 92);
}

/** Rafter depth for Estonian snow, from the sloping length. Spacing never exceeds the figure named here. */
export function chooseRafter(lengthMm: number): { depth: number; cc: number; name: string } {
  if (lengthMm <= 4500) return { depth: 145, cc: 900, name: "Katusesarikad 45x145" };
  if (lengthMm <= 6000) return { depth: 195, cc: 600, name: "Katusesarikad 45x195" };
  return { depth: 245, cc: 400, name: "Katusesarikad 45x245" };
}

/** Interior supports so no floor bay is longer than about 4.2 m. */
export function bearingZs(widthMm: number): number[] {
  const bays = Math.max(1, Math.ceil(widthMm / 4200));
  const zs: number[] = [];
  for (let i = 1; i < bays; i++) zs.push(Math.round((widthMm * i) / bays));
  return zs;
}

export function chooseFrame(widthMm: number, floor: FloorType): FrameChoice {
  const spanMm = joistSpanMm(widthMm);
  const floorName = FLOOR_NAME[floor];
  const studReason = "Postid on 600 mm keskel, sest plaadid ja vill on 1200 või 600 mm laiad.";
  if (spanMm <= SPAN_600[floor]) {
    return {
      studCc: STUD_CC_MM,
      studReason,
      joistCc: 600,
      joistDepth: 220,
      joistName: "Põrandatalad 45x220",
      spanMm,
      joistReason: `Põranda sille on ${spanMm} mm. 45×220 tala kannab ${floorName} 600 mm sammuga. Laetalad on sama sammuga.`,
    };
  }
  if (spanMm <= SPAN_400[floor]) {
    return {
      studCc: STUD_CC_MM,
      studReason,
      joistCc: 400,
      joistDepth: 220,
      joistName: "Põrandatalad 45x220",
      spanMm,
      joistReason: `Põranda sille on ${spanMm} mm. 600 mm sammuga 45×220 ei kanna ${floorName}, seepärast on samm 400 mm. Laetalad järgivad sama sammu.`,
    };
  }
  return {
    studCc: STUD_CC_MM,
    studReason,
    joistCc: 400,
    joistDepth: 245,
    joistName: "Põrandatalad 45x245",
    spanMm,
    joistReason: `Põranda sille on ${spanMm} mm. 45×220 ei kanna ${floorName} ka 400 mm sammuga, seepärast on tala 45×245 ja samm 400 mm.`,
  };
}

export interface PermitInfo {
  footprintM2: number;
  heightMm: number;
  level: "vaba" | "teatis" | "luba";
  title: string;
  detail: string;
}

/** Ehitusseadustik lisa 1, as used for this model: area and ridge height, including the plinth. */
export function permitOf(lengthMm: number, widthMm: number, heightMm: number): PermitInfo {
  const footprintM2 = (lengthMm * widthMm) / 1e6;
  if (heightMm > 5000 || footprintM2 > 60) {
    return {
      footprintM2,
      heightMm,
      level: "luba",
      title: "Ehitusluba",
      detail: "Üle 60 m² või kõrgem kui 5 m.",
    };
  }
  if (footprintM2 > 20) {
    return {
      footprintM2,
      heightMm,
      level: "teatis",
      title: "Ehitusteatis",
      detail: "20–60 m² ja kõrgus kuni 5 m. Teatis ja projekt.",
    };
  }
  return {
    footprintM2,
    heightMm,
    level: "vaba",
    title: "Dokumente ei ole",
    detail: "Kuni 20 m² ja kuni 5 m.",
  };
}
