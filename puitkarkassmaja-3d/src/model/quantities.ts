import type { Kind, Member } from "./types";

export interface TimberRow {
  lengthMm: number;
  count: number;
  exampleId: string;
  volumeM3: number;
}

export interface TimberGroup {
  name: string;
  section: string;
  treated: boolean;
  rows: TimberRow[];
  count: number;
  runningM: number;
  volumeM3: number;
}

export interface AreaGroup {
  name: string;
  kind: Kind;
  section: string;
  areaM2: number;
  volumeM3: number;
  runningM: number;
  count: number;
  exampleId: string;
}

export interface OpeningGroup {
  section: string;
  note: string;
  count: number;
  exampleId: string;
}

export interface QuantityReport {
  timber: TimberGroup[];
  areas: AreaGroup[];
  openings: OpeningGroup[];
  concreteM3: number;
  masonryM3: number;
  timberCount: number;
  timberRunningM: number;
  timberVolumeM3: number;
}

export function identityKey(m: Member): string {
  if (m.kind === "timber" || m.kind === "concrete" || m.kind === "masonry") {
    return `${m.kind}|${m.name}|${m.section}|${m.lengthMm ?? 0}`;
  }
  if (m.kind === "opening") return `opening|${m.name}|${m.section}|${m.note ?? ""}`;
  const area = Math.round((m.areaM2 ?? 0) * 100) / 100;
  return `${m.kind}|${m.name}|${m.section}|${area}`;
}

export function identicalCount(members: Member[], member: Member): number {
  const key = identityKey(member);
  let n = 0;
  for (const m of members) if (identityKey(m) === key) n++;
  return n;
}

export function computeQuantities(members: Member[]): QuantityReport {
  const timberMap = new Map<string, TimberGroup>();
  const areaMap = new Map<string, AreaGroup>();
  const openingMap = new Map<string, OpeningGroup>();
  let concreteM3 = 0;
  let masonryM3 = 0;

  for (const m of members) {
    if (m.kind === "timber") {
      const key = `${m.name}|${m.section}`;
      let group = timberMap.get(key);
      if (!group) {
        group = {
          name: m.name,
          section: m.section,
          treated: Boolean(m.treated) || m.name.includes("immutatud"),
          rows: [],
          count: 0,
          runningM: 0,
          volumeM3: 0,
        };
        timberMap.set(key, group);
      }
      const len = m.lengthMm ?? 0;
      let row = group.rows.find((r) => r.lengthMm === len);
      if (!row) {
        row = { lengthMm: len, count: 0, exampleId: m.id, volumeM3: 0 };
        group.rows.push(row);
      }
      row.count += 1;
      row.volumeM3 += m.volumeM3;
      group.count += 1;
      group.runningM += len / 1000;
      group.volumeM3 += m.volumeM3;
    } else if (m.kind === "sheet" || m.kind === "membrane" || m.kind === "insulation" || m.kind === "roofing") {
      const key = `${m.kind}|${m.name}`;
      let group = areaMap.get(key);
      if (!group) {
        group = {
          name: m.name,
          kind: m.kind,
          section: m.section,
          areaM2: 0,
          volumeM3: 0,
          runningM: 0,
          count: 0,
          exampleId: m.id,
        };
        areaMap.set(key, group);
      }
      group.areaM2 += m.areaM2 ?? 0;
      group.volumeM3 += m.volumeM3;
      group.runningM += (m.lengthMm ?? 0) / 1000;
      group.count += 1;
    } else if (m.kind === "opening") {
      const key = `${m.section}|${m.note ?? ""}`;
      let group = openingMap.get(key);
      if (!group) {
        group = { section: m.section, note: m.note ?? "", count: 0, exampleId: m.id };
        openingMap.set(key, group);
      }
      group.count += 1;
    } else if (m.kind === "concrete") {
      concreteM3 += m.volumeM3;
    } else if (m.kind === "masonry") {
      masonryM3 += m.volumeM3;
    }
  }

  const timber = [...timberMap.values()]
    .map((g) => ({ ...g, rows: [...g.rows].sort((a, b) => b.lengthMm - a.lengthMm) }))
    .sort((a, b) => b.volumeM3 - a.volumeM3);
  const areas = [...areaMap.values()].sort((a, b) => b.areaM2 - a.areaM2);
  const openings = [...openingMap.values()].sort((a, b) => b.count - a.count);

  return {
    timber,
    areas,
    openings,
    concreteM3,
    masonryM3,
    timberCount: timber.reduce((s, g) => s + g.count, 0),
    timberRunningM: timber.reduce((s, g) => s + g.runningM, 0),
    timberVolumeM3: timber.reduce((s, g) => s + g.volumeM3, 0),
  };
}

export function withWaste(value: number, wastePct: number): number {
  return value * (1 + wastePct / 100);
}
