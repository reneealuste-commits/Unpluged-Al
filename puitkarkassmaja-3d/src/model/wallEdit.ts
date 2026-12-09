import type { AddedWall } from "./types";

export const WALL_GRID_MM = 100;
export const WALL_SNAP_MM = 80;
export const WALL_MIN_MM = 400;

export interface PlanPoint {
  x: number;
  z: number;
}

export interface WallLine {
  id: string;
  along: "x" | "z";
  at: number;
  from: number;
  to: number;
}

/** Snap to the 100 mm grid, then to a nearby wall or the outer face. */
export function snapAxis(value: number, guides: number[]): number {
  const grid = Math.round(value / WALL_GRID_MM) * WALL_GRID_MM;
  let best = grid;
  let bestD = WALL_SNAP_MM + 1;
  for (const guide of guides) {
    const distance = Math.abs(value - guide);
    if (distance <= WALL_SNAP_MM && distance < bestD) {
      best = guide;
      bestD = distance;
    }
  }
  return best;
}

export function snapPoint(point: PlanPoint, guidesX: number[], guidesZ: number[]): PlanPoint {
  return { x: snapAxis(point.x, guidesX), z: snapAxis(point.z, guidesZ) };
}

/** Keep the wall horizontal or vertical. The longer travel wins. */
export function lockEnd(start: PlanPoint, raw: PlanPoint, guidesX: number[], guidesZ: number[]): PlanPoint {
  const end = snapPoint(raw, guidesX, guidesZ);
  if (Math.abs(end.x - start.x) >= Math.abs(end.z - start.z)) return { x: end.x, z: start.z };
  return { x: start.x, z: end.z };
}

export function wallFromEnds(start: PlanPoint, end: PlanPoint): Omit<AddedWall, "id"> | null {
  if (start.z === end.z) {
    const from = Math.min(start.x, end.x);
    const to = Math.max(start.x, end.x);
    if (to - from < WALL_MIN_MM) return null;
    return { along: "x", at: start.z, from, to };
  }
  if (start.x === end.x) {
    const from = Math.min(start.z, end.z);
    const to = Math.max(start.z, end.z);
    if (to - from < WALL_MIN_MM) return null;
    return { along: "z", at: start.x, from, to };
  }
  return null;
}

export function wallLength(wall: { from: number; to: number }): number {
  return Math.abs(wall.to - wall.from);
}

export function clampWallAt(along: "x" | "z", at: number, length: number, width: number): number {
  if (along === "x") return Math.min(width - 180, Math.max(180, at));
  return Math.min(length - 180, Math.max(180, at));
}

export function guidesFor(walls: WallLine[], length: number, width: number): { x: number[]; z: number[] } {
  const x = [0, length];
  const z = [0, width];
  for (const wall of walls) {
    if (wall.along === "z") x.push(wall.at);
    else z.push(wall.at);
  }
  return { x, z };
}

/** Distance from a point to a wall line, or null when it misses the segment by a lot. */
export function nearestWall(point: PlanPoint, walls: WallLine[]): { id: string; distance: number } | null {
  let best: { id: string; distance: number } | null = null;
  for (const wall of walls) {
    const along = wall.along === "x" ? point.x : point.z;
    const cross = wall.along === "x" ? point.z : point.x;
    const onSegment = along >= wall.from - 120 && along <= wall.to + 120;
    if (!onSegment) continue;
    const distance = Math.abs(cross - wall.at);
    if (!best || distance < best.distance) best = { id: wall.id, distance };
  }
  return best;
}
