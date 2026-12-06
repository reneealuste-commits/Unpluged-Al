import type { ModelBuilder } from "./builder";
import { C } from "./constants";
import { gridCenters } from "./geom";
import type { Levels } from "./levels";
import { addPiece, addRun } from "./pieces";

export function buildTerrace(b: ModelBuilder, L: number, W: number, lv: Levels) {
  void L;
  const depth = 2400;
  const z0 = 160;
  const z1 = Math.min(W - 360, z0 + 3200);
  const x0 = -depth;
  const deckTop = lv.yFl1;
  const ground = lv.yFound0 + 30;
  const joistH = 100;
  const yJoist1 = deckTop - 28;
  const yJoist0 = yJoist1 - joistH;
  const yJoist = (yJoist0 + yJoist1) / 2;

  const postZs = gridCenters(z0 + 120, z1 - 120, 1500).centers;
  const postX = x0 + 70;
  const yHigh = deckTop + 2350;
  const yLow = yHigh - Math.tan((8 * Math.PI) / 180) * depth;

  for (const z of postZs) {
    addPiece(b, {
      name: "Vundament",
      section: "360×160",
      color: C.concrete,
      layer: "vundament",
      pile: "vundament",
      kind: "concrete",
      note: "Posti taldmik",
      cx: postX,
      cy: (lv.yFound0 + lv.yFound0 + 160) / 2,
      cz: z,
      sx: 360,
      sy: 160,
      sz: 360,
    });
    addPiece(b, {
      name: "Pruss 100x100",
      section: "100x100",
      color: C.post,
      layer: "terrass",
      pile: "terrass",
      note: "Terrassipost",
      cx: postX,
      cy: (ground + yLow - 50) / 2,
      cz: z,
      sx: 100,
      sy: yLow - 50 - ground,
      sz: 100,
    });
  }

  addRun(b, {
    name: "Pruss 100x100",
    section: "100x100",
    color: C.post,
    layer: "terrass",
    pile: "terrass",
    note: "Terrassi kandetala",
    axis: "z",
    from: z0,
    to: z1,
    cx: postX,
    cy: yLow,
    cz: 0,
    sx: 100,
    sy: 100,
    sz: 1,
  });
  addRun(b, {
    name: "Pruss 100x100",
    section: "100x100",
    color: C.post,
    layer: "terrass",
    pile: "terrass",
    note: "Seinalatt",
    axis: "z",
    from: z0,
    to: z1,
    cx: -70,
    cy: yHigh - 40,
    cz: 0,
    sx: 100,
    sy: 100,
    sz: 1,
  });

  addRun(b, {
    name: "Põranda alustoed 50x100 immutatud puidust",
    section: "50x100",
    color: C.treatedDark,
    layer: "terrass",
    pile: "terrass",
    treated: true,
    note: "Ääretala",
    axis: "z",
    from: z0,
    to: z1,
    cx: x0 + 150,
    cy: yJoist,
    cz: 0,
    sx: 50,
    sy: joistH,
    sz: 1,
  });
  addRun(b, {
    name: "Põranda alustoed 50x100 immutatud puidust",
    section: "50x100",
    color: C.treatedDark,
    layer: "terrass",
    pile: "terrass",
    treated: true,
    note: "Seinaäärne tala",
    axis: "z",
    from: z0,
    to: z1,
    cx: -40,
    cy: yJoist,
    cz: 0,
    sx: 50,
    sy: joistH,
    sz: 1,
  });

  const { centers } = gridCenters(z0 + 40, z1 - 40, 600);
  for (const z of centers) {
    const xA = x0 + 170;
    const xB = -20;
    addPiece(b, {
      name: "Põranda alustoed 50x100 immutatud puidust",
      section: "50x100",
      color: C.treated,
      layer: "terrass",
      pile: "terrass",
      treated: true,
      cx: (xA + xB) / 2,
      cy: yJoist,
      cz: z,
      sx: xB - xA,
      sy: joistH,
      sz: 50,
    });
  }

  let x = x0 + 80;
  const xEnd = 0;
  while (x < xEnd - 16) {
    const w = Math.min(95, xEnd - x);
    if (w >= 24) {
      addRun(b, {
        name: "Põrandalaud 28x95 immutatud puidust",
        section: w >= 90 ? "28x95" : `28x${Math.round(w)}`,
        color: C.treated,
        layer: "terrass",
        pile: "terrass",
        treated: true,
        axis: "z",
        from: z0 + 10,
        to: z1 - 10,
        cx: x + w / 2,
        cy: deckTop - 14,
        cz: 0,
        sx: w,
        sy: 28,
        sz: 1,
      });
    }
    x += Math.max(w, 1);
  }

  const dx = x0 + 80 - -40;
  const dy = yLow - 50 - (yHigh - 90);
  const len = Math.hypot(dx, dy);
  const rotZ = Math.atan2(dy, dx);
  const { centers: rz } = gridCenters(z0 + 80, z1 - 80, 600);
  for (const z of rz) {
    addPiece(b, {
      name: "Terassi sarikad 50x100",
      section: "50x100",
      color: C.treatedDark,
      layer: "terrass",
      pile: "terrass",
      cx: (-40 + x0 + 80) / 2,
      cy: (yHigh - 90 + yLow - 50) / 2,
      cz: z,
      sx: len,
      sy: 100,
      sz: 50,
      rot: [0, 0, rotZ],
    });
  }

  buildSteps(b, lv, x0, z0, deckTop);
}

function buildSteps(b: ModelBuilder, lv: Levels, x0: number, z0: number, deckTop: number) {
  const ground = lv.yFound0 + 40;
  const nRisers = 5;
  const rise = (deckTop - ground) / nRisers;
  const tread = 270;
  const xA = x0 + 360;
  const xB = x0 + 1680;
  for (let i = 1; i <= nRisers - 1; i++) {
    const yTop = ground + rise * i;
    const zBack = z0 - tread * (nRisers - 1 - i);
    const zFront = zBack - tread;
    let z = zFront + 6;
    while (z < zBack - 8) {
      const w = Math.min(95, zBack - 6 - z);
      if (w < 24) break;
      addPiece(b, {
        name: "Põrandalaud 28x95 immutatud puidust",
        section: w >= 90 ? "28x95" : `28x${Math.round(w)}`,
        color: C.treated,
        layer: "terrass",
        pile: "terrass",
        treated: true,
        note: "Aste",
        cx: (xA + xB) / 2,
        cy: yTop - 14,
        cz: z + w / 2,
        sx: xB - xA,
        sy: 28,
        sz: w,
      });
      z += w;
    }
  }
  const zBot = z0 - tread * (nRisers - 1);
  const yA = ground + rise - 70;
  const yB = deckTop - rise - 40;
  const dz = z0 - zBot;
  const dy = yB - yA;
  const len = Math.hypot(dz, dy);
  const rotX = Math.atan2(-dy / len, dz / len);
  for (const x of [xA + 40, xB - 40]) {
    addPiece(b, {
      name: "Põranda alustoed 50x100 immutatud puidust",
      section: "50x100",
      color: C.treatedDark,
      layer: "terrass",
      pile: "terrass",
      treated: true,
      note: "Trepi põsk",
      cx: x,
      cy: (yA + yB) / 2,
      cz: (zBot + z0) / 2,
      sx: 50,
      sy: 100,
      sz: len,
      rot: [rotX, 0, 0],
    });
  }
}
