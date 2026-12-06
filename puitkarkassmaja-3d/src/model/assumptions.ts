import { BATTEN_CC_MM, STOCK_MM } from "./constants";
import { floorAssumption } from "./floorFinish";
import type { HouseModel } from "./types";

/** Estonian assumption list. Numbers follow the current parameters. */
export function assumptionLines(model: HouseModel): string[] {
  const p = model.params;
  const s = model.stats;
  return [
    `Välismõõt on sõrestiku välispind: pikkus ${p.length} mm, laius ${p.width} mm. Vooder ja tuuletõke jäävad sellest väljapoole.`,
    `Seina kõrgus on postide pikkus (${p.wallHeight} mm) alumise ja ülemise vöö vahel. Põrandast lae aurutõkkeni jääb umbes ${s.floorToCeilingMm} mm.`,
    `Välisseina postid, alumine vöö ja topelt ülemine vöö on Pruss 50×150. Nurk on lahendatud nii, et viilusein jookseb nurgast läbi ja pikisein põrkab vastu. Lisaposte sisevoodri naelutamiseks eraldi ei ole.`,
    `Postide samm on seatud ${p.studCC} mm peale ja ühtlustatud, et post jääks mõlemasse otsa. Tegelik samm selles mudelis on umbes ${s.studSpacingMm} mm.`,
    `Akna- ja ukseavas on täispostid, lengipostid, kolmekordne sillus Pruss 50×150 (150 mm kõrge) ning vajadusel kääbuspostid. Aknal on ka aluspuu.`,
    `Keskel on pikisuunaline kandesein Pruss 50×100. Põranda- ja laetalad toetuvad välisseinale ja sellele seinale. Tüüpiline põrandatala on umbes ${s.floorSpanMm} mm pikk; puhas sille on sellest lühem, sest otsad toetuvad alustalale.`,
    `Põrandatalad 63×200 on sammuga ${p.joistCC} mm (ühtlustatud ${s.joistSpacingMm} mm). Need istuvad alustala peal. Alustala 100×200 on paigaldatud 200 mm laiusena risti seina ja 100 mm kõrgusena.`,
    floorAssumption(p.floor),
    `Talade all on laud 25×100 sammuga umbes 600 mm, sõltumata põrandakattest. Terrassi laudis jääb immutatud laudadeks.`,
    `Soojustus täidab välisseina posti vahe (150 mm), põrandatala vahe (200 mm) ja vahelae tala vahe (200 mm). Katusekalde ja penni vahele on lisatud lihtsustatud soojustuskiht.`,
    `Sein väljast sissepoole: välisvoodrilaud 21 mm, tuulutusvahe 25 mm, tuuletõkkeplaat 25 mm, post ja soojustus, aurutõkkepaber, kinnituslatt 25×50 sammuga 600 mm, sisevoodrilaud 15 mm. Vaheseinal eraldi voodrit ei ole.`,
    `Esimese korruse laes on aurutõke ja sisevooder otse vahelae talade all. Viilukolmnurgas jätkuvad postid Pruss 50×150 sarika alla.`,
    `Teine korrus on katusekorrus. Vahelagi on Laetalad 50×200, ääretalad 50×200 ja sildamine talade vahel. Sellel on aluspõrand 22 mm ja sama põrandakate mis allkorrusel. Trepiava on vahetatud ääretaladega.`,
    `Katusekorrusel on esik trepiga, ${p.length >= 10800 ? "kolm magamistuba" : "kaks magamistuba"} ja vannituba. Vaheseinad on Pruss 50×100, ukseavad harja all, kus kõrgust jagub. Põlvseinad on räästa all, kõrgus selles mudelis umbes ${s.kneeHeightMm} mm. Penn 50×150 on umbes ${s.collarHeightMm} mm kõrgusel valmis põrandast.`,
    `Katuse kalle on ${p.pitch}° (vahemik 25–52°). Sarikad 50×150 on sammuga ${p.rafterCC} mm (ühtlustatud ${s.rafterSpacingMm} mm). Räästas on ${p.eaveOverhang} mm ja viilu üleulatus ${p.vergeOverhang} mm; need ei muuda kallet. Roovitis algab räästast 340 mm sammuga, nii et kalde liigutamine ei nihuta kõiki roove korraga. Sarika pikkus on umbes ${s.rafterLengthMm} mm.`,
    `Harjal on eeldatud harjapruss 50×200, mida joonisel eraldi ei nimetatud. Sarikad lõpevad selle külge.`,
    `Katuse kihid sarikast väljapoole: tuuletõke, aluskate, tuulutuslatt 25×50, roovlatt 50×50 sammuga ${BATTEN_CC_MM} mm, katusekate. Kivid on mudelis ühtlane kiht, mitte üksikud kivid.`,
    `Korsten on tellis 480×380 mm ja paikneb harjal kahe sarika vahel. Ta lõikab keskmisest seinast, taladest ja harjapruusist läbi.`,
    `Erker eendub esiseinast. Esiküljel on kolm ruutu, külgedel üks aken. Erkri põhi kasutab põrandatalasid 63×200 ja oma väikest kaldkatust.`,
    `Terrass on vasaku viilu nurgas. Postid ja kandetala on Pruss 100×100, põranda alustoed ja laud on immutatud. Pergola sarikad 50×100 on avatud, ilma kattekihita. Kuna põrand on maapinnast kõrgemal, on terrassi ette lisatud viis tõusu astmeid.`,
    `Üle ${STOCK_MM} mm telgedega sirged detailid (vööd, lauad, roovid, alustala) on jaotatud kuni ${STOCK_MM} mm tükkideks. Kaldsarikaid ei jaotata. Pikkused on paigaldatud mõõdud, mitte optimeeritud lao lõikeloend.`,
    `Kilesid on mudelis paksemana, et neid saaks valida. Kogus on pindala ruutmeetrites, mitte kile rulli paksus. Vundamendi ja korstna maht on eraldi, puidu hulka need ei lähe.`,
    `Hinnakirja ei ole. Kadu on arvutuslik varu, vaikimisi 10%, ja seda saab muuta. Kogused tulevad samadest tükkidest, mida näed kolmemõõtmelises mudelis.`,
  ];
}
