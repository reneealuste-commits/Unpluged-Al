import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import fontUrl from "../assets/DejaVuSans-subset.ttf?url";
import { nf0, shownSection } from "../format";
import type { HouseModel } from "../model/types";
import { withWaste, type QuantityReport } from "../model/quantities";

async function loadFont(doc: jsPDF) {
  const res = await fetch(fontUrl);
  if (!res.ok) throw new Error("Fonti ei õnnestunud laadida");
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = "";
  const size = 0x8000;
  for (let i = 0; i < bytes.length; i += size) {
    bin += String.fromCharCode(...bytes.subarray(i, i + size));
  }
  doc.addFileToVFS("DejaVuSans.ttf", btoa(bin));
  doc.addFont("DejaVuSans.ttf", "DejaVu", "normal");
  doc.setFont("DejaVu");
}

const tableStyle = {
  styles: { font: "DejaVu", fontStyle: "normal" as const, fontSize: 8, cellPadding: 1.4 },
  margin: { left: 14, right: 14 },
};

export async function downloadPdf(model: HouseModel, report: QuantityReport, wastePct: number) {
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" });
  await loadFont(doc);
  const p = model.params;
  const s = model.stats;
  doc.setFontSize(16);
  doc.text("Puitkarkassmaja lõikeloend", 14, 16);
  doc.setFontSize(10);
  doc.text(
    `Pikkus ${nf0.format(p.length)} mm · laius ${nf0.format(p.width)} mm · sein ${nf0.format(p.wallHeight)} mm · kalle ${p.pitch}° · räästas ${nf0.format(p.eaveOverhang)} mm · põrand ${p.floor} · kadu ${wastePct}%`,
    14,
    23,
  );
  doc.text(
    `Postid ${nf0.format(s.studSpacingMm)} mm · talad ${nf0.format(s.joistSpacingMm)} mm · sarikad ${nf0.format(s.rafterSpacingMm)} mm · põrandast laeni ${nf0.format(s.floorToCeilingMm)} mm`,
    14,
    29,
  );
  doc.text(
    `Puitu ${report.timberVolumeM3.toFixed(3).replace(".", ",")} m³ (${withWaste(report.timberVolumeM3, wastePct).toFixed(3).replace(".", ",")} m³ kaoga) · ${report.timberRunningM.toFixed(1).replace(".", ",")} jm`,
    14,
    35,
  );

  const body: string[][] = [];
  for (const group of report.timber) {
    for (const row of group.rows) {
      const running = (row.lengthMm / 1000) * row.count;
      body.push([
        group.name,
        shownSection(group.name, group.section),
        nf0.format(row.lengthMm),
        nf0.format(row.count),
        running.toFixed(2).replace(".", ","),
        row.volumeM3.toFixed(4).replace(".", ","),
        withWaste(row.volumeM3, wastePct).toFixed(4).replace(".", ","),
      ]);
    }
  }
  autoTable(doc, {
    startY: 40,
    head: [["Nimetus", "Ristlõige", "Pikkus mm", "Tükke", "jm", "m³", `m³ +${wastePct}%`]],
    body,
    ...tableStyle,
    headStyles: { font: "DejaVu", fontStyle: "normal", fillColor: [15, 107, 78], textColor: 255 },
  });

  autoTable(doc, {
    head: [["Plaadid ja kiled", "Tükke", "m²", `m² +${wastePct}%`, "m³", `m³ +${wastePct}%`]],
    body: report.areas.map((area) => [
      area.name,
      nf0.format(area.count),
      area.areaM2.toFixed(2).replace(".", ","),
      withWaste(area.areaM2, wastePct).toFixed(2).replace(".", ","),
      area.volumeM3 > 0 ? area.volumeM3.toFixed(3).replace(".", ",") : "–",
      area.volumeM3 > 0 ? withWaste(area.volumeM3, wastePct).toFixed(3).replace(".", ",") : "–",
    ]),
    ...tableStyle,
    headStyles: { font: "DejaVu", fontStyle: "normal", fillColor: [15, 107, 78], textColor: 255 },
  });

  autoTable(doc, {
    head: [["Avad", "Mõõt", "Tükke"]],
    body: report.openings.map((opening) => [opening.note || "Ava", opening.section, nf0.format(opening.count)]),
    ...tableStyle,
    headStyles: { font: "DejaVu", fontStyle: "normal", fillColor: [90, 70, 48], textColor: 255 },
  });

  const used = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 40;
  if (used > 168) doc.addPage();
  autoTable(doc, {
    startY: used > 168 ? 16 : used + 8,
    head: [["Muu", "m³", `m³ +${wastePct}%`]],
    body: [
      ["Vundament", report.concreteM3.toFixed(2).replace(".", ","), withWaste(report.concreteM3, wastePct).toFixed(2).replace(".", ",")],
      ["Korsten", report.masonryM3.toFixed(2).replace(".", ","), withWaste(report.masonryM3, wastePct).toFixed(2).replace(".", ",")],
    ],
    ...tableStyle,
    headStyles: { font: "DejaVu", fontStyle: "normal", fillColor: [90, 98, 102], textColor: 255 },
  });

  doc.save("puitkarkassmaja-loikeloend.pdf");
}
