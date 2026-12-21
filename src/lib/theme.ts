import { useEffect, useSyncExternalStore } from 'react'
import { useStore } from './store'

const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null

function subscribe(f: () => void) {
  mq?.addEventListener('change', f)
  return () => mq?.removeEventListener('change', f)
}

/** true when the UI should render dark. */
export function useTheme(): boolean {
  const theme = useStore((s) => s.settings.theme)
  const sys = useSyncExternalStore(subscribe, () => !!mq?.matches)
  return theme === 'dark' || (theme === 'auto' && sys)
}

/** Applies theme + text-size classes on <html>. Call once in App. */
export function useApplyTheme() {
  const dark = useTheme()
  const large = useStore((s) => s.settings.large)
  useEffect(() => {
    const r = document.documentElement
    r.classList.toggle('dark', dark)
    r.classList.toggle('large', large)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0D1613' : '#163F36')
  }, [dark, large])
  return dark
}
