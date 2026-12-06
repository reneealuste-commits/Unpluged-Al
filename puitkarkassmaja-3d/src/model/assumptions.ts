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
    `Välisseina postid, alumine vöö ja topelt ülemine vöö on Pruss 45×145. Nurk on lahendatud nii, et viilusein jookseb nurgast läbi ja pikisein põrkab vastu. Lisaposte sisevoodri naelutamiseks eraldi ei ole.`,
    `Postide samm on seatud ${p.studCC} mm peale ja ühtlustatud, et post jääks mõlemasse otsa. Tegelik samm selles mudelis on umbes ${s.studSpacingMm} mm.`,
    `Akna- ja ukseavas on täispostid, lengipostid, sillus ja vajadusel kääbuspostid. Sillus on 45×145 kuni 1200 mm avani, 45×195 kuni 1800 mm ja 45×220 sellest laiemal. Aknal on ka aluspuu.`,
    `Keskel on pikisuunaline kandesein Pruss 45×95. Põranda- ja laetalad toetuvad välisseinale ja sellele seinale. Tüüpiline põrandatala on umbes ${s.floorSpanMm} mm pikk; puhas sille on sellest lühem, sest otsad toetuvad alustalale.`,
    `Põrandatalad 45×220 on sammuga ${p.joistCC} mm (ühtlustatud ${s.joistSpacingMm} mm). Need istuvad alustala peal. Alustala 45×195 on saematerjali mõõt: 195 mm risti seina ja 45 mm kõrge.`,
    floorAssumption(p.floor),
    `Talade all on laud 25×100 sammuga umbes 600 mm, sõltumata põrandakattest. Terrassi laudis jääb immutatud laudadeks.`,
    `Soojustus täidab välisseina posti vahe (145 mm), põrandatala vahe (220 mm) ja vahelae tala vahe (195 mm). Katusekalde ja penni vahele on lisatud lihtsustatud soojustuskiht.`,
    `Sein väljast sissepoole: välisvoodrilaud 21 mm, tuulutusvahe 25 mm, tuuletõkkeplaat 25 mm, post ja soojustus, aurutõkkepaber, kinnituslatt 25×50 sammuga 600 mm, sisevoodrilaud 15 mm. Vaheseinal eraldi voodrit ei ole.`,
    `Esimese korruse laes on aurutõke ja sisevooder otse vahelae talade all. Viilukolmnurgas jätkuvad postid Pruss 45×145 sarika alla.`,
    `Teine korrus on katusekorrus. Vahelagi on Laetalad 45×195, ääretala 45×195 ja sildamine talade vahel. Sellel on aluspõrand 22 mm ja sama põrandakate mis allkorrusel. Trepiava on vahetatud ääretaladega.`,
    `Maja on vaikimisi ${p.width} mm lai, et L-kujuline trepp mahuks esikusse harja alla. Allkorruse toad on selles mudelis paika pandud: esik, elutuba (erker), magamistuba, vannituba ja tehnoruum. Nii saab igasse tuppa akna, mis ei satu trepi ega korstna peale. Katusekorrusel on esik, ${p.length >= 10800 ? "kolm magamistuba" : "kaks magamistuba"} ja vannituba. Põlvsein on umbes ${s.kneeHeightMm} mm ja penn umbes ${s.collarHeightMm} mm kõrgel.`,
    `Trepp on L-kujuline vahepodestiga. Tõus ${Math.round(model.stair.riseMm)} mm, kõnd ${Math.round(model.stair.goingMm)} mm, 2R+G ${Math.round(model.stair.twoRPlusG)} mm, kalle ${model.stair.pitchDeg.toFixed(1)}°, ${model.stair.steps} tõusu. Vaba kõrgus trepi kohal on ${Math.round(model.stair.headroomMm)} mm. Käsipuud on mõlemal pool, pulkade vahe kuni 90 mm, ülemise ava piire on 950 mm.`,
    `Põrandakihtide allikas on Ahonen 1999, Põrandad (lk 18–29 ja märgruumi osa lk 44–47, 111–115) ning TalTech / BuildEST ehitusvea kaart märgruumi hüdroisolatsioonist, nagu Renee põrandaraamatu artiklites. Esimese korruse ja vahelae laud on 28 mm, sest talasamm on 600 mm (miinimum 28–34 mm). OSB 22 mm on aluspõrand plaatkatete all ja ületab vineeri miinimumi 15 mm samal sammul. Alumine ruum talade all on eeldatud õhutatuna.`,
    `Märgruumi põrand ei kasuta puitu katteks. Järjekord: jäik plaat, kaldevalu (põrand 1:100, dušiala 1:50), krunt, vedel hüdroisolatsioon kahes kihis nii et kiht järgib kallet, nurgalint ja tihenduskraed, C2 plaadiliim, plaat ja CG2 vuuk. Veetõke on hüdroisolatsioon plaadi all, mitte plaat, vuuk ega silikoon. Ülespööre on vähemalt 100 mm, dušinurgas kõrgem, ja ukse all on künnis. Trapp on äärikuga ja eeldatud nõrgumisvõimalusega. See on üldine lahendus, mitte ühe tootja süsteem. Lüliti venitab joonise kümme korda järsemaks ja värvib ukse poolt heledaks ning trapi poolt tumedamaks, et langus paistaks. Kogus jääb päris paksuse järgi. Lähedalt vaade viib kaamera alumise vannitoa põrandale.`,
    `Ühenduste vaade lisab ankrupoldid ja niiskustõkke alustala alla, naelutusnurgad sarika ja ülemise vöö vahele, puidukruvid, korstnapleki, aurutõkke teibi ja akna akrüültihendi. Nimekiri viib kaamera ühenduse juurde ja jätab nähtavale ainult selle koha tükid. Need on tavalised ehituspoe mõõdud, ilma kaubamärgita. Karkassi mõõdud on saematerjal: post 45×145, vahesein 45×95, põrandatala 45×220, vahelagi ja penn 45×195.`,
    `Magamistoa sisustus on valikuline: voodi ja riidekapp esimese korruse magamistoas, tagaseina pool. See on paigutuse märk, mitte mööbli lõikeloend.`,
    `Ventilatsioon on valikuline ja lihtne: Ø125 sissepuhe elu- ja magamistubadesse ning väljatõmme vannitoast ja kööginurgast. See aitab märjal põrandal kuivada, aga ei asenda projektijärgset õhuhulka.`,
    `Soojustus on vaikimisi sees: 145 mm seinas, 220 mm põrandatala vahel ja 195 mm vahelaes ning lihtne kiht penni ja katuse vahel. Lüliti võtab villa mudelist ja lõikeloendist välja, et võrrelda tühja karkassi.`,
    `230 V pistikupesad on valikulised: üks maandusega pesa igas toas, 300 mm põrandast. See on kohtade loend, mitte elektriprojekt.`,
    `Paigutus on valikuline värvilaik põrandal: esik, elutuba, magamistuba, vannituba ja tehnoruum. Lisa kabinet paneb elutoa otsa ühe vaheseina. See on plaan, mitte kandekonstruktsioon.`,
    `Salvestav ahi on valikuline ja seisab korstna vastas, esiku ja elutoa vahel. See on kivimüür, mis põletab jämedat odavat puitu ja hoiab sooja. Elutuba ja esik jäävad avatuks; magamistuba, vannituba ja tehnoruum on ustega suletavad. Elektri kütet on ainult märjas ruumis.`,
    `Vesi on valikuline skeem: külm ja soe toru vannituppa ning kööginurka, äravool vannitoa trapist ja köögivalamust majast välja. Tehnoruumis on odav elektriboiler. See ei ole veeprojekt ega sisalda hindu.`,
    `Panipaik on valikuline: riiul tehnoruumis ja eraldi väike puitkuur maja paremal, maapinnal. Kuur ei ole eluruum. See on koha märk, mitte kuuri projekt.`,
    `Aknad on igas allkorruse toas. Vannitoa aken on väiksem ja kõrgemal. Katusekorruse otsatubadel on viiluaken; magamistoa aken on pääsuakna mõõdus, kui kalle seda võimaldab. Sillus on 45×145 kuni 1,2 m avani, 45×195 kuni 1,8 m ja 45×220 sellest laiemal. Aknaid saab lisada, eemaldada ja seinas nihutada; uus asukoht jääb nurgast, uksest ja teisest aknast eemale.`,
    `Päike on arvutatud Tallinnale (59,4° põhjalaiust, 24,8° idapikkust) Spencer/NOAA valemiga. Fassaadi suund 180° tähendab, et esikülg vaatab lõunasse. Kompass roosil ja nurgas näitab põhjakaart ja päikese asimuuti; maja pöörab, kompass mitte. Kellaaeg on kohalik: märtsi lõpust oktoobrini UTC+3, muidu UTC+2. Valgus pääseb sisse ainult aknaavadest, ka siis kui katted on peidetud. Tubade päikese osakaal on ligikaudne otsene laik põrandal läbi nende samade avade, mitte lukside mõõtmine.`,
    `Katuse kalle on ${p.pitch}° (vahemik 25–52°). Sarikad 45×145 on sammuga ${p.rafterCC} mm (ühtlustatud ${s.rafterSpacingMm} mm). Räästas on ${p.eaveOverhang} mm ja viilu üleulatus ${p.vergeOverhang} mm; need ei muuda kallet. Roovitis algab räästast 340 mm sammuga, nii et kalde liigutamine ei nihuta kõiki roove korraga. Sarika pikkus on umbes ${s.rafterLengthMm} mm.`,
    `Harjal on harjapruss 45×195. Sarikad lõpevad selle külge.`,
    `Katuse kihid sarikast väljapoole: tuuletõke, aluskate, siis kas roovlatt 50×50 sammuga ${BATTEN_CC_MM} mm (kivi ja plekk) või täisalusplaat (bituumensindel), ja valitud kate. Aluskate on tuulutuslati all. Kivid, plekk ja sindel on mudelis ühtlane kiht. Esikülje kaldpinnale mahub ${model.solarCount} tavalist päikesemoodulit 1134×1722 mm; lüliti paneb need peale. See kalle on lõuna poole, kui esikülg vaatab lõunasse.`,
    `Sarikate all on tuulepuud 22×100, kaks risti kummalgi kaldal. Penn seob sarikapaari ja vahelae talad seovad seinad. See on tavaline odav puitkarkass, mitte arvutuslik projekt eurokood 5 järgi. Ristlõiked on tüüpilised, mitte selle maja jaoks läbi arvutatud. Seina kihid on soojal poolel aurutihedad ja külmal poolel tuultpidavad. Põranda arvud tulevad Ahonen 1999 ja TalTech märgruumi kaardist.`,
    `Korsten on tellis 480×380 mm ja paikneb harjal kahe sarika vahel. Ta lõikab keskmisest seinast, taladest ja harjapruusist läbi.`,
    `Erker eendub esiseinast. Esiküljel on kolm ruutu, külgedel üks aken. Erkri põhi kasutab põrandatalasid 63×200 ja oma väikest kaldkatust.`,
    `Terrass on vasaku viilu nurgas. Postid ja kandetala on Pruss 95×95, põranda alustoed ja laud on immutatud. Pergola sarikad 50×100 on avatud, ilma kattekihita. Kuna põrand on maapinnast kõrgemal, on terrassi ette lisatud viis tõusu astmeid.`,
    `Üle ${STOCK_MM} mm telgedega sirged detailid (vööd, lauad, roovid, alustala) on jaotatud kuni ${STOCK_MM} mm tükkideks. Kaldsarikaid ei jaotata. Pikkused on paigaldatud mõõdud, mitte optimeeritud lao lõikeloend.`,
    `Kilesid on mudelis paksemana, et neid saaks valida. Kogus on pindala ruutmeetrites, mitte kile rulli paksus. Vundamendi ja korstna maht on eraldi, puidu hulka need ei lähe.`,
    `Hinnakirja ei ole. Kadu on arvutuslik varu, vaikimisi 10%, ja seda saab muuta. Kogused tulevad samadest tükkidest, mida näed kolmemõõtmelises mudelis.`,
  ];
}
