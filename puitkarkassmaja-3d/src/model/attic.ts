import type { ModelBuilder } from "./builder";
import { C, STUD_D_MM } from "./constants";
import { addFloorFinish, addSubfloor, atticFinishMm } from "./floorFinish";
import { gridCenters } from "./geom";
import { addPiece, addRun } from "./pieces";
import { rafterXs } from "./roof";
import type { Chase, Hole } from "./shared";
import type { FloorType } from "./types";

export interface AtticPlan {
  kneeD: number;
  kneeH: number;
  collarH: number;
  yFloor: number;
  yStruct: number;
  stair: Hole;
  partitions: number[];
  rooms: { note: string; x0: number; x1: number }[];
}

/** Roof clearance above the attic floor, measured from the outside face. */
function clearance(z: number, W: number, pitch: number, drop: number): number {
  return Math.tan(pitch) * Math.min(Math.max(z, 0), W) - drop;
}

export function planAttic(L: number, W: number, pitchRad: number, yWallTop: number, floor: FloorType, chase: Chase): AtticPlan {
  const finish = atticFinishMm(floor);
  const drop = finish;
  const minRoom = 1900;
  let kneeH = 1100;
  let kneeD = (kneeH + drop) / Math.tan(pitchRad);
  if (W - 2 * kneeD < minRoom) {
    kneeD = Math.max(480, (W - minRoom) / 2);
    kneeH = Math.max(350, kneeD * Math.tan(pitchRad) - drop);
  }
  kneeD = Math.min(Math.max(kneeD, 480), W / 2 - 900);
  const rise = Math.tan(pitchRad) * (W / 2) - drop;
  const collarH = Math.max(kneeH + 250, Math.min(2300, rise - 280));
  const yStruct = yWallTop;
  const yFloor = yWallTop + finish;

  const x0 = 280;
  const x1 = L - 280;
  const span = Math.max(2400, x1 - x0);
  const bedrooms = L >= 10800 ? 3 : 2;
  const stairLen = Math.min(2400, Math.max(1500, span * 0.22));
  const bathW = Math.min(1600, Math.max(1100, span * 0.14));
  const bedW = (span - stairLen - bathW) / bedrooms;
  const labels = bedrooms === 3
    ? ["Magamistuba 1", "Vannituba", "Magamistuba 2", "Magamistuba 3"]
    : ["Magamistuba 1", "Vannituba", "Magamistuba 2"];
  const rooms: AtticPlan["rooms"] = [{ note: "Esik", x0, x1: x0 + stairLen }];
  let cursor = x0 + stairLen;
  for (const label of labels) {
    const width = label === "Vannituba" ? bathW : bedW;
    const end = Math.min(x1, cursor + width);
    rooms.push({ note: label, x0: cursor, x1: end });
    cursor = end;
  }
  if (rooms.length > 0) rooms[rooms.length - 1].x1 = x1;
  const partitions = rooms
    .slice(0, -1)
    .map((room) => room.x1)
    .filter((x) => x > x0 + 600 && x < x1 - 500)
    .map((x) => (x > chase.x0 - 240 && x < chase.x1 + 240 ? Math.min(x1 - 500, chase.x1 + 300) : x));

  const stair: Hole = {
    x0: x0 + 160,
    x1: x0 + stairLen - 140,
    z0: 560,
    z1: 1460,
  };
  if (stair.z1 > W / 2 - 180) stair.z1 = Math.max(stair.z0 + 800, W / 2 - 180);
  if (stair.x1 - stair.x0 < 1000) stair.x1 = stair.x0 + 1000;

  return { kneeD, kneeH, collarH, yFloor, yStruct, stair, partitions, rooms };
}

export function buildAttic(
  b: ModelBuilder,
  L: number,
  W: number,
  pitchRad: number,
  plan: AtticPlan,
  floor: FloorType,
  chase: Chase,
  joistCC: number,
  verge: number,
  rafterCC: number,
  yGround: number,
) {
  const yJoist0 = plan.yStruct - 200;
  const yJoist1 = plan.yStruct;
  const yMid = (yJoist0 + yJoist1) / 2;
  const holes: Hole[] = [plan.stair, { x0: chase.x0, x1: chase.x1, z0: chase.z0, z1: chase.z1 }];

  addRun(b, rim(0, L, 70, yMid, "Ees"));
  addRun(b, rim(0, L, W - 70, yMid, "Taga"));
  addRun(b, {
    ...rim(0, 0, 0, yMid, "Vasakul"),
    axis: "z",
    from: 120,
    to: W - 120,
    cx: 70,
    cz: 0,
    sx: 50,
    sz: 1,
  });
  addRun(b, {
    ...rim(0, 0, 0, yMid, "Paremal"),
    axis: "z",
    from: 120,
    to: W - 120,
    cx: L - 70,
    cz: 0,
    sx: 50,
    sz: 1,
  });

  const { centers } = gridCenters(STUD_D_MM + 30, L - STUD_D_MM - 30, joistCC);
  const spans: Array<[number, number]> = [
    [160, W / 2 - 80],
    [W / 2 + 80, W - 160],
  ];
  for (let i = 0; i < centers.length - 1; i++) {
    const gap0 = centers[i] + 25;
    const gap1 = centers[i + 1] - 25;
    if (gap1 - gap0 < 40) continue;
    for (const [z0, z1] of spans) {
      const z = (z0 + z1) / 2;
      if (holes.some((hole) => z > hole.z0 && z < hole.z1 && gap1 > hole.x0 && gap0 < hole.x1)) continue;
      addPiece(b, {
        name: "Sildamine 50x200",
        section: "50x200",
        color: C.joistC,
        layer: "korrus",
        pile: "korrus",
        note: "Talade vahel",
        cx: (gap0 + gap1) / 2,
        cy: yMid,
        cz: z,
        sx: gap1 - gap0,
        sy: 200,
        sz: 50,
      });
    }
  }

  // Trimmers and headers around the stair opening.
  for (const x of [plan.stair.x0 - 25, plan.stair.x1 + 25]) {
    addPiece(b, {
      name: "Laetalad 50x200",
      section: "50x200",
      color: C.joistC,
      layer: "korrus",
      pile: "korrus",
      note: "Trepi vahetus",
      cx: x,
      cy: yMid,
      cz: (plan.stair.z0 - 40 + plan.stair.z1 + 40) / 2,
      sx: 50,
      sy: 200,
      sz: plan.stair.z1 - plan.stair.z0 + 80,
    });
  }
  for (const z of [plan.stair.z0, plan.stair.z1]) {
    addPiece(b, {
      name: "Laetalad 50x200",
      section: "50x200",
      color: C.joistC,
      layer: "korrus",
      pile: "korrus",
      note: "Trepi otsatala",
      cx: (plan.stair.x0 + plan.stair.x1) / 2,
      cy: yMid,
      cz: z,
      sx: plan.stair.x1 - plan.stair.x0,
      sy: 200,
      sz: 50,
    });
  }

  const region = { x0: 140, x1: L - 140, z0: 140, z1: W - 140 };
  const yAfterSub = addSubfloor(b, {
    region,
    holes,
    yBase: plan.yStruct,
    layer: "korrus",
    pile: "korrus",
    note: "Katusekorrus",
  });
  addFloorFinish(b, {
    type: floor,
    region,
    holes,
    yBase: yAfterSub,
    onSubfloor: true,
    layer: "korrus",
    pile: "korrus",
    note: "Katusekorrus",
  });

  kneeWall(b, L, plan.kneeD, plan.yFloor, plan.kneeH, "Esikülg");
  kneeWall(b, L, W - plan.kneeD, plan.yFloor, plan.kneeH, "Tagakülg");

  const floorDrop = plan.yFloor - plan.yStruct;
  for (const x of plan.partitions) {
    partition(b, x, plan, W, pitchRad, floorDrop, chase);
  }

  const { xs } = rafterXs(L, verge, rafterCC, chase);
  const collarD = (plan.collarH + floorDrop) / Math.tan(pitchRad);
  const tieLen = W - 2 * collarD;
  if (tieLen > 700) {
    for (const x of xs) {
      if (x < 80 || x > L - 80) continue;
      const parts = x > chase.x0 - 40 && x < chase.x1 + 40 ? [] : [[collarD, W - collarD] as [number, number]];
      for (const [z0, z1] of parts) {
        addPiece(b, {
          name: "Penn 50x150",
          section: "50x150",
          color: C.rafter,
          layer: "korrus",
          pile: "korrus",
          note: "Katusekorruse lagi",
          cx: x,
          cy: plan.yFloor + plan.collarH,
          cz: (z0 + z1) / 2,
          sx: 50,
          sy: 150,
          sz: z1 - z0,
        });
      }
    }
    const area = ((L - 280) * tieLen) / 1e6;
    b.add({
      name: "Sisevoodrilaud",
      section: "15 mm",
      color: C.lining,
      layer: "kiled",
      pile: "korrus-kile",
      kind: "sheet",
      areaM2: area,
      volumeM3: 0,
      note: "Katusekorruse lagi",
      boxes: [
        {
          cx: L / 2,
          cy: plan.yFloor + plan.collarH - 90,
          cz: W / 2,
          sx: L - 280,
          sy: 15,
          sz: tieLen,
        },
      ],
    });
    b.add({
      name: "Soojustusmaterjalid",
      section: "150 mm",
      color: C.insul,
      layer: "kiled",
      pile: "korrus-kile",
      kind: "insulation",
      areaM2: area,
      volumeM3: area * 0.15,
      note: "Pennide vahel",
      boxes: [
        {
          cx: L / 2,
          cy: plan.yFloor + plan.collarH,
          cz: W / 2,
          sx: L - 400,
          sy: 150,
          sz: Math.max(200, tieLen - 80),
        },
      ],
    });
  }

  buildStair(b, plan, yGround);
}

function rim(x0: number, x1: number, z: number, y: number, note: string) {
  return {
    name: "Ääretala 50x200",
    section: "50x200",
    color: C.joistC,
    layer: "korrus" as const,
    pile: "korrus" as const,
    note,
    axis: "x" as const,
    from: x0,
    to: x1,
    cx: (x0 + x1) / 2,
    cy: y,
    cz: z,
    sx: 1,
    sy: 200,
    sz: 50,
  };
}

function kneeWall(b: ModelBuilder, L: number, z: number, yFloor: number, height: number, note: string) {
  if (height < 280) return;
  const y0 = yFloor;
  const plate = (y: number, thick: number) => {
    addRun(b, {
      name: "Pruss 50x100",
      section: "50x100",
      color: C.studIn,
      layer: "korrus",
      pile: "korrus",
      note: `Põlvsein, ${note}`,
      axis: "x",
      from: 160,
      to: L - 160,
      cx: 0,
      cy: y,
      cz: z,
      sx: 1,
      sy: thick,
      sz: 100,
    });
  };
  plate(y0 + 25, 50);
  plate(y0 + height - 25, 50);
  const { centers } = gridCenters(200, L - 200, 600);
  for (const x of centers) {
    addPiece(b, {
      name: "Pruss 50x100",
      section: "50x100",
      color: C.studIn,
      layer: "korrus",
      pile: "korrus",
      note: `Põlvsein, ${note}`,
      cx: x,
      cy: y0 + height / 2,
      cz: z,
      sx: 50,
      sy: height - 100,
      sz: 100,
    });
  }
}

function partition(
  b: ModelBuilder,
  x: number,
  plan: AtticPlan,
  W: number,
  pitchRad: number,
  floorDrop: number,
  chase: Chase,
) {
  const z0 = plan.kneeD + 60;
  const z1 = W - plan.kneeD - 60;
  const heightAt = (z: number) => Math.min(plan.collarH, Math.max(0, clearance(z, W, pitchRad, floorDrop) - 40));
  const doorW = 800;
  const doorZ0 = W / 2 - doorW / 2;
  const doorZ1 = doorZ0 + doorW;
  const doorH = Math.min(2000, Math.max(1600, heightAt(W / 2) - 160));
  addRun(b, {
    name: "Pruss 50x100",
    section: "50x100",
    color: C.studIn,
    layer: "korrus",
    pile: "korrus",
    note: "Vahesein",
    axis: "z",
    from: z0,
    to: doorZ0,
    cx: x,
    cy: plan.yFloor + 25,
    cz: 0,
    sx: 100,
    sy: 50,
    sz: 1,
  });
  addRun(b, {
    name: "Pruss 50x100",
    section: "50x100",
    color: C.studIn,
    layer: "korrus",
    pile: "korrus",
    note: "Vahesein",
    axis: "z",
    from: doorZ1,
    to: z1,
    cx: x,
    cy: plan.yFloor + 25,
    cz: 0,
    sx: 100,
    sy: 50,
    sz: 1,
  });
  const { centers } = gridCenters(z0, z1, 600);
  const zs = centers.filter((z) => z < doorZ0 - 20 || z > doorZ1 + 20);
  zs.push(doorZ0 - 25, doorZ1 + 25);
  for (const z of zs) {
    if (z > chase.z0 && z < chase.z1 && x > chase.x0 && x < chase.x1) continue;
    const h = heightAt(z);
    if (h < 400) continue;
    addPiece(b, {
      name: "Pruss 50x100",
      section: "50x100",
      color: C.studIn,
      layer: "korrus",
      pile: "korrus",
      note: "Katusekorruse vahesein",
      cx: x,
      cy: plan.yFloor + 50 + (h - 50) / 2,
      cz: z,
      sx: 100,
      sy: h - 50,
      sz: 50,
    });
  }
  const head = plan.yFloor + doorH;
  if (heightAt(W / 2) > doorH + 80) {
    addPiece(b, {
      name: "Pruss 50x100",
      section: "50x100",
      color: C.studIn,
      layer: "korrus",
      pile: "korrus",
      note: "Sillus",
      cx: x,
      cy: head + 50,
      cz: (doorZ0 + doorZ1) / 2,
      sx: 100,
      sy: 100,
      sz: doorW + 50,
    });
  }
  const room = plan.rooms.find((item) => Math.abs(item.x1 - x) < 80 || Math.abs(item.x0 - x) < 80);
  b.add({
    name: "Uksed, Aknad",
    section: `800×${Math.round(doorH)}`,
    color: C.door,
    layer: "korrus",
    pile: "korrus",
    kind: "opening",
    volumeM3: 0,
    note: room?.note ?? "Katusekorruse uks",
    boxes: [
      { cx: x, cy: plan.yFloor + doorH / 2, cz: doorZ0 + 28, sx: 70, sy: doorH, sz: 56, color: C.doorFrame },
      { cx: x, cy: plan.yFloor + doorH / 2, cz: doorZ1 - 28, sx: 70, sy: doorH, sz: 56, color: C.doorFrame },
      { cx: x, cy: plan.yFloor + doorH - 28, cz: (doorZ0 + doorZ1) / 2, sx: 70, sy: 56, sz: doorW, color: C.doorFrame },
      { cx: x + 8, cy: plan.yFloor + doorH * 0.46, cz: (doorZ0 + doorZ1) / 2, sx: 40, sy: doorH * 0.84, sz: doorW - 70, color: C.door },
    ],
  });
}

function buildStair(b: ModelBuilder, plan: AtticPlan, yGround: number) {
  const x0 = plan.stair.x0 + 40;
  const x1 = plan.stair.x1 - 40;
  const bottom = yGround;
  const top = plan.yFloor;
  const dx = x1 - x0;
  const dy = top - bottom;
  if (dx < 400 || dy < 400) return;
  const len = Math.hypot(dx, dy);
  const rotZ = Math.atan2(dy, dx);
  for (const z of [plan.stair.z0 + 50, plan.stair.z1 - 50]) {
    addPiece(b, {
      name: "Trepi põsk 50x200",
      section: "50x200",
      color: C.joistF,
      layer: "korrus",
      pile: "korrus",
      note: "Korrustevaheline trepp",
      cx: (x0 + x1) / 2,
      cy: (bottom + top) / 2,
      cz: z,
      sx: len,
      sy: 200,
      sz: 50,
      rot: [0, 0, rotZ],
    });
  }
  const steps = Math.max(8, Math.round(dy / 180));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    addPiece(b, {
      name: "Trepiaste",
      section: "40x250",
      color: C.board,
      layer: "korrus",
      pile: "korrus",
      note: "Korrustevaheline trepp",
      cx: x0 + dx * t,
      cy: bottom + dy * t,
      cz: (plan.stair.z0 + plan.stair.z1) / 2,
      sx: 250,
      sy: 40,
      sz: plan.stair.z1 - plan.stair.z0 - 120,
    });
  }
}
