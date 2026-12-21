import { useSyncExternalStore } from 'react'

/** Hash routes use '--' between segments (e.g. #day--2, #kit--expenses): plain ASCII names that
 *  survive hosts which only pass simple #names. Legacy '#/day/2' links are still understood. */
function current() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''))
  return h || 'today'
}
function subscribe(f: () => void) {
  window.addEventListener('hashchange', f)
  return () => window.removeEventListener('hashchange', f)
}
export function useRoute(): string[] {
  const r = useSyncExternalStore(subscribe, current)
  return r.split(/--|\//).filter(Boolean)
}
export const toHash = (path: string) => '#' + path.split('/').filter(Boolean).join('--')
export function go(path: string, replace = false) {
  const h = toHash(path)
  if (replace) {
    history.replaceState(null, '', h)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else location.hash = h
  window.scrollTo({ top: 0 })
}
export function back(fallback = 'today') {
  if (sessionStorage.getItem('alpen:nav')) history.back()
  else go(fallback, true)
}
if (typeof window !== 'undefined') {
  sessionStorage.removeItem('alpen:nav')
  window.addEventListener('hashchange', () => sessionStorage.setItem('alpen:nav', '1'))
}
