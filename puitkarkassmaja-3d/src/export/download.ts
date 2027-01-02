import { csvNum } from "../format";
import type { HouseModel } from "../model/types";
import { withWaste, type QuantityReport } from "../model/quantities";

function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCsv(model: HouseModel, report: QuantityReport, wastePct: number) {
  const p = model.params;
  const rows: string[][] = [
    ["Puitkarkassmaja lõikeloend"],
    ["Pikkus_mm", String(p.length)],
    ["Laius_mm", String(p.width)],
    ["Seina_kõrgus_mm", String(p.wallHeight)],
    ["Kalle_kraadi", String(p.pitch)],
    ["Räästa_mm", String(p.eaveOverhang)],
    ["Viilu_mm", String(p.vergeOverhang)],
    ["Porrandatyyp", p.floor],
    ["Postide_samm_mm", String(p.studCC)],
    ["Talade_samm_mm", String(p.joistCC)],
    ["Sarikate_samm_mm", String(p.rafterCC)],
    ["Kadu_protsent", String(wastePct)],
    [],
    ["Puit"],
    ["Nimetus", "Ristlõige", "Pikkus_mm", "Tükke", "Jooksvad_m", "m3", "Jooksvad_m_kaoga", "m3_kaoga"],
  ];
  for (const group of report.timber) {
    for (const row of group.rows) {
      const running = (row.lengthMm / 1000) * row.count;
      const volume = row.volumeM3;
      rows.push([
        group.name,
        group.name.match(/\d+x\d+/)?.[0] ?? group.section,
        String(row.lengthMm),
        String(row.count),
        csvNum(running, 2),
        csvNum(volume, 4),
        csvNum(withWaste(running, wastePct), 2),
        csvNum(withWaste(volume, wastePct), 4),
      ]);
    }
  }
  rows.push([]);
  rows.push(["Plaadid, kiled, soojustus ja katus"]);
  rows.push(["Nimetus", "Tüüp", "Tükke", "m2", "m3", "m2_kaoga", "m3_kaoga"]);
  for (const area of report.areas) {
    rows.push([
      area.name,
      area.kind,
      String(area.count),
      csvNum(area.areaM2, 2),
      csvNum(area.volumeM3, 3),
      csvNum(withWaste(area.areaM2, wastePct), 2),
      csvNum(withWaste(area.volumeM3, wastePct), 3),
    ]);
  }
  rows.push([]);
  rows.push(["Avad"]);
  rows.push(["Märkus", "Mõõt", "Tükke"]);
  for (const opening of report.openings) {
    rows.push([opening.note, opening.section, String(opening.count)]);
  }
  rows.push([]);
  rows.push(["Vundament_m3", csvNum(report.concreteM3, 3), csvNum(withWaste(report.concreteM3, wastePct), 3)]);
  rows.push(["Korsten_m3", csvNum(report.masonryM3, 3), csvNum(withWaste(report.masonryM3, wastePct), 3)]);
  rows.push(["Puit_kokku_tk", String(report.timberCount)]);
  rows.push(["Puit_jm", csvNum(report.timberRunningM, 2), csvNum(withWaste(report.timberRunningM, wastePct), 2)]);
  rows.push(["Puit_m3", csvNum(report.timberVolumeM3, 3), csvNum(withWaste(report.timberVolumeM3, wastePct), 3)]);

  const text = rows.map((row) => row.join(";")).join("\n");
  downloadBlob("puitkarkassmaja-loikeloend.csv", new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }));
}
