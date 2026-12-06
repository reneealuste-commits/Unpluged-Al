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
export function makeLevels(wallHeight: number): Levels {
  const yAlu0 = 0;
  const yAlu1 = 100;
  const yJoist0 = 100;
  const yJoist1 = 300;
  const yBatt0 = 300;
  const yBatt1 = 325;
  const yFl0 = 325;
  const yFl1 = 353;
  const yBp0 = 353;
  const yBp1 = 403;
  const yStud0 = 403;
  const yStud1 = 403 + wallHeight;
  const yWallTop = yStud1 + 100;
  const yCeil1 = yWallTop;
  const yCeil0 = yWallTop - 200;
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
