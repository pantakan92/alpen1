import { useSyncExternalStore } from 'react'

export type Overlay = null | { kind: 'sos' } | { kind: 'ask'; q?: string } | { kind: 'offplan' } | { kind: 'family' } | { kind: 'show'; text: string; title?: string } | { kind: 'webcams'; ids: string[] } | { kind: 'sim' }

let overlay: Overlay = null
const subs = new Set<() => void>()
export function open(o: Overlay) {
  overlay = o
  subs.forEach((f) => f())
}
export const close = () => open(null)
export function useOverlay(): Overlay {
  return useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    () => overlay,
  )
}

let toastMsg: { text: string; id: number } | null = null
const tsubs = new Set<() => void>()
export function toast(text: string) {
  toastMsg = { text, id: Date.now() }
  tsubs.forEach((f) => f())
  const id = toastMsg.id
  setTimeout(() => {
    if (toastMsg?.id === id) {
      toastMsg = null
      tsubs.forEach((f) => f())
    }
  }, 2600)
}
export function useToast() {
  return useSyncExternalStore(
    (f) => {
      tsubs.add(f)
      return () => tsubs.delete(f)
    },
    () => toastMsg,
  )
}

export async function copy(text: string, label = 'คัดลอกแล้ว') {
  try {
    await navigator.clipboard.writeText(text)
    toast(label)
  } catch {
    toast('คัดลอกไม่ได้ในเบราว์เซอร์นี้')
  }
}

/* ---------- in-app confirm (native confirm() is blocked in sandboxed frames) ---------- */
type Ask = { text: string; ok: string; resolve: (v: boolean) => void } | null
let askState: Ask = null
const asubs = new Set<() => void>()
export function confirmAsk(text: string, ok = 'ยืนยัน'): Promise<boolean> {
  return new Promise((resolve) => {
    askState?.resolve(false)
    askState = { text, ok, resolve }
    asubs.forEach((f) => f())
  })
}
export function answerAsk(v: boolean) {
  askState?.resolve(v)
  askState = null
  asubs.forEach((f) => f())
}
export function useAsk() {
  return useSyncExternalStore(
    (f) => {
      asubs.add(f)
      return () => asubs.delete(f)
    },
    () => askState,
  )
}
