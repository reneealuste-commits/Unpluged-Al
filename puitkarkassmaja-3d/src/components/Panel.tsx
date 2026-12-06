import { nf0, nf1, nf2, nf3, prettySection } from "../format";
import { assumptionLines } from "../model/assumptions";
import { LIMITS } from "../model/constants";
import { FLOOR_CHOICES } from "../model/floorFinish";
import { withWaste, type QuantityReport } from "../model/quantities";
import type { FloorType, HouseModel, Member, Params } from "../model/types";

interface PanelProps {
  model: HouseModel;
  report: QuantityReport;
  params: Params;
  waste: number;
  busy: boolean;
  onParam: (key: keyof Params, value: number) => void;
  onFloor: (floor: FloorType) => void;
  onWaste: (value: number) => void;
  onSelect: (id: string) => void;
  onCsv: () => void;
  onPdf: () => void;
}

export function Panel({ model, report, params, waste, busy, onParam, onFloor, onWaste, onSelect, onCsv, onPdf }: PanelProps) {
  const lines = assumptionLines(model);
  return (
    <aside className="panel">
      <header className="panel-intro">
        <p className="eyebrow">Karkass ja kogused</p>
        <h1>Puitkarkassmaja</h1>
        <p>
          Katusekorrusega puitkarkass. Puuduta detaili, et näha ristlõiget ja tükkide arvu. Lõikeloend tuleb samast
          mudelist. Hinnakirja siin ei ole.
        </p>
      </header>

      <section className="block">
        <h2>Maja mõõdud</h2>
        <div className="fields">
          <Slider label="Maja pikkus" unit="mm" value={params.length} min={LIMITS.length[0]} max={LIMITS.length[1]} step={100} onChange={(v) => onParam("length", v)} />
          <Slider label="Maja laius" unit="mm" value={params.width} min={LIMITS.width[0]} max={LIMITS.width[1]} step={100} onChange={(v) => onParam("width", v)} />
          <Slider label="Seina kõrgus" unit="mm" value={params.wallHeight} min={LIMITS.wallHeight[0]} max={LIMITS.wallHeight[1]} step={50} onChange={(v) => onParam("wallHeight", v)} />
          <Slider label="Postide samm" unit="mm" value={params.studCC} min={LIMITS.studCC[0]} max={LIMITS.studCC[1]} step={50} onChange={(v) => onParam("studCC", v)} />
          <Slider label="Talade samm" unit="mm" value={params.joistCC} min={LIMITS.joistCC[0]} max={LIMITS.joistCC[1]} step={50} onChange={(v) => onParam("joistCC", v)} />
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
          <div><dt>Põlvsein</dt><dd>{nf0.format(model.stats.kneeHeightMm)} mm</dd></div>
          <div><dt>Trepi tõus</dt><dd>{nf0.format(model.stair.riseMm)} mm</dd></div>
          <div><dt>Trepi kõnd</dt><dd>{nf0.format(model.stair.goingMm)} mm</dd></div>
          <div><dt>2R+G</dt><dd>{nf0.format(model.stair.twoRPlusG)} mm</dd></div>
          <div><dt>Trepi kalle</dt><dd>{nf1.format(model.stair.pitchDeg)}°</dd></div>
          <div><dt>Vaba kõrgus</dt><dd>{nf0.format(model.stair.headroomMm)} mm</dd></div>
          <div><dt>Astmeid</dt><dd>{model.stair.steps} · {model.stair.layout}</dd></div>
          <div><dt>Põrandatala</dt><dd>{nf0.format(model.stats.floorSpanMm)} mm</dd></div>
          <div><dt>Ühtlustatud postisamm</dt><dd>{nf0.format(model.stats.studSpacingMm)} mm</dd></div>
          <div><dt>Tükke mudelis</dt><dd>{nf0.format(model.stats.memberCount)}</dd></div>
        </dl>
        {model.warnings.map((warning) => (
          <p key={warning} className="warn">{warning}</p>
        ))}
      </section>

      <section className="block" id="materjalid">
        <div className="block-head">
          <h2>Materjalid</h2>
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

      <section className="block" id="eeldused">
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
}: {
  member: Member;
  count: number;
  onClear: () => void;
}) {
  return (
    <article className="sel" aria-live="polite">
      <p className="eyebrow">Valitud detail</p>
      <h2>{member.name}</h2>
      <dl>
        <div>
          <dt>{member.kind === "opening" ? "Ava" : "Ristlõige"}</dt>
          <dd>{prettySection(member.section)}{member.kind === "opening" ? " mm" : ""}</dd>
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
      <button type="button" className="btn tiny" onClick={onClear}>Tühista valik</button>
    </article>
  );
}
