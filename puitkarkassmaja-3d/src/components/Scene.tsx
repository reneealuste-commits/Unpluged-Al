import { Edges, Grid, OrbitControls } from "@react-three/drei";
import { ShadowEnvelope } from "./ShadowEnvelope";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { HouseModel, JointFocus, LayerId, Member, Pile, PrismPart } from "../model/types";
import { PILE_OFFSET, PILE_OPACITY } from "../model/types";

interface DrawBox {
  memberId: string;
  position: [number, number, number];
  rotation: [number, number, number];
  size: [number, number, number];
  color: string;
  pile: Pile;
  glass?: boolean;
}

interface DrawPrism {
  memberId: string;
  pile: Pile;
  part: PrismPart;
}

const PILES = Object.keys(PILE_OFFSET) as Pile[];

function useDraw(model: HouseModel, layers: Record<LayerId, boolean>, selectedId: string | null, focus: JointFocus | null) {
  return useMemo(() => {
    const boxes = new Map<Pile, DrawBox[]>();
    const prisms: DrawPrism[] = [];
    for (const pile of PILES) boxes.set(pile, []);
    for (const member of model.members) {
      if (focus) {
        const named = focus.keep.some((key) => member.name.startsWith(key));
        const near = member.boxes.some((box) => {
          const dx = box.position[0] - focus.target[0];
          const dy = box.position[1] - focus.target[1];
          const dz = box.position[2] - focus.target[2];
          return dx * dx + dy * dy + dz * dz < 9;
        }) || member.prisms.some((prism) => {
          const dx = prism.position[0] - focus.target[0];
          const dy = prism.position[1] - focus.target[1];
          const dz = prism.position[2] - focus.target[2];
          return dx * dx + dy * dy + dz * dz < 9;
        });
        if (!named || !near) continue;
      } else if (!layers[member.layer] || member.id === selectedId) continue;
      for (const box of member.boxes) {
        const pile = box.glass ? "seinad-klaas" : member.pile;
        boxes.get(pile)!.push({
          memberId: member.id,
          position: box.position,
          rotation: box.rotation,
          size: box.size,
          color: box.color,
          pile,
          glass: box.glass,
        });
      }
      for (const part of member.prisms) {
        prisms.push({ memberId: member.id, pile: member.pile, part });
      }
    }
    return { boxes, prisms };
  }, [model, layers, selectedId, focus]);
}

const SHADOW_PILES = new Set<Pile>(["seinad", "seinad-kile", "katus", "katus-kile", "porand", "korrus", "lagi", "aknad", "terrass", "vundament"]);

function BoxPile({
  items,
  opacity,
  onSelect,
  interactive = true,
}: {
  items: DrawBox[];
  opacity: number;
  onSelect: (id: string) => void;
  interactive?: boolean;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const cap = Math.max(8, 2 ** Math.ceil(Math.log2(Math.max(items.length, 1))));
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      dummy.position.set(item.position[0], item.position[1], item.position[2]);
      dummy.rotation.set(item.rotation[0], item.rotation[1], item.rotation[2]);
      dummy.scale.set(item.size[0], item.size[1], item.size[2]);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(item.color));
    }
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  if (items.length === 0) return null;
  return (
    <instancedMesh
      key={cap}
      ref={ref}
      args={[geo, undefined, cap]}
      frustumCulled={false}
      castShadow={SHADOW_PILES.has(items[0].pile) && !items[0].glass}
      receiveShadow
      raycast={interactive ? undefined : () => undefined}
      onClick={(event) => {
        event.stopPropagation();
        const index = event.instanceId;
        if (index == null || !items[index]) return;
        onSelect(items[index].memberId);
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <meshStandardMaterial
        color="#ffffff"
        roughness={0.78}
        metalness={0.02}
        transparent
        opacity={opacity}
        depthWrite={opacity > 0.35}
      />
    </instancedMesh>
  );
}

function PrismMesh({
  part,
  opacity,
  selected,
  onClick,
}: {
  part: PrismPart;
  opacity: number;
  selected?: boolean;
  onClick?: () => void;
}) {
  const geo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-part.base / 2, -part.height / 3);
    shape.lineTo(part.base / 2, -part.height / 3);
    shape.lineTo(0, (2 * part.height) / 3);
    shape.closePath();
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: part.depth, bevelEnabled: false });
    geometry.translate(0, 0, -part.depth / 2);
    geometry.computeVertexNormals();
    return geometry;
  }, [part.base, part.height, part.depth]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh
      geometry={geo}
      position={part.position}
      rotation={part.rotation}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
    >
      <meshStandardMaterial
        color={selected ? "#f3d2a4" : part.color}
        emissive={selected ? "#c56a1a" : "#000000"}
        emissiveIntensity={selected ? 0.25 : 0}
        roughness={0.7}
        transparent={!selected}
        opacity={selected ? 1 : opacity}
      />
      {selected ? <Edges color="#e37b22" threshold={15} /> : null}
    </mesh>
  );
}

function SelectedPieces({ member }: { member: Member }) {
  return (
    <group>
      {member.boxes.map((box, index) => (
        <mesh key={index} position={box.position} rotation={box.rotation}>
          <boxGeometry args={box.size} />
          <meshStandardMaterial
            color={box.glass ? "#dff6fb" : "#ff8c1e"}
            emissive={box.glass ? "#000000" : "#e25e00"}
            emissiveIntensity={box.glass ? 0 : 0.42}
            roughness={0.42}
            metalness={0.02}
            transparent={Boolean(box.glass)}
            opacity={box.glass ? 0.62 : 1}
          />
          {box.glass ? null : <Edges color="#3d1c08" threshold={15} />}
        </mesh>
      ))}
      {member.prisms.map((part, index) => (
        <PrismMesh key={index} part={part} opacity={1} selected />
      ))}
    </group>
  );
}

function Mover({
  offset,
  enabled,
  children,
}: {
  offset: [number, number, number];
  enabled: boolean;
  children: ReactNode;
}) {
  const ref = useRef<THREE.Group>(null);
  const reduce = useRef(false);
  useLayoutEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (enabled && ref.current) ref.current.position.set(offset[0], offset[1], offset[2]);
    // Snap only when this group is created, so a late selection does not fly in from the origin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    const k = enabled ? 1 : 0;
    const tx = offset[0] * k;
    const ty = offset[1] * k;
    const tz = offset[2] * k;
    if (reduce.current) {
      group.position.set(tx, ty, tz);
      return;
    }
    group.position.x = THREE.MathUtils.damp(group.position.x, tx, 3.1, delta);
    group.position.y = THREE.MathUtils.damp(group.position.y, ty, 3.1, delta);
    group.position.z = THREE.MathUtils.damp(group.position.z, tz, 3.1, delta);
  });
  return <group ref={ref}>{children}</group>;
}

function yawPoint(point: [number, number, number], facingDeg: number): [number, number, number] {
  const theta = ((facingDeg - 180) * Math.PI) / 180;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [point[0] * c + point[2] * s, point[1], -point[0] * s + point[2] * c];
}

function CameraRig({
  cameraPos,
  target,
  token,
}: {
  cameraPos: [number, number, number];
  target: [number, number, number];
  token: number;
}) {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls) as { target: THREE.Vector3; update: () => void } | null;
  const from = useRef(new THREE.Vector3());
  const fromTarget = useRef(new THREE.Vector3());
  const progress = useRef(1);
  const key = `${token}|${cameraPos.join(",")}|${target.join(",")}`;
  useEffect(() => {
    from.current.copy(camera.position);
    fromTarget.current.copy(controls?.target ?? new THREE.Vector3());
    progress.current = 0;
  }, [key, camera, controls]);
  useFrame((_, delta) => {
    if (progress.current >= 1) return;
    progress.current = Math.min(1, progress.current + delta * 1.15);
    const k = 1 - (1 - progress.current) ** 3;
    camera.position.set(
      from.current.x + (cameraPos[0] - from.current.x) * k,
      from.current.y + (cameraPos[1] - from.current.y) * k,
      from.current.z + (cameraPos[2] - from.current.z) * k,
    );
    if (controls) {
      controls.target.set(
        fromTarget.current.x + (target[0] - fromTarget.current.x) * k,
        fromTarget.current.y + (target[1] - fromTarget.current.y) * k,
        fromTarget.current.z + (target[2] - fromTarget.current.z) * k,
      );
      controls.update();
    }
  });
  return null;
}

function SunLight({ azimuth, altitude, radius, mapSize }: { azimuth: number; altitude: number; radius: number; mapSize: number }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const az = (azimuth * Math.PI) / 180;
  const alt = (Math.max(altitude, 1) * Math.PI) / 180;
  const dist = 32;
  const x = Math.sin(az) * Math.cos(alt) * dist;
  const y = Math.sin(alt) * dist;
  const z = Math.cos(az) * Math.cos(alt) * dist;
  const half = Math.max(7.5, radius);
  useLayoutEffect(() => {
    const lamp = light.current;
    if (!lamp) return;
    lamp.target.position.set(0, 1.5, 0);
    lamp.target.updateMatrixWorld();
    if (!lamp.target.parent) lamp.parent?.add(lamp.target);
    const cam = lamp.shadow.camera;
    cam.left = -half;
    cam.right = half;
    cam.top = half;
    cam.bottom = -half;
    cam.near = 1;
    cam.far = 70;
    cam.updateProjectionMatrix();
    lamp.shadow.bias = -0.00015;
    lamp.shadow.normalBias = 0.012;
  }, [azimuth, altitude, half]);
  return (
    <directionalLight
      ref={light}
      position={[x, Math.max(y, 4), z]}
      intensity={altitude > 0 ? 3.1 : 0}
      castShadow={altitude > 0}
      shadow-mapSize={[mapSize, mapSize]}
      shadow-bias={-0.00015}
      shadow-normalBias={0.012}
    />
  );
}

function CompassRose({ azimuth, facing, place }: { azimuth: number; facing: number; place: [number, number, number] }) {
  const ring = useMemo(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, 1.15, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.92, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    return new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false });
  }, []);
  const mark = (deg: number, radius: number): [number, number, number] => {
    const rad = (deg * Math.PI) / 180;
    return [Math.sin(rad) * radius, 0.06, Math.cos(rad) * radius];
  };
  return (
    <group position={place}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={ring} position={[0, 0.03, 0]}>
        <meshStandardMaterial color="#1e3d34" />
      </mesh>
      <mesh position={mark(0, 1.02)} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.16, 0.42, 3]} />
        <meshStandardMaterial color="#b4332a" />
      </mesh>
      {([90, 180, 270] as const).map((deg) => (
        <mesh key={deg} position={mark(deg, 1.05)}>
          <boxGeometry args={[0.08, 0.05, 0.22]} />
          <meshStandardMaterial color="#1e3d34" />
        </mesh>
      ))}
      <mesh position={mark(facing, 0.72)}>
        <boxGeometry args={[0.1, 0.06, 0.28]} />
        <meshStandardMaterial color="#245c48" />
      </mesh>
      <mesh position={mark(azimuth, 1.28)}>
        <sphereGeometry args={[0.12, 16, 12]} />
        <meshStandardMaterial color="#e2a122" emissive="#c48412" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function viewLook(model: HouseModel, view: "3d" | "eest" | "kulg" | "pealt") {
  const reach = Math.max(model.params.length, model.params.width) / 1000;
  const ridge = model.stats.ridgeHeightMm / 1000;
  const target: [number, number, number] = [0, ridge * 0.38, 0];
  if (view === "eest") return { camera: [0, ridge * 0.45, -Math.max(9, reach * 1.8)] as [number, number, number], target };
  if (view === "kulg") return { camera: [Math.max(9, reach * 1.8), ridge * 0.45, 0] as [number, number, number], target };
  if (view === "pealt") return { camera: [0.01, Math.max(12, reach * 2.2), 0.01] as [number, number, number], target: [0, 0, 0] as [number, number, number] };
  return { camera: model.camera, target: model.target };
}

function World({
  model,
  layers,
  selectedId,
  exploded,
  resetToken,
  view,
  onOrbit,
  facingDeg,
  azimuthDeg,
  altitudeDeg,
  focus,
  onSelect,
  mapSize,
  floorActive,
  draft,
  onFloor,
}: {
  model: HouseModel;
  layers: Record<LayerId, boolean>;
  selectedId: string | null;
  exploded: boolean;
  resetToken: number;
  view: "3d" | "eest" | "kulg" | "pealt";
  onOrbit: (deg: number) => void;
  facingDeg: number;
  azimuthDeg: number;
  altitudeDeg: number;
  focus: JointFocus | null;
  onSelect: (id: string) => void;
  mapSize: number;
  floorActive: boolean;
  draft: { along: "x" | "z"; at: number; from: number; to: number } | null;
  onFloor: (point: { x: number; z: number }, phase: "down" | "move" | "up") => void;
}) {
  const draw = useDraw(model, layers, selectedId, focus);
  const look = focus
    ? { camera: yawPoint(focus.eye, facingDeg), target: yawPoint(focus.target, facingDeg) }
    : viewLook(model, view);
  const selected = model.members.find((member) => member.id === selectedId && layers[member.layer]) ?? null;
  const night = altitudeDeg <= 0;
  const house = (
    <group rotation={[0, ((facingDeg - 180) * Math.PI) / 180, 0]}>
      {PILES.map((pile) => (
        <Mover key={pile} offset={PILE_OFFSET[pile]} enabled={exploded}>
          <BoxPile items={draw.boxes.get(pile) ?? []} opacity={focus ? Math.max(PILE_OPACITY[pile], 0.92) : PILE_OPACITY[pile]} onSelect={onSelect} interactive={!floorActive} />
          {draw.prisms
            .filter((prism) => prism.pile === pile)
            .map((prism) => (
              <PrismMesh
                key={prism.memberId + prism.part.position.join(",")}
                part={prism.part}
                opacity={PILE_OPACITY[pile]}
                onClick={() => onSelect(prism.memberId)}
              />
            ))}
        </Mover>
      ))}
      {selected ? (
        <Mover offset={PILE_OFFSET[selected.pile]} enabled={exploded}>
          <SelectedPieces member={selected} />
        </Mover>
      ) : null}
      <ShadowEnvelope model={model} />
      {floorActive ? (
        <mesh
          position={[0, 0.62, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          onPointerDown={(event) => {
            event.stopPropagation();
            onFloor(floorPoint(event.point, event.object.parent, model.params.length, model.params.width), "down");
          }}
          onPointerMove={(event) => {
            onFloor(floorPoint(event.point, event.object.parent, model.params.length, model.params.width), "move");
          }}
          onPointerUp={(event) => {
            onFloor(floorPoint(event.point, event.object.parent, model.params.length, model.params.width), "up");
          }}
        >
          <planeGeometry args={[model.params.length / 1000, model.params.width / 1000]} />
          <meshBasicMaterial transparent opacity={0.04} depthWrite={false} color="#0f6b4e" />
        </mesh>
      ) : null}
      {draft ? <DraftWall draft={draft} length={model.params.length} width={model.params.width} /> : null}
    </group>
  );
  return (
    <>
      <color attach="background" args={[night ? "#1b242c" : altitudeDeg < 10 ? "#f3d3ae" : "#d5e3e4"]} />
      <hemisphereLight args={[night ? "#9eb0c4" : "#f4f1ea", night ? "#1c2430" : "#b7a48a", night ? 0.12 : 0.16]} />
      <ambientLight intensity={night ? 0.035 : 0.045} />
      <SunLight azimuth={azimuthDeg} altitude={altitudeDeg} radius={Math.max(16, Math.hypot(model.params.length, model.params.width) / 2000 + 8)} mapSize={mapSize} />
      {focus?.id === "wetfloor" ? (
        <pointLight position={yawPoint(focus.eye, facingDeg)} intensity={3.2} distance={7} decay={2} color="#fff4e4" />
      ) : null}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial
          color={model.params.showServices ? "#b7c6c8" : "#c5d5d2"}
          transparent={model.params.showServices}
          opacity={model.params.showServices ? 0.28 : 1}
          depthWrite={!model.params.showServices}
        />
      </mesh>
      <Grid
        position={[0, -0.01, 0]}
        args={[1, 1]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#b7c8cb"
        sectionSize={2.5}
        sectionThickness={1.15}
        sectionColor="#8ea4a8"
        fadeDistance={28}
        fadeStrength={1.45}
        infiniteGrid
        side={THREE.DoubleSide}
      />
      {house}
      <CompassRose
        azimuth={azimuthDeg}
        facing={facingDeg}
        place={[model.params.length / 2000 + 2.8, 0.02, -model.params.width / 2000 - 1.5]}
      />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.12}
        rotateSpeed={0.85}
        zoomSpeed={0.85}
        panSpeed={0.7}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI / 2.04}
        minDistance={focus?.id === "wetfloor" ? 0.6 : 3.2}
        maxDistance={48}
        touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
        mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }}
        enabled={!floorActive}
        onChange={(event) => {
          const controls = event?.target as { getAzimuthalAngle?: () => number } | undefined;
          if (controls?.getAzimuthalAngle) onOrbit((controls.getAzimuthalAngle() * 180) / Math.PI);
        }}
      />
      <CameraRig cameraPos={look.camera} target={look.target} token={resetToken} />
    </>
  );
}

function floorPoint(world: THREE.Vector3, parent: THREE.Object3D | null, length: number, width: number): { x: number; z: number } {
  const local = (parent ?? new THREE.Object3D()).worldToLocal(world.clone());
  return { x: local.x * 1000 + length / 2, z: local.z * 1000 + width / 2 };
}

function DraftWall({ draft, length, width }: { draft: { along: "x" | "z"; at: number; from: number; to: number }; length: number; width: number }) {
  const span = Math.abs(draft.to - draft.from) / 1000;
  const mid = (draft.from + draft.to) / 2000;
  const at = draft.at / 1000;
  const position: [number, number, number] = draft.along === "x"
    ? [mid - length / 2000, 0.7, at - width / 2000]
    : [at - length / 2000, 0.7, mid - width / 2000];
  const size: [number, number, number] = draft.along === "x" ? [span, 0.08, 0.09] : [0.09, 0.08, span];
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial color="#d86a2a" />
    </mesh>
  );
}

export function SceneView(props: {
  model: HouseModel;
  layers: Record<LayerId, boolean>;
  selectedId: string | null;
  exploded: boolean;
  resetToken: number;
  view: "3d" | "eest" | "kulg" | "pealt";
  onOrbit: (deg: number) => void;
  facingDeg: number;
  azimuthDeg: number;
  altitudeDeg: number;
  focus: JointFocus | null;
  onSelect: (id: string | null) => void;
  lite: boolean;
  floorActive: boolean;
  draft: { along: "x" | "z"; at: number; from: number; to: number } | null;
  onFloor: (point: { x: number; z: number }, phase: "down" | "move" | "up") => void;
}) {
  const picked = useRef(0);
  return (
    <Canvas
      shadows
      dpr={props.lite ? [1, 1.5] : [1, 2]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      camera={{ position: props.model.camera, fov: 38, near: 0.08, far: 180 }}
      onPointerMissed={() => {
        if (performance.now() - picked.current < 80) return;
        props.onSelect(null);
      }}
    >
      <World
        model={props.model}
        layers={props.layers}
        selectedId={props.selectedId}
        exploded={props.exploded}
        resetToken={props.resetToken}
        view={props.view}
        onOrbit={props.onOrbit}
        facingDeg={props.facingDeg}
        azimuthDeg={props.azimuthDeg}
        altitudeDeg={props.altitudeDeg}
        focus={props.focus}
        mapSize={props.lite ? 1024 : 2048}
        floorActive={props.floorActive}
        draft={props.draft}
        onFloor={props.onFloor}
        onSelect={(id) => {
          picked.current = performance.now();
          props.onSelect(id);
        }}
      />
    </Canvas>
  );
}
