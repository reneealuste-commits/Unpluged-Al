import type { PointerEvent } from "react";
import { nf0, nf1, nf2, nf3, prettySection, shownSection } from "../format";
import { assumptionLines } from "../model/assumptions";
import { purchaseList } from "../model/purchase";
import { whyLine } from "../model/explain";
import { LIMITS } from "../model/constants";
import { FLOOR_CHOICES } from "../model/floorFinish";
import { ROOF_CHOICES } from "../model/roof";
import { withWaste, type QuantityReport } from "../model/quantities";
import { compassName, dayLabel, hourLabel, type SolarPosition } from "../model/sun";
import { appliedSummary, type LifeInput } from "../model/life";
import type { PlanPoint } from "../model/wallEdit";
import { LAYER_ORDER, type BatteryPlace, type DaylightRoom, type FloorType, type FoundationKind, type GarageFloor, type GarageHeat, type GroundLoop, type HouseModel, type LayerId, type Member, type Params, type RoofCover, type WallId } from "../model/types";

interface PanelProps {
  model: HouseModel;
  report: QuantityReport;
  params: Params;
  waste: number;
  busy: boolean;
  onParam: (key: keyof Params, value: number) => void;
  onFloor: (floor: FloorType) => void;
  onFoundation: (foundation: FoundationKind) => void;
  onRoof: (cover: RoofCover) => void;
  onWaste: (value: number) => void;
  onSelect: (id: string) => void;
  onCsv: () => void;
  onPdf: () => void;
  sun: { hour: number; day: number; facing: number };
  solar: SolarPosition;
  daylight: Array<DaylightRoom & { lit: number }>;
  windowId: string | null;
  onSun: (patch: Partial<{ hour: number; day: number; facing: number }>) => void;
  onWindow: (id: string) => void;
  onWindowMove: (id: string, at: number) => void;
  onWindowRemove: (id: string) => void;
  onWindowAdd: (wall: WallId, floor: 1 | 2) => void;
  onWindowsReset: () => void;
  onJoints: (value: boolean) => void;
  onBedroom: (value: boolean) => void;
  onVent: (value: boolean) => void;
  onInsulation: (value: boolean) => void;
  onOutlets: (value: boolean) => void;
  onLayout: (value: boolean) => void;
  onExtraRoom: (value: boolean) => void;
  onExtraDoor: (value: boolean) => void;
  simple: boolean;
  canUndo: boolean;
  onUndo: () => void;
  onGarageHeat: (value: GarageHeat) => void;
  onGarageFloor: (value: GarageFloor) => void;
  onRemoveWall: (id: string) => void;
  onRestoreWall: (id: string) => void;
  onRestoreWalls: () => void;
  life: LifeInput;
  onCommitLife: (next: LifeInput) => void;
  drawing: boolean;
  draftLabel: string;
  selectedWallId: string | null;
  onToggleDraw: () => void;
  onPlan: (point: PlanPoint, phase: "down" | "move" | "up") => void;
  onNudge: (delta: number) => void;
  onSelectWall: (id: string) => void;
  layers: Record<LayerId, boolean>;
  onToggleLayer: (id: LayerId) => void;
  onSolar: (value: boolean) => void;
  onStove: (value: boolean) => void;
  onSlope: (value: boolean) => void;
  onWetClose: () => void;
  onPlumbing: (value: boolean) => void;
  onDrainage: (value: boolean) => void;
  onRain: (value: boolean) => void;
  tab: "moodud" | "konstruktsioon" | "avad" | "tehnosusteemid" | "materjalid";
  onStorage: (value: boolean) => void;
  onSauna: (value: boolean) => void;
  onGarage: (value: boolean) => void;
  onGuest: (value: boolean) => void;
  onServices: (value: boolean) => void;
  onSoil: (value: boolean) => void;
  onWell: (value: boolean) => void;
  onGroundHeat: (value: boolean) => void;
  onGroundLoop: (loop: GroundLoop) => void;
  onSmart: (value: boolean) => void;
  onBatteryPlace: (place: BatteryPlace) => void;
  focusId: string | null;
  onFocus: (id: string | null) => void;
}

const WALLS: Array<{ id: WallId; label: string }> = [
  { id: "ees", label: "Esikülg" },
  { id: "taga", label: "Tagakülg" },
  { id: "vasak", label: "Vasak viil" },
  { id: "parem", label: "Parem viil" },
];

export function Panel({ model, report, params, waste, busy, onParam, onFloor, onFoundation, onRoof, onWaste, onSelect, onCsv, onPdf, sun, solar, daylight, windowId, onSun, onWindow, onWindowMove, onWindowRemove, onWindowAdd, onWindowsReset, onJoints, onBedroom, onVent, onInsulation, onOutlets, onLayout, onExtraRoom, onExtraDoor, simple, canUndo, onUndo, onGarageHeat, onGarageFloor, onRemoveWall, onRestoreWall, onRestoreWalls, life, onCommitLife, drawing, draftLabel, selectedWallId, onToggleDraw, onPlan, onNudge, onSelectWall, layers, onToggleLayer, onSolar, onStove, onSlope, onWetClose, onPlumbing, onDrainage, onRain, tab, onStorage, onSauna, onGarage, onGuest, onServices, onSoil, onWell, onGroundHeat, onGroundLoop, onSmart, onBatteryPlace, focusId, onFocus }: PanelProps) {
  const lines = assumptionLines(model);
  if (simple) {
    return (
      <aside className="panel">
        <header className="panel-intro">
          <h1>Väike peremaja</h1>
          <p>{nf0.format(params.length)} × {nf0.format(params.width)} mm. Köetav pind umbes {nf1.format((params.length * params.width) / 1e6)} m².</p>
        </header>
        <section className="block">
          <div className="presets">
            <button type="button" className="btn" onClick={() => { onParam("length", 5000); onParam("width", 4000); onParam("wallHeight", 2300); onParam("pitch", 40); }}>Väike peremaja</button>
            <button type="button" className="btn" onClick={() => { onParam("length", 5600); onParam("width", 4400); onParam("wallHeight", 2400); onParam("pitch", 38); }}>Paarile</button>
            <button type="button" className="btn" onClick={() => { onParam("length", 10000); onParam("width", 6400); onParam("wallHeight", 2700); onParam("pitch", 22); }}>Ühekordne maja</button>
          </div>
          <p className="readout"><span>Tellimisnimekiri</span><small>Puit on jagatud 3,0, 4,2, 4,8 ja 6,0 m lattideks. Täpne nimekiri on Konstruktori vaates, Materjalid.</small></p>
        </section>
        <section className="block">
          <h2>Tehnosüsteemid</h2>
          <div className="chips">
            <button type="button" className={params.showPlumbing ? "btn primary" : "btn"} onClick={() => onPlumbing(!params.showPlumbing)}>Vesi</button>
            <button type="button" className={params.showDrainage ? "btn primary" : "btn"} onClick={() => onDrainage(!params.showDrainage)}>Drenaaž</button>
            <button type="button" className={params.showRain ? "btn primary" : "btn"} onClick={() => onRain(!params.showRain)}>Vihmavesi</button>
            <button type="button" className={params.showOutlets ? "btn primary" : "btn"} onClick={() => onOutlets(!params.showOutlets)}>Elekter</button>
            <button type="button" className={params.showVent ? "btn primary" : "btn"} onClick={() => onVent(!params.showVent)}>Küte ja õhk</button>
          </div>
          <ul className="legend">
            <li><i style={{ background: "#2f6fbf" }} /> Külm vesi</li>
            <li><i style={{ background: "#c44536" }} /> Soe vesi</li>
            <li><i style={{ background: "#8a6a3b" }} /> Drenaaž</li>
            <li><i style={{ background: "#6d7c86" }} /> Vihmavesi</li>
            <li><i style={{ background: "#e2b100" }} /> Elekter</li>
            <li><i style={{ background: "#7eb6d6" }} /> Õhk</li>
          </ul>
        </section>
      </aside>
    );
  }
  return (
    <aside className="panel">
      <header className="panel-intro">
        <p className="eyebrow">Karkass ja kogused</p>
        <div className="chips" role="toolbar" aria-label="Kihid">
          {LAYER_ORDER.map((layer) => (
            <button key={layer.id} type="button" className={layers[layer.id] ? "chip on" : "chip"} aria-pressed={layers[layer.id]} onClick={() => onToggleLayer(layer.id)}>
              {layer.short}
            </button>
          ))}
        </div>
        <h1>Puitkarkassmaja</h1>
        <p>
          Puitkarkass. Mõõte saab muuta liuguritest. Puuduta detaili, et näha ristlõiget.
          Hinnakirja siin ei ole.
        </p>
      </header>

      <nav className="tabs" aria-label="Konstruktori vaade">
        <span>{tab === "moodud" ? "Mõõdud" : tab === "konstruktsioon" ? "Konstruktsioon" : tab === "avad" ? "Avad ja seinad" : tab === "tehnosusteemid" ? "Tehnosüsteemid" : "Materjalid"}</span>
      </nav>
      <section className="block" hidden={tab !== "moodud"}>
        <h2>Maja mõõdud</h2>
        <div className="fields">
          <Slider label="Maja pikkus" unit="mm" value={params.length} min={LIMITS.length[0]} max={LIMITS.length[1]} step={100} onChange={(v) => onParam("length", v)} />
          <Slider label="Maja laius" unit="mm" value={params.width} min={LIMITS.width[0]} max={LIMITS.width[1]} step={100} onChange={(v) => onParam("width", v)} />
          <Slider label="Seina kõrgus" unit="mm" value={params.wallHeight} min={LIMITS.wallHeight[0]} max={LIMITS.wallHeight[1]} step={50} onChange={(v) => onParam("wallHeight", v)} />
        </div>
        <p className="readout">
          <span>Postide samm <strong>{nf0.format(model.frame.studCc)} mm</strong></span>
          <small>{model.frame.studReason}</small>
        </p>
        <p className="readout">
          <span>Talade samm <strong>{nf0.format(model.frame.joistCc)} mm</strong> · {model.frame.joistName.replace("Põrandatalad ", "")}</span>
          <small>{model.frame.joistReason}</small>
        </p>
        <div className="fields">
          <Slider label="Katuse kalle" unit="°" value={params.pitch} min={LIMITS.pitch[0]} max={LIMITS.pitch[1]} step={1} onChange={(v) => onParam("pitch", v)} />
          <Slider label="Räästa üleulatus" unit="mm" value={params.eaveOverhang} min={LIMITS.eaveOverhang[0]} max={LIMITS.eaveOverhang[1]} step={50} onChange={(v) => onParam("eaveOverhang", v)} />
          <Slider label="Viilu üleulatus" unit="mm" value={params.vergeOverhang} min={LIMITS.vergeOverhang[0]} max={LIMITS.vergeOverhang[1]} step={50} onChange={(v) => onParam("vergeOverhang", v)} />
        </div>
      </section>
      <section className="block" hidden={tab !== "konstruktsioon" && tab !== "tehnosusteemid" && tab !== "avad"}>
        <h3>Vundament</h3>
        <div className="choices" role="radiogroup" aria-label="Vundament">
          <label className={params.foundation === "post" ? "choice on" : "choice"}>
            <input type="radio" name="foundation" checked={params.foundation === "post"} onChange={() => onFoundation("post")} />
            <span>Postvundament<small>Kruvivaiad umbes 2,2 m sammuga ja kandurid. Põranda all on tühi ruum.</small></span>
          </label>
          <label className={params.foundation === "lint" ? "choice on" : "choice"}>
            <input type="radio" name="foundation" checked={params.foundation === "lint"} onChange={() => onFoundation("lint")} />
            <span>Lintvundament<small>Betoonlint ümber maja. Põranda all ei ole täisplokki.</small></span>
          </label>
          <label className={params.foundation === "plaat" ? "choice on" : "choice"}>
            <input type="radio" name="foundation" checked={params.foundation === "plaat"} onChange={() => onFoundation("plaat")} />
            <span>Plaatvundament<small>180 mm plaat maja all.</small></span>
          </label>
        </div>
        <h3>Põrandatüüp</h3>
        <div className="choices" role="radiogroup" aria-label="Põrandatüüp">
          {FLOOR_CHOICES.map((choice) => (
            <label key={choice.id} className={params.floor === choice.id ? "choice on" : "choice"}>
              <input
                type="radio"
                name="floor"
                value={choice.id}
                checked={params.floor === choice.id}
                onChange={() => onFloor(choice.id)}
              />
              <span>
                {choice.label}
                <small>{choice.hint}</small>
              </span>
            </label>
          ))}
        </div>
        <label className={params.showBedroom ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showBedroom} onChange={(event) => onBedroom(event.target.checked)} />
          <span>
            Magamistoa sisustus
            <small>Voodi ja riidekapp esimese korruse magamistoas.</small>
          </span>
        </label>
        <label className={params.showInsulation ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showInsulation} onChange={(event) => onInsulation(event.target.checked)} />
          <span>
            Soojustus
            <small>Vill posti, tala ja penni vahel. Välja lülitades kaob see ka lõikeloendist.</small>
          </span>
        </label>
        <label className={params.showVent ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showVent} onChange={(event) => onVent(event.target.checked)} />
          <span>
            Ventilatsioon
            <small>Sissepuhe eluruumidesse, väljatõmme vannitoast ja kööginurgast.</small>
          </span>
        </label>
        <label className={params.showOutlets ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showOutlets} onChange={(event) => onOutlets(event.target.checked)} />
          <span>
            230 V pistikupesad
            <small>Üks maandusega pesa igas toas, 300 mm põrandast.</small>
          </span>
        </label>
        <label className={params.showLayout ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showLayout} onChange={(event) => onLayout(event.target.checked)} />
          <span>
            Näita paigutust
            <small>Värvilised ruumid esimese korruse põrandal.</small>
          </span>
        </label>
        <h3>Katusekate</h3>
        <div className="choices" role="radiogroup" aria-label="Katusekate">
          {ROOF_CHOICES.map((choice) => (
            <label key={choice.id} className={params.roofCover === choice.id ? "choice on" : "choice"}>
              <input
                type="radio"
                name="roof"
                value={choice.id}
                checked={params.roofCover === choice.id}
                onChange={() => onRoof(choice.id)}
              />
              <span>
                {choice.label}
                <small>{choice.hint}</small>
              </span>
            </label>
          ))}
        </div>
        <label className={params.showSolar ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showSolar} onChange={(event) => onSolar(event.target.checked)} />
          <span>
            Päikesepaneelid
            <small>{model.solarCount} moodulit 1134×1722 mm mahub esikülje kaldpinnale.</small>
          </span>
        </label>
        <button type="button" className={params.extraRoom ? "choice on" : "choice"} onClick={() => onExtraRoom(!params.extraRoom)}>
          <span>
            {params.extraRoom ? "Eemalda kabinet" : "Lisa kabinet"}
            <small>Üks vahesein elutoa otsas. Seda saab välja üürida.</small>
          </span>
        </button>
        <label className={params.showExtraDoor ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showExtraDoor} onChange={(event) => onExtraDoor(event.target.checked)} />
          <span>Tagauks<small>Teine välisuks tagaseinas, oma sillusega.</small></span>
        </label>
        <LifePanel canUndo={canUndo} onUndo={onUndo} life={life} onCommit={onCommitLife} params={params} />
        <WallEditor
          model={model}
          drawing={drawing}
          draftLabel={draftLabel}
          selectedWallId={selectedWallId}
          onToggleDraw={onToggleDraw}
          onPlan={onPlan}
          onNudge={onNudge}
          onSelectWall={onSelectWall}
          onRemoveWall={onRemoveWall}
          onRestoreWall={onRestoreWall}
          onRestoreWalls={onRestoreWalls}
        />
        <label className={params.showStove ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showStove} onChange={(event) => onStove(event.target.checked)} />
          <span>
            Salvestav ahi
            <small>Ahjutellis parema viilu vastas. Suits läheb seinast välja metallkorstnasse.</small>
          </span>
        </label>
        <label className={params.slopeExaggerated ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.slopeExaggerated} onChange={(event) => onSlope(event.target.checked)} />
          <span>
            Venita märja põranda kalle
            <small>Joonis on 10 korda järsem ja värv näitab langust. Päris kalle on 1:100, dušis 1:50.</small>
          </span>
        </label>
        <button type="button" className={focusId === "wetfloor" ? "choice on" : "choice"} onClick={onWetClose}>
          <span>
            Vaata kallet lähedalt
            <small>Kaamera läheb alumise vannitoa põrandale ja kalle venib nähtavaks.</small>
          </span>
        </button>
        <label className={params.showPlumbing ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showPlumbing} onChange={(event) => onPlumbing(event.target.checked)} />
          <span>
            Vesi ja kanalisatsioon
            <small>Külm ja soe vesi vannituppa ja kööginurka. Odav boiler tehnoruumis.</small>
          </span>
        </label>
        <label className={params.showDrainage ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showDrainage} onChange={(event) => onDrainage(event.target.checked)} />
          <span>
            Drenaaž
            <small>Perforeeritud toru ümber maja ja vaatluskaevud nurkades.</small>
          </span>
        </label>
        <label className={params.showRain ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showRain} onChange={(event) => onRain(event.target.checked)} />
          <span>
            Vihmavesi
            <small>Rennid, allavoolutorud, lehtrid ja immutus.</small>
          </span>
        </label>
        <label className={params.showStorage ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showStorage} onChange={(event) => onStorage(event.target.checked)} />
          <span>
            Panipaik ja tööriistakuur
            <small>Riiul tehnoruumis ja eraldi väike puitkuur maja paremal.</small>
          </span>
        </label>
        <label className={params.showSauna ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showSauna} onChange={(event) => onSauna(event.target.checked)} />
          <span>Saun<small>Eraldi puitsaun krundil.</small></span>
        </label>
        <label className={params.showGarage ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showGarage} onChange={(event) => onGarage(event.target.checked)} />
          <span>Garaaž<small>Kaks autot, töölaud ja rehvirest.</small></span>
        </label>
        {params.showGarage ? (
          <div className="choices">
            <label className={params.garageHeat === "kylm" ? "choice on" : "choice"}>
              <input type="radio" name="garage-heat" checked={params.garageHeat === "kylm"} onChange={() => onGarageHeat("kylm")} />
              <span>Kütmata<small>Ilma seinasoojustuseta.</small></span>
            </label>
            <label className={params.garageHeat === "soe" ? "choice on" : "choice"}>
              <input type="radio" name="garage-heat" checked={params.garageHeat === "soe"} onChange={() => onGarageHeat("soe")} />
              <span>Köetav<small>145 mm soojustust seintes.</small></span>
            </label>
            <label className={params.garageFloor === "betoon" ? "choice on" : "choice"}>
              <input type="radio" name="garage-floor" checked={params.garageFloor === "betoon"} onChange={() => onGarageFloor("betoon")} />
              <span>Betoonpõrand<small>Plaat garaaži all.</small></span>
            </label>
            <label className={params.garageFloor === "killustik" ? "choice on" : "choice"}>
              <input type="radio" name="garage-floor" checked={params.garageFloor === "killustik"} onChange={() => onGarageFloor("killustik")} />
              <span>Killustikpõrand<small>200 mm killustikku.</small></span>
            </label>
          </div>
        ) : null}
        <label className={params.showGuest ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showGuest} onChange={(event) => onGuest(event.target.checked)} />
          <span>Külalistetuba<small>Oma uks ja üks parkimiskoht.</small></span>
        </label>
        <label className={params.showServices ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showServices} onChange={(event) => onServices(event.target.checked)} />
          <span>Torud maa all<small>Vesi, kanalisatsioon, septik ja sadeveekaev.</small></span>
        </label>
        <label className={params.showSoil ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showSoil} onChange={(event) => onSoil(event.target.checked)} />
          <span>
            Pinnas ja drenaaž
            <small>Muld, liiv või moreen, savi. Killustik ja toru talla kõrval.</small>
          </span>
        </label>
        <label className={params.showWell ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showWell} onChange={(event) => onWell(event.target.checked)} />
          <span>
            Põhjavesi ja puurkaev
            <small>Eeldatud veepind ja puurkaev maja taga.</small>
          </span>
        </label>
        <label className={params.showGroundHeat ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showGroundHeat} onChange={(event) => onGroundHeat(event.target.checked)} />
          <span>
            Maaküte
            <small>Horisontaalne kontuur hoovis või lühendatud puurauk.</small>
          </span>
        </label>
        <div className="choices" role="radiogroup" aria-label="Maakütte kontuur">
          {([
            ["horisontaalne", "Horisontaalne", "Torud esiväljaku pinnases."],
            ["vertikaalne", "Vertikaalne", "Puurauk. Joonis on lühike."],
          ] as const).map(([id, label, hint]) => (
            <label key={id} className={params.groundLoop === id ? "choice on" : "choice"}>
              <input type="radio" name="ground" value={id} checked={params.groundLoop === id} onChange={() => onGroundLoop(id)} />
              <span>
                {label}
                <small>{hint}</small>
              </span>
            </label>
          ))}
        </div>
        <label className={params.showSmart ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showSmart} onChange={(event) => onSmart(event.target.checked)} />
          <span>
            Tark maja
            <small>Põrandaküte odavatel tundidel ja aku õues, majast veidi õhku.</small>
          </span>
        </label>
        <div className="choices" role="radiogroup" aria-label="Aku koht">
          {([
            ["kuur", "Aku kuuris", "Väike puitkuur maja kõrval."],
            ["maa", "Aku maa all", "Kamber pinnases, õhukanal majast."],
          ] as const).map(([id, label, hint]) => (
            <label key={id} className={params.batteryPlace === id ? "choice on" : "choice"}>
              <input type="radio" name="battery" value={id} checked={params.batteryPlace === id} onChange={() => onBatteryPlace(id)} />
              <span>
                {label}
                <small>{hint}</small>
              </span>
            </label>
          ))}
        </div>
        <label className={params.showJoints ? "choice on" : "choice"}>
          <input type="checkbox" checked={params.showJoints} onChange={(event) => onJoints(event.target.checked)} />
          <span>
            Näita ühendusi
            <small>Ankrupoldid, niiskustõke, naelutusnurgad, kruvid ja korstnaplekk. Üldised poekaubad, ilma margita.</small>
          </span>
        </label>
        <div className="win-list">
          {model.joints.filter((joint) => joint.id !== "wetfloor").map((joint) => (
            <button key={joint.id} type="button" className={focusId === joint.id ? "on" : ""} onClick={() => onFocus(focusId === joint.id ? null : joint.id)}>
              {joint.label}
              <small>{joint.text}</small>
            </button>
          ))}
        </div>
        <h3>Katus</h3>
        <p className="fine">Kalle muudab ainult harja kõrgust ja sarika pikkust. Räästas ja viil on eraldi, roovid jäävad räästa suhtes paigale.</p>
        <div className="fields">
          <Slider label="Katuse kalle" unit="°" value={params.pitch} min={LIMITS.pitch[0]} max={LIMITS.pitch[1]} step={1} onChange={(v) => onParam("pitch", v)} />
          <Slider label="Räästa üleulatus" unit="mm" value={params.eaveOverhang} min={LIMITS.eaveOverhang[0]} max={LIMITS.eaveOverhang[1]} step={50} onChange={(v) => onParam("eaveOverhang", v)} />
          <Slider label="Viilu üleulatus" unit="mm" value={params.vergeOverhang} min={LIMITS.vergeOverhang[0]} max={LIMITS.vergeOverhang[1]} step={50} onChange={(v) => onParam("vergeOverhang", v)} />
          <Slider label="Sarikate samm" unit="mm" value={params.rafterCC} min={LIMITS.rafterCC[0]} max={LIMITS.rafterCC[1]} step={50} onChange={(v) => onParam("rafterCC", v)} />
        </div>
        <dl className="stats">
          <div><dt>Põrandast laeni</dt><dd>{nf0.format(model.stats.floorToCeilingMm)} mm</dd></div>
          <div><dt>Harja kõrgus</dt><dd>{nf0.format(model.stats.ridgeHeightMm)} mm</dd></div>
          <div><dt>Sarika pikkus</dt><dd>{nf0.format(model.stats.rafterLengthMm)} mm</dd></div>
          {model.upperStorey ? <div><dt>Põlvsein</dt><dd>{nf0.format(model.stats.kneeHeightMm)} mm</dd></div> : null}
          {model.upperStorey ? (
            <>
              <div><dt>Trepi tõus</dt><dd>{nf0.format(model.stair.riseMm)} mm</dd></div>
              <div><dt>Trepi kõnd</dt><dd>{nf0.format(model.stair.goingMm)} mm</dd></div>
              <div><dt>2R+G</dt><dd>{nf0.format(model.stair.twoRPlusG)} mm</dd></div>
              <div><dt>Trepi kalle</dt><dd>{nf1.format(model.stair.pitchDeg)}°</dd></div>
              <div><dt>Vaba kõrgus</dt><dd>{nf0.format(model.stair.headroomMm)} mm</dd></div>
              <div><dt>Astmeid</dt><dd>{model.stair.steps} · {model.stair.layout}</dd></div>
            </>
          ) : (
            <div><dt>Teine korrus</dt><dd>ei mahu</dd></div>
          )}
          <div><dt>Põrandatala</dt><dd>{nf0.format(model.stats.floorSpanMm)} mm</dd></div>
          <div><dt>Ühtlustatud postisamm</dt><dd>{nf0.format(model.stats.studSpacingMm)} mm</dd></div>
          <div><dt>Tükke mudelis</dt><dd>{nf0.format(model.stats.memberCount)}</dd></div>
        </dl>
        {model.warnings.map((warning) => (
          <p key={warning} className="warn">{warning}</p>
        ))}
      </section>

      {tab === "avad" ? <SunAndWindows
        sun={sun}
        solar={solar}
        daylight={daylight}
        windows={model.windows}
        windowId={windowId}
        onSun={onSun}
        onWindow={onWindow}
        onWindowMove={onWindowMove}
        onWindowRemove={onWindowRemove}
        onWindowAdd={onWindowAdd}
        onWindowsReset={onWindowsReset}
      /> : null}

      <section className="block" id="materjalid" hidden={tab !== "materjalid"}>
        <div className="block-head">
          <h2>Tellimisnimekiri</h2>
        </div>
        <ul className="shop">
          {purchaseList(model.members).slice(0, 24).map((row) => (
            <li key={row.text}><small>{row.group}</small> {row.text}</li>
          ))}
        </ul>
        <div className="block-head">
          <h2>Lõikeloend</h2>
          <label className="waste">
            Kadu
            <input
              type="number"
              min={0}
              max={30}
              step={1}
              value={waste}
              onChange={(event) => onWaste(Number(event.target.value))}
              aria-label="Kaduprotsent"
            />
            %
          </label>
        </div>
        <div className="totals">
          <Total label="Puitu" value={`${nf3.format(report.timberVolumeM3)} m³`} extra={`${nf3.format(withWaste(report.timberVolumeM3, waste))} m³ kaoga`} />
          <Total label="Jooksvat meetrit" value={`${nf1.format(report.timberRunningM)} jm`} extra={`${nf1.format(withWaste(report.timberRunningM, waste))} jm kaoga`} />
          <Total label="Puitdetaile" value={`${nf0.format(report.timberCount)} tk`} extra="lauad, postid, talad, sarikad" />
        </div>
        <div className="exports">
          <button type="button" className="btn" onClick={onCsv}>Ekspordi CSV</button>
          <button type="button" className="btn primary" onClick={onPdf} disabled={busy}>
            {busy ? "Koostan PDF-i…" : "Ekspordi PDF"}
          </button>
        </div>
        <p className="fine">CSV kasutab semikoolonit ja kümnendkoma, et see avaneks Excelis. Rida lõikeloendis valib vastava detaili mudelis.</p>

        <h3>Puit</h3>
        {report.timber.map((group, index) => (
          <details key={group.name + group.section} className="cut" open={index < 2}>
            <summary>
              <span>{group.name}</span>
              <span className="sum-meta">
                {nf0.format(group.count)} tk · {nf1.format(group.runningM)} jm · {nf3.format(group.volumeM3)} m³
              </span>
            </summary>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Pikkus</th>
                    <th className="num">Tükke</th>
                    <th className="num">jm</th>
                    <th className="num">m³</th>
                    <th className="num">m³ +{waste}%</th>
                  </tr>
                </thead>
                <tbody>
                  {group.rows.map((row) => {
                    const running = (row.lengthMm / 1000) * row.count;
                    const volume = row.volumeM3;
                    return (
                      <tr key={row.lengthMm} onClick={() => onSelect(row.exampleId)}>
                        <td>{nf0.format(row.lengthMm)} mm</td>
                        <td className="num">{nf0.format(row.count)}</td>
                        <td className="num">{nf2.format(running)}</td>
                        <td className="num">{nf3.format(volume)}</td>
                        <td className="num">{nf3.format(withWaste(volume, waste))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </details>
        ))}

        <h3>Plaadid, kiled ja katus</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nimetus</th>
                <th className="num">m²</th>
                <th className="num">jm</th>
                <th className="num">m² +{waste}%</th>
                <th className="num">m³</th>
              </tr>
            </thead>
            <tbody>
              {report.areas.map((area) => (
                <tr key={area.kind + area.name} onClick={() => onSelect(area.exampleId)}>
                  <td>
                    {area.name}
                    <small>{area.count} tk</small>
                  </td>
                  <td className="num">{nf2.format(area.areaM2)}</td>
                  <td className="num">{area.runningM > 0 ? nf1.format(area.runningM) : "–"}</td>
                  <td className="num">{nf2.format(withWaste(area.areaM2, waste))}</td>
                  <td className="num">{area.volumeM3 > 0 ? nf3.format(area.volumeM3) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3>Uksed ja aknad</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ava</th>
                <th>Mõõt</th>
                <th className="num">Tükke</th>
              </tr>
            </thead>
            <tbody>
              {report.openings.map((opening) => (
                <tr key={opening.note + opening.section} onClick={() => onSelect(opening.exampleId)}>
                  <td>{opening.note || "Ava"}</td>
                  <td>{prettySection(opening.section)} mm</td>
                  <td className="num">{nf0.format(opening.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3>Muu</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Materjal</th>
                <th className="num">m³</th>
                <th className="num">m³ +{waste}%</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Vundament</td>
                <td className="num">{nf2.format(report.concreteM3)}</td>
                <td className="num">{nf2.format(withWaste(report.concreteM3, waste))}</td>
              </tr>
              <tr>
                <td>Korsten</td>
                <td className="num">{nf2.format(report.masonryM3)}</td>
                <td className="num">{nf2.format(withWaste(report.masonryM3, waste))}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="block" id="eeldused" hidden={tab !== "materjalid"}>
        <h2>Eeldused</h2>
        <p className="fine">Peidetud sõlmed, mida lõikejoonisel ei ole, on lahendatud tavalise Eesti puitkarkassi järgi.</p>
        <ol className="assumptions">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ol>
      </section>
    </aside>
  );
}

function LifePanel({ compact, canUndo, onUndo, life, onCommit, params }: { compact?: boolean; canUndo: boolean; onUndo: () => void; life: LifeInput; onCommit: (next: LifeInput) => void; params: Params }) {
  const sliders = (
    <div className="fields">
      <Slider label="Vanus" unit="a" value={life.age} min={18} max={90} step={1} onChange={(value) => onCommit({ ...life, age: value, preset: undefined })} />
      <Slider label="Asjade hulk" unit="/ 5" value={life.stuff} min={1} max={5} step={1} onChange={(value) => onCommit({ ...life, stuff: value, preset: undefined })} />
      <Slider label="Autod" unit="tk" value={life.cars} min={0} max={3} step={1} onChange={(value) => onCommit({ ...life, cars: value, preset: undefined })} />
      <Slider label="Lapsed" unit="tk" value={life.kids} min={0} max={4} step={1} onChange={(value) => onCommit({ ...life, kids: value, preset: undefined })} />
    </div>
  );
  return (
    <section className="block">
      <h2>Eluolu</h2>
      <div className="choices">
        <button type="button" className="choice" onClick={() => onCommit({ age: 28, stuff: 2, cars: 1, kids: 0, preset: "paar" })}>
          <span>Noor paar<small>Väike maja, üks magamistuba, üks auto.</small></span>
        </button>
        <button type="button" className="choice" onClick={() => onCommit({ age: 36, stuff: 4, cars: 2, kids: 2, preset: "pere" })}>
          <span>Pere, 2 last<small>Teine korrus, saun ja garaaž.</small></span>
        </button>
        <button type="button" className="choice" onClick={() => onCommit({ age: 68, stuff: 3, cars: 1, kids: 0, preset: "pension" })}>
          <span>Pensionär või kaugtöö<small>Ühekordne, külaline, tagauks.</small></span>
        </button>
      </div>
      {compact ? <details className="fold"><summary>Täpsusta eluolu</summary>{sliders}</details> : sliders}
      <ul className="fine">
        {appliedSummary(params).map((line) => <li key={line}>{line}</li>)}
      </ul>
      <button type="button" className="btn" disabled={!canUndo} onClick={onUndo}>Võta tagasi</button>
    </section>
  );
}

function WallEditor({
  model,
  drawing,
  draftLabel,
  selectedWallId,
  onToggleDraw,
  onPlan,
  onNudge,
  onSelectWall,
  onRemoveWall,
  onRestoreWall,
  onRestoreWalls,
}: {
  model: HouseModel;
  drawing: boolean;
  draftLabel: string;
  selectedWallId: string | null;
  onToggleDraw: () => void;
  onPlan: (point: PlanPoint, phase: "down" | "move" | "up") => void;
  onNudge: (delta: number) => void;
  onSelectWall: (id: string) => void;
  onRemoveWall: (id: string) => void;
  onRestoreWall: (id: string) => void;
  onRestoreWalls: () => void;
}) {
  const selected = model.interiorWalls.find((wall) => wall.id === selectedWallId) ?? null;
  const locate = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * model.params.length;
    const z = (1 - (event.clientY - box.top) / box.height) * model.params.width;
    return { x, z };
  };
  return (
    <section className="block">
      <h2>Vaheseinad</h2>
      <p className="fine">Joonista sein kahe punktiga plaanil või põrandal. Lohista valitud seina või nihuta 100 mm. Kandesein on märgitud. Taasta algne paneb kõik tagasi.</p>
      <svg
        className="plan"
        viewBox={`0 0 ${model.params.length} ${model.params.width}`}
        preserveAspectRatio="none"
        role="application"
        aria-label="Põhiplaan"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          onPlan(locate(event), "down");
        }}
        onPointerMove={(event) => {
          if (!drawing && event.buttons === 0 && event.pointerType !== "touch") return;
          onPlan(locate(event), "move");
        }}
        onPointerUp={(event) => onPlan(locate(event), "up")}
      >
        <rect x={80} y={80} width={model.params.length - 160} height={model.params.width - 160} fill="#f6f1e6" stroke="#1e3d34" strokeWidth={40} />
        {model.interiorWalls.filter((wall) => wall.present).map((wall) => {
          const x1 = wall.along === "x" ? wall.from : wall.at;
          const x2 = wall.along === "x" ? wall.to : wall.at;
          const y1 = model.params.width - (wall.along === "x" ? wall.at : wall.from);
          const y2 = model.params.width - (wall.along === "x" ? wall.at : wall.to);
          const chosen = wall.id === selectedWallId;
          return (
            <line
              key={wall.id}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={chosen ? "#d86a2a" : wall.bearing ? "#8a403c" : "#1e3d34"}
              strokeWidth={chosen ? 90 : 50}
            />
          );
        })}
      </svg>
      <p className="plan-read">{draftLabel || (selected ? `${Math.round(Math.abs(selected.to - selected.from))} mm, koht ${Math.round(selected.at)} mm` : "Ees on all. Puuduta seina või joonista uus.")}</p>
      <div className="row-btns">
        <button type="button" className={drawing ? "btn primary" : "btn"} aria-pressed={drawing} onClick={onToggleDraw}>
          {drawing ? "Katkesta joonistus" : "Joonista sein"}
        </button>
        <button type="button" className="btn" onClick={onRestoreWalls}>Taasta algne</button>
      </div>
      {selected?.present ? (
        <div className="row-btns">
          <button type="button" className="btn" onClick={() => onNudge(-100)}>− 100 mm</button>
          <button type="button" className="btn" onClick={() => onNudge(100)}>+ 100 mm</button>
          <button type="button" className="btn" onClick={() => onRemoveWall(selected.id)}>Eemalda</button>
        </div>
      ) : null}
      {selected?.bearing ? <p className="warn">Kandesein. Talad toetuvad sellele. Nihutamine ei arvuta talasid ümber.</p> : null}
      <div className="choices">
        {model.interiorWalls.map((wall) => (
          <div key={wall.id} className={wall.id === selectedWallId ? "choice on" : "choice"}>
            <button type="button" className="btn" onClick={() => onSelectWall(wall.id)}>{wall.label}</button>
            {wall.bearing ? <small>Kandesein. Talad toetuvad sellele.</small> : <small>Vahesein.</small>}
            {wall.present ? (
              <button type="button" className="btn" onClick={() => onRemoveWall(wall.id)}>Eemalda</button>
            ) : (
              <button type="button" className="btn" onClick={() => onRestoreWall(wall.id)}>Taasta</button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function Slider({
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        <strong>
          {nf0.format(value)} {unit}
        </strong>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function Total({ label, value, extra }: { label: string; value: string; extra: string }) {
  return (
    <div className="total">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{extra}</small>
    </div>
  );
}

export function SelectionCard({
  member,
  count,
  onClear,
  bearing,
  onRemoveWall,
}: {
  member: Member;
  count: number;
  onClear: () => void;
  bearing?: boolean;
  onRemoveWall?: () => void;
}) {
  return (
    <article className="sel" aria-live="polite">
      <p className="eyebrow">Valitud detail</p>
      <h2>{member.name}</h2>
      <dl>
        <div>
          <dt>{member.kind === "opening" ? "Ava" : "Ristlõige"}</dt>
          <dd>{shownSection(member.name, member.section)}{member.kind === "opening" ? " mm" : ""}</dd>
        </div>
        {member.lengthMm ? (
          <div>
            <dt>Pikkus</dt>
            <dd>{nf0.format(member.lengthMm)} mm</dd>
          </div>
        ) : null}
        {member.areaM2 ? (
          <div>
            <dt>Pindala</dt>
            <dd>{nf2.format(member.areaM2)} m²</dd>
          </div>
        ) : null}
        {member.kind === "insulation" || member.kind === "concrete" || member.kind === "masonry" ? (
          <div>
            <dt>Maht</dt>
            <dd>{nf3.format(member.volumeM3)} m³</dd>
          </div>
        ) : null}
        <div>
          <dt>Ühesuguseid</dt>
          <dd>{nf0.format(count)} tk</dd>
        </div>
      </dl>
      {member.note ? <p className="sel-note">{member.note}</p> : null}
      {whyLine(member.name) ? <p className="sel-note">{whyLine(member.name)}</p> : null}
      {bearing ? <p className="sel-note">Kandesein. Talad toetuvad sellele.</p> : null}
      {onRemoveWall ? <button type="button" className="btn" onClick={onRemoveWall}>Eemalda sein</button> : null}
      <button type="button" className="btn tiny" onClick={onClear}>Tühista valik</button>
    </article>
  );
}

function SunAndWindows({
  sun,
  solar,
  daylight,
  windows,
  windowId,
  onSun,
  onWindow,
  onWindowMove,
  onWindowRemove,
  onWindowAdd,
  onWindowsReset,
}: {
  sun: PanelProps["sun"];
  solar: SolarPosition;
  daylight: PanelProps["daylight"];
  windows: HouseModel["windows"];
  windowId: string | null;
  onSun: PanelProps["onSun"];
  onWindow: PanelProps["onWindow"];
  onWindowMove: PanelProps["onWindowMove"];
  onWindowRemove: PanelProps["onWindowRemove"];
  onWindowAdd: PanelProps["onWindowAdd"];
  onWindowsReset: PanelProps["onWindowsReset"];
}) {
  const picked = windows.find((win) => win.id === windowId && win.editable) ?? null;
  const wall = picked?.wall ?? "ees";
  return (
    <section className="block">
      <h2>Päike</h2>
      <p className="fine">Tallinn, 59,4° põhjalaiust. Kell on kohalik aeg, suvi UTC+3 ja talv UTC+2. Põhjanool seisab paigal, maja pöörab.</p>
      <div className="fields">
        <Slider label="Fassaad vaatab" unit={compassName(sun.facing)} value={sun.facing} min={0} max={359} step={5} onChange={(v) => onSun({ facing: v })} />
        <Slider label="Kellaaeg" unit={hourLabel(sun.hour)} value={sun.hour} min={0} max={24} step={0.25} onChange={(v) => onSun({ hour: v })} />
        <Slider label="Kuupäev" unit={dayLabel(sun.day)} value={sun.day} min={1} max={365} step={1} onChange={(v) => onSun({ day: v })} />
      </div>
      <dl className="stats">
        <div><dt>Päikese kõrgus</dt><dd>{nf0.format(Math.round(solar.altitudeDeg))}°</dd></div>
        <div><dt>Asimuut</dt><dd>{nf0.format(Math.round(solar.azimuthDeg))}° {compassName(solar.azimuthDeg)}</dd></div>
      </dl>
      <h3>Valgus tubades</h3>
      <p className="fine">Ligikaudne otsene päike põrandal. Hajus valgus ja peegeldused ei ole sees.</p>
      <ul className="win-list">
        {daylight.map((room) => (
          <li key={room.floor + room.name}>
            {room.name}, {room.floor}. korrus — {room.lit <= 0.02 ? "vari" : `${Math.round(room.lit * 100)}% põrandast päikese käes`}
          </li>
        ))}
      </ul>

      <h2>Aknad</h2>
      <p className="fine">Vali sein, lisa aken või nihuta olemasolevat. Leng, sillus ja lõikeloend uuenevad kohe. Aken jääb nurgast ja teisest avast eemale.</p>
      <div className="row-btns">
        {WALLS.map((item) => (
          <button key={item.id} type="button" className="btn tiny" aria-pressed={wall === item.id && !picked} onClick={() => onWindowAdd(item.id, 1)}>
            Lisa {item.label.toLowerCase()}
          </button>
        ))}
        {windows.some((win) => win.floor === "2") ? (
          <>
            <button type="button" className="btn tiny" onClick={() => onWindowAdd("vasak", 2)}>Lisa vasak viiluaken</button>
            <button type="button" className="btn tiny" onClick={() => onWindowAdd("parem", 2)}>Lisa parem viiluaken</button>
          </>
        ) : (
          <p className="fine">Viiluakent ei saa lisada, sest sellel majal ei ole teist korrust.</p>
        )}
        <button type="button" className="btn tiny" onClick={onWindowsReset}>Taasta aknad</button>
      </div>
      <div className="win-list">
        {windows.filter((win) => win.editable).map((win) => (
          <button key={win.id} type="button" className={win.id === windowId ? "on" : ""} onClick={() => onWindow(win.id)}>
            {win.room}, {win.floor}. korrus · {WALLS.find((item) => item.id === win.wall)?.label} · {win.unit}
          </button>
        ))}
      </div>
      {picked ? (
        <div className="fields">
          <Slider
            label="Asukoht seinal"
            unit={`${nf0.format(picked.at)} mm`}
            value={picked.at}
            min={picked.minAt}
            max={Math.max(picked.minAt, picked.maxAt)}
            step={50}
            onChange={(value) => onWindowMove(picked.id, value)}
          />
          <div className="row-btns">
            <button type="button" className="btn tiny" onClick={() => onWindowRemove(picked.id)}>Eemalda see aken</button>
          </div>
        </div>
      ) : (
        <p className="fine">Puuduta akent mudelis või nimekirjas, et seda nihutada.</p>
      )}
    </section>
  );
}
