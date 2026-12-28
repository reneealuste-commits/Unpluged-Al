import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { nf0, nf1 } from "./format";
import { Panel, SelectionCard } from "./components/Panel";
import { SceneView } from "./components/Scene";
import { downloadCsv } from "./export/download";
import { DEFAULT_PARAMS } from "./model/constants";
import { generateHouse } from "./model/generate";
import { computeQuantities, identicalCount } from "./model/quantities";
import { compassName, litFloorShare, solarPosition } from "./model/sun";
import type { LifeInput } from "./model/life";
import { lifePatch } from "./model/life";
import type { JointFocus, LayerId, Params } from "./model/types";
import { clampWallAt, guidesFor, lockEnd, nearestWall, snapAxis, snapPoint, wallFromEnds, wallLength, type PlanPoint } from "./model/wallEdit";
import type { PlacedWindow } from "./model/windows";

const DEFAULT_LAYERS: Record<LayerId, boolean> = {
  vundament: true,
  porand: true,
  seinad: true,
  lagi: true,
  korrus: true,
  katus: true,
  terrass: true,
  margruum: false,
  aknad: true,
  kiled: false,
};

export function App() {
  const [params, setParams] = useState<Params>(DEFAULT_PARAMS);
  const [layers, setLayers] = useState(DEFAULT_LAYERS);
  const [exploded, setExploded] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [waste, setWaste] = useState(10);
  const [resetToken, setResetToken] = useState(0);
  const [busy, setBusy] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [sun, setSun] = useState({ hour: 15, day: 110, facing: 180 });
  const [edits, setEdits] = useState<PlacedWindow[] | null>(null);
  const [windowId, setWindowId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [mode, setMode] = useState<"lihtne" | "tapsem">("lihtne");
  const [tab, setTab] = useState<"moodud" | "konstruktsioon" | "avad" | "tehnosusteemid" | "materjalid">("moodud");
  const [view, setView] = useState<"3d" | "eest" | "kulg" | "pealt">("3d");
  const [orbit, setOrbit] = useState(0);
  const [snap, setSnap] = useState<"peek" | "half" | "full">("half");
  const [undo, setUndo] = useState<Params | null>(null);
  const past = useRef<Params[]>([]);
  const future = useRef<Params[]>([]);
  const skipHistory = useRef(false);
  const lastParams = useRef(params);
  const [life, setLife] = useState<LifeInput>({ age: 32, stuff: 2, cars: 1, kids: 0 });
  const [drawing, setDrawing] = useState(false);
  const [draftStart, setDraftStart] = useState<PlanPoint | null>(null);
  const [draftCursor, setDraftCursor] = useState<PlanPoint | null>(null);
  const [wallRef, setWallRef] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const narrow = useNarrow();

  const model = useMemo(() => generateHouse(params, edits), [params, edits]);
  useEffect(() => {
    if (skipHistory.current) {
      skipHistory.current = false;
      lastParams.current = params;
      return;
    }
    if (lastParams.current !== params) {
      past.current.push(lastParams.current);
      if (past.current.length > 40) past.current.shift();
      future.current = [];
      lastParams.current = params;
      setUndo(past.current[past.current.length - 1] ?? null);
    }
  }, [params]);
  const solar = useMemo(() => solarPosition(sun.day, sun.hour), [sun.day, sun.hour]);
  const daylight = useMemo(
    () => model.daylight.map((room) => ({ ...room, lit: litFloorShare(room.areaM2, room.windows, solar, sun.facing) })),
    [model, solar, sun.facing],
  );
  const report = useMemo(() => computeQuantities(model.members), [model]);
  const selected = model.members.find((member) => member.id === selectedId) ?? null;
  const focus: JointFocus | null = model.joints.find((joint) => joint.id === focusId) ?? null;

  useEffect(() => {
    setWindowId(null);
    if (!wallRef) setSelectedId(null);
  }, [params, wallRef]);

  useEffect(() => {
    if (!wallRef) return;
    const member = model.members.find((item) => item.ref === wallRef);
    setSelectedId(member?.id ?? null);
  }, [model, wallRef]);

  useEffect(() => {
    if (!windowId) return;
    const member = model.members.find((item) => item.ref === windowId);
    if (member) setSelectedId(member.id);
  }, [model, windowId]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (selected && !layers[selected.layer]) setSelectedId(null);
  }, [layers, selected]);

  const wasteSafe = Math.min(30, Math.max(0, Number.isFinite(waste) ? waste : 0));

  const editableNow = (): PlacedWindow[] => edits ?? model.windows.filter((win) => win.editable).map((win) => ({
    id: win.id,
    wall: win.wall,
    floor: win.floor === "2" ? 2 : 1,
    at: win.at,
    width: win.widthMm,
    height: win.heightMm,
    sill: win.sillMm,
    room: win.room,
    role: win.role === "erker" || win.role === "viil" ? win.role : undefined,
  }));

  const lines = model.interiorWalls.filter((wall) => wall.present);
  const guides = guidesFor(lines, params.length, params.width);
  const locked = draftStart && draftCursor ? lockEnd(draftStart, draftCursor, guides.x, guides.z) : null;
  const draftSpec = draftStart && locked ? wallFromEnds(draftStart, locked) : null;
  const draftWall = draftSpec;
  const draftLabel = !drawing
    ? ""
    : !draftStart
      ? "Puuduta seina algust"
      : draftSpec
        ? `${wallLength(draftSpec)} mm`
        : "Liiga lühike";
  const wallHit = model.interiorWalls.find((wall) => wall.id === (wallRef ?? selected?.ref));

  function onPlan(point: PlanPoint, phase: "down" | "move" | "up") {
    if (drawing) {
      if (phase === "down") {
        if (!draftStart) {
          const start = snapPoint(point, guides.x, guides.z);
          setDraftStart(start);
          setDraftCursor(start);
        } else {
          setDraftCursor(point);
        }
        return;
      }
      if (phase === "move") {
        if (draftStart) setDraftCursor(point);
        return;
      }
      if (!draftStart) return;
      const end = lockEnd(draftStart, point, guides.x, guides.z);
      const spec = wallFromEnds(draftStart, end);
      if (!spec) return;
      const id = `sein-lisa-${params.addedWalls.length + 1}`;
      setParams((current) => ({ ...current, addedWalls: [...current.addedWalls, { id, ...spec }] }));
      setWallRef(id);
      setDrawing(false);
      setDraftStart(null);
      setDraftCursor(null);
      return;
    }
    if (phase === "down") {
      const hit = nearestWall(point, lines);
      if (hit && hit.distance < 260) {
        setWallRef(hit.id);
        setDragging(true);
        setMode("tapsem");
      }
      return;
    }
    if (phase === "move" && dragging && wallRef) {
      const wall = model.interiorWalls.find((item) => item.id === wallRef);
      if (!wall) return;
      const raw = wall.along === "x" ? point.z : point.x;
      const axisGuides = (wall.along === "x" ? guides.z : guides.x).filter((guide) => guide !== wall.at);
      const at = clampWallAt(wall.along, snapAxis(raw, axisGuides), params.length, params.width);
      moveWall(wallRef, at);
      return;
    }
    if (phase === "up") setDragging(false);
  }

  function moveWall(id: string, at: number) {
    setParams((current) => {
      if (current.addedWalls.some((wall) => wall.id === id)) {
        return { ...current, addedWalls: current.addedWalls.map((wall) => (wall.id === id ? { ...wall, at } : wall)) };
      }
      return { ...current, wallPlaces: [...current.wallPlaces.filter((place) => place.id !== id), { id, at }] };
    });
  }
  return (
    <div className={`app snap-${narrow ? snap : "side"}`} data-members={model.stats.memberCount}>
      <header className="topbar">
        <div className="house-sum">
          <strong>{nf0.format(params.length)} × {nf0.format(params.width)} mm</strong>
          <span>{nf1.format((params.length * params.width) / 1e6)} m²</span>
        </div>
        <button type="button" className="btn" onClick={() => { setFocusId(null); setView("3d"); setResetToken((n) => n + 1); }}>3D</button>
        <button type="button" className="btn" onClick={() => { setView("eest"); setResetToken((n) => n + 1); }}>Eest</button>
        <button type="button" className="btn" onClick={() => { setView("kulg"); setResetToken((n) => n + 1); }}>Küljelt</button>
        <button type="button" className="btn" onClick={() => { setView("pealt"); setResetToken((n) => n + 1); }}>Pealt</button>
        <button type="button" className="btn" onClick={() => {
          const prev = past.current.pop();
          if (!prev) return;
          future.current.push(params);
          skipHistory.current = true;
          setParams(prev);
          setUndo(past.current[past.current.length - 1] ?? null);
        }}>Võta tagasi</button>
        <button type="button" className="btn" onClick={() => {
          const next = future.current.pop();
          if (!next) return;
          past.current.push(params);
          skipHistory.current = true;
          setParams(next);
        }}>Tee uuesti</button>
        {mode === "tapsem" ? (
          <button type="button" className="btn" aria-pressed={exploded} onClick={() => setExploded((value) => !value)}>Plahvatus</button>
        ) : null}
      </header>
      <div className="viewport">
        <SceneView
          model={model}
          layers={layers}
          selectedId={selectedId}
          exploded={exploded}
          resetToken={resetToken}
          view={view}
          onOrbit={setOrbit}
          facingDeg={sun.facing}
          azimuthDeg={solar.azimuthDeg}
          altitudeDeg={solar.altitudeDeg}
          focus={focus}
          lite={narrow}
          floorActive={drawing}
          draft={draftWall}
          onFloor={onPlan}
          onSelect={(id) => {
            setSelectedId(id);
            if (!id) {
              setWindowId(null);
              return;
            }
            const member = model.members.find((item) => item.id === id);
            setWindowId(member?.ref?.startsWith("w-") ? member.ref : null);
            if (member?.ref?.startsWith("sein-")) {
              setWallRef(member.ref);
              setMode("tapsem");
              setSnap("half");
            } else {
              setWallRef(null);
            }
          }}
        />
        <div className="compass-hud" aria-label="Kompass">
          <div className="rose" style={{ transform: `rotate(${-orbit}deg)` }}>
            <span className="rose-n">P</span>
            <span className="rose-e">I</span>
            <span className="rose-s">L</span>
            <span className="rose-w">Ä</span>
            <span className="rose-house" style={{ transform: `rotate(${sun.facing}deg)` }} />
            <span className="rose-sun" style={{ transform: `rotate(${solar.azimuthDeg}deg)` }} />
          </div>
          <small>Põhi</small>
        </div>
        {drawing && draftLabel ? <p className="draw-label">{draftLabel}</p> : null}
        {selected ? (
          <div className="sel-dock">
            <SelectionCard
              member={selected}
              count={identicalCount(model.members, selected)}
              bearing={wallHit?.bearing}
              onRemoveWall={wallHit?.present ? () => setParams(removeWall(wallHit.id)) : undefined}
              onClear={() => setSelectedId(null)}
            />
          </div>
        ) : null}
      </div>
      <ControlSheet snap={narrow ? snap : "side"} onSnap={setSnap}>
        <div className="mode-switch" role="tablist" aria-label="Vaade">
          {mode === "lihtne" ? (
            <button type="button" className="btn primary" onClick={() => { setMode("tapsem"); if (narrow) setSnap("half"); }}>Konstruktori vaade</button>
          ) : (
            <>
              <button type="button" className="btn" onClick={() => setMode("lihtne")}>Tagasi</button>
              {(["moodud", "konstruktsioon", "avad", "tehnosusteemid", "materjalid"] as const).map((id) => (
                <button key={id} type="button" className={tab === id ? "btn primary" : "btn"} onClick={() => setTab(id)}>
                  {id === "moodud" ? "Mõõdud" : id === "konstruktsioon" ? "Konstruktsioon" : id === "avad" ? "Avad ja seinad" : id === "tehnosusteemid" ? "Tehnosüsteemid" : "Materjalid"}
                </button>
              ))}
            </>
          )}
        </div>
      <Panel
        model={model}
        report={report}
        params={params}
        waste={wasteSafe}
        busy={busy}
        onParam={(key, value) => setParams((current) => ({ ...current, [key]: value }))}
        onFloor={(floor) => setParams((current) => ({ ...current, floor }))}
        onFoundation={(foundation) => setParams((current) => ({ ...current, foundation }))}
        onRoof={(roofCover) => setParams((current) => ({ ...current, roofCover }))}
        onWaste={setWaste}
        sun={sun}
        solar={solar}
        daylight={daylight}
        windowId={windowId}
        onSun={(patch) => setSun((current) => ({ ...current, ...patch }))}
        onWindow={(id) => setWindowId(id)}
        onWindowMove={(id, at) => {
          setEdits(editableNow().map((win) => (win.id === id ? { ...win, at } : win)));
          setWindowId(id);
        }}
        onWindowRemove={(id) => {
          setEdits(editableNow().filter((win) => win.id !== id));
          setWindowId(null);
        }}
        onWindowAdd={(wall, floor) => {
          const list = editableNow();
          const id = `w-uus-${wall}-${floor}-${list.length}`;
          const span = wall === "ees" || wall === "taga" ? params.length : params.width;
          const width = floor === 2 ? 800 : 1000;
          const taken = list.filter((win) => win.wall === wall && win.floor === floor);
          if (floor === 2 && !model.upperStorey) return;
          let at = -1;
          for (let cursor = 280; cursor < span - width - 280; cursor += 120) {
            const hits = taken.some((win) => cursor < win.at + win.width + 200 && cursor + width > win.at - 200);
            if (!hits) {
              at = cursor;
              break;
            }
          }
          if (at < 0) return;
          const win: PlacedWindow = {
            id,
            wall,
            floor,
            at,
            width,
            height: floor === 2 ? 900 : 1100,
            sill: floor === 2 ? 700 : 900,
            room: "Uus aken",
            role: floor === 2 ? "viil" : undefined,
          };
          setEdits([...list, win]);
          setWindowId(id);
        }}
        onWindowsReset={() => {
          setEdits(null);
          setWindowId(null);
        }}
        onJoints={(value) => setParams((current) => ({ ...current, showJoints: value }))}
        onBedroom={(value) => setParams((current) => ({ ...current, showBedroom: value }))}
        onVent={(value) => setParams((current) => ({ ...current, showVent: value }))}
        onInsulation={(value) => setParams((current) => ({ ...current, showInsulation: value }))}
        onOutlets={(value) => setParams((current) => ({ ...current, showOutlets: value }))}
        onLayout={(value) => setParams((current) => ({ ...current, showLayout: value }))}
        onExtraRoom={(value) => setParams((current) => ({ ...current, extraRoom: value, showLayout: value ? true : current.showLayout }))}
        onExtraDoor={(value) => setParams((current) => ({ ...current, showExtraDoor: value }))}
        simple={mode === "lihtne"}
        canUndo={undo != null}
        onUndo={() => {
          if (!undo) return;
          setParams(undo);
          setUndo(null);
        }}
        life={life}
        onCommitLife={(next) => {
          setLife(next);
          setUndo(params);
          setParams((current) => ({ ...current, ...lifePatch(next) }));
        }}
        drawing={drawing}
        draftLabel={draftLabel}
        selectedWallId={wallRef}
        onToggleDraw={() => {
          setDrawing((value) => !value);
          setDraftStart(null);
          setDraftCursor(null);
          if (narrow) setSnap("full");
          setMode("tapsem");
        }}
        onPlan={onPlan}
        onNudge={(delta) => {
          const wall = model.interiorWalls.find((item) => item.id === wallRef);
          if (!wall) return;
          moveWall(wallRef!, clampWallAt(wall.along, wall.at + delta, params.length, params.width));
        }}
        onSelectWall={(id) => {
          setWallRef(id);
          setMode("tapsem");
        }}
        onGarageHeat={(garageHeat) => setParams((current) => ({ ...current, garageHeat }))}
        onGarageFloor={(garageFloor) => setParams((current) => ({ ...current, garageFloor }))}
        onRemoveWall={(id) => setParams(removeWall(id))}
        onRestoreWall={(id) => setParams((current) => ({ ...current, removedWalls: current.removedWalls.filter((item) => item !== id) }))}
        onRestoreWalls={() => {
          setParams((current) => ({ ...current, removedWalls: [], addedWalls: [], wallPlaces: [] }));
          setWallRef(null);
          setDrawing(false);
        }}
        layers={layers}
        onToggleLayer={(id) => setLayers((current) => ({ ...current, [id]: !current[id] }))}
        onSolar={(value) => setParams((current) => ({ ...current, showSolar: value }))}
        onStove={(value) => setParams((current) => ({ ...current, showStove: value }))}
        onSlope={(value) => setParams((current) => ({ ...current, slopeExaggerated: value }))}
        onPlumbing={(value) => setParams((current) => ({ ...current, showPlumbing: value }))}
        onDrainage={(value) => setParams((current) => ({ ...current, showDrainage: value }))}
        onRain={(value) => setParams((current) => ({ ...current, showRain: value }))}
        tab={tab}
        onStorage={(value) => setParams((current) => ({ ...current, showStorage: value }))}
        onSauna={(value) => setParams((current) => ({ ...current, showSauna: value }))}
        onGarage={(value) => setParams((current) => ({ ...current, showGarage: value }))}
        onGuest={(value) => setParams((current) => ({ ...current, showGuest: value }))}
        onServices={(value) => setParams((current) => ({ ...current, showServices: value }))}
        onSoil={(value) => setParams((current) => ({ ...current, showSoil: value }))}
        onWell={(value) => setParams((current) => ({ ...current, showWell: value }))}
        onGroundHeat={(value) => setParams((current) => ({ ...current, showGroundHeat: value }))}
        onGroundLoop={(groundLoop) => setParams((current) => ({ ...current, groundLoop, showGroundHeat: true }))}
        onSmart={(value) => setParams((current) => ({ ...current, showSmart: value }))}
        onBatteryPlace={(batteryPlace) => setParams((current) => ({ ...current, batteryPlace, showSmart: true }))}
        onWetClose={() => {
          setParams((current) => ({ ...current, slopeExaggerated: true }));
          setLayers((current) => ({ ...current, margruum: true }));
          setFocusId("wetfloor");
          setExploded(false);
        }}
        focusId={focusId}
        onFocus={(id) => {
          setFocusId(id);
          setExploded(false);
          if (id) setParams((current) => (current.showJoints ? current : { ...current, showJoints: true }));
        }}
        onSelect={(id) => {
          setSelectedId(id);
          const member = model.members.find((item) => item.id === id);
          if (member?.ref?.startsWith("w-")) setWindowId(member.ref);
          if (member?.ref?.startsWith("sein-")) {
            setWallRef(member.ref);
            setMode("tapsem");
            setSnap("half");
          } else {
            setWallRef(null);
          }
        }}
        onCsv={() => downloadCsv(model, report, wasteSafe)}
        onPdf={() => {
          setBusy(true);
          setPdfError(null);
          import("./export/pdf")
            .then(({ downloadPdf }) => downloadPdf(model, report, wasteSafe))
            .catch(() => setPdfError("PDF-i ei õnnestunud koostada."))
            .finally(() => setBusy(false));
        }}
      />
      </ControlSheet>
      {pdfError ? <p className="toast">{pdfError}</p> : null}
    </div>
  );
}

function removeWall(id: string) {
  return (current: Params): Params => ({
    ...current,
    removedWalls: current.removedWalls.includes(id) ? current.removedWalls : [...current.removedWalls, id],
  });
}

function useNarrow() {
  const query = "(max-width: 979px)";
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const apply = () => setNarrow(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);
  return narrow;
}

function ControlSheet({ snap, onSnap, children }: { snap: "peek" | "half" | "full" | "side"; onSnap: (snap: "peek" | "half" | "full") => void; children: ReactNode }) {
  const startY = useRef(0);
  const moved = useRef(false);
  const order = ["peek", "half", "full"] as const;
  return (
    <section className={`sheet snap-${snap}`} aria-label="Juhtpaneel">
      <button
        type="button"
        className="sheet-handle"
        aria-label="Ava või sulge juhtpaneel"
        onPointerDown={(event) => {
          startY.current = event.clientY;
          moved.current = false;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerUp={(event) => {
          const dy = event.clientY - startY.current;
          if (Math.abs(dy) < 18 || snap === "side") return;
          moved.current = true;
          const index = order.indexOf(snap);
          onSnap(order[Math.min(2, Math.max(0, index + (dy < 0 ? 1 : -1)))]);
        }}
        onClick={() => {
          if (moved.current || snap === "side") {
            moved.current = false;
            return;
          }
          const index = order.indexOf(snap);
          onSnap(order[(index + 1) % order.length]);
        }}
      >
        <span />
      </button>
      <div className="sheet-body">{children}</div>
    </section>
  );
}
