export const nf0 = new Intl.NumberFormat("et-EE", { maximumFractionDigits: 0 });
export const nf1 = new Intl.NumberFormat("et-EE", { maximumFractionDigits: 1 });
export const nf2 = new Intl.NumberFormat("et-EE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const nf3 = new Intl.NumberFormat("et-EE", { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export function prettySection(section: string): string {
  return section.replace(/x/g, "×");
}

export function csvNum(n: number, digits = 2): string {
  return n.toFixed(digits).replace(".", ",");
}
