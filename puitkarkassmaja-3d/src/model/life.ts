import type { Params } from "./types";

export interface LifeInput {
  age: number;
  stuff: number;
  cars: number;
  kids: number;
  preset?: "paar" | "pere" | "pension";
}

/** What the life panel turns on. A family gets a second floor; a couple stays permit-free. */
export function lifePatch(input: LifeInput): Partial<Params> {
  const family = input.preset === "pere" || (input.preset == null && input.kids >= 2);
  const older = input.preset === "pension" || (input.preset == null && input.age >= 65 && !family);
  return {
    length: family ? 9000 : 5000,
    width: family ? 7200 : 4000,
    wallHeight: family ? 2500 : 2300,
    pitch: family ? 42 : 40,
    showSauna: family,
    showGarage: family || input.cars >= 2,
    garageHeat: family ? "soe" : "kylm",
    garageFloor: input.cars >= 2 && !family ? "killustik" : "betoon",
    showGuest: older || input.preset === "pension",
    showExtraDoor: older,
    extraRoom: family || input.kids >= 1 || older,
    showLayout: family || input.kids >= 1 || older,
    showStorage: family || input.stuff >= 3 || older,
    showBedroom: family || older,
    removedWalls: [],
    addedWalls: [],
    wallPlaces: [],
  };
}

export function appliedSummary(params: { length: number; showSauna: boolean; showGarage: boolean; garageHeat: string; garageFloor: string; showGuest: boolean; extraRoom: boolean; showStorage: boolean; showExtraDoor: boolean }): string[] {
  return [
    params.length >= 8000
      ? "Maja on 9×7,2 m, et teine korrus ja trepp ära mahuksid."
      : "Maja on 5×4 m. See on ühekordne ja mahub ehitusloata mõõtu.",
    params.showSauna ? "Saun on sees." : "Sauna ei ole.",
    params.showGarage
      ? `Garaaž on sees, ${params.garageHeat === "soe" ? "köetav" : "kütmata"}, ${params.garageFloor === "killustik" ? "killustikpõrand" : "betoonpõrand"}.`
      : "Garaaži ei ole.",
    params.showGuest ? "Külalistetuba on sees." : "",
    params.extraRoom ? "Kabinet on elutoa otsas." : "",
    params.showStorage ? "Panipaik ja kuur on sees." : "",
    params.showExtraDoor ? "Tagauks on sees." : "",
  ].filter(Boolean);
}

export function lifeSummary(input: LifeInput): string[] {
  const patch = lifePatch(input);
  const lines = [
    patch.length === 9000
      ? "Maja kasvab 9×7,2 m peale, et teine korrus ja trepp ära mahuksid."
      : "Maja jääb 5×4 m peale. See on ühekordne ja mahub ehitusloata mõõtu.",
    patch.showSauna ? "Saun on sees." : "Sauna ei ole.",
    patch.showGarage
      ? `Garaaž on sees, ${patch.garageHeat === "soe" ? "köetav" : "kütmata"}, ${patch.garageFloor === "killustik" ? "killustikpõrand" : "betoonpõrand"}.`
      : "Garaaži ei ole.",
    patch.showGuest ? "Külalistetuba ja oma uks on sees." : "",
    patch.extraRoom ? "Kabinet on elutoa otsas." : "",
    patch.showStorage ? "Panipaik ja kuur on sees." : "",
  ];
  return lines.filter(Boolean);
}
