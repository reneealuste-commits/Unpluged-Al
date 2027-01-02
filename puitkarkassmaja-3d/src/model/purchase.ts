import type { Member } from "./types";

const STOCK = [3000, 4200, 4800, 6000];
const KERF = 4;

export interface PurchaseRow {
  group: string;
  text: string;
}

/** First-fit decreasing into the shortest stock that can take the piece. */
export function purchaseList(members: Member[]): PurchaseRow[] {
  const rows: PurchaseRow[] = [];
  const timber = new Map<string, number[]>();
  for (const member of members) {
    if (member.kind !== "timber" || !member.lengthMm) continue;
    const key = member.name.replace(/\s+\d+x\d+.*/, "") + " " + (member.name.match(/\d+x\d+/)?.[0] ?? member.section);
    const list = timber.get(key) ?? [];
    list.push(member.lengthMm);
    timber.set(key, list);
  }
  for (const [name, pieces] of timber) {
    const bins: Array<{ stock: number; left: number }> = [];
    for (const length of [...pieces].sort((a, b) => b - a)) {
      const fit = bins.find((bin) => bin.left >= length + KERF);
      if (fit) {
        fit.left -= length + KERF;
        continue;
      }
      const stock = STOCK.find((item) => item >= length) ?? 6000;
      bins.push({ stock, left: stock - length - KERF });
    }
    const counts = new Map<number, number>();
    for (const bin of bins) counts.set(bin.stock, (counts.get(bin.stock) ?? 0) + 1);
    for (const [stock, count] of [...counts].sort((a, b) => a[0] - b[0])) {
      rows.push({ group: "Puit", text: `${name} — ${count} tk × ${(stock / 1000).toFixed(1).replace(".", ",")} m` });
    }
  }
  const sheets = members.filter((member) => member.kind === "sheet" && member.areaM2);
  const bySheet = new Map<string, number>();
  for (const sheet of sheets) bySheet.set(sheet.name, (bySheet.get(sheet.name) ?? 0) + (sheet.areaM2 ?? 0));
  for (const [name, area] of bySheet) {
    const count = Math.max(1, Math.ceil(area / 2.88));
    rows.push({ group: "Plaadid", text: `${name} — ${count} plaati, kokku ${area.toFixed(1).replace(".", ",")} m²` });
  }
  const wool = new Map<string, number>();
  for (const member of members) {
    if (member.kind !== "insulation" || !member.areaM2) continue;
    const thick = member.section;
    wool.set(thick, (wool.get(thick) ?? 0) + member.areaM2);
  }
  for (const [thick, area] of wool) {
    rows.push({ group: "Soojustus", text: `Vill ${thick} — ${Math.ceil(area / 5)} pakki, ${area.toFixed(1).replace(".", ",")} m²` });
  }
  const films = members.filter((member) => member.kind === "membrane").reduce((sum, member) => sum + (member.areaM2 ?? 0), 0);
  if (films > 0) rows.push({ group: "Kiled", text: `Kiled ja tõkked — ${Math.ceil((films * 1.15) / 50)} rulli, ülekate arvestatud` });
  const piles = members.filter((member) => member.name === "Kruvivai").length;
  if (piles) rows.push({ group: "Vundament", text: `Kruvivaiad — ${piles} tk` });
  const gutters = members.filter((member) => member.name === "Vihmaveerenn").reduce((sum, member) => sum + (member.lengthMm ?? 0), 0);
  if (gutters) rows.push({ group: "Tehnosüsteemid", text: `Vihmaveerenn — ${(gutters / 1000).toFixed(1).replace(".", ",")} m` });
  const pipes = members.filter((member) => /toru|Toru|kanal|Kanal|Drenaaž|Sadevee/.test(member.name)).reduce((sum, member) => sum + (member.lengthMm ?? 0), 0);
  if (pipes) rows.push({ group: "Tehnosüsteemid", text: `Torud ja kanalid — ${(pipes / 1000).toFixed(1).replace(".", ",")} m` });
  return rows;
}
