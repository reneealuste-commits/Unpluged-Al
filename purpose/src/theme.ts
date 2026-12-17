export type ThemeName = 'light' | 'dark'

const KEY = 'purpose.theme'
const COLORS: Record<ThemeName, string> = { light: '#f3eee6', dark: '#1c1916' }

export function storedTheme(): ThemeName | null {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

export function currentTheme(): ThemeName {
  const stored = storedTheme()
  if (stored) return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme: ThemeName): void {
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COLORS[theme])
}

export function toggleTheme(): ThemeName {
  const next: ThemeName = currentTheme() === 'dark' ? 'light' : 'dark'
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* The choice still applies until the page closes. */
  }
  applyTheme(next)
  return next
}

export function watchSystemTheme(onChange: () => void): void {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (storedTheme()) return
    applyTheme(currentTheme())
    onChange()
  })
}
