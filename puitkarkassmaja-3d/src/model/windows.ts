import type { WallId, WindowInfo } from "./types";

export interface PlacedWindow {
  id: string;
  wall: WallId;
  floor: 1 | 2;
  at: number;
  width: number;
  height: number;
  sill: number;
  room: string;
  role?: "erker" | "viil";
}

interface Block { at: number; width: number }

/** Push a window along the wall until it clears corners and the given blocks. */
export function clampAlong(at: number, width: number, min: number, max: number, blocks: Block[]): number {
  const limit = Math.max(min, max - width);
  let x = Math.min(Math.max(at, min), limit);
  for (const block of [...blocks].sort((a, b) => a.at - b.at)) {
    const gap = 150;
    if (x + width <= block.at - gap || x >= block.at + block.width + gap) continue;
    const before = block.at - gap - width;
    const after = block.at + block.width + gap;
    const pick = before >= min ? before : after;
    x = Math.min(Math.max(pick, min), limit);
  }
  return x;
}

export function defaultWindows(input: {
  L: number;
  W: number;
  hallEnd: number;
  bayX: number;
  bayW: number;
  bayH: number;
  baySill: number;
  bath0: number;
  bath1: number;
  wallH: number;
  winH: number;
}): PlacedWindow[] {
  const { L, W, hallEnd, wallH } = input;
  const centered = (
    id: string,
    wall: WallId,
    floor: 1 | 2,
    x0: number,
    x1: number,
    want: number,
    sill: number,
    height: number,
    room: string,
    role?: PlacedWindow["role"],
  ): PlacedWindow | null => {
    const span = x1 - x0;
    const width = Math.min(want, span - 200);
    const head = Math.min(height, wallH - sill - 220);
    if (width < 420 || head < 360) return null;
    return { id, wall, floor, at: x0 + (span - width) / 2, width, height: head, sill, room, role };
  };
  const list: Array<PlacedWindow | null> = [
    centered("w-esik", "ees", 1, 280, Math.min(hallEnd, input.bayX) - 160, 1000, 900, Math.min(1100, input.winH), "Esik"),
    centered("w-tehn", "taga", 1, 240, input.bath0 - 80, 800, 1100, 700, "Tehnoruum"),
    centered("w-vann", "taga", 1, input.bath0 + 80, input.bath1 - 80, 600, 1500, 500, "Vannituba"),
    centered("w-magamis", "taga", 1, input.bath1 + 80, L - 280, 1200, 800, 1200, "Magamistuba"),
    centered("w-kook-ida", "parem", 1, 200, W / 2 - 180, 900, 900, 1100, "Elutuba"),
    centered("w-magamis-ida", "parem", 1, W / 2 + 200, W - 240, 900, 800, 1100, "Magamistuba"),
    centered("w-kook-laas", "vasak", 1, 1100, W / 2 - 160, 800, 900, 1100, "Esik"),
    {
      id: "w-erker",
      wall: "ees",
      floor: 1,
      at: input.bayX,
      width: input.bayW,
      height: input.bayH,
      sill: input.baySill,
      room: "Elutuba",
      role: "erker",
    },
    { id: "w-viil-v", wall: "vasak", floor: 2, at: W / 2 - 400, width: 800, height: 1000, sill: 800, room: "Esik", role: "viil" },
    { id: "w-viil-p", wall: "parem", floor: 2, at: W / 2 - 450, width: 900, height: 1100, sill: 700, room: "Magamistuba", role: "viil" },
  ];
  void L;
  return list.filter((item): item is PlacedWindow => item != null);
}

export function wallSpan(wall: WallId, L: number, W: number): number {
  return wall === "ees" || wall === "taga" ? L : W;
}

export function windowInfoOf(win: PlacedWindow, wallLength: number, editable = true): WindowInfo {
  const margin = win.role === "erker" ? 180 : 220;
  return {
    id: win.id,
    wall: win.wall,
    floor: win.floor === 2 ? "2" : "1",
    room: win.room,
    at: Math.round(win.at),
    widthMm: Math.round(win.width),
    heightMm: Math.round(win.height),
    sillMm: Math.round(win.sill),
    unit: `${Math.round(win.width)}×${Math.round(win.height)}`,
    rough: `${Math.round(win.width + 80)}×${Math.round(win.height + 80)}`,
    role: win.role,
    editable,
    minAt: margin,
    maxAt: Math.max(margin, Math.round(wallLength - win.width - margin)),
  };
}
