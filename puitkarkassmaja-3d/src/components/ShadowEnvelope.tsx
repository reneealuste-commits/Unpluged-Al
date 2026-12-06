import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { atticFinishMm, groundFinishMm } from "../model/floorFinish";
import { makeLevels } from "../model/levels";
import { chooseFrame } from "../model/spacing";
import type { HouseModel, WallId } from "../model/types";

/**
 * Closed shell used only by the shadow map. It stays in place when layers
 * are hidden or exploded, and it is not drawn. Light reaches a room only
 * through a window rough opening.
 */
export function ShadowEnvelope({ model }: { model: HouseModel }) {
  const { material, depth } = useMemo(() => {
    const material = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const depth = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      side: THREE.DoubleSide,
    });
    return { material, depth };
  }, []);
  const geometries = useMemo(() => buildEnvelope(model), [model]);
  useEffect(() => () => geometries.forEach((item) => item.geometry.dispose()), [geometries]);
  useEffect(() => () => {
    material.dispose();
    depth.dispose();
  }, [material, depth]);

  const shift: [number, number, number] = geometries[0]?.origin ?? [0, 0, 0];
  return (
    <group position={shift} scale={0.001}>
      {geometries.map((item) => (
        <mesh
          key={item.key}
          geometry={item.geometry}
          position={item.position}
          rotation={item.rotation}
          material={material}
          customDepthMaterial={depth}
          castShadow
          receiveShadow={false}
          frustumCulled={false}
          raycast={() => undefined}
        />
      ))}
    </group>
  );
}

interface Shell {
  key: string;
  geometry: THREE.BufferGeometry;
  position: [number, number, number];
  rotation: [number, number, number];
  origin: [number, number, number];
}

function buildEnvelope(model: HouseModel): Shell[] {
  const p = model.params;
  const L = p.length;
  const W = p.width;
  const lv = makeLevels(p.wallHeight, groundFinishMm(p.floor), chooseFrame(p.width, p.floor).joistDepth);
  const yAttic = lv.yWallTop + atticFinishMm(p.floor);
  const pitch = (p.pitch * Math.PI) / 180;
  const origin: [number, number, number] = [-L / 2000, -lv.yFound0 / 1000, -W / 2000];
  const shells: Shell[] = [];
  const add = (key: string, geometry: THREE.BufferGeometry, position: [number, number, number] = [0, 0, 0], rotation: [number, number, number] = [0, 0, 0]) => {
    shells.push({ key, geometry, position, rotation, origin });
  };

  const wallHoles = (wall: WallId, yBase: number) => model.windows
    .filter((win) => win.wall === wall && win.floor === "1" && win.role !== "kulg")
    .map((win) => ({
      x0: win.at - 40,
      x1: win.at + win.widthMm + 40,
      y0: yBase + win.sillMm - 40,
      y1: yBase + win.sillMm + win.heightMm + 40,
    }));
  const gableHoles = (wall: WallId) => model.windows
    .filter((win) => win.wall === wall && win.floor === "2")
    .map((win) => ({
      x0: win.at - 40,
      x1: win.at + win.widthMm + 40,
      y0: yAttic + win.sillMm - 40,
      y1: yAttic + win.sillMm + win.heightMm + 40,
    }));

  add("ees", extrude(rect(0, 0, L, lv.yWallTop, wallHoles("ees", lv.yFl1)), 90), [0, 0, -40]);
  add("taga", extrude(rect(0, 0, L, lv.yWallTop, wallHoles("taga", lv.yFl1)), 90), [0, 0, W - 50]);
  add("vasak", extrude(rect(0, 0, W, lv.yWallTop, wallHoles("vasak", lv.yFl1)), 90), [40, 0, 0], [0, -Math.PI / 2, 0]);
  add("parem", extrude(rect(0, 0, W, lv.yWallTop, wallHoles("parem", lv.yFl1)), 90), [L - 50, 0, 0], [0, -Math.PI / 2, 0]);

  const rise = Math.tan(pitch) * (W / 2);
  add("viil-v", extrude(gable(W, lv.yWallTop, rise, gableHoles("vasak")), 90), [40, 0, 0], [0, -Math.PI / 2, 0]);
  add("viil-p", extrude(gable(W, lv.yWallTop, rise, gableHoles("parem")), 90), [L - 50, 0, 0], [0, -Math.PI / 2, 0]);

  const verge = p.vergeOverhang;
  const eave = p.eaveOverhang;
  const yRidge = lv.yWallTop + Math.tan(pitch) * (W / 2);
  const yEave = lv.yWallTop - Math.tan(pitch) * eave;
  add("katus-ees", slopeSheet(L + verge * 2, -eave, yEave, W / 2, yRidge), [L / 2, 0, 0]);
  add("katus-taga", slopeSheet(L + verge * 2, W + eave, yEave, W / 2, yRidge), [L / 2, 0, 0]);

  const slab = new THREE.BoxGeometry(L + 200, 80, W + 200);
  add("vahelagi", slab, [L / 2, lv.yWallTop - 40, W / 2]);
  const ground = new THREE.BoxGeometry(L + 400, 80, W + 400);
  add("alumine", ground, [L / 2, -80, W / 2]);
  return shells;
}

function rect(x0: number, y0: number, x1: number, y1: number, holes: Array<{ x0: number; x1: number; y0: number; y1: number }>) {
  const shape = new THREE.Shape();
  shape.moveTo(x0, y0);
  shape.lineTo(x1, y0);
  shape.lineTo(x1, y1);
  shape.lineTo(x0, y1);
  shape.closePath();
  for (const hole of holes) {
    if (hole.x1 <= x0 + 30 || hole.x0 >= x1 - 30 || hole.y1 <= y0 + 20 || hole.y0 >= y1 - 20) continue;
    const path = new THREE.Path();
    const a = Math.max(x0 + 8, hole.x0);
    const b = Math.min(x1 - 8, hole.x1);
    const c = Math.max(y0 + 8, hole.y0);
    const d = Math.min(y1 - 8, hole.y1);
    if (b - a < 30 || d - c < 30) continue;
    path.moveTo(a, c);
    path.lineTo(b, c);
    path.lineTo(b, d);
    path.lineTo(a, d);
    path.closePath();
    shape.holes.push(path);
  }
  return shape;
}

function gable(base: number, y0: number, rise: number, holes: Array<{ x0: number; x1: number; y0: number; y1: number }>) {
  const shape = new THREE.Shape();
  shape.moveTo(0, y0);
  shape.lineTo(base, y0);
  shape.lineTo(base / 2, y0 + rise);
  shape.closePath();
  for (const hole of holes) {
    const path = new THREE.Path();
    path.moveTo(hole.x0, hole.y0);
    path.lineTo(hole.x1, hole.y0);
    path.lineTo(hole.x1, hole.y1);
    path.lineTo(hole.x0, hole.y1);
    path.closePath();
    shape.holes.push(path);
  }
  return shape;
}

function extrude(shape: THREE.Shape, depth: number) {
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function slopeSheet(span: number, z0: number, y0: number, z1: number, y1: number) {
  const dz = z1 - z0;
  const dy = y1 - y0;
  const length = Math.hypot(dz, dy);
  const geometry = new THREE.BoxGeometry(span, 80, Math.max(80, length));
  geometry.rotateX(-Math.atan2(dy, dz));
  geometry.translate(0, (y0 + y1) / 2, (z0 + z1) / 2);
  return geometry;
}
