import { describe, expect, it } from "vitest";
import { DEFAULT_PARAMS } from "./constants";
import { generateHouse } from "./generate";
import { computeQuantities, withWaste } from "./quantities";
import { solarPosition } from "./sun";
import type { FloorType } from "./types";
import type { PlacedWindow } from "./windows";

const NAMES = [
  "Katusesarikad 45x145",
  "Aluskate",
  "Latt 25x50",
  "Roovlatt 50x50",
  "Katusekate",
  "Tuuletõke",
  "Pruss 45x45",
  "Sisevoodrilaud",
  "Laetalad 45x195",
  "Terassi sarikad 45x95",
  "Uksed, Aknad",
  "Pruss 95x95",
  "Põranda alustoed 45x95 immutatud puidust",
  "Põrandalaud 28x95 immutatud puidust",
  "Välisvoodrilaud",
  "Tuuletõkkeplaat",
  "Pruss 45x95",
  "Aurutõkkepaber",
  "Pruss 45x145",
  "Alustala 45x195",
  "Põrandalaud 28x95",
  "Soojustusmaterjalid",
  "Põrandatalad 45x220",
  "Laud 25x100",
];

const FULL = { ...DEFAULT_PARAMS, length: 9000, width: 7200, wallHeight: 2500, pitch: 42 };

describe("generateHouse", () => {
  const model = generateHouse(DEFAULT_PARAMS);
  const full = generateHouse(FULL);

  it("includes every labelled member from the diagram", () => {
    const have = new Set(model.members.map((m) => m.name));
    for (const name of NAMES) expect(have.has(name), name).toBe(true);
  });

  it("keeps every box finite and positive", () => {
    for (const m of model.members) {
      expect(Number.isFinite(m.volumeM3)).toBe(true);
      for (const box of m.boxes) {
        for (const n of [...box.position, ...box.size, ...box.rotation]) {
          expect(Number.isFinite(n)).toBe(true);
        }
        for (const s of box.size) expect(s).toBeGreaterThan(0);
      }
      for (const prism of m.prisms) {
        expect(prism.base).toBeGreaterThan(0);
        expect(prism.height).toBeGreaterThan(0);
        expect(prism.depth).toBeGreaterThan(0);
      }
    }
  });

  it("derives the cut list from the same members", () => {
    const q = computeQuantities(model.members);
    const direct = model.members.filter((m) => m.kind === "timber").reduce((s, m) => s + m.volumeM3, 0);
    expect(q.timberVolumeM3).toBeCloseTo(direct, 6);
    for (const group of q.timber) {
      const rowVolume = group.rows.reduce((sum, row) => sum + row.volumeM3, 0);
      expect(rowVolume).toBeCloseTo(group.volumeM3, 6);
    }
    expect(q.timberCount).toBeGreaterThan(100);
    expect(q.areas.find((a) => a.name === "Katusekate")!.areaM2).toBeGreaterThan(20);
    expect(q.areas.find((a) => a.name === "Soojustusmaterjalid")!.volumeM3).toBeGreaterThan(5);
    expect(q.openings.some((o) => o.note.includes("3 ruutu"))).toBe(true);
    expect(q.openings.some((o) => o.note.includes("Välisuks"))).toBe(true);
    expect(withWaste(10, 10)).toBeCloseTo(11, 6);
  });

  it("changes the floor buildup with the selector", () => {
    const expectName = (floor: FloorType, name: string) => {
      const house = generateHouse({ ...DEFAULT_PARAMS, floor });
      expect(house.members.some((member) => member.name === name)).toBe(true);
    };
    expectName("parkett", "Parkett");
    expectName("parkett", "Aluspõrand");
    expectName("laminaat", "Laminaat");
    expectName("laminaat", "Niiskustõke");
    expectName("kork", "Korkpõrand");
    expectName("plaat", "Tasandusvalu");
    expectName("plaat", "Põrandaplaat");
    const boarded = generateHouse(DEFAULT_PARAMS).members.filter((member) => member.name === "Põrandalaud 28x95").length;
    const parquet = generateHouse({ ...DEFAULT_PARAMS, floor: "parkett" }).members.filter((member) => member.name === "Põrandalaud 28x95").length;
    expect(parquet).toBeLessThan(boarded);
  });

  it("builds a second floor with rooms and stays valid at roof extremes", () => {
    expect(full.members.some((member) => member.note === "Põlvsein, Esikülg")).toBe(true);
    expect(full.members.some((member) => member.name === "Penn 45x145")).toBe(true);
    expect(full.members.some((member) => member.name === "Tuulepuu 22x100")).toBe(true);
    expect(full.members.some((member) => member.name === "Ääretala 45x195")).toBe(true);
    expect(full.members.some((member) => member.name === "Sildamine 45x195")).toBe(true);
    expect(full.members.some((member) => member.name === "Trepi põsk 45x195")).toBe(true);
    const notes = new Set(full.members.filter((member) => member.kind === "opening").map((member) => member.note));
    expect(notes.has("Vannituba")).toBe(true);
    expect([...notes].filter((note) => note?.startsWith("Magamistuba")).length).toBeGreaterThanOrEqual(1);
    for (const pitch of [25, 52] as const) {
      for (const eaveOverhang of [200, 800] as const) {
        const house = generateHouse({ ...FULL, pitch, eaveOverhang, vergeOverhang: pitch === 25 ? 100 : 600, width: pitch === 25 ? 4200 : 12000 });
        expect(house.members.some((member) => member.name === "Katusesarikad 45x145")).toBe(true);
        if (house.upperStorey) expect(house.stats.kneeHeightMm).toBeGreaterThan(200);
        for (const member of house.members) {
          expect(Number.isFinite(member.volumeM3)).toBe(true);
          for (const box of member.boxes) {
            for (const size of box.size) {
              expect(size).toBeGreaterThan(0);
              expect(size).toBeLessThan(40);
            }
            for (const n of box.position) expect(Number.isFinite(n)).toBe(true);
          }
        }
      }
    }
  });

  it("fits a comfortable stair, a wet room and a window in every room", () => {
    expect(full.stair.riseMm).toBeGreaterThanOrEqual(170);
    expect(full.stair.riseMm).toBeLessThanOrEqual(190);
    expect(full.stair.goingMm).toBeGreaterThanOrEqual(250);
    expect(full.stair.twoRPlusG).toBeGreaterThanOrEqual(600);
    expect(full.stair.twoRPlusG).toBeLessThanOrEqual(650);
    expect(full.stair.headroomMm).toBeGreaterThanOrEqual(2000);
    expect(full.stair.layout).toContain("L-kujuline");
    expect(full.stair.warning).toBeUndefined();
    expect(full.upperStorey).toBe(true);
    expect(full.members.some((member) => member.name === "Käsipuu 45x70")).toBe(true);
    expect(model.members.some((member) => member.name === "Hüdroisolatsioon" && member.layer === "margruum")).toBe(true);
    expect(full.members.filter((member) => member.name === "Tihenduskrae").length).toBeGreaterThanOrEqual(8);
    expect(model.members.filter((member) => member.name === "Tihenduskrae").length).toBeGreaterThanOrEqual(4);
    expect(model.members.some((member) => member.name === "Märgruumi plaat")).toBe(true);
    expect(model.members.some((member) => member.name === "Krunt")).toBe(true);
    expect(model.members.some((member) => member.name === "Ankrupolt M12")).toBe(false);
    const joined = generateHouse({ ...DEFAULT_PARAMS, showJoints: true });
    expect(joined.members.some((member) => member.name === "Ankrupolt M12")).toBe(true);
    expect(joined.members.some((member) => member.name === "Naelutusnurk")).toBe(true);
    expect(joined.members.some((member) => member.name === "Korstnaplekk")).toBe(false);
    const bedroom = generateHouse({ ...DEFAULT_PARAMS, showBedroom: true });
    expect(bedroom.members.some((member) => member.name === "Voodiraam")).toBe(true);
    expect(bedroom.members.some((member) => member.name === "Riidekapp")).toBe(true);
    const vent = generateHouse({ ...DEFAULT_PARAMS, showVent: true });
    expect(vent.members.some((member) => member.name === "Sissepuhke kanal")).toBe(true);
    expect(vent.members.some((member) => member.name === "Väljatõmbe kanal")).toBe(true);
    expect(model.members.some((member) => member.name === "Soojustusmaterjalid")).toBe(true);
    const bare = generateHouse({ ...DEFAULT_PARAMS, showInsulation: false });
    expect(bare.members.some((member) => member.name === "Soojustusmaterjalid")).toBe(false);
    const sockets = generateHouse({ ...DEFAULT_PARAMS, showOutlets: true });
    expect(sockets.members.filter((member) => member.name === "Pistikupesa").length).toBeGreaterThanOrEqual(6);
    const plan = generateHouse({ ...DEFAULT_PARAMS, showLayout: true, extraRoom: true });
    expect(plan.members.some((member) => member.name === "Paigutus: Esik")).toBe(true);
    expect(plan.members.some((member) => member.name === "Kabineti vahesein")).toBe(true);
    const metal = generateHouse({ ...DEFAULT_PARAMS, roofCover: "plekk", showSolar: true });
    expect(metal.members.some((member) => member.name === "Katuseplekk")).toBe(true);
    expect(metal.members.filter((member) => member.name === "Päikesepaneel").length).toBe(metal.solarCount);
    expect(metal.solarCount).toBeGreaterThan(0);
    const stove = generateHouse({ ...DEFAULT_PARAMS, showStove: true });
    expect(stove.members.some((member) => member.name === "Ahju keha")).toBe(true);
    expect(stove.members.some((member) => member.name === "Sandwich-korsten")).toBe(true);
    expect(stove.members.some((member) => member.name === "Seinaläbiviik")).toBe(true);
    expect(stove.members.some((member) => member.name === "Korsten")).toBe(false);
    expect(stove.stove!.massTonnes).toBeGreaterThan(0.4);
    expect(stove.members.filter((member) => member.name === "Elektriradiaator").length).toBe(1);
    const heightOf = (house: ReturnType<typeof generateHouse>) =>
      Math.max(...house.members.filter((member) => member.name === "Kaldevalu").map((member) => Math.max(...member.boxes.map((box) => box.size[1]))));
    expect(heightOf(generateHouse({ ...DEFAULT_PARAMS, slopeExaggerated: true }))).toBeGreaterThan(heightOf(model) * 4);
    expect(model.joints.some((joint) => joint.id === "wetfloor")).toBe(true);
    const water = generateHouse({ ...DEFAULT_PARAMS, showPlumbing: true });
    expect(water.members.some((member) => member.name === "Veeboiler")).toBe(true);
    expect(water.members.some((member) => member.name === "Külmaveetoru")).toBe(true);
    expect(water.members.some((member) => member.name === "Soojaveetoru")).toBe(true);
    expect(water.members.some((member) => member.name === "Kanalisatsioonitoru")).toBe(true);
    const store = generateHouse({ ...DEFAULT_PARAMS, showStorage: true });
    expect(store.members.some((member) => member.name === "Panipaiga riiul")).toBe(true);
    expect(store.members.some((member) => member.name === "Kuurikatus")).toBe(true);
    const plot = generateHouse({ ...DEFAULT_PARAMS, showSauna: true, showGarage: true, showServices: true });
    expect(plot.members.some((member) => member.name === "Sauna post")).toBe(true);
    expect(plot.members.some((member) => member.name === "Garaaži post")).toBe(true);
    expect(plot.members.some((member) => member.name === "Garaaži sarikas")).toBe(true);
    const warm = generateHouse({ ...DEFAULT_PARAMS, showGarage: true, garageHeat: "soe", garageFloor: "killustik" });
    expect(warm.members.some((member) => member.name === "Garaaži soojustus")).toBe(true);
    expect(warm.members.some((member) => member.name === "Garaaži killustik")).toBe(true);
    expect(warm.members.some((member) => member.name === "Garaaži põrand")).toBe(false);
    const shed = generateHouse({ ...DEFAULT_PARAMS, showStorage: true });
    expect(shed.members.some((member) => member.name === "Kuuri post")).toBe(true);
    expect(shed.members.some((member) => member.name === "Kuuri sarikas")).toBe(true);
    const guest = generateHouse({ ...DEFAULT_PARAMS, showGuest: true });
    expect(guest.members.some((member) => member.name === "Külalise post")).toBe(true);
    const open = generateHouse({ ...DEFAULT_PARAMS, removedWalls: ["sein-kesk"] });
    expect(open.members.some((member) => member.ref === "sein-kesk")).toBe(false);
    expect(open.interiorWalls.find((wall) => wall.id === "sein-kesk")?.bearing).toBe(true);
    expect(open.interiorWalls.find((wall) => wall.id === "sein-kesk")?.present).toBe(false);
    const added = generateHouse({
      ...DEFAULT_PARAMS,
      addedWalls: [{ id: "sein-lisa-1", along: "z", at: 2500, from: 2200, to: 3800 }],
    });
    expect(added.members.some((member) => member.ref === "sein-lisa-1" && member.name === "Lisasein 45x95")).toBe(true);
    const moved = generateHouse({ ...DEFAULT_PARAMS, wallPlaces: [{ id: "sein-kesk", at: 2600 }] });
    const movedZ = moved.members.find((member) => member.ref === "sein-kesk")?.boxes[0]?.position[2] ?? 0;
    const stillZ = model.members.find((member) => member.ref === "sein-kesk")?.boxes[0]?.position[2] ?? 0;
    expect(movedZ).toBeGreaterThan(stillZ + 0.3);
    const morning = model.windows.find((window) => window.id === "w-magamis-ida");
    expect(morning?.wall).toBe("parem");
    expect(morning?.room).toBe("Magamistuba");
    expect(plot.members.some((member) => member.name === "Septik")).toBe(true);
    expect(plot.members.find((member) => member.name === "Kraavi killustik")!.volumeM3).toBeGreaterThan(0.5);
    expect(plot.members.find((member) => member.name === "Drenaažitoru")!.lengthMm ?? 0).toBeGreaterThan(10000);
    const backDoor = generateHouse({ ...DEFAULT_PARAMS, showExtraDoor: true });
    expect(backDoor.members.some((member) => member.note === "Tagauks")).toBe(true);
    const soil = generateHouse({ ...DEFAULT_PARAMS, showSoil: true });
    expect(soil.members.some((member) => member.name === "Mullakiht")).toBe(true);
    expect(soil.members.some((member) => member.name === "Liiv või moreen")).toBe(true);
    expect(soil.members.some((member) => member.name === "Savi")).toBe(true);
    expect(soil.members.some((member) => member.name === "Drenaažitoru")).toBe(true);
    const well = generateHouse({ ...DEFAULT_PARAMS, showWell: true, showGroundHeat: true, groundLoop: "vertikaalne" });
    expect(well.members.some((member) => member.name === "Puurkaev")).toBe(true);
    expect(well.members.some((member) => member.name === "Põhjavesi")).toBe(true);
    expect(well.members.some((member) => member.name === "Maakütte kontuur" && member.section === "vertikaalne")).toBe(true);
    const smart = generateHouse({ ...DEFAULT_PARAMS, showSmart: true, batteryPlace: "maa" });
    expect(smart.members.some((member) => member.name === "Põrandakütte toru")).toBe(true);
    expect(smart.members.some((member) => member.name === "Akukamber")).toBe(true);
    expect(smart.members.some((member) => member.name === "Õhukanal akule")).toBe(true);
    expect(model.members.some((member) => member.name === "Põrandatrapp")).toBe(true);
    const q = computeQuantities(full.members);
    expect(q.areas.find((area) => area.name === "Tugevduslint")!.runningM).toBeGreaterThan(8);
    const rooms = ["Esik", "Elutuba", "Magamistuba", "Vannituba", "Tehnoruum"];
    for (const room of rooms) {
      expect(model.windows.some((window) => window.floor === "1" && window.room.startsWith(room))).toBe(true);
    }
    expect(full.windows.some((window) => window.floor === "2" && window.room === "Magamistuba" && window.unit === "900×1100")).toBe(true);
    expect(model.windows.find((window) => window.room === "Vannituba")!.sillMm).toBeGreaterThan(1200);
    expect(model.members.some((member) => member.layer === "aknad" && member.note?.includes("ava"))).toBe(true);
    expect(full.members.some((member) => member.name === "Sillus 45x220")).toBe(true);
  });

  it("starts as a permit-free single-storey house and sizes the frame", () => {
    expect(model.params.length).toBe(5000);
    expect(model.params.width).toBe(4000);
    expect(model.permit.level).toBe("vaba");
    expect(model.permit.footprintM2).toBeCloseTo(20, 5);
    expect(model.stats.ridgeHeightMm).toBeLessThanOrEqual(5000);
    expect(model.upperStorey).toBe(false);
    expect(model.members.some((member) => member.name === "Trepi põsk 45x195")).toBe(false);
    expect(model.windows.every((window) => window.floor === "1")).toBe(true);
    expect(model.frame.studCc).toBe(600);
    expect(model.frame.joistCc).toBe(600);
    expect(model.frame.joistDepth).toBe(220);
    expect(model.members.some((member) => member.name === "XPS külmakaitse")).toBe(true);
    const deep = generateHouse({ ...DEFAULT_PARAMS, foundation: "sugav" });
    expect(deep.members.some((member) => member.name === "Vundament" && member.section === "1200 mm")).toBe(true);
    const wide = generateHouse({ ...DEFAULT_PARAMS, width: 12000, floor: "plaat" });
    expect(wide.frame.joistCc).toBe(400);
    expect(wide.frame.joistDepth).toBe(245);
    expect(wide.members.some((member) => member.name === "Põrandatalad 45x245")).toBe(true);
    const notice = generateHouse({ ...DEFAULT_PARAMS, length: 8000, width: 5000, wallHeight: 2300, pitch: 25 });
    expect(notice.permit.level === "teatis" || notice.permit.level === "luba").toBe(true);
  });

  it("moves a window and keeps the sun in range for Tallinn", () => {
    const june = Array.from({ length: 24 }, (_, hour) => solarPosition(172, hour).altitudeDeg);
    const december = Array.from({ length: 24 }, (_, hour) => solarPosition(355, hour).altitudeDeg);
    expect(Math.max(...june)).toBeGreaterThan(50);
    expect(Math.max(...june)).toBeLessThan(57);
    expect(Math.max(...december)).toBeGreaterThan(5);
    expect(Math.max(...december)).toBeLessThan(10);
    const noon = solarPosition(172, 13);
    expect(noon.azimuthDeg).toBeGreaterThan(140);
    expect(noon.azimuthDeg).toBeLessThan(220);
    const edits: PlacedWindow[] = model.windows.filter((win) => win.editable).map((win) => ({
      id: win.id,
      wall: win.wall,
      floor: win.floor === "2" ? 2 : 1,
      at: win.id === "w-magamis" ? win.at + 400 : win.at,
      width: win.widthMm,
      height: win.heightMm,
      sill: win.sillMm,
      room: win.room,
      role: win.role === "erker" || win.role === "viil" ? win.role : undefined,
    }));
    const moved = generateHouse(DEFAULT_PARAMS, edits);
    const bedroom = moved.windows.find((win) => win.id === "w-magamis");
    expect(bedroom!.at).toBeGreaterThan(model.windows.find((win) => win.id === "w-magamis")!.at);
    const removed = generateHouse(DEFAULT_PARAMS, edits.filter((win) => win.id !== "w-vann"));
    expect(removed.windows.some((win) => win.id === "w-vann")).toBe(false);
    expect(removed.members.every((member) => member.boxes.every((box) => box.size.every((size) => size > 0)))).toBe(true);
  });

  it("rebuilds when the length changes", () => {
    const longer = generateHouse({ ...DEFAULT_PARAMS, length: 12000 });
    expect(longer.stats.memberCount).not.toBe(model.stats.memberCount);
    expect(longer.stats.rafterLengthMm).toBe(model.stats.rafterLengthMm);
  });

  it("places the house above the ground and keeps the terrace on the left", () => {
    let minY = Infinity;
    let minX = Infinity;
    for (const m of model.members) {
      for (const box of m.boxes) {
        minY = Math.min(minY, box.position[1] - box.size[1] / 2);
        minX = Math.min(minX, box.position[0] - box.size[0] / 2);
      }
    }
    expect(minY).toBeGreaterThan(-1.2);
    expect(minY).toBeLessThan(0);
    expect(minX).toBeLessThan(-model.params.length / 2000);
  });
});
