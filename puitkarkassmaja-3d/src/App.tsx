import { useEffect, useMemo, useState } from "react";
import { Panel, SelectionCard } from "./components/Panel";
import { SceneView } from "./components/Scene";
import { downloadCsv } from "./export/download";
import { DEFAULT_PARAMS } from "./model/constants";
import { generateHouse } from "./model/generate";
import { computeQuantities, identicalCount } from "./model/quantities";
import { LAYER_ORDER, type LayerId, type Params } from "./model/types";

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

  const model = useMemo(() => generateHouse(params), [params]);
  const report = useMemo(() => computeQuantities(model.members), [model]);
  const selected = model.members.find((member) => member.id === selectedId) ?? null;

  useEffect(() => {
    setSelectedId(null);
  }, [params]);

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

  return (
    <div className="app" data-members={model.stats.memberCount}>
      <div className="viewport">
        <SceneView
          model={model}
          layers={layers}
          selectedId={selectedId}
          exploded={exploded}
          resetToken={resetToken}
          onSelect={setSelectedId}
        />
        <div className="hud">
          <div className="hud-top">
            <div className="title-chip">
              <strong>Puitkarkassmaja</strong>
              <span>Üks sõrm pöörab, kaks sõrme suumib ja nihutab.</span>
            </div>
            <div className="hud-actions">
              <button type="button" className="btn" onClick={() => setResetToken((n) => n + 1)}>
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
        onWaste={setWaste}
        onSelect={(id) => {
          setSelectedId(id);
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
