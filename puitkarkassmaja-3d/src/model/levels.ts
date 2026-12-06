export interface Levels {
  yAlu0: number;
  yAlu1: number;
  yJoist0: number;
  yJoist1: number;
  yBatt0: number;
  yBatt1: number;
  yFl0: number;
  yFl1: number;
  yBp0: number;
  yBp1: number;
  yStud0: number;
  yStud1: number;
  yWallTop: number;
  yCeil0: number;
  yCeil1: number;
  yFound0: number;
  yFound1: number;
}

/** Vertical stack in millimetres. Foundation top is y = 0; ground is yFound0. */
export function makeLevels(wallHeight: number, finishAboveJoist = 53, joistH = 220): Levels {
  const yAlu0 = 0;
  const yAlu1 = 45;
  const yJoist0 = yAlu1;
  const yJoist1 = yJoist0 + joistH;
  const yFl0 = yJoist1;
  const yFl1 = yJoist1 + finishAboveJoist;
  const yBatt0 = yJoist1;
  const yBatt1 = yJoist1 + Math.min(25, finishAboveJoist);
  const yBp0 = yFl1;
  const yBp1 = yFl1 + 45;
  const yStud0 = yBp1;
  const yStud1 = yStud0 + wallHeight;
  const yWallTop = yStud1 + 90;
  const yCeil1 = yWallTop;
  const yCeil0 = yWallTop - 195;
  return {
    yAlu0,
    yAlu1,
    yJoist0,
    yJoist1,
    yBatt0,
    yBatt1,
    yFl0,
    yFl1,
    yBp0,
    yBp1,
    yStud0,
    yStud1,
    yWallTop,
    yCeil0,
    yCeil1,
    yFound0: -500,
    yFound1: 0,
  };
}
