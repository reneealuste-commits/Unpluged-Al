import { useEffect, useMemo, useState } from "react";
import { nf1, nf2 } from "./format";
import { Panel, SelectionCard } from "./components/Panel";
import { SceneView } from "./components/Scene";
import { downloadCsv } from "./export/download";
import { DEFAULT_PARAMS } from "./model/constants";
import { generateHouse } from "./model/generate";
import { computeQuantities, identicalCount } from "./model/quantities";
import { compassName, hourLabel, litFloorShare, solarPosition } from "./model/sun";
import { LAYER_ORDER, type JointFocus, type LayerId, type Params } from "./model/types";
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

  const model = useMemo(() => generateHouse(params, edits), [params, edits]);
  const solar = useMemo(() => solarPosition(sun.day, sun.hour), [sun.day, sun.hour]);
  const daylight = useMemo(
    () => model.daylight.map((room) => ({ ...room, lit: litFloorShare(room.areaM2, room.windows, solar, sun.facing) })),
    [model, solar, sun.facing],
  );
  const report = useMemo(() => computeQuantities(model.members), [model]);
  const selected = model.members.find((member) => member.id === selectedId) ?? null;
  const focus: JointFocus | null = model.joints.find((joint) => joint.id === focusId) ?? null;

  useEffect(() => {
    setSelectedId(null);
    setWindowId(null);
  }, [params]);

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

  return (
    <div className="app" data-members={model.stats.memberCount}>
      <div className="viewport">
        <SceneView
          model={model}
          layers={layers}
          selectedId={selectedId}
          exploded={exploded}
          resetToken={resetToken}
          facingDeg={sun.facing}
          azimuthDeg={solar.azimuthDeg}
          altitudeDeg={solar.altitudeDeg}
          focus={focus}
          onSelect={(id) => {
            setSelectedId(id);
            if (!id) {
              setWindowId(null);
              return;
            }
            const member = model.members.find((item) => item.id === id);
            setWindowId(member?.ref ?? null);
          }}
        />
        <div className="compass-hud" aria-label="Kompass">
          <div className="rose">
            <span className="rose-n">P</span>
            <span className="rose-e">I</span>
            <span className="rose-s">L</span>
            <span className="rose-w">Ä</span>
            <span className="rose-house" style={{ transform: `rotate(${sun.facing}deg)` }} />
            <span className="rose-sun" style={{ transform: `rotate(${solar.azimuthDeg}deg)` }} />
          </div>
          <small>Põhi · päike {compassName(solar.azimuthDeg)}</small>
        </div>
        <div className="hud">
          <div className="hud-top">
            <div className="title-chip">
              <strong>Puitkarkassmaja</strong>
              <span>Üks sõrm pöörab, kaks sõrme suumib ja nihutab. Päike {hourLabel(sun.hour)}, {Math.round(solar.altitudeDeg)}°, fassaad {compassName(sun.facing)}.</span>
            </div>
            <div className={`permit ${model.permit.level}`} aria-label="Ehitusluba">
              <strong>{model.permit.title}</strong>
              <span>{nf1.format(model.permit.footprintM2)} m² · {nf2.format(model.permit.heightMm / 1000)} m</span>
              <small>{model.permit.detail}</small>
            </div>
            <div className="hud-actions">
              <button type="button" className="btn" onClick={() => { setFocusId(null); setResetToken((n) => n + 1); }}>
                Lähtesta vaade
              </button>
              <button
                type="button"
                className="btn"
                aria-pressed={exploded}
                onClick={() => setExploded((value) => !value)}
              >
                Plahvatusvaade
              </button>
            </div>
          </div>
          <div className="hud-bottom">
            {selected ? (
              <SelectionCard
                member={selected}
                count={identicalCount(model.members, selected)}
                onClear={() => setSelectedId(null)}
              />
            ) : (
              <p className="hint">Vaade on läbipaistev sõrestik. Vali detail või lülita kihte.</p>
            )}
            <div className="chips" role="toolbar" aria-label="Kihid">
              {LAYER_ORDER.map((layer) => (
                <button
                  key={layer.id}
                  type="button"
                  className={layers[layer.id] ? "chip on" : "chip"}
                  aria-pressed={layers[layer.id]}
                  title={layer.label}
                  onClick={() => setLayers((current) => ({ ...current, [layer.id]: !current[layer.id] }))}
                >
                  {layer.short}
                </button>
              ))}
            </div>
          </div>
        </div>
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
          let at = 360;
          for (let cursor = 280; cursor < span - width - 280; cursor += 120) {
            const hits = taken.some((win) => cursor < win.at + win.width + 200 && cursor + width > win.at - 200);
            if (!hits) {
              at = cursor;
              break;
            }
          }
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
        onSolar={(value) => setParams((current) => ({ ...current, showSolar: value }))}
        onStove={(value) => setParams((current) => ({ ...current, showStove: value }))}
        onSlope={(value) => setParams((current) => ({ ...current, slopeExaggerated: value }))}
        onPlumbing={(value) => setParams((current) => ({ ...current, showPlumbing: value }))}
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
          if (member?.ref) setWindowId(member.ref);
          document.querySelector(".viewport")?.scrollIntoView({ behavior: "smooth", block: "start" });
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
      {pdfError ? <p className="toast">{pdfError}</p> : null}
    </div>
  );
}
