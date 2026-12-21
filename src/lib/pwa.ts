/** Registers the service worker when the page is served normally (not inside a sandboxed frame). */
export function registerSW() {
  if (!('serviceWorker' in navigator)) return
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') return
  if (inFrame) return
  import('virtual:pwa-register')
    .then(({ registerSW }) => registerSW({
      immediate: true,
      onRegisteredSW(_, registration) {
        if (!registration) return
        const check = () => {
          if (!document.hidden && navigator.onLine) void registration.update().catch(() => {})
        }
        window.addEventListener('online', check)
        document.addEventListener('visibilitychange', check)
      },
    }))
    .catch(() => {
      /* sandboxed / unsupported: app still works online */
    })
}

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true

/** Some hosts (sandboxed iframes) block geolocation, SW, remote tiles. */
export const inFrame = (() => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
})()
