import type { AppState, Completion, DiscoverState, Lang, PurposeState } from './types'

const KEY = 'purpose.v1'

let warning = false

export function persistWarning(): boolean {
  return warning
}

export function fresh(): AppState {
  return {
    version: 1,
    onboarded: false,
    onboardingStep: 0,
    lang: 'en',
    purpose: { mode: 'default', texts: null, answers: {} },
    discover: { index: 0, phase: 'ask', answers: {}, drafts: {}, draftsEdited: false },
    completions: [],
    assignment: null,
  }
}

function isLang(value: unknown): value is Lang {
  return value === 'en' || value === 'et'
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function asStringMap(value: unknown): Record<string, string> {
  const record = asRecord(value)
  if (!record) return {}
  const out: Record<string, string> = {}
  for (const [key, item] of Object.entries(record)) {
    if (typeof item === 'string') out[key] = item
  }
  return out
}

function asCompletions(value: unknown): Completion[] {
  if (!Array.isArray(value)) return []
  const out: Completion[] = []
  const seen = new Set<string>()
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue
    if (typeof record.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(record.date)) continue
    if (typeof record.actionId !== 'string' || !record.actionId) continue
    if (seen.has(record.date)) continue
    seen.add(record.date)
    out.push({
      date: record.date,
      actionId: record.actionId,
      note: typeof record.note === 'string' ? record.note.slice(0, 280) : '',
    })
  }
  return out
}

function asPurpose(value: unknown): PurposeState {
  const record = asRecord(value)
  const answers = asStringMap(record?.answers)
  const textsRecord = asRecord(record?.texts)
  const en = typeof textsRecord?.en === 'string' ? textsRecord.en : ''
  const et = typeof textsRecord?.et === 'string' ? textsRecord.et : ''
  const texts = en || et ? { en, et } : null
  const mode = record?.mode === 'personal' && texts ? 'personal' : 'default'
  return { mode, texts, answers }
}

function asDiscover(value: unknown): DiscoverState {
  const record = asRecord(value)
  const draftsRecord = asRecord(record?.drafts)
  const index = typeof record?.index === 'number' && record.index >= 0 ? Math.floor(record.index) : 0
  return {
    index,
    phase: record?.phase === 'result' ? 'result' : 'ask',
    answers: asStringMap(record?.answers),
    drafts: {
      ...(typeof draftsRecord?.en === 'string' ? { en: draftsRecord.en } : {}),
      ...(typeof draftsRecord?.et === 'string' ? { et: draftsRecord.et } : {}),
    },
    draftsEdited: record?.draftsEdited === true,
  }
}

export function sanitize(value: unknown): AppState {
  const record = asRecord(value)
  if (!record || record.version !== 1) return fresh()
  const base = fresh()
  const assignment = asRecord(record.assignment)
  return {
    version: 1,
    onboarded: record.onboarded === true,
    onboardingStep: record.onboardingStep === 1 || record.onboardingStep === 2 ? record.onboardingStep : 0,
    lang: isLang(record.lang) ? record.lang : 'en',
    purpose: asPurpose(record.purpose),
    discover: asDiscover(record.discover),
    completions: asCompletions(record.completions),
    assignment:
      assignment &&
      typeof assignment.date === 'string' &&
      typeof assignment.actionId === 'string' &&
      Array.isArray(assignment.seen)
        ? {
            date: assignment.date,
            actionId: assignment.actionId,
            seen: assignment.seen.filter((item): item is string => typeof item === 'string'),
          }
        : base.assignment,
  }
}

export function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    return sanitize(JSON.parse(raw) as unknown)
  } catch {
    warning = true
    return fresh()
  }
}

export function save(state: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    warning = false
  } catch {
    warning = true
  }
}

export function clearStorage(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    warning = true
  }
}
