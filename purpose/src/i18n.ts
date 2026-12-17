import type { BadgeId, Category, Lang, LevelId } from './types'

const STRINGS = {
  skip: { en: 'Skip to content', et: 'Hüppa sisu juurde' },
  langLabel: { en: 'Language', et: 'Keel' },
  appName: { en: 'Purpose', et: 'Eesmärk' },
  themeToDark: { en: 'Use dark theme', et: 'Kasuta tumedat teemat' },
  themeToLight: { en: 'Use light theme', et: 'Kasuta heledat teemat' },
  navToday: { en: 'Today', et: 'Täna' },
  navDiscover: { en: 'Discover', et: 'Avasta' },
  navJournal: { en: 'Journal', et: 'Päevik' },
  navPurpose: { en: 'Purpose', et: 'Suund' },
  back: { en: 'Back', et: 'Tagasi' },
  next: { en: 'Next', et: 'Edasi' },
  skipQuestion: { en: 'Skip', et: 'Jäta vahele' },
  stepOf: { en: 'Screen {n} of {total}', et: 'Ekraan {n} / {total}' },
  obEyebrow: { en: 'A place to start', et: 'Alguspunkt' },
  obTitle: {
    en: 'You do not have to invent a purpose from nothing',
    et: 'Sa ei pea elu mõtet tühjalt kohalt välja mõtlema',
  },
  obBody: {
    en: 'Here is a compass that holds on ordinary days. You can keep it, change a few words, or find your own.',
    et: 'Siin on kompass, mis peab vastu tavalistel päevadel. Võid selle jätta, mõne sõna ära muuta või leida oma sõnad.',
  },
  obDefaultLabel: { en: 'The default purpose', et: 'Vaikimisi suund' },
  obFoot: {
    en: 'The work is close by. It starts with whoever is near, including you.',
    et: 'Töö on lähedal. See algab sellest, kes on su kõrval, ka sinust endast.',
  },
  obWhyTitle: { en: 'Why this compass holds', et: 'Miks see kompass peab' },
  obP1t: { en: 'You can see it', et: 'Sa näed seda' },
  obP1b: {
    en: 'Suffering is specific. A person, an animal, a tired body, a hard hour. You do not have to solve an abstract life.',
    et: 'Kannatus on konkreetne. Inimene, loom, väsinud keha, raske tund. Sa ei pea lahendama abstraktset elu.',
  },
  obP2t: { en: 'Small is real', et: 'Väike on päris' },
  obP2b: {
    en: 'You are not asked to fix anyone. One lighter moment counts.',
    et: 'Sinult ei paluta kedagi ära parandada. Üks kergem hetk loeb.',
  },
  obP3t: { en: 'It includes you', et: 'See hõlmab sind' },
  obP3b: {
    en: 'Reducing your own suffering is part of the work. An empty person has less to give.',
    et: 'Enda kannatuse vähendamine on osa tööst. Tühjal inimesel on vähem anda.',
  },
  obP4t: { en: 'It spreads', et: 'See levib' },
  obP4b: {
    en: 'When you help someone else practice the same thing, the effect is no longer limited to what you can do alone.',
    et: 'Kui aitad kellelgi teisel sama praktiseerida, ei piirdu mõju enam sellega, mida sa üksi jaksad.',
  },
  obBegin: { en: 'How do you want to begin?', et: 'Kuidas sa alustada tahad?' },
  obKeepTitle: { en: 'Keep this purpose', et: 'Jään selle juurde' },
  obKeepBody: {
    en: 'Practice it as it stands. You can rewrite it later.',
    et: 'Praktiseeri seda nii, nagu see on. Hiljem saad sõnu muuta.',
  },
  obFindTitle: { en: 'Find my own words', et: 'Leian oma sõnad' },
  obFindBody: {
    en: 'Ten short questions, then a draft you can edit. No account. Nothing leaves this phone.',
    et: 'Kümme lühikest küsimust ja siis mustand, mida saad muuta. Kontot pole. Midagi ei lahku sellelt telefonilt.',
  },
  obReplayTitle: { en: 'Back to today', et: 'Tagasi tänasesse' },
  obReplayBody: {
    en: 'Your sentence stays as it is.',
    et: 'Sinu lause jääb nii, nagu ta on.',
  },
  greetMorning: { en: 'Good morning', et: 'Tere hommikust' },
  greetAfternoon: { en: 'Good afternoon', et: 'Tere päevast' },
  greetEvening: { en: 'Good evening', et: 'Tere õhtust' },
  todayLede: {
    en: 'One small act. That is the whole practice.',
    et: 'Üks väike tegu. See ongi kogu praktika.',
  },
  yourCompass: { en: 'Your compass', et: 'Sinu kompass' },
  streakZero: { en: 'Start today', et: 'Alusta täna' },
  streakOne: { en: '1-day streak', et: '1 päev järjest' },
  streakMany: { en: '{n}-day streak', et: '{n} päeva järjest' },
  levelChip: { en: 'Level {n} · {name}', et: 'Tase {n} · {name}' },
  beginAgain: {
    en: 'Begin again. Your longest run still stands.',
    et: 'Alusta uuesti. Sinu pikim jada jääb alles.',
  },
  whyHelps: { en: 'Why this helps', et: 'Miks see aitab' },
  minutes: { en: '~{n} min', et: '~{n} min' },
  markDone: { en: 'Mark done', et: 'Märgi tehtuks' },
  another: { en: 'Another action', et: 'Teine tegu' },
  doneToday: { en: 'Done for today', et: 'Tänaseks tehtud' },
  noteLabel: { en: 'What did you notice?', et: 'Mida sa märkasid?' },
  notePlaceholder: { en: 'A sentence is enough.', et: 'Ühest lausest piisab.' },
  undo: { en: 'Undo today', et: 'Võta tänane tagasi' },
  counted: { en: 'That counted.', et: 'See loeb.' },
  countedLevel: { en: 'That counted. You reached {name}.', et: 'See loeb. Jõudsid tasemeni {name}.' },
  noteSaved: { en: 'Saved on this phone', et: 'Salvestatud sellele telefonile' },
  undone: { en: 'Today is open again.', et: 'Tänane on jälle lahti.' },
  discoverProgress: { en: 'Discover · {n} of {total}', et: 'Avasta · {n} / {total}' },
  questionOf: { en: 'Question {n} of {total}', et: 'Küsimus {n} / {total}' },
  seeDraft: { en: 'See the draft', et: 'Vaata mustandit' },
  chooseOne: { en: 'Choose one to continue.', et: 'Vali üks, et jätkata.' },
  draftEyebrow: { en: 'A draft', et: 'Mustand' },
  draftTitle: { en: 'Your words, assembled', et: 'Sinu sõnad, kokku pandud' },
  draftLede: {
    en: 'Edit anything. This stays on this phone.',
    et: 'Muuda, mida tahad. See jääb sellele telefonile.',
  },
  savePurpose: { en: 'Save as my purpose', et: 'Salvesta minu suunaks' },
  keepDefault: { en: 'Keep the default', et: 'Jää vaikimisi juurde' },
  fromAnswers: { en: 'From your answers', et: 'Sinu vastustest' },
  draftEdited: {
    en: 'You edited this draft, so it was not rebuilt from newer answers.',
    et: 'Sa muutsid mustandit, seepärast ei ehitatud seda uuematest vastustest uuesti.',
  },
  rebuild: { en: 'Rebuild from answers', et: 'Ehita vastustest uuesti' },
  needSentence: { en: 'Write a sentence first.', et: 'Kirjuta esmalt lause.' },
  purposeSaved: { en: 'Your purpose is saved on this phone.', et: 'Sinu suund on sellele telefonile salvestatud.' },
  defaultKept: { en: 'The default purpose is your compass again.', et: 'Vaikimisi suund on jälle su kompass.' },
  journalTitle: { en: 'Journal', et: 'Päevik' },
  levelWord: { en: 'Level {n}', et: 'Tase {n}' },
  points: { en: '{n} points', et: '{n} punkti' },
  pointsTo: { en: '{n} points to {level}', et: '{n} punkti tasemeni {level}' },
  maxLevel: { en: 'This is the hearth. Keep the practice.', et: 'See on kolle. Jätka praktikat.' },
  statActions: { en: 'Actions', et: 'Teod' },
  statStreak: { en: 'Streak', et: 'Jada' },
  statLongest: { en: 'Longest', et: 'Pikim' },
  statWeek: { en: 'This week', et: 'Sel nädalal' },
  badges: { en: 'Marks', et: 'Märgid' },
  history: { en: 'History', et: 'Ajalugu' },
  emptyHistory: {
    en: 'When you complete an action, it will rest here.',
    et: 'Kui sa teo ära teed, jääb see siia.',
  },
  earned: { en: 'Earned', et: 'Käes' },
  notYet: { en: 'Not yet', et: 'Veel mitte' },
  byCategory: { en: 'Where the acts went', et: 'Kuhu teod läksid' },
  purposeTitle: { en: 'Purpose', et: 'Suund' },
  onThisPhone: { en: 'Saved only on this phone.', et: 'Salvestatud ainult sellele telefonile.' },
  defaultCompass: { en: 'Default compass', et: 'Vaikimisi kompass' },
  yourWords: { en: 'Your words', et: 'Sinu sõnad' },
  edit: { en: 'Edit', et: 'Muuda' },
  save: { en: 'Save', et: 'Salvesta' },
  cancel: { en: 'Cancel', et: 'Loobu' },
  useDefault: { en: 'Use the default purpose', et: 'Kasuta vaikimisi lauset' },
  useMine: { en: 'Return to my words', et: 'Tagasi minu sõnade juurde' },
  reflectAgain: { en: 'Reflect again', et: 'Mõtle uuesti' },
  reread: { en: 'Reread the introduction', et: 'Loe sissejuhatus uuesti' },
  share: { en: 'Share', et: 'Jaga' },
  copied: { en: 'Copied', et: 'Kopeeritud' },
  shareFail: {
    en: 'Could not share from this browser. Select the sentence and copy it.',
    et: 'Sellest brauserist jagamine ei õnnestunud. Vali lause ja kopeeri see.',
  },
  erase: { en: 'Erase data on this phone', et: 'Kustuta andmed sellelt telefonilt' },
  eraseBody: {
    en: 'This removes your purpose, history, notes, and streak from this phone.',
    et: 'See kustutab sellelt telefonilt su suuna, ajaloo, märkmed ja jada.',
  },
  eraseConfirm: { en: 'Erase everything', et: 'Kustuta kõik' },
  installHint: {
    en: 'Add Purpose to your home screen to open it like an app. In the browser menu, choose Add to Home Screen.',
    et: 'Lisa Eesmärk telefoni avakuvale, et see avaneks nagu rakendus. Brauseri menüüst vali Lisa avakuvale.',
  },
  persistWarning: {
    en: 'This browser is not storing data on this device. Your practice may disappear when you leave.',
    et: 'See brauser ei salvesta andmeid sellele seadmele. Praktika võib kaduda, kui lahkud.',
  },
  unknownAction: { en: 'Today’s action', et: 'Tänane tegu' },
  cat_self: { en: 'For you', et: 'Endale' },
  cat_close: { en: 'Close to you', et: 'Lähedasele' },
  cat_people: { en: 'Someone you know', et: 'Tuttavale' },
  cat_strangers: { en: 'A stranger', et: 'Võõrale' },
  cat_nature: { en: 'The living world', et: 'Elavale maailmale' },
  cat_multiply: { en: 'Pass it on', et: 'Anna edasi' },
  level_seed: { en: 'Seed', et: 'Seeme' },
  level_kindling: { en: 'Kindling', et: 'Säde' },
  level_steady: { en: 'Steady', et: 'Püsiv' },
  level_keeper: { en: 'Keeper', et: 'Hoidja' },
  level_guide: { en: 'Guide', et: 'Teejuht' },
  level_steward: { en: 'Steward', et: 'Hoolija' },
  level_hearth: { en: 'Hearth', et: 'Kolle' },
  badge_first: { en: 'First step', et: 'Esimene samm' },
  badge_first_hint: { en: 'Complete one action', et: 'Tee üks tegu' },
  badge_streak3: { en: 'Three days', et: 'Kolm päeva' },
  badge_streak3_hint: { en: 'A 3-day streak', et: '3 päeva järjest' },
  badge_streak7: { en: 'One week', et: 'Üks nädal' },
  badge_streak7_hint: { en: 'A 7-day streak', et: '7 päeva järjest' },
  badge_streak21: { en: 'Three weeks', et: 'Kolm nädalat' },
  badge_streak21_hint: { en: 'A 21-day streak', et: '21 päeva järjest' },
  badge_noted: { en: 'Noticed', et: 'Märkaja' },
  badge_noted_hint: { en: 'Five notes of a sentence or more', et: 'Viis märkust, vähemalt lause' },
  badge_realms: { en: 'All around', et: 'Ümberringi' },
  badge_realms_hint: { en: 'One action in every direction', et: 'Üks tegu igas suunas' },
  badge_multiplier: { en: 'Passed on', et: 'Edasi antud' },
  badge_multiplier_hint: { en: 'Three actions that pass it on', et: 'Kolm tegu, mis annavad edasi' },
  badge_ten: { en: 'Ten acts', et: 'Kümme tegu' },
  badge_ten_hint: { en: 'Ten completed actions', et: 'Kümme tehtud tegu' },
  badge_words: { en: 'Your words', et: 'Oma sõnad' },
  badge_words_hint: { en: 'Save a purpose in your own words', et: 'Salvesta suund oma sõnadega' },
  badge_keeper: { en: 'Keeper', et: 'Hoidja' },
  badge_keeper_hint: { en: 'Reach the Keeper level', et: 'Jõua Hoidja tasemeni' },
} as const

export type StringKey = keyof typeof STRINGS

export function t(lang: Lang, key: StringKey, vars?: Record<string, string | number>): string {
  let value: string = STRINGS[key][lang]
  if (!vars) return value
  for (const [name, replacement] of Object.entries(vars)) {
    value = value.replaceAll(`{${name}}`, String(replacement))
  }
  return value
}

function key(value: string): StringKey {
  if (value in STRINGS) return value as StringKey
  throw new Error(`Missing string: ${value}`)
}

export function categoryLabel(lang: Lang, category: Category): string {
  return t(lang, key(`cat_${category}`))
}

export function levelName(lang: Lang, id: LevelId): string {
  return t(lang, key(`level_${id}`))
}

export function badgeName(lang: Lang, id: BadgeId): string {
  return t(lang, key(`badge_${id}`))
}

export function badgeHint(lang: Lang, id: BadgeId): string {
  return t(lang, key(`badge_${id}_hint`))
}
