import { QUESTIONS, DEFAULT_PURPOSE } from './data'
import { t, levelName } from './i18n'
import {
  activePurpose,
  buildPurpose,
  fillDrafts,
  levelFromXp,
  pickAction,
  todayKey,
  totalXp,
} from './logic'
import { clearStorage, fresh, save } from './storage'
import { commit, getState, navigate, redraw, replaceState, ui } from './store'
import { toggleTheme } from './theme'
import { showToast } from './toast'
import type { Lang } from './types'

function clampIndex(index: number): number {
  return Math.max(0, Math.min(QUESTIONS.length - 1, index))
}

function capture(): void {
  const state = getState()
  const answer = document.querySelector<HTMLTextAreaElement>('[data-field="answer"]')
  const draft = document.querySelector<HTMLTextAreaElement>('[data-field="draft"]')
  const note = document.querySelector<HTMLTextAreaElement>('[data-field="note"]')
  const edit = document.querySelector<HTMLTextAreaElement>('[data-field="purpose-edit"]')
  if (answer && state.discover.phase === 'ask') {
    const question = QUESTIONS[clampIndex(state.discover.index)]
    if (question?.kind === 'text') state.discover.answers[question.id] = answer.value
  }
  if (draft) state.discover.drafts[state.lang] = draft.value
  if (note) {
    const completion = state.completions.find((item) => item.date === todayKey())
    if (completion) completion.note = note.value.slice(0, 280)
  }
  if (edit && ui.editing) ui.editTexts[state.lang] = edit.value
}

function refreshTodayBits(): void {
  const state = getState()
  const level = levelFromXp(totalXp(state.completions))
  const levelEl = document.querySelector('[data-bind="level"]')
  if (levelEl) {
    levelEl.textContent = t(state.lang, 'levelChip', {
      n: level.index + 1,
      name: levelName(state.lang, level.id),
    })
  }
}

function setLang(lang: Lang): void {
  capture()
  const state = getState()
  state.lang = lang
  document.documentElement.lang = lang
  commit()
}

function finishOnboarding(choice: 'keep' | 'discover'): void {
  const state = getState()
  state.onboarded = true
  state.onboardingStep = 0
  ui.replaying = false
  ui.needChoice = false
  navigate(choice === 'discover' ? '#/discover' : '#/today')
}

function discoverNext(skip: boolean): void {
  capture()
  const state = getState()
  const index = clampIndex(state.discover.index)
  const question = QUESTIONS[index]
  if (!question) return
  if (question.kind === 'choice' && !state.discover.answers[question.id]) {
    ui.needChoice = true
    commit()
    return
  }
  if (question.kind === 'text') {
    const value = skip ? '' : (state.discover.answers[question.id] || '').trim()
    state.discover.answers[question.id] = value
  }
  ui.needChoice = false
  if (index >= QUESTIONS.length - 1) {
    state.discover.index = index
    state.discover.phase = 'result'
    fillDrafts(state)
  } else {
    state.discover.index = index + 1
    state.discover.phase = 'ask'
  }
  commit()
}

function savePurpose(): void {
  capture()
  const state = getState()
  const lang = state.lang
  const current = (state.discover.drafts[lang] || '').trim()
  if (!current) {
    showToast(t(lang, 'needSentence'))
    return
  }
  state.discover.drafts[lang] = current
  if (!state.discover.drafts.en?.trim()) state.discover.drafts.en = buildPurpose(state.discover.answers, 'en')
  if (!state.discover.drafts.et?.trim()) state.discover.drafts.et = buildPurpose(state.discover.answers, 'et')
  state.purpose = {
    mode: 'personal',
    texts: {
      en: (state.discover.drafts.en || '').trim(),
      et: (state.discover.drafts.et || '').trim(),
    },
    answers: { ...state.discover.answers },
  }
  navigate('#/purpose')
  showToast(t(lang, 'purposeSaved'))
}

async function sharePurpose(): Promise<void> {
  const state = getState()
  const text = activePurpose(state)
  try {
    if (navigator.share) {
      await navigator.share({ title: t(state.lang, 'appName'), text })
      return
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
  }
  try {
    await navigator.clipboard.writeText(text)
    showToast(t(state.lang, 'copied'))
  } catch {
    showToast(t(state.lang, 'shareFail'))
  }
}

function onClick(event: MouseEvent): void {
  const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]')
  if (!target) return
  const action = target.dataset.action
  if (!action) return
  if (action !== 'lang' && action !== 'theme') capture()
  const state = getState()
  const lang = state.lang

  if (action === 'lang') {
    const next = target.dataset.lang
    if (next === 'en' || next === 'et') setLang(next)
    return
  }
  if (action === 'theme') {
    toggleTheme()
    redraw()
    return
  }
  if (action === 'onboard-next' && state.onboardingStep < 2) {
    state.onboardingStep += 1
    commit()
    return
  }
  if (action === 'onboard-back' && state.onboardingStep > 0) {
    state.onboardingStep -= 1
    commit()
    return
  }
  if (action === 'onboard-keep') {
    finishOnboarding('keep')
    return
  }
  if (action === 'onboard-discover') {
    finishOnboarding('discover')
    return
  }
  if (action === 'choose') {
    const questionId = target.dataset.q
    const value = target.dataset.value
    if (!questionId || !value) return
    state.discover.answers[questionId] = value
    ui.needChoice = false
    commit()
    return
  }
  if (action === 'discover-next') {
    discoverNext(false)
    return
  }
  if (action === 'discover-skip') {
    discoverNext(true)
    return
  }
  if (action === 'discover-back') {
    ui.needChoice = false
    if (state.discover.phase === 'result') {
      state.discover.phase = 'ask'
      state.discover.index = QUESTIONS.length - 1
    } else if (state.discover.index > 0) {
      state.discover.index -= 1
    }
    commit()
    return
  }
  if (action === 'rebuild') {
    fillDrafts(state, true)
    commit()
    return
  }
  if (action === 'save-purpose') {
    savePurpose()
    return
  }
  if (action === 'keep-default') {
    state.purpose.mode = 'default'
    navigate('#/today')
    showToast(t(lang, 'defaultKept'))
    return
  }
  if (action === 'done') {
    const today = todayKey()
    if (state.completions.some((item) => item.date === today)) return
    const actionId = state.assignment?.date === today ? state.assignment.actionId : ''
    if (!actionId) return
    const before = levelFromXp(totalXp(state.completions)).id
    state.completions.push({ date: today, actionId, note: '' })
    const after = levelFromXp(totalXp(state.completions)).id
    ui.justCompleted = true
    ui.levelUp = after !== before ? after : ''
    commit()
    return
  }
  if (action === 'swap') {
    const today = todayKey()
    if (state.completions.some((item) => item.date === today)) return
    if (!state.assignment || state.assignment.date !== today) return
    const next = pickAction(today, state.completions, state.assignment.seen)
    if (!state.assignment.seen.includes(next)) state.assignment.seen.push(next)
    state.assignment.actionId = next
    commit()
    return
  }
  if (action === 'undo') {
    const today = todayKey()
    state.completions = state.completions.filter((item) => item.date !== today)
    ui.justCompleted = false
    ui.levelUp = ''
    commit()
    showToast(t(lang, 'undone'))
    return
  }
  if (action === 'edit') {
    ui.editing = true
    ui.editTexts = state.purpose.texts
      ? { en: state.purpose.texts.en, et: state.purpose.texts.et }
      : { en: DEFAULT_PURPOSE.en, et: DEFAULT_PURPOSE.et }
    commit()
    return
  }
  if (action === 'cancel-edit') {
    ui.editing = false
    commit()
    return
  }
  if (action === 'save-edit') {
    const current = ui.editTexts[lang].trim()
    if (!current) {
      showToast(t(lang, 'needSentence'))
      return
    }
    ui.editTexts[lang] = current
    const en = ui.editTexts.en.trim() || DEFAULT_PURPOSE.en
    const et = ui.editTexts.et.trim() || DEFAULT_PURPOSE.et
    state.purpose.mode = 'personal'
    state.purpose.texts = { en, et }
    ui.editing = false
    commit()
    showToast(t(lang, 'purposeSaved'))
    return
  }
  if (action === 'use-default') {
    state.purpose.mode = 'default'
    ui.editing = false
    commit()
    showToast(t(lang, 'defaultKept'))
    return
  }
  if (action === 'use-personal' && state.purpose.texts) {
    state.purpose.mode = 'personal'
    commit()
    showToast(t(lang, 'purposeSaved'))
    return
  }
  if (action === 'rediscover') {
    state.discover.index = 0
    state.discover.phase = 'ask'
    state.discover.drafts = {}
    state.discover.draftsEdited = false
    ui.editing = false
    navigate('#/discover')
    return
  }
  if (action === 'replay') {
    ui.replaying = true
    ui.editing = false
    state.onboardingStep = 0
    commit()
    return
  }
  if (action === 'reset-arm') {
    ui.resetArmed = true
    commit()
    return
  }
  if (action === 'reset-cancel') {
    ui.resetArmed = false
    commit()
    return
  }
  if (action === 'reset-confirm') {
    ui.replaying = false
    ui.editing = false
    ui.resetArmed = false
    ui.justCompleted = false
    ui.levelUp = ''
    ui.needChoice = false
    clearStorage()
    replaceState(fresh())
    if (location.hash) history.replaceState(null, '', location.pathname + location.search)
    return
  }
  if (action === 'share') {
    void sharePurpose()
  }
}

function onInput(event: Event): void {
  const target = event.target
  if (!(target instanceof HTMLTextAreaElement)) return
  const field = target.dataset.field
  const state = getState()
  if (field === 'note') {
    const completion = state.completions.find((item) => item.date === todayKey())
    if (completion) completion.note = target.value.slice(0, 280)
    const status = document.querySelector('[data-note-status]')
    if (status) status.textContent = target.value.trim() ? t(state.lang, 'noteSaved') : ''
    refreshTodayBits()
    save(state)
    return
  }
  if (field === 'draft') {
    state.discover.drafts[state.lang] = target.value
    state.discover.draftsEdited = true
    save(state)
    return
  }
  if (field === 'answer') {
    const question = QUESTIONS[clampIndex(state.discover.index)]
    if (question?.kind === 'text') state.discover.answers[question.id] = target.value
    save(state)
    return
  }
  if (field === 'purpose-edit' && ui.editing) ui.editTexts[state.lang] = target.value
}

export function bind(): void {
  document.addEventListener('click', onClick)
  document.addEventListener('input', onInput)
}
