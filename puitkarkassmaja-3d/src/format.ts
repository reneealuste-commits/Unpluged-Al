export const nf0 = new Intl.NumberFormat("et-EE", { maximumFractionDigits: 0 });
export const nf1 = new Intl.NumberFormat("et-EE", { maximumFractionDigits: 1 });
export const nf2 = new Intl.NumberFormat("et-EE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const nf3 = new Intl.NumberFormat("et-EE", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export function prettySection(section: string): string {
  return section.replace(/x/g, "×");
}

/** The size written in the piece name is the planed size. Nominal book sizes stay out of the card and the exports. */
export function shownSection(name: string, section: string): string {
  const hit = name.match(/(\d+)\s*[x×]\s*(\d+)/);
  if (hit) return `${hit[1]}×${hit[2]}`;
  return prettySection(section);
}

export function csvNum(n: number, digits = 2): string {
  return n.toFixed(digits).replace(".", ",");
}
