/** Plain Estonian, for someone opening the model for the first time. */
const WHY: Array<[string, string]> = [
  ["Aurutõkkepaber", "Aurutõke on soojustuse soojal poolel, toa pool. Ta hoiab toa niiskuse villast eemal, muidu vesi kondenseerub külmas kihis."],
  ["Tuuletõke", "Tuuletõke on soojustuse külmal poolel. Tuul ei puhu sooja villast välja, aga niiskus saab sellest veel välja kuivada."],
  ["Tuuletõkkeplaat", "Tuuletõkkeplaat on sama töö mis tuuletõkkekile, ainult jäigem. Ta jääb posti välisküljele, voodri alla."],
  ["Soojustusmaterjalid", "Soojustus täidab posti või tala vahe. Soe õhk jääb tuppa, külm jääb välja."],
  ["Välisvoodrilaud", "Välisvooder on vihma ja päikese kaitse. Tema ja tuuletõkke vahel on õhuvahe, et laud kuivaks."],
  ["Sisevoodrilaud", "Sisevooder on see pind, mida toas näed. Ta kinnitatakse aurutõkke peal oleva lati külge."],
  ["Aluskate", "Katuse aluskate juhib läbi kivi tulnud vee räästasse. Ta on sarika peal, tuulutuslati all."],
  ["Latt 25x50", "Tuulutuslatt tõstab roovi aluskattest lahti. Õhk liigub räästast harjani ja katus kuivab."],
  ["Roovlatt 50x50", "Roov on kivi alus. Samm on kivi mõõdu järgi, siin 340 mm räästast üles."],
  ["Katusekate", "Kivid katavad maja. Vesi jookseb neilt aluskattele ja sealt räästasse."],
  ["Katusesarikad 45x145", "Sarikas kannab katuse raskuse seinale. Raamatu lõikel on see 50×150; hööveldatuna jääb 45×145. Penn ja vahelae talad ei lase seintel laiali vajuda."],
  ["Penn 45x145", "Penn seob sarikapaari. Ilma selleta lükkaks katuse raskus seinad väljapoole."],
  ["Tuulepuu 22x100", "Tuulepuu on diagonaal sarikate all. Ta hoiab katuse tasapinna tuule käes paigal."],
  ["Laetalad 45x195", "Vahelae tala kannab teise korruse põrandat. Raamatus on laetala 50×200; mudelis on hööveldatud 45×195."],
  ["Põrandatalad 45x220", "Põrandatala kannab esimese korruse põranda. Raamatus on 63×200; mudelis on 45×220, sest see on tavaline hööveldatud talamõõt."],
  ["Põrandatalad 45x245", "Pikem sille vajab jämedamat tala. Otsad toetuvad alustalale ja keskmisele seinale."],
  ["Alustala 45x195", "Alustala jagab seina raskuse vundamendile. Raamatus on alustala 100×200; mudelis on 45×195 lapiti, 195 mm risti seina."],
  ["Vundament", "Vundament viib maja raskuse maasse ja hoiab puidu maapinnast kõrgemal."],
  ["Sillus", "Sillus kannab seina raskuse üle akna või ukse. Mida laiem ava, seda kõrgem pruss."],
  ["Harjapruss 45x195", "Harjapruss seob sarikate ülemised otsad üheks jooneks."],
];

export function whyLine(name: string): string | undefined {
  const hit = WHY.find(([key]) => name === key || name.startsWith(key));
  return hit?.[1];
}
