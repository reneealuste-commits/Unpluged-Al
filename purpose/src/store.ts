import { load, save } from './storage'
import type { AppState, LevelId } from './types'

export const ui = {
  replaying: false,
  needChoice: false,
  editing: false,
  resetArmed: false,
  justCompleted: false,
  levelUp: '' as '' | LevelId,
  editTexts: { en: '', et: '' },
}

let state: AppState = load()
let listener: () => void = () => {}

export function getState(): AppState {
  return state
}

export function setListener(fn: () => void): void {
  listener = fn
}

export function commit(): void {
  save(state)
  listener()
}

export function replaceState(next: AppState): void {
  state = next
  save(state)
  listener()
}

export function redraw(): void {
  listener()
}

export function navigate(hash: string): void {
  save(state)
  const next = hash.startsWith('#') ? hash : `#/${hash}`
  if (location.hash === next) listener()
  else location.hash = next
}
