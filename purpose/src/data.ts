import type { Action, Category, Question } from './types'

export const DEFAULT_PURPOSE = {
  en: 'Reduce the suffering around you and, if possible, help others to do the same.',
  et: 'Vähenda kannatusi enda ümber ja võimalusel aita teistel teha sama.',
} as const

export const CATEGORIES: Category[] = ['self', 'close', 'people', 'strangers', 'nature', 'multiply']

function choice(
  id: string,
  prompt: [string, string],
  hint: [string, string],
  options: [string, string, string][],
): Question {
  return {
    id,
    kind: 'choice',
    prompt: { en: prompt[0], et: prompt[1] },
    hint: { en: hint[0], et: hint[1] },
    options: options.map(([value, en, et]) => ({ id: value, label: { en, et } })),
  }
}

function text(id: string, prompt: [string, string], hint: [string, string]): Question {
  return {
    id,
    kind: 'text',
    prompt: { en: prompt[0], et: prompt[1] },
    hint: { en: hint[0], et: hint[1] },
  }
}

const choiceHint: [string, string] = [
  'There is no wrong answer. This only shapes the draft.',
  'Vale vastust ei ole. See ainult kujundab mustandit.',
]

const textHint: [string, string] = [
  'A few words are enough. Skip if nothing comes.',
  'Mõnest sõnast piisab. Jäta vahele, kui midagi ei tule.',
]

export const QUESTIONS: Question[] = [
  choice(
    'who',
    ['Whose suffering do you notice most clearly?', 'Kelle kannatust sa kõige selgemalt märkad?'],
    choiceHint,
    [
      ['closest', 'People closest to me', 'Kõige lähedasemad'],
      ['work', 'People I work or study with', 'Kaaslased tööl või koolis'],
      ['strangers', 'Strangers I meet', 'Võõrad mu teel'],
      ['living', 'Animals and the living world', 'Loomad ja elav maailm'],
      ['self', 'My own', 'Mina ise'],
      ['community', 'A community I belong to', 'Minu kogukond'],
    ],
  ),
  choice(
    'pain',
    ['What kind of pain are you most drawn to ease?', 'Millist valu sa kõige enam leevendada tahad?'],
    choiceHint,
    [
      ['loneliness', 'Loneliness', 'Üksildus'],
      ['fear', 'Fear', 'Hirm'],
      ['exhaustion', 'Exhaustion', 'Kurnatus'],
      ['unseen', 'Going unseen', 'Märkamata jäämine'],
      ['hardship', 'Practical hardship', 'Praktiline raskus'],
      ['confusion', 'Confusion', 'Segadus'],
      ['unfairness', 'Unfairness', 'Ebaõiglus'],
    ],
  ),
  text(
    'move',
    ['What moves in you when you see that pain?', 'Mis sinus liigub, kui sa seda valu näed?'],
    textHint,
  ),
  choice(
    'strength',
    ['What are you genuinely good at that could help?', 'Millega sa päriselt aidata oskad?'],
    choiceHint,
    [
      ['listening', 'Listening', 'Kuulamine'],
      ['practical', 'Practical help', 'Praktiline abi'],
      ['steadiness', 'Calm and steadiness', 'Rahu ja kindlus'],
      ['teaching', 'Teaching', 'Õpetamine'],
      ['making', 'Making and mending', 'Tegemine ja parandamine'],
      ['showing', 'Showing up', 'Kohalolek'],
      ['warmth', 'Warmth and humor', 'Soojus ja huumor'],
    ],
  ),
  choice(
    'where',
    ['Where do you already have a way in?', 'Kus sul juba ligipääs on?'],
    choiceHint,
    [
      ['home', 'Home', 'Kodus'],
      ['work', 'Work or school', 'Töö või kool'],
      ['neighborhood', 'My neighborhood', 'Oma kant'],
      ['online', 'Online', 'Võrgus'],
      ['nature', 'Outside', 'Õues'],
    ],
  ),
  text(
    'small',
    [
      "What small thing have you done that made someone's day lighter?",
      'Milline väike tegu on kellegi päeva kergemaks teinud?',
    ],
    textHint,
  ),
  text(
    'nofear',
    [
      'What would you do this week if fear and money were quiet?',
      'Mida sa sel nädalal teeksid, kui hirm ja raha oleksid vait?',
    ],
    textHint,
  ),
  text(
    'received',
    [
      'Who has reduced your suffering, and what did they actually do?',
      'Kes on sinu kannatust vähendanud ja mida ta päriselt tegi?',
    ],
    textHint,
  ),
  text(
    'identity',
    [
      'In one sentence, who do you want to be for the people around you?',
      'Ühe lausega: kes sa tahad olla inimestele enda ümber?',
    ],
    textHint,
  ),
  choice(
    'multiply',
    ['How will you help others do the same?', 'Kuidas sa aitad teistel teha sama?'],
    choiceHint,
    [
      ['example', 'By example', 'Eeskujuga'],
      ['teach', 'By teaching one person', 'Õpetan ühele'],
      ['invite', 'By inviting someone', 'Kutsun kellegi kaasa'],
      ['words', 'By putting it into words', 'Panen sõnadesse'],
    ],
  ),
]

function act(
  id: string,
  category: Category,
  minutes: number,
  title: [string, string],
  detail: [string, string],
  why: [string, string],
): Action {
  return {
    id,
    category,
    minutes,
    title: { en: title[0], et: title[1] },
    detail: { en: detail[0], et: detail[1] },
    why: { en: why[0], et: why[1] },
  }
}

export const ACTIONS: Action[] = [
  act(
    'self-water',
    'self',
    1,
    ['A glass of water first', 'Esmalt klaas vett'],
    [
      'Before you look at your phone, drink a full glass of water slowly.',
      'Enne kui telefoni vaatad, joo aeglaselt täis klaas vett.',
    ],
    [
      'A cared-for body has more patience to give.',
      'Hoitud kehal on rohkem kannatust anda.',
    ],
  ),
  act(
    'self-unclench',
    'self',
    2,
    ['Unclench', 'Lase pingest lahti'],
    [
      'For one slow minute, soften your jaw, drop your shoulders, and open your hands.',
      'Ühe aeglase minuti jooksul lõdvesta lõug, lase õlad alla ja ava käed.',
    ],
    [
      'A tight body reads the day as a threat. Softening it eases strain you may be carrying without noticing.',
      'Pinges keha loeb päeva ohuna. Lõdvestamine leevendab pinget, mida sa võib-olla märkamata kannad.',
    ],
  ),
  act(
    'self-meal',
    'self',
    10,
    ['One meal without a screen', 'Üks eine ilma ekraanita'],
    [
      'Eat one meal today with your phone in another room. Taste the food.',
      'Söö täna üks eine nii, et telefon on teises toas. Maitsesta toitu.',
    ],
    [
      'A quiet meal is a small rest, and rest is part of reducing suffering.',
      'Vaikne eine on väike puhkus ja puhkus on osa kannatuse vähendamisest.',
    ],
  ),
  act(
    'self-worry',
    'self',
    5,
    ['Name one worry', 'Nimeta üks mure'],
    [
      'Write one worry, and under it the smallest next step. Then stop. You do not have to solve it today.',
      'Kirjuta üks mure ja selle alla väikseim järgmine samm. Siis peatu. Sa ei pea seda täna ära lahendama.',
    ],
    [
      'Unnamed worry spreads. A named one, with a next step, takes up less of you.',
      'Nimetu mure valgub laiali. Nimetatud mure koos järgmise sammuga võtab sinust vähem.',
    ],
  ),
  act(
    'self-outside',
    'self',
    5,
    ['Five minutes outside', 'Viis minutit õues'],
    [
      'Step outside with no headphones. Feel air, light, and ground for five minutes.',
      'Mine õue ilma kõrvaklappideta. Tunne viis minutit õhku, valgust ja maad.',
    ],
    [
      'Outside, the nervous system often finds a wider world than the one in your head.',
      'Õues leiab närvisüsteem sageli avarama maailma kui see, mis on peas.',
    ],
  ),
  act(
    'self-night',
    'self',
    5,
    ['A slightly earlier night', 'Veidi varasem õhtu'],
    [
      'Dim the lights and put the day down fifteen minutes earlier than you usually do.',
      'Hämarda valgus ja pane päev maha viisteist minutit varem kui tavaliselt.',
    ],
    [
      'Sleep is one of the few things that reduces suffering in every part of a life.',
      'Uni on üks väheseid asju, mis vähendab kannatust elu igas osas.',
    ],
  ),
  act(
    'self-food',
    'self',
    10,
    ['Eat something that holds', 'Söö midagi, mis peab vastu'],
    [
      'If you have been running on scraps or sugar, eat one real meal or a proper plate of food.',
      'Kui oled jooksnud näkside või suhkru peal, söö üks päris toidukord või korralik taldrik.',
    ],
    [
      'Hunger makes everything harder, including kindness.',
      'Nälg teeb kõik raskemaks, ka lahkuse.',
    ],
  ),
  act(
    'self-ask',
    'self',
    1,
    ['Ask your body', 'Küsi oma kehalt'],
    [
      'Pause and ask: what do I need in the next hour? Water, food, air, quiet, or movement. Do that one thing if you can.',
      'Peatu ja küsi: mida ma järgmise tunni jooksul vajan? Vett, toitu, õhku, vaikust või liikumist. Tee see üks asi, kui saad.',
    ],
    [
      'You are included in the people around you. Your suffering counts too.',
      'Sina kuulud nende hulka, kes on su ümber. Sinu kannatus loeb samuti.',
    ],
  ),
  act(
    'close-chore',
    'close',
    10,
    ['Do their chore', 'Tee tema töö ära'],
    [
      'Do one household task that someone else usually does. Do not announce it.',
      'Tee ära üks kodune töö, mida tavaliselt teeb keegi teine. Ära kuuluta seda.',
    ],
    [
      'Unseen labor is a steady, quiet strain. Taking it on is concrete care.',
      'Märkamatu töö on püsiv ja vaikne koormus. Selle enda peale võtmine on konkreetne hool.',
    ],
  ),
  act(
    'close-listen',
    'close',
    10,
    ['Ask about the heavy part', 'Küsi raske koha kohta'],
    [
      'Ask someone at home, "What was the heavy part of today?" Then listen. Do not fix it unless they ask.',
      'Küsi kelleltki kodus: "Mis oli täna raske koht?" Siis kuula. Ära paranda, kui ta ei palu.',
    ],
    [
      'Being heard, without being managed, lightens a day.',
      'Kui sind kuulatakse ära ja ei hakata kohe juhtima, läheb päev kergemaks.',
    ],
  ),
  act(
    'close-phones',
    'close',
    10,
    ['Ten minutes, phones away', 'Kümme minutit telefonideta'],
    [
      'Sit with someone you live with, or call them, for ten minutes with phones in another room.',
      'Istu kümme minutit kellegagi, kellega koos elad, või helista talle, nii et telefonid on teises toas.',
    ],
    [
      'Shared attention is rare, and its absence is a kind of loneliness.',
      'Jagatud tähelepanu on haruldane ja selle puudumine on üksilduse liik.',
    ],
  ),
  act(
    'close-voice',
    'close',
    5,
    ['A voice note, not news', 'Häälsõnum, mitte uudis'],
    [
      'Send a short voice note to someone far away: one specific memory, and that you thought of them. Ask for nothing.',
      'Saada kellelegi kaugel lühike häälsõnum: üks konkreetne mälestus ja see, et sa mõtlesid temale. Ära palu midagi.',
    ],
    [
      'Distance gets quieter when nobody reaches across it.',
      'Vahemaa muutub vaiksemaks, kui keegi sellest üle ei ulata.',
    ],
  ),
  act(
    'close-note',
    'close',
    5,
    ['Leave a sentence', 'Jäta üks lause'],
    [
      'Write one specific, kind sentence and leave it where they will find it.',
      'Kirjuta üks konkreetne ja lahke lause ning jäta see sinna, kus ta selle leiab.',
    ],
    [
      'A sentence found later can hold someone through an ordinary hard hour.',
      'Hiljem leitud lause võib inimest hoida tavalise raske tunni läbi.',
    ],
  ),
  act(
    'close-easier',
    'close',
    10,
    ['Make tonight easier', 'Tee õhtu kergemaks'],
    [
      'Ask, "What would make tonight easier?" Then do that thing.',
      'Küsi: "Mis teeks tänase õhtu kergemaks?" Siis tee see ära.',
    ],
    [
      'Practical relief is care that can be felt before bedtime.',
      'Praktiline kergendus on hool, mida on tunda enne magamaminekut.',
    ],
  ),
  act(
    'close-story',
    'close',
    5,
    ['Let them finish', 'Lase tal lõpetada'],
    [
      'The next time someone close to you tells you about their day, let them finish. Do not add your own story yet.',
      'Järgmine kord, kui keegi lähedane räägib oma päevast, lase tal lõpetada. Ära lisa veel enda lugu.',
    ],
    [
      'Interrupting, even with a similar story, can leave a person feeling unseen.',
      'Vahele segamine, isegi sarnase looga, võib jätta inimese märkamatuks.',
    ],
  ),
  act(
    'close-sit',
    'close',
    10,
    ['Sit nearby', 'Istu ligi'],
    [
      'If someone in your home is having a hard week, sit in the same room for a while. You do not need the right words.',
      'Kui kellelgi sinu kodus on raske nädal, istu mõnda aega samas toas. Sul ei ole vaja õigeid sõnu.',
    ],
    [
      'Company without a performance tells someone they do not have to be alone in it.',
      'Selts, mis ei nõua esinemist, ütleb inimesele, et ta ei pea selles üksi olema.',
    ],
  ),
  act(
    'people-thanks',
    'people',
    2,
    ['Thank the specific thing', 'Täna konkreetse asja eest'],
    [
      'Thank someone for a particular thing they did. Name the thing. Skip vague praise.',
      'Täna kedagi ühe kindla teo eest. Nimeta see tegu. Jäta üldsõnaline kiitus vahele.',
    ],
    [
      'Specific thanks tells a person their effort was visible.',
      'Konkreetne tänu ütleb inimesele, et tema vaev oli nähtav.',
    ],
  ),
  act(
    'people-quiet',
    'people',
    5,
    ['Write to someone gone quiet', 'Kirjuta kellelegi, kellega side on vaibunud'],
    [
      'Send a short hello to someone you have gone quiet with. One true sentence. No favor, and no long apology.',
      'Saada lühike tere kellelegi, kellega side on vaibunud. Üks tõene lause. Ära palu midagi ja ära kirjuta pikka vabandust.',
    ],
    [
      'Silence in a friendship is often loneliness on both sides.',
      'Vaikus sõpruses on sageli üksildus mõlemal pool.',
    ],
  ),
  act(
    'people-task',
    'people',
    10,
    ['Take one task', 'Võta üks töö endale'],
    [
      'Take one task off a busy person\'s list. Tell them when it is done, not before.',
      'Võta hõivatud inimese nimekirjast üks töö. Ütle talle siis, kui see on tehtud, mitte enne.',
    ],
    [
      'Relief arrives when the load actually moves, not when it is discussed.',
      'Kergendus saabub siis, kui koorem päriselt liigub, mitte siis, kui sellest räägitakse.',
    ],
  ),
  act(
    'people-follow',
    'people',
    5,
    ['Follow up', 'Tule tagasi selle juurde'],
    [
      'Remember something they told you last time — a worry, a hope, an appointment — and ask how it went.',
      'Tuleta meelde, mida ta viimati rääkis — mure, lootus, kohtumine — ja küsi, kuidas läks.',
    ],
    [
      'Being remembered is a direct ease for the pain of going unseen.',
      'Meeles püsimine leevendab otse märkamatuks jäämise valu.',
    ],
  ),
  act(
    'people-offer',
    'people',
    2,
    ['Offer a real time', 'Paku päris aega'],
    [
      'Offer help with a time attached: "I can do this on Thursday." Let them accept or refuse.',
      'Paku abi koos ajaga: "Saan seda teha neljapäeval." Lase tal vastu võtta või keelduda.',
    ],
    [
      'A vague "let me know" rarely lightens a load. A time does.',
      'Üldine "anna teada" harva kellegi koormat kergendab. Aeg kergendab.',
    ],
  ),
  act(
    'people-effort',
    'people',
    2,
    ['Name an effort', 'Nimeta üks pingutus'],
    [
      'Tell someone you saw the effort they made, especially if the result looked ordinary.',
      'Ütle kellelegi, et sa nägid tema pingutust, eriti kui tulemus paistis tavaline.',
    ],
    [
      'Unseen effort wears people down more than the hard work alone.',
      'Märkamatu pingutus kulutab inimesi rohkem kui raske töö ise.',
    ],
  ),
  act(
    'people-walk',
    'people',
    10,
    ['Share a meal or a walk', 'Jaga eine või jalutuskäik'],
    [
      'Eat or walk with someone who usually does that alone. Put your phone away.',
      'Söö või kõnni kellegagi, kes tavaliselt teeb seda üksi. Pane telefon ära.',
    ],
    [
      'Ordinary company is one of the most reliable ways to ease loneliness.',
      'Tavaline seltskond on üks usaldusväärsemaid viise üksildust leevendada.',
    ],
  ),
  act(
    'people-trust',
    'people',
    5,
    ['Say what you trust them with', 'Ütle, millega sa teda usaldad'],
    [
      'Tell one person, plainly, what you trust them with. A skill, a kindness, a way they show up.',
      'Ütle ühele inimesele otse, millega sa teda usaldad. Oskus, lahkus või viis, kuidas ta kohal on.',
    ],
    [
      'Trust, spoken out loud, steadies people who are unsure they matter.',
      'Välja öeldud usaldus toetab inimesi, kes pole kindlad, et nad loevad.',
    ],
  ),
  act(
    'strangers-ahead',
    'strangers',
    1,
    ['Let someone go ahead', 'Lase kellelgi ette minna'],
    [
      'In a queue, at a door, or in traffic, let someone go ahead of you. Mean it. No sigh.',
      'Järjekorras, uksel või liikluses lase kellelgi endast ette minna. Mõtle seda tõsiselt. Ära ohka.',
    ],
    [
      'Hurry is contagious. A freely given turn interrupts it.',
      'Kiirustamine on nakkav. Vabalt antud kord katkestab selle.',
    ],
  ),
  act(
    'strangers-server',
    'strangers',
    2,
    ['Speak to the person serving you', 'Räägi inimesega, kes sind teenindab'],
    [
      'Use their name if it is visible. Be patient. Thank them for something specific about how they helped.',
      'Kasuta tema nime, kui see on näha. Ole kannatlik. Täna millegi konkreetse eest, mida ta tegi.',
    ],
    [
      'People in service are often treated as machinery. Being addressed as a person eases that.',
      'Teenindajaid koheldakse sageli nagu masinaid. Inimesena kõnetamine leevendab seda.',
    ],
  ),
  act(
    'strangers-litter',
    'strangers',
    5,
    ['Pick up litter on your route', 'Korja oma teelt prügi'],
    [
      'On a walk you already take, pick up a few pieces of litter and put them in a bin.',
      'Jalutuskäigul, mille sa niikuinii teed, korja mõned prügitükid ja pane need prügikasti.',
    ],
    [
      'A neglected place tells everyone in it that they are not worth the trouble.',
      'Hooletusse jäetud koht ütleb kõigile seal, et nad ei ole vaeva väärt.',
    ],
  ),
  act(
    'strangers-review',
    'strangers',
    5,
    ['A fair, kind review', 'Õiglane ja lahke arvustus'],
    [
      'Leave a specific, honest, kind review for a small place that served you well. Name what they did.',
      'Jäta konkreetne, aus ja lahke arvustus väikesele kohale, mis sind hästi teenindas. Nimeta, mida nad tegid.',
    ],
    [
      'A small business suffers when good work stays invisible.',
      'Väike äri kannatab, kui hea töö jääb nähtamatuks.',
    ],
  ),
  act(
    'strangers-help',
    'strangers',
    2,
    ['Help with a snag', 'Aita väikese takistuse juures'],
    [
      'If you see someone stuck with a door, a bag, directions, or a dropped thing, offer a hand and wait for a yes.',
      'Kui näed kedagi ukse, koti, teeotsimise või maha kukkunud asjaga hädas, paku kätt ja oota jaatust.',
    ],
    [
      'A brief practical kindness can change the temperature of a person\'s day.',
      'Lühike praktiline abi võib muuta inimese päeva temperatuuri.',
    ],
  ),
  act(
    'strangers-seat',
    'strangers',
    1,
    ['Give up the better spot', 'Anna parem koht ära'],
    [
      'Offer your seat, your place in the faster line, or the closer spot to someone who needs it more.',
      'Paku oma iste, koht kiiremas järjekorras või lähem paik kellelegi, kes seda rohkem vajab.',
    ],
    [
      'Comfort kept to yourself in public is a small, visible indifference.',
      'Avalikult enda käes hoitud mugavus on väike ja nähtav ükskõiksus.',
    ],
  ),
  act(
    'strangers-next',
    'strangers',
    2,
    ['Ease the person after you', 'Kergenda järgmise inimese olukorda'],
    [
      'If you can afford it, pay for a small thing for the next person. If you cannot, give the person serving you enough time that your hurry does not become theirs.',
      'Kui saad endale lubada, maksa järgmise inimese väike ost. Kui ei saa, anna teenindajale nii palju aega, et sinu kiirus ei saa tema omaks.',
    ],
    [
      'Strain passes down a line. You can choose not to pass it on.',
      'Pinge liigub mööda järjekorda edasi. Sa võid otsustada seda mitte edasi anda.',
    ],
  ),
  act(
    'strangers-hello',
    'strangers',
    1,
    ['Hello to someone unseen', 'Tere kellelegi, keda tavaliselt ei nähta'],
    [
      'Say a real hello to someone who is usually unseen in your day: a cleaner, a guard, a neighbor you only nod at.',
      'Ütle päris tere kellelegi, kes jääb su päevas tavaliselt nähtamatuks: koristaja, valvur või naaber, kellele sa ainult noogutad.',
    ],
    [
      'Recognition is a basic form of relief. It tells a person they exist in the room.',
      'Märkamine on lihtne kergendus. See ütleb inimesele, et ta on ruumis olemas.',
    ],
  ),
  act(
    'nature-water',
    'nature',
    5,
    ['Water for the living', 'Vett elavale'],
    [
      'If the weather is dry, frozen, or harsh, put out fresh water for birds or other animals. Keep it clean and safe.',
      'Kui ilm on kuiv, külm või karm, pane lindudele või teistele loomadele värsket vett. Hoia see puhas ja ohutu.',
    ],
    [
      'Thirst is simple suffering, and it is near you.',
      'Janu on lihtne kannatus ja see on sinu lähedal.',
    ],
  ),
  act(
    'nature-skip',
    'nature',
    1,
    ['Skip one throwaway thing', 'Jäta üks ühekordne asi võtmata'],
    [
      'Today, decline one thing you would have used once and thrown away. A bag, a cup, a lid, a printout.',
      'Keeldu täna ühest asjast, mida oleksid korra kasutanud ja siis ära visanud. Kott, tops, kaas või väljatrükk.',
    ],
    [
      'Waste is harm pushed out of sight, onto places and creatures that did not choose it.',
      'Raiskamine on kahju, mis lükatakse silma alt ära — paikadesse ja olenditele, kes seda ei valinud.',
    ],
  ),
  act(
    'nature-name',
    'nature',
    5,
    ['Learn one living name', 'Õpi üks elava nimi'],
    [
      'Learn the name of one plant, tree, or bird you pass. Use the name once, out loud or to yourself.',
      'Õpi ühe taime, puu või linnu nimi, millest möödud. Ütle see nimi korra välja või endale.',
    ],
    [
      'What you can name is harder to treat as scenery.',
      'Seda, mida oskad nimetada, on raskem kohelda nagu tausta.',
    ],
  ),
  act(
    'nature-quiet',
    'nature',
    5,
    ['Five quiet minutes with something alive', 'Viis vaikset minutit millegi elavaga'],
    [
      'Sit with a plant, a tree, an animal, or a patch of sky. No podcast. Just be there.',
      'Istu taime, puu, looma või taevalapiga. Ilma taskuhäälinguta. Lihtsalt ole seal.',
    ],
    [
      'Attention is a form of care, and care is not only for people.',
      'Tähelepanu on hoole vorm ja hool ei ole ainult inimeste jaoks.',
    ],
  ),
  act(
    'nature-trip',
    'nature',
    5,
    ['Travel a little less', 'Liigu täna veidi vähem'],
    [
      'Combine two errands, walk one of them, or skip a trip that did not need to happen today.',
      'Ühenda kaks asjaajamist, kõnni üks neist jalgsi või jäta tegemata sõit, mida täna ei olnud vaja.',
    ],
    [
      'Less rush and less fuel is a small mercy for the air, and for you.',
      'Vähem kiirust ja vähem kütust on väike halastus õhule ja sulle endale.',
    ],
  ),
  act(
    'nature-better',
    'nature',
    5,
    ['Leave a place better', 'Jäta paik paremaks'],
    [
      'Before you leave a path, a bench, a shore, or a shared room, make it a little better than you found it.',
      'Enne kui lahkud rajalt, pingilt, kaldalt või ühisest ruumist, tee see veidi paremaks, kui leidsid.',
    ],
    [
      'Places hold the people and creatures who come next.',
      'Paigad hoiavad inimesi ja olendeid, kes tulevad pärast sind.',
    ],
  ),
  act(
    'multiply-tell',
    'multiply',
    5,
    ['Tell one person your purpose', 'Ütle ühele inimesele oma suund'],
    [
      'In your own words, tell one person the purpose you are practicing. Do not persuade them. Say it plainly.',
      'Ütle ühele inimesele oma sõnadega, millist suunda sa praktiseerid. Ära veena. Ütle lihtsalt ja otse.',
    ],
    [
      'A purpose spoken aloud becomes something another person can borrow.',
      'Välja öeldud suund muutub millekski, mida teine inimene võib laenata.',
    ],
  ),
  act(
    'multiply-invite',
    'multiply',
    5,
    ['Invite someone to join', 'Kutsu keegi kaasa'],
    [
      'Ask one person to do today\'s kind of action with you, or to try their own version.',
      'Kutsu üks inimene tänast laadi tegu koos sinuga tegema või proovima seda omal viisil.',
    ],
    [
      'Company makes a practice more likely to happen again.',
      'Seltskond teeb tõenäolisemaks, et praktika juhtub ka teist korda.',
    ],
  ),
  act(
    'multiply-teach',
    'multiply',
    10,
    ['Teach one concrete kindness', 'Õpeta üks konkreetne lahkus'],
    [
      'Teach a child or a friend one kindness you actually did. The real story, not a lecture.',
      'Õpeta lapsele või sõbrale üks lahkus, mille sa päriselt tegid. Tõeline lugu, mitte loeng.',
    ],
    [
      'People learn this from examples they can picture.',
      'Inimesed õpivad seda näidetest, mida nad suudavad ette kujutada.',
    ],
  ),
  act(
    'multiply-visible',
    'multiply',
    5,
    ['Put the sentence where others live', 'Pane lause sinna, kus teised elavad'],
    [
      'Write your purpose sentence somewhere people in your home will see it. Invite them to change a word if they want.',
      'Kirjuta oma suuna lause sinna, kus sinu kodu inimesed seda näevad. Kutsu neid soovi korral üht sõna muutma.',
    ],
    [
      'A shared sentence gives other people a compass without a speech.',
      'Ühine lause annab teistele kompassi ilma kõneta.',
    ],
  ),
  act(
    'multiply-ask',
    'multiply',
    10,
    ['Ask what they notice', 'Küsi, mida tema märkab'],
    [
      'Ask someone, "What reduces suffering where you are?" Then listen longer than is comfortable.',
      'Küsi kelleltki: "Mis vähendab kannatust seal, kus sina oled?" Kuula kauem, kui on mugav.',
    ],
    [
      'Other people already know things you do not. Asking is how the practice grows.',
      'Teised inimesed juba teavad asju, mida sina ei tea. Küsimine on viis, kuidas praktika kasvab.',
    ],
  ),
  act(
    'multiply-pass',
    'multiply',
    5,
    ['Pass on one action that worked', 'Anna edasi üks tegu, mis toimis'],
    [
      'Tell someone one action from this practice that actually helped. No lecture: what you did, and what you noticed.',
      'Räägi kellelegi üks tegu sellest praktikast, mis päriselt aitas. Ilma loenguta: mida sa tegid ja mida märkasid.',
    ],
    [
      'A report from real life travels further than advice.',
      'Päris elust räägitud lugu jõuab kaugemale kui nõuanne.',
    ],
  ),
  act(
    'multiply-thanks',
    'multiply',
    5,
    ['Thank someone and pass it on', 'Täna kedagi ja anna edasi'],
    [
      'Thank a person who reduced your suffering. Tell them you are trying to pass that kind of care on.',
      'Täna inimest, kes on sinu kannatust vähendanud. Ütle, et püüad seda hoolt edasi anda.',
    ],
    [
      'Gratitude names the chain. Naming it helps someone else continue it.',
      'Tänu nimetab ahela. Nimetamine aitab kellelgi teisel seda jätkata.',
    ],
  ),
  act(
    'multiply-companion',
    'multiply',
    2,
    ['Be the person they can text', 'Ole inimene, kellele võib kirjutada'],
    [
      'Tell a friend they can message you when they want to do one small good thing and do not want to do it alone.',
      'Ütle sõbrale, et ta võib sulle kirjutada, kui tahab teha ühe väikese hea teo ega taha seda üksi teha.',
    ],
    [
      'A practice lasts longer when someone is willing to be company for it.',
      'Praktika kestab kauem, kui keegi on nõus sellele seltsiks olema.',
    ],
  ),
]

const ids = ACTIONS.map((action) => action.id)
if (new Set(ids).size !== ids.length) throw new Error('Duplicate action ids')
if (ACTIONS.length < 40) throw new Error('Need at least 40 actions')
if (new Set(ACTIONS.map((action) => action.category)).size !== CATEGORIES.length) {
  throw new Error('Every category needs at least one action')
}
if (new Set(QUESTIONS.map((question) => question.id)).size !== QUESTIONS.length) {
  throw new Error('Duplicate question ids')
}

export function actionById(id: string): Action | undefined {
  return ACTIONS.find((action) => action.id === id)
}
