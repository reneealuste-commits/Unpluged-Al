import { ACTIONS, CATEGORIES, DEFAULT_PURPOSE, actionById } from './data'
import type { Action, AppState, BadgeId, Category, Completion, Lang, LevelId } from './types'

export const LEVELS: { id: LevelId; min: number }[] = [
  { id: 'seed', min: 0 },
  { id: 'kindling', min: 30 },
  { id: 'steady', min: 80 },
  { id: 'keeper', min: 150 },
  { id: 'guide', min: 250 },
  { id: 'steward', min: 400 },
  { id: 'hearth', min: 600 },
]

export const BADGE_ORDER: BadgeId[] = [
  'first',
  'streak3',
  'streak7',
  'streak21',
  'noted',
  'realms',
  'multiplier',
  'ten',
  'words',
  'keeper',
]

const NOTE_MIN = 8

const painOther: Record<string, string> = {
  loneliness: 'loneliness',
  fear: 'fear',
  exhaustion: 'exhaustion',
  unseen: 'the pain of going unseen',
  hardship: 'practical hardship',
  confusion: 'confusion',
  unfairness: 'unfairness',
}

const painSelf: Record<string, string> = {
  loneliness: 'loneliness',
  fear: 'fear',
  exhaustion: 'exhaustion',
  unseen: 'pain of going unseen',
  hardship: 'practical hardship',
  confusion: 'confusion',
  unfairness: 'sense of unfairness',
}

const painEt: Record<string, string> = {
  loneliness: 'üksildust',
  fear: 'hirmu',
  exhaustion: 'kurnatust',
  unseen: 'märkamata jäämise valu',
  hardship: 'igapäevast raskust',
  confusion: 'segadust',
  unfairness: 'ebaõiglust',
}

const strengthEn: Record<string, string> = {
  listening: 'listening',
  practical: 'practical help',
  steadiness: 'calm and steadiness',
  teaching: 'teaching',
  making: 'making and mending',
  showing: 'showing up',
  warmth: 'warmth and humor',
}

const strengthEt: Record<string, string> = {
  listening: 'kuulamise abil',
  practical: 'praktilise abiga',
  steadiness: 'rahu ja kindlusega',
  teaching: 'õpetamise abil',
  making: 'tegemise ja parandamise abil',
  showing: 'kohalolekuga',
  warmth: 'soojuse ja huumoriga',
}

const whoEn: Record<string, string> = {
  closest: 'the people closest to you',
  work: 'the people you work and study with',
  strangers: 'strangers you meet',
  living: 'animals and the living world',
  community: 'a community you belong to',
}

const whereEn: Record<string, string> = {
  home: 'at home',
  work: 'at work or school',
  neighborhood: 'in your neighborhood',
  online: 'online',
  nature: 'outside, near living things',
}

const whereEt: Record<string, string> = {
  home: 'kodus',
  work: 'tööl või koolis',
  neighborhood: 'oma kandis',
  online: 'võrgus',
  nature: 'õues, elava lähedal',
}

const multiplyEn: Record<string, string> = {
  example: 'by example, where people can see it',
  teach: 'by teaching one person',
  invite: 'by inviting someone to join you',
  words: 'by putting it into words',
}

const multiplyEt: Record<string, string> = {
  example: 'eeskuju kaudu',
  teach: 'õpetades üht inimest',
  invite: 'kutsudes kellegi kaasa',
  words: 'pannes selle sõnadesse',
}

function pick<T>(map: Record<string, T>, key: string, fallback: T): T {
  return map[key] ?? fallback
}

function finish(sentence: string): string {
  const trimmed = sentence.trim()
  if (!trimmed) return ''
  return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`
}

function coreEn(pain: string, who: string, strength: string): string {
  const by = pick(strengthEn, strength, strengthEn.listening)
  if (who === 'self') {
    return `Ease your own ${pick(painSelf, pain, painSelf.loneliness)}, mostly by ${by}.`
  }
  return `Ease ${pick(painOther, pain, painOther.loneliness)} around ${pick(whoEn, who, whoEn.closest)}, mostly by ${by}.`
}

function coreEt(pain: string, who: string, strength: string): string {
  const noun = pick(painEt, pain, painEt.loneliness)
  const by = `peamiselt ${pick(strengthEt, strength, strengthEt.listening)}`
  switch (who) {
    case 'self':
      return `Leevenda enda ${noun}, ${by}.`
    case 'work':
      return `Leevenda ${noun} nende inimeste juures, kellega koos töötad või õpid, ${by}.`
    case 'strangers':
      return `Leevenda ${noun} võõraste juures, keda oma teel kohtad, ${by}.`
    case 'living':
      return `Leevenda ${noun} loomade ja elava maailma juures, ${by}.`
    case 'community':
      return `Leevenda ${noun} kogukonnas, kuhu kuulud, ${by}.`
    default:
      return `Leevenda ${noun} sulle kõige lähedasemate inimeste juures, ${by}.`
  }
}

export function buildPurpose(answers: Record<string, string>, lang: Lang): string {
  const who = answers.who || 'closest'
  const pain = answers.pain || 'loneliness'
  const strength = answers.strength || 'listening'
  const where = answers.where || 'home'
  const multiply = answers.multiply || 'example'
  const identity = finish(answers.identity || '')
  const parts = [
    lang === 'et' ? coreEt(pain, who, strength) : coreEn(pain, who, strength),
    lang === 'et'
      ? `Alusta sealt, kus sa juba oled: ${pick(whereEt, where, whereEt.home)}.`
      : `Start where you already are: ${pick(whereEn, where, whereEn.home)}.`,
  ]
  if (identity) parts.push(identity)
  parts.push(
    lang === 'et'
      ? `Kui saad, aita teistel teha sama — ${pick(multiplyEt, multiply, multiplyEt.example)}.`
      : `When you can, help others do the same — ${pick(multiplyEn, multiply, multiplyEn.example)}.`,
  )
  return parts.join(' ')
}

export function activePurpose(state: AppState): string {
  if (state.purpose.mode === 'personal' && state.purpose.texts) {
    return state.purpose.texts[state.lang] || state.purpose.texts.en || state.purpose.texts.et
  }
  return DEFAULT_PURPOSE[state.lang]
}

export function todayKey(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y || 2000, (m || 1) - 1, d || 1)
  date.setDate(date.getDate() + delta)
  return todayKey(date)
}

export function hashString(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function ordered(completions: Completion[]): Completion[] {
  return [...completions].sort((a, b) => a.date.localeCompare(b.date))
}

export function pickAction(date: string, completions: Completion[], exclude: string[]): string {
  const recent = new Set(
    ordered(completions)
      .filter((item) => item.date !== date)
      .slice(-18)
      .map((item) => item.actionId),
  )
  const yesterday = completions.find((item) => item.date === addDays(date, -1))
  const yesterdayCategory = yesterday ? actionById(yesterday.actionId)?.category : undefined

  const choose = (pool: Action[]): Action => {
    const ranked = [...pool].sort((a, b) => {
      const diff = hashString(`${date}:${a.id}`) - hashString(`${date}:${b.id}`)
      if (diff !== 0) return diff
      return a.id < b.id ? -1 : 1
    })
    return ranked.find((action) => action.category !== yesterdayCategory) ?? ranked[0]!
  }

  let pool = ACTIONS.filter((action) => !exclude.includes(action.id) && !recent.has(action.id))
  if (pool.length === 0) pool = ACTIONS.filter((action) => !exclude.includes(action.id))
  if (pool.length === 0) pool = ACTIONS.filter((action) => action.id !== exclude[exclude.length - 1])
  if (pool.length === 0) pool = [...ACTIONS]
  return choose(pool).id
}

export function ensureToday(state: AppState, now = new Date()): boolean {
  const today = todayKey(now)
  if (state.assignment?.date === today && actionById(state.assignment.actionId)) return false
  const id = pickAction(today, state.completions, [])
  state.assignment = { date: today, actionId: id, seen: [id] }
  return true
}

export interface Streak {
  current: number
  longest: number
  total: number
}

export function streakInfo(completions: Completion[], today = todayKey()): Streak {
  const days = new Set(completions.map((item) => item.date))
  const run = (from: string): number => {
    let count = 0
    let cursor = from
    while (days.has(cursor)) {
      count += 1
      cursor = addDays(cursor, -1)
    }
    return count
  }
  let current = 0
  if (days.has(today)) current = run(today)
  else if (days.has(addDays(today, -1))) current = run(addDays(today, -1))

  const sorted = [...days].sort()
  let longest = 0
  let runLength = 0
  let prev = ''
  for (const day of sorted) {
    runLength = prev && day === addDays(prev, 1) ? runLength + 1 : 1
    longest = Math.max(longest, runLength)
    prev = day
  }
  return { current, longest, total: completions.length }
}

export function xpFor(completion: Completion): number {
  const action = actionById(completion.actionId)
  let xp = 10
  if (completion.note.trim().length >= NOTE_MIN) xp += 5
  if (action?.category === 'multiply') xp += 5
  return xp
}

export function totalXp(completions: Completion[]): number {
  return completions.reduce((sum, completion) => sum + xpFor(completion), 0)
}

export interface LevelProgress {
  index: number
  id: LevelId
  next: { id: LevelId; min: number } | null
  into: number
  span: number
  xp: number
  remaining: number
}

export function levelFromXp(xp: number): LevelProgress {
  let index = 0
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i]!.min) index = i
  }
  const current = LEVELS[index]!
  const next = LEVELS[index + 1] ?? null
  const span = next ? next.min - current.min : 1
  const into = next ? Math.min(span, xp - current.min) : span
  return {
    index,
    id: current.id,
    next,
    into,
    span,
    xp,
    remaining: next ? Math.max(0, next.min - xp) : 0,
  }
}

export function countSince(completions: Completion[], from: string): number {
  return completions.filter((item) => item.date >= from).length
}

export function categoryCounts(completions: Completion[]): Record<Category, number> {
  const counts = Object.fromEntries(CATEGORIES.map((category) => [category, 0])) as Record<Category, number>
  for (const completion of completions) {
    const category = actionById(completion.actionId)?.category
    if (category) counts[category] += 1
  }
  return counts
}

export function earnedBadgeIds(state: AppState, today = todayKey()): BadgeId[] {
  const ids: BadgeId[] = []
  const streak = streakInfo(state.completions, today)
  const notes = state.completions.filter((item) => item.note.trim().length >= NOTE_MIN).length
  const counts = categoryCounts(state.completions)
  const multiply = counts.multiply
  if (state.completions.length >= 1) ids.push('first')
  if (streak.longest >= 3) ids.push('streak3')
  if (streak.longest >= 7) ids.push('streak7')
  if (streak.longest >= 21) ids.push('streak21')
  if (notes >= 5) ids.push('noted')
  if (CATEGORIES.every((category) => counts[category] > 0)) ids.push('realms')
  if (multiply >= 3) ids.push('multiplier')
  if (state.completions.length >= 10) ids.push('ten')
  if (state.purpose.mode === 'personal' && state.purpose.texts) ids.push('words')
  if (totalXp(state.completions) >= 150) ids.push('keeper')
  return ids
}

export function fillDrafts(state: AppState, force = false): void {
  if (force || !state.discover.draftsEdited) {
    state.discover.drafts = {
      en: buildPurpose(state.discover.answers, 'en'),
      et: buildPurpose(state.discover.answers, 'et'),
    }
    state.discover.draftsEdited = false
    return
  }
  if (!state.discover.drafts.en) state.discover.drafts.en = buildPurpose(state.discover.answers, 'en')
  if (!state.discover.drafts.et) state.discover.drafts.et = buildPurpose(state.discover.answers, 'et')
}

export { DEFAULT_PURPOSE, NOTE_MIN }
