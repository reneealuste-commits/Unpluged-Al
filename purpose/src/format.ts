import type { Lang } from './types'

export function localeOf(lang: Lang): string {
  return lang === 'et' ? 'et-EE' : 'en-GB'
}

export function cap(lang: Lang, value: string): string {
  if (!value) return value
  const locale = localeOf(lang)
  return value.charAt(0).toLocaleUpperCase(locale) + value.slice(1)
}

export function dateFromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y || 2000, (m || 1) - 1, d || 1)
}

function format(lang: Lang, key: string, options: Intl.DateTimeFormatOptions): string {
  return cap(lang, new Intl.DateTimeFormat(localeOf(lang), options).format(dateFromKey(key)))
}

export function formatLongDate(lang: Lang, key: string): string {
  return format(lang, key, { weekday: 'long', day: 'numeric', month: 'long' })
}

export function formatEntryDate(lang: Lang, key: string): string {
  return format(lang, key, { weekday: 'short', day: 'numeric', month: 'short' })
}

export function formatMonth(lang: Lang, key: string): string {
  return format(lang, key, { month: 'long', year: 'numeric' })
}
