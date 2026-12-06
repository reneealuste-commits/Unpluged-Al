import { Edges, Grid, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { HouseModel, LayerId, Member, Pile, PrismPart } from "../model/types";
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

function useDraw(model: HouseModel, layers: Record<LayerId, boolean>, selectedId: string | null) {
  return useMemo(() => {
    const boxes = new Map<Pile, DrawBox[]>();
    const prisms: DrawPrism[] = [];
    for (const pile of PILES) boxes.set(pile, []);
    for (const member of model.members) {
      if (!layers[member.layer] || member.id === selectedId) continue;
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
  }, [model, layers, selectedId]);
}

const SHADOW_PILES = new Set<Pile>(["seinad", "seinad-kile", "katus", "katus-kile", "porand", "korrus", "lagi", "aknad", "terrass", "vundament"]);

function BoxPile({
  items,
  opacity,
  onSelect,
}: {
  items: DrawBox[];
  opacity: number;
  onSelect: (id: string) => void;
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
  const pose = useRef({ cameraPos, target });
  pose.current = { cameraPos, target };
  useEffect(() => {
    const next = pose.current;
    camera.position.set(next.cameraPos[0], next.cameraPos[1], next.cameraPos[2]);
    if (controls) {
      controls.target.set(next.target[0], next.target[1], next.target[2]);
      controls.update();
    }
  }, [token, controls, camera]);
  return null;
}

function SunLight({ azimuth, altitude }: { azimuth: number; altitude: number }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const az = (azimuth * Math.PI) / 180;
  const alt = (Math.max(altitude, 1) * Math.PI) / 180;
  const dist = 28;
  const x = Math.sin(az) * Math.cos(alt) * dist;
  const y = Math.sin(alt) * dist;
  const z = Math.cos(az) * Math.cos(alt) * dist;
  useLayoutEffect(() => {
    const lamp = light.current;
    if (!lamp) return;
    lamp.target.position.set(0, 1.4, 0);
    lamp.target.updateMatrixWorld();
    if (!lamp.target.parent) lamp.parent?.add(lamp.target);
    const cam = lamp.shadow.camera;
    cam.left = -11;
    cam.right = 11;
    cam.top = 11;
    cam.bottom = -11;
    cam.near = 0.8;
    cam.far = 60;
    cam.updateProjectionMatrix();
  }, [azimuth, altitude]);
  return (
    <directionalLight
      ref={light}
      position={[x, Math.max(y, 4), z]}
      intensity={altitude > 0 ? 2.8 : 0}
      castShadow={altitude > 0}
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.00035}
      shadow-normalBias={0.035}
    />
  );
}

function Compass({ northZ }: { northZ: number }) {
  return (
    <group position={[0, 0.05, northZ]}>
      <mesh position={[0, 0, -0.45]}>
        <boxGeometry args={[0.07, 0.03, 0.85]} />
        <meshStandardMaterial color="#1e3d34" />
      </mesh>
      <mesh position={[0, 0.01, 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.16, 0.42, 4]} />
        <meshStandardMaterial color="#c4512c" />
      </mesh>
    </group>
  );
}

function World({
  model,
  layers,
  selectedId,
  exploded,
  resetToken,
  facingDeg,
  azimuthDeg,
  altitudeDeg,
  onSelect,
}: {
  model: HouseModel;
  layers: Record<LayerId, boolean>;
  selectedId: string | null;
  exploded: boolean;
  resetToken: number;
  facingDeg: number;
  azimuthDeg: number;
  altitudeDeg: number;
  onSelect: (id: string) => void;
}) {
  const draw = useDraw(model, layers, selectedId);
  const selected = model.members.find((member) => member.id === selectedId && layers[member.layer]) ?? null;
  const night = altitudeDeg <= 0;
  const house = (
    <group rotation={[0, ((facingDeg - 180) * Math.PI) / 180, 0]}>
      {PILES.map((pile) => (
        <Mover key={pile} offset={PILE_OFFSET[pile]} enabled={exploded}>
          <BoxPile items={draw.boxes.get(pile) ?? []} opacity={PILE_OPACITY[pile]} onSelect={onSelect} />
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
    </group>
  );
  return (
    <>
      <color attach="background" args={[night ? "#1b242c" : altitudeDeg < 10 ? "#f3d3ae" : "#d5e3e4"]} />
      <hemisphereLight args={[night ? "#9eb0c4" : "#f7f4ee", night ? "#1c2430" : "#c9b495", night ? 0.16 : 0.38]} />
      <ambientLight intensity={night ? 0.04 : 0.08} />
      <SunLight azimuth={azimuthDeg} altitude={altitudeDeg} />
      <directionalLight position={[-5, 3, 2]} intensity={night ? 0.03 : 0.1} />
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
      <Compass northZ={model.params.width / 2000 + 1.7} />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.12}
        rotateSpeed={0.85}
        zoomSpeed={0.85}
        panSpeed={0.7}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI / 2.04}
        minDistance={3.2}
        maxDistance={48}
        touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
        mouseButtons={{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }}
      />
      <CameraRig cameraPos={model.camera} target={model.target} token={resetToken} />
    </>
  );
}

export function SceneView(props: {
  model: HouseModel;
  layers: Record<LayerId, boolean>;
  selectedId: string | null;
  exploded: boolean;
  resetToken: number;
  facingDeg: number;
  azimuthDeg: number;
  altitudeDeg: number;
  onSelect: (id: string | null) => void;
}) {
  const picked = useRef(0);
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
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
        facingDeg={props.facingDeg}
        azimuthDeg={props.azimuthDeg}
        altitudeDeg={props.altitudeDeg}
        onSelect={(id) => {
          picked.current = performance.now();
          props.onSelect(id);
        }}
      />
    </Canvas>
  );
}
