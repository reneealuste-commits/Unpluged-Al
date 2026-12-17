import { actionById, CATEGORIES, DEFAULT_PURPOSE, QUESTIONS } from './data'
import { formatEntryDate, formatLongDate, formatMonth } from './format'
import { badgeHint, badgeName, categoryLabel, levelName, t, type StringKey } from './i18n'
import {
  activePurpose,
  addDays,
  BADGE_ORDER,
  categoryCounts,
  countSince,
  earnedBadgeIds,
  levelFromXp,
  streakInfo,
  todayKey,
  totalXp,
} from './logic'
import { ui } from './store'
import { currentTheme } from './theme'
import { persistWarning } from './storage'
import type { AppState, Lang, Route } from './types'

export function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const icon = (paths: string) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`

const ICONS = {
  today: icon(
    '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.1 5.1l1.6 1.6M17.3 17.3l1.6 1.6M18.9 5.1l-1.6 1.6M6.7 17.3l-1.6 1.6"/>',
  ),
  discover: icon('<circle cx="12" cy="12" r="9"/><path d="m15.2 8.8-2 5.4-5.4 2 2-5.4z"/>'),
  journal: icon('<path d="M7 3.5h10a2 2 0 0 1 2 2V20H9a2 2 0 0 0-2 2V3.5z"/><path d="M7 18.5A2.5 2.5 0 0 1 9.5 16H19"/>'),
  purpose: icon('<path d="M5.5 13.5a6.5 6.5 0 0 0 13 0"/><circle cx="12" cy="8" r="1.35" fill="currentColor" stroke="none"/>'),
}

export function currentRoute(state: AppState): Route {
  if (!state.onboarded || ui.replaying) return 'onboarding'
  const hash = location.hash.replace(/^#\/?/, '')
  if (hash === 'discover' || hash === 'journal' || hash === 'purpose' || hash === 'today') return hash
  return 'today'
}

export function viewKey(state: AppState): string {
  const route = currentRoute(state)
  if (route === 'onboarding') return `onboarding-${state.onboardingStep}`
  if (route === 'discover') return `discover-${state.discover.phase}-${state.discover.index}`
  if (route === 'purpose') return `purpose-${ui.editing ? 'edit' : 'read'}-${ui.resetArmed ? 'reset' : 'ok'}`
  return route
}

const iconSun = icon(
  '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
)
const iconMoon = icon('<path d="M16 3.2A8.2 8.2 0 1 0 20.8 14 6.4 6.4 0 0 1 16 3.2z"/>')

function header(state: AppState): string {
  const lang = state.lang
  const dark = currentTheme() === 'dark'
  return `
    <header class="top">
      <div class="brand">
        <img class="logo" src="/favicon.svg" alt="" width="36" height="36" />
        <p class="brand-name">${esc(t(lang, 'appName'))}</p>
      </div>
      <div class="top-actions">
        <button type="button" class="theme-toggle" data-action="theme" aria-pressed="${dark}" aria-label="${esc(
          t(lang, dark ? 'themeToLight' : 'themeToDark'),
        )}">${dark ? iconSun : iconMoon}</button>
        <div class="lang" role="group" aria-label="${esc(t(lang, 'langLabel'))}">
          <button type="button" data-action="lang" data-lang="en" aria-pressed="${lang === 'en'}">EN</button>
          <button type="button" data-action="lang" data-lang="et" aria-pressed="${lang === 'et'}">ET</button>
        </div>
      </div>
    </header>
  `
}

function nav(state: AppState, route: Route): string {
  const lang = state.lang
  const items: [Route, StringKey, string][] = [
    ['today', 'navToday', ICONS.today],
    ['discover', 'navDiscover', ICONS.discover],
    ['journal', 'navJournal', ICONS.journal],
    ['purpose', 'navPurpose', ICONS.purpose],
  ]
  return `
    <nav class="nav" aria-label="${esc(lang === 'et' ? 'Põhimenüü' : 'Main')}">
      <div class="nav-inner">
        ${items
          .map(
            ([id, label, glyph]) => `
              <a href="#/${id}" ${route === id ? 'aria-current="page"' : ''}>
                ${glyph}
                <span>${esc(t(lang, label))}</span>
              </a>
            `,
          )
          .join('')}
      </div>
    </nav>
  `
}

function onboarding(state: AppState): string {
  const lang = state.lang
  const step = state.onboardingStep
  const total = 3
  let body = ''
  if (step === 0) {
    body = `
      <p class="eyebrow">${esc(t(lang, 'obEyebrow'))}</p>
      <h1 tabindex="-1">${esc(t(lang, 'obTitle'))}</h1>
      <p class="lede">${esc(t(lang, 'obBody'))}</p>
      <blockquote class="quote-card">
        <p class="eyebrow">${esc(t(lang, 'obDefaultLabel'))}</p>
        <p class="quote">${esc(DEFAULT_PURPOSE[lang])}</p>
      </blockquote>
      <p class="foot">${esc(t(lang, 'obFoot'))}</p>
    `
  } else if (step === 1) {
    const points = [
      ['obP1t', 'obP1b'],
      ['obP2t', 'obP2b'],
      ['obP3t', 'obP3b'],
      ['obP4t', 'obP4b'],
    ] as const
    body = `
      <p class="eyebrow">${esc(t(lang, 'stepOf', { n: 2, total }))}</p>
      <h1 tabindex="-1">${esc(t(lang, 'obWhyTitle'))}</h1>
      <ol class="points">
        ${points
          .map(
            ([title, copy], index) => `
              <li>
                <span class="num">${index + 1}</span>
                <span>
                  <strong>${esc(t(lang, title))}</strong>
                  <span>${esc(t(lang, copy))}</span>
                </span>
              </li>
            `,
          )
          .join('')}
      </ol>
    `
  } else {
    const keepTitle = ui.replaying ? t(lang, 'obReplayTitle') : t(lang, 'obKeepTitle')
    const keepBody = ui.replaying ? t(lang, 'obReplayBody') : t(lang, 'obKeepBody')
    body = `
      <p class="eyebrow">${esc(t(lang, 'stepOf', { n: 3, total }))}</p>
      <h1 tabindex="-1">${esc(t(lang, 'obBegin'))}</h1>
      <div class="choices">
        <button type="button" class="choice primary" data-action="onboard-keep">
          <strong>${esc(keepTitle)}</strong>
          <span>${esc(keepBody)}</span>
        </button>
        <button type="button" class="choice" data-action="onboard-discover">
          <strong>${esc(t(lang, 'obFindTitle'))}</strong>
          <span>${esc(t(lang, 'obFindBody'))}</span>
        </button>
      </div>
    `
  }
  const showNext = step < 2
  return `
    <section class="onboard">
      <p class="sr-only">${esc(t(lang, 'stepOf', { n: step + 1, total }))}</p>
      <div class="dots" aria-hidden="true">
        ${[0, 1, 2].map((item) => `<span class="${item === step ? 'on' : ''}"></span>`).join('')}
      </div>
      <div class="onboard-body">${body}</div>
      <div class="row-btns">
        ${
          step > 0
            ? `<button type="button" class="btn ghost" data-action="onboard-back">${esc(t(lang, 'back'))}</button>`
            : ''
        }
        ${
          showNext
            ? `<button type="button" class="btn primary" data-action="onboard-next">${esc(t(lang, 'next'))}</button>`
            : ''
        }
      </div>
    </section>
  `
}

function streakLabel(lang: Lang, count: number): string {
  if (count <= 0) return t(lang, 'streakZero')
  if (count === 1) return t(lang, 'streakOne')
  return t(lang, 'streakMany', { n: count })
}

function today(state: AppState): string {
  const lang = state.lang
  const today = todayKey()
  const hour = new Date().getHours()
  const greet = hour < 12 ? 'greetMorning' : hour < 18 ? 'greetAfternoon' : 'greetEvening'
  const streak = streakInfo(state.completions, today)
  const level = levelFromXp(totalXp(state.completions))
  const completion = state.completions.find((item) => item.date === today)
  const action = actionById(state.assignment?.actionId || '')
  const purpose = activePurpose(state)
  const actionBlock = completion
    ? `
      <article class="card done">
        <p class="pill ${action?.category === 'multiply' ? 'gold' : ''}">${esc(
          action ? categoryLabel(lang, action.category) : t(lang, 'doneToday'),
        )}</p>
        <p class="done-label">${esc(t(lang, 'doneToday'))}</p>
        ${
          ui.justCompleted
            ? `<p class="counted">${esc(
                ui.levelUp
                  ? t(lang, 'countedLevel', { name: levelName(lang, ui.levelUp) })
                  : t(lang, 'counted'),
              )}</p>`
            : ''
        }
        <h2>${esc(action ? action.title[lang] : t(lang, 'unknownAction'))}</h2>
        ${action ? `<p>${esc(action.detail[lang])}</p>` : ''}
        <label class="field">
          <span>${esc(t(lang, 'noteLabel'))}</span>
          <textarea data-field="note" maxlength="280" placeholder="${esc(t(lang, 'notePlaceholder'))}">${esc(
            completion.note,
          )}</textarea>
        </label>
        <p class="status" data-note-status></p>
        <button type="button" class="btn text" data-action="undo">${esc(t(lang, 'undo'))}</button>
      </article>
    `
    : `
      <article class="card action-card">
        <div class="card-top">
          <p class="pill ${action?.category === 'multiply' ? 'gold' : ''}">${esc(
            action ? categoryLabel(lang, action.category) : '',
          )} · ${esc(t(lang, 'minutes', { n: action?.minutes ?? 5 }))}</p>
          <button type="button" class="btn text inline" data-action="swap">${esc(t(lang, 'another'))}</button>
        </div>
        <h2>${esc(action ? action.title[lang] : t(lang, 'unknownAction'))}</h2>
        <p>${esc(action ? action.detail[lang] : '')}</p>
        ${
          action
            ? `<p class="why"><span>${esc(t(lang, 'whyHelps'))}</span> ${esc(action.why[lang])}</p>`
            : ''
        }
        <button type="button" class="btn primary" data-action="done">${esc(t(lang, 'markDone'))}</button>
      </article>
    `
  return `
    <p class="date">${esc(formatLongDate(lang, today))}</p>
    <h1 tabindex="-1">${esc(t(lang, greet))}</h1>
    <p class="lede">${esc(t(lang, 'todayLede'))}</p>
    <a class="quote-card link-card" href="#/purpose">
      <p class="eyebrow">${esc(t(lang, 'yourCompass'))}</p>
      <p class="quote clamp">${esc(purpose)}</p>
    </a>
    <div class="stat-chips">
      <a class="stat-chip" href="#/journal" data-bind="streak">${esc(streakLabel(lang, streak.current))}</a>
      <a class="stat-chip" href="#/journal" data-bind="level">${esc(
        t(lang, 'levelChip', { n: level.index + 1, name: levelName(lang, level.id) }),
      )}</a>
    </div>
    ${streak.current === 0 && streak.longest > 0 ? `<p class="gentle">${esc(t(lang, 'beginAgain'))}</p>` : ''}
    ${actionBlock}
  `
}

function discover(state: AppState): string {
  const lang = state.lang
  if (state.discover.phase === 'result') return discoverResult(state)
  const index = Math.max(0, Math.min(QUESTIONS.length - 1, state.discover.index))
  const question = QUESTIONS[index]
  if (!question) return ''
  const total = QUESTIONS.length
  const selected = state.discover.answers[question.id] || ''
  const choices =
    question.kind === 'choice'
      ? `<div class="chips" role="group" aria-label="${esc(question.prompt[lang])}">
          ${(question.options || [])
            .map(
              (option) => `
                <button type="button" class="chip" data-action="choose" data-q="${esc(question.id)}" data-value="${esc(
                  option.id,
                )}" aria-pressed="${selected === option.id}">${esc(option.label[lang])}</button>
              `,
            )
            .join('')}
        </div>`
      : `<label class="field">
          <span class="sr-only">${esc(question.prompt[lang])}</span>
          <textarea data-field="answer" maxlength="400" placeholder="${esc(t(lang, 'notePlaceholder'))}">${esc(
            selected,
          )}</textarea>
        </label>`
  return `
    <section>
      <p class="eyebrow">${esc(t(lang, 'discoverProgress', { n: index + 1, total }))}</p>
      <div class="track" aria-hidden="true"><span style="width:${Math.round(((index + 1) / total) * 100)}%"></span></div>
      <h1 tabindex="-1">${esc(question.prompt[lang])}</h1>
      <p class="sr-only">${esc(t(lang, 'questionOf', { n: index + 1, total }))}</p>
      <p class="hint">${esc(question.hint[lang])}</p>
      ${choices}
      ${ui.needChoice ? `<p class="hint-error" role="alert">${esc(t(lang, 'chooseOne'))}</p>` : ''}
      <div class="row-btns">
        ${
          index > 0
            ? `<button type="button" class="btn ghost" data-action="discover-back">${esc(t(lang, 'back'))}</button>`
            : ''
        }
        <button type="button" class="btn primary" data-action="discover-next">${esc(
          index === total - 1 ? t(lang, 'seeDraft') : t(lang, 'next'),
        )}</button>
      </div>
      ${
        question.kind === 'text'
          ? `<button type="button" class="btn text" data-action="discover-skip">${esc(t(lang, 'skipQuestion'))}</button>`
          : ''
      }
    </section>
  `
}

function discoverResult(state: AppState): string {
  const lang = state.lang
  const draft = state.discover.drafts[lang] || ''
  const notes = ['move', 'small', 'nofear', 'received']
    .map((id) => {
      const question = QUESTIONS.find((item) => item.id === id)
      const answer = (state.discover.answers[id] || '').trim()
      if (!question || !answer) return ''
      return `<li><span>${esc(question.prompt[lang])}</span><p>${esc(answer)}</p></li>`
    })
    .filter(Boolean)
    .join('')
  return `
    <section>
      <p class="eyebrow">${esc(t(lang, 'draftEyebrow'))}</p>
      <div class="track" aria-hidden="true"><span style="width:100%"></span></div>
      <h1 tabindex="-1">${esc(t(lang, 'draftTitle'))}</h1>
      <p class="lede">${esc(t(lang, 'draftLede'))}</p>
      <label class="field">
        <span class="sr-only">${esc(t(lang, 'draftTitle'))}</span>
        <textarea class="draft" data-field="draft" maxlength="600">${esc(draft)}</textarea>
      </label>
      ${
        state.discover.draftsEdited
          ? `<p class="hint">${esc(t(lang, 'draftEdited'))}</p>
             <button type="button" class="btn text" data-action="rebuild">${esc(t(lang, 'rebuild'))}</button>`
          : ''
      }
      <div class="stack">
        <button type="button" class="btn primary" data-action="save-purpose">${esc(t(lang, 'savePurpose'))}</button>
        <button type="button" class="btn ghost" data-action="keep-default">${esc(t(lang, 'keepDefault'))}</button>
        <button type="button" class="btn text" data-action="discover-back">${esc(t(lang, 'back'))}</button>
      </div>
      ${
        notes
          ? `<h2 class="section-label">${esc(t(lang, 'fromAnswers'))}</h2><ul class="notes">${notes}</ul>`
          : ''
      }
    </section>
  `
}

function journal(state: AppState): string {
  const lang = state.lang
  const today = todayKey()
  const streak = streakInfo(state.completions, today)
  const level = levelFromXp(totalXp(state.completions))
  const earned = new Set(earnedBadgeIds(state, today))
  const badges = [
    ...BADGE_ORDER.filter((id) => earned.has(id)),
    ...BADGE_ORDER.filter((id) => !earned.has(id)),
  ]
  const counts = categoryCounts(state.completions)
  const max = Math.max(1, ...CATEGORIES.map((category) => counts[category]))
  const width = level.next ? Math.max(6, Math.round((level.into / level.span) * 100)) : 100
  const sorted = [...state.completions].sort((a, b) => b.date.localeCompare(a.date))
  const groups: { label: string; items: typeof sorted }[] = []
  for (const completion of sorted) {
    const label = formatMonth(lang, completion.date)
    const last = groups[groups.length - 1]
    if (!last || last.label !== label) groups.push({ label, items: [completion] })
    else last.items.push(completion)
  }
  return `
    <p class="eyebrow">${esc(t(lang, 'journalTitle'))}</p>
    <h1 tabindex="-1">${esc(levelName(lang, level.id))}</h1>
    <section class="card level-card">
      <div class="card-top">
        <p class="level-kicker">${esc(t(lang, 'levelWord', { n: level.index + 1 }))}</p>
        <p class="minutes">${esc(t(lang, 'points', { n: level.xp }))}</p>
      </div>
      <div class="track" aria-hidden="true"><span style="width:${width}%"></span></div>
      <p class="hint">
        ${esc(
          level.next
            ? t(lang, 'pointsTo', { n: level.remaining, level: levelName(lang, level.next.id) })
            : t(lang, 'maxLevel'),
        )}
      </p>
    </section>
    <div class="stats">
      <div><strong>${streak.total}</strong><span>${esc(t(lang, 'statActions'))}</span></div>
      <div><strong>${streak.current}</strong><span>${esc(t(lang, 'statStreak'))}</span></div>
      <div><strong>${streak.longest}</strong><span>${esc(t(lang, 'statLongest'))}</span></div>
      <div><strong>${countSince(state.completions, addDays(today, -6))}</strong><span>${esc(t(lang, 'statWeek'))}</span></div>
    </div>
    <h2 class="section-label">${esc(t(lang, 'byCategory'))}</h2>
    <ul class="bars">
      ${CATEGORIES.map((category) => {
        const count = counts[category]
        return `<li>
          <span>${esc(categoryLabel(lang, category))}</span>
          <span class="track"><span style="width:${Math.round((count / max) * 100)}%"></span></span>
          <span class="count">${count}</span>
        </li>`
      }).join('')}
    </ul>
    <h2 class="section-label">${esc(t(lang, 'badges'))}</h2>
    <ul class="badges">
      ${badges
        .map((id) => {
          const has = earned.has(id)
          return `<li class="${has ? 'earned' : 'locked'}">
            <span class="medal" aria-hidden="true">${has ? '●' : '○'}</span>
            <span>
              <strong>${esc(badgeName(lang, id))}</strong>
              <em>${esc(badgeHint(lang, id))}</em>
            </span>
            <span class="sr-only">${esc(has ? t(lang, 'earned') : t(lang, 'notYet'))}</span>
          </li>`
        })
        .join('')}
    </ul>
    <h2 class="section-label">${esc(t(lang, 'history'))}</h2>
    ${
      groups.length === 0
        ? `<p class="empty">${esc(t(lang, 'emptyHistory'))}</p>`
        : groups
            .map(
              (group) => `
                <section class="month">
                  <h3>${esc(group.label)}</h3>
                  <ul class="history">
                    ${group.items
                      .map((completion) => {
                        const action = actionById(completion.actionId)
                        return `<li>
                          <p class="when">${esc(formatEntryDate(lang, completion.date))}</p>
                          <p class="what">${esc(action ? action.title[lang] : t(lang, 'unknownAction'))}</p>
                          ${
                            action
                              ? `<p class="where-label">${esc(categoryLabel(lang, action.category))}</p>`
                              : ''
                          }
                          ${completion.note.trim() ? `<p class="note">${esc(completion.note.trim())}</p>` : ''}
                        </li>`
                      })
                      .join('')}
                  </ul>
                </section>
              `,
            )
            .join('')
    }
  `
}

function purpose(state: AppState): string {
  const lang = state.lang
  const personal = state.purpose.mode === 'personal' && state.purpose.texts
  const text = ui.editing ? ui.editTexts[lang] : activePurpose(state)
  return `
    <p class="eyebrow">${esc(t(lang, 'purposeTitle'))}</p>
    <h1 tabindex="-1">${esc(personal ? t(lang, 'yourWords') : t(lang, 'defaultCompass'))}</h1>
    <p class="hint">${esc(t(lang, 'onThisPhone'))}</p>
    ${
      ui.editing
        ? `<label class="field">
            <span class="sr-only">${esc(t(lang, 'edit'))}</span>
            <textarea class="draft" data-field="purpose-edit" maxlength="600">${esc(text)}</textarea>
          </label>
          <div class="row-btns">
            <button type="button" class="btn ghost" data-action="cancel-edit">${esc(t(lang, 'cancel'))}</button>
            <button type="button" class="btn primary" data-action="save-edit">${esc(t(lang, 'save'))}</button>
          </div>`
        : `<blockquote class="quote-card"><p class="quote">${esc(text)}</p></blockquote>
          <div class="stack">
            <button type="button" class="btn primary" data-action="share">${esc(t(lang, 'share'))}</button>
            <button type="button" class="btn ghost" data-action="edit">${esc(t(lang, 'edit'))}</button>
            ${
              personal
                ? `<button type="button" class="btn ghost" data-action="use-default">${esc(t(lang, 'useDefault'))}</button>`
                : state.purpose.texts
                  ? `<button type="button" class="btn ghost" data-action="use-personal">${esc(t(lang, 'useMine'))}</button>`
                  : ''
            }
            <button type="button" class="btn text" data-action="rediscover">${esc(t(lang, 'reflectAgain'))}</button>
            <button type="button" class="btn text" data-action="replay">${esc(t(lang, 'reread'))}</button>
          </div>`
    }
    ${
      ui.resetArmed
        ? `<section class="confirm">
            <p>${esc(t(lang, 'eraseBody'))}</p>
            <div class="row-btns">
              <button type="button" class="btn ghost" data-action="reset-cancel">${esc(t(lang, 'cancel'))}</button>
              <button type="button" class="btn danger" data-action="reset-confirm">${esc(t(lang, 'eraseConfirm'))}</button>
            </div>
          </section>`
        : `<button type="button" class="btn text danger-text" data-action="reset-arm">${esc(t(lang, 'erase'))}</button>`
    }
    <p class="install">${esc(t(lang, 'installHint'))}</p>
  `
}

export function renderApp(state: AppState): string {
  const route = currentRoute(state)
  const lang = state.lang
  let body = ''
  if (route === 'onboarding') body = onboarding(state)
  else if (route === 'today') body = today(state)
  else if (route === 'discover') body = discover(state)
  else if (route === 'journal') body = journal(state)
  else body = purpose(state)
  return `
    <a class="skip" href="#main">${esc(t(lang, 'skip'))}</a>
    <div class="shell">
      ${header(state)}
      <main id="main">
        ${persistWarning() ? `<p class="banner" role="status">${esc(t(lang, 'persistWarning'))}</p>` : ''}
        <div class="view">${body}</div>
      </main>
      ${route === 'onboarding' ? '' : nav(state, route)}
    </div>
  `
}
