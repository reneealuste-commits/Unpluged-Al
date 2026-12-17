import '@fontsource/fraunces/latin-500.css'
import '@fontsource/fraunces/latin-600.css'
import '@fontsource/fraunces/latin-ext-500.css'
import '@fontsource/fraunces/latin-ext-600.css'
import '@fontsource/outfit/latin-400.css'
import '@fontsource/outfit/latin-500.css'
import '@fontsource/outfit/latin-600.css'
import '@fontsource/outfit/latin-ext-400.css'
import '@fontsource/outfit/latin-ext-500.css'
import '@fontsource/outfit/latin-ext-600.css'
import { bind } from './actions'
import { t } from './i18n'
import { ensureToday, fillDrafts } from './logic'
import { save } from './storage'
import { getState, setListener, ui } from './store'
import './style.css'
import { hideToast } from './toast'
import { currentRoute, renderApp, viewKey } from './views'

let lastKey = ''

function draw(): void {
  const state = getState()
  let dirty = ensureToday(state)
  if (state.discover.phase === 'result' && (!state.discover.drafts.en || !state.discover.drafts.et)) {
    fillDrafts(state)
    dirty = true
  }
  if (dirty) save(state)

  document.documentElement.lang = state.lang
  const route = currentRoute(state)
  const page =
    route === 'discover'
      ? t(state.lang, 'navDiscover')
      : route === 'journal'
        ? t(state.lang, 'navJournal')
        : route === 'purpose'
          ? t(state.lang, 'navPurpose')
          : route === 'today'
            ? t(state.lang, 'navToday')
            : ''
  document.title = page ? `Purpose · ${page}` : 'Purpose'

  const root = document.querySelector('#app')
  if (!root) return
  const prev = document.activeElement
  const key = viewKey(state)
  root.innerHTML = renderApp(state)

  if (key !== lastKey) {
    lastKey = key
    window.scrollTo(0, 0)
    const heading = document.querySelector('h1')
    if (heading instanceof HTMLElement) heading.focus({ preventScroll: true })
    return
  }
  if (prev instanceof HTMLElement && prev.dataset.action === 'lang') {
    document.querySelector<HTMLElement>(`[data-action="lang"][data-lang="${state.lang}"]`)?.focus()
    return
  }
  if (prev instanceof HTMLElement && prev.dataset.action === 'choose' && prev.dataset.q && prev.dataset.value) {
    const q = CSS.escape(prev.dataset.q)
    const value = CSS.escape(prev.dataset.value)
    document.querySelector<HTMLElement>(`[data-action="choose"][data-q="${q}"][data-value="${value}"]`)?.focus()
  }
}

setListener(draw)
bind()

window.addEventListener('hashchange', () => {
  hideToast()
  ui.needChoice = false
  ui.resetArmed = false
  if (!location.hash.endsWith('today')) {
    ui.justCompleted = false
    ui.levelUp = ''
  }
  if (!location.hash.endsWith('purpose')) ui.editing = false
  draw()
})

if (getState().onboarded && (location.hash === '' || location.hash === '#')) {
  history.replaceState(null, '', '#/today')
}

draw()
