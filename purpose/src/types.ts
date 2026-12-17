export type Lang = 'en' | 'et'

export type Category = 'self' | 'close' | 'people' | 'strangers' | 'nature' | 'multiply'

export type Route = 'onboarding' | 'today' | 'discover' | 'journal' | 'purpose'

export interface Action {
  id: string
  category: Category
  minutes: number
  title: Record<Lang, string>
  detail: Record<Lang, string>
  why: Record<Lang, string>
}

export interface ChoiceOption {
  id: string
  label: Record<Lang, string>
}

export interface Question {
  id: string
  kind: 'choice' | 'text'
  prompt: Record<Lang, string>
  hint: Record<Lang, string>
  options?: ChoiceOption[]
}

export interface Completion {
  date: string
  actionId: string
  note: string
}

export interface Assignment {
  date: string
  actionId: string
  seen: string[]
}

export interface PurposeState {
  mode: 'default' | 'personal'
  texts: { en: string; et: string } | null
  answers: Record<string, string>
}

export interface DiscoverState {
  index: number
  phase: 'ask' | 'result'
  answers: Record<string, string>
  drafts: { en?: string; et?: string }
  draftsEdited: boolean
}

export interface AppState {
  version: 1
  onboarded: boolean
  onboardingStep: number
  lang: Lang
  purpose: PurposeState
  discover: DiscoverState
  completions: Completion[]
  assignment: Assignment | null
}

export type LevelId = 'seed' | 'kindling' | 'steady' | 'keeper' | 'guide' | 'steward' | 'hearth'

export type BadgeId =
  | 'first'
  | 'streak3'
  | 'streak7'
  | 'streak21'
  | 'noted'
  | 'realms'
  | 'multiplier'
  | 'ten'
  | 'words'
  | 'keeper'
