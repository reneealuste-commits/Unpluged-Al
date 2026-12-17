let timer = 0

export function hideToast(): void {
  document.querySelector('.toast')?.classList.remove('show')
}

export function showToast(message: string): void {
  const el = document.querySelector('.toast')
  if (!(el instanceof HTMLElement)) return
  el.textContent = message
  el.classList.add('show')
  window.clearTimeout(timer)
  timer = window.setTimeout(() => el.classList.remove('show'), 2600)
}
