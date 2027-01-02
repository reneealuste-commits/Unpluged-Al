export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function segmentLengths(length: number, max = 5400): number[] {
  const L = Math.max(0, Math.round(length));
  if (L < 2) return [];
  if (L <= max) return [L];
  const n = Math.ceil(L / max);
  const base = Math.floor(L / n);
  const rem = L - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
}

/** Inclusive start, exclusive end pieces along a directed run. */
export function runs(start: number, end: number, max = 5400): Array<[number, number]> {
  const dir = end >= start ? 1 : -1;
  const segs = segmentLengths(Math.abs(end - start), max);
  let cursor = start;
  const out: Array<[number, number]> = [];
  for (const len of segs) {
    const next = cursor + dir * len;
    out.push(dir > 0 ? [cursor, next] : [next, cursor]);
    cursor = next;
  }
  return out;
}

/** Remove [h0, h1] from [s, e]. */
export function cutSpan(s: number, e: number, h0: number, h1: number): Array<[number, number]> {
  const a = Math.min(s, e);
  const b = Math.max(s, e);
  const c = Math.min(h0, h1);
  const d = Math.max(h0, h1);
  if (b - a < 2) return [];
  if (d <= a + 1 || c >= b - 1) return [[a, b]];
  const out: Array<[number, number]> = [];
  if (c > a + 2) out.push([a, Math.min(c, b)]);
  if (d < b - 2) out.push([Math.max(d, a), b]);
  return out.filter(([u, v]) => v - u > 2);
}

export function gridCenters(start: number, end: number, cc: number): { centers: number[]; step: number } {
  if (!(end > start)) return { centers: [(start + end) / 2], step: cc };
  const n = Math.max(1, Math.ceil((end - start) / Math.max(cc, 1) - 1e-6));
  const step = (end - start) / n;
  const centers: number[] = [];
  for (let i = 0; i <= n; i++) centers.push(start + i * step);
  return { centers, step };
}

export function overlaps(a0: number, a1: number, b0: number, b1: number): boolean {
  return Math.min(a1, b1) - Math.max(a0, b0) > 1;
}

export function subtractOne(r: Rect, h: Rect): Rect[] {
  const x1 = Math.max(r.x, h.x);
  const y1 = Math.max(r.y, h.y);
  const x2 = Math.min(r.x + r.w, h.x + h.w);
  const y2 = Math.min(r.y + r.h, h.y + h.h);
  if (x2 - x1 < 1 || y2 - y1 < 1) return [r];
  const out: Rect[] = [];
  if (y1 - r.y > 1) out.push({ x: r.x, y: r.y, w: r.w, h: y1 - r.y });
  if (r.y + r.h - y2 > 1) out.push({ x: r.x, y: y2, w: r.w, h: r.y + r.h - y2 });
  const midH = y2 - y1;
  if (x1 - r.x > 1) out.push({ x: r.x, y: y1, w: x1 - r.x, h: midH });
  if (r.x + r.w - x2 > 1) out.push({ x: x2, y: y1, w: r.x + r.w - x2, h: midH });
  return out;
}

export function subtractRects(base: Rect, holes: Rect[]): Rect[] {
  let rects = [base];
  for (const hole of holes) {
    const next: Rect[] = [];
    for (const r of rects) next.push(...subtractOne(r, hole));
    rects = next;
  }
  return rects.filter((r) => r.w > 2 && r.h > 2);
}
