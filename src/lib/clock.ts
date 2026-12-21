import { useSyncExternalStore } from 'react'
import { getState, setState, subscribe as subStore } from './store'

/** Current instant, honouring the trip simulator. */
export function nowMs(): number {
  const { sim } = getState()
  return sim.on ? sim.base + (Date.now() - sim.real) : Date.now()
}

let tick = Date.now()
const subs = new Set<() => void>()
let timer: number | undefined

function ensureTimer() {
  if (timer !== undefined) return
  timer = window.setInterval(() => {
    tick = Date.now()
    subs.forEach((f) => f())
  }, 1000)
}

function subscribe(f: () => void) {
  subs.add(f)
  ensureTimer()
  const un = subStore(f)
  return () => {
    subs.delete(f)
    un()
    if (!subs.size && timer !== undefined) {
      window.clearInterval(timer)
      timer = undefined
    }
  }
}

/** Re-renders every `granularity` seconds (default 15 s). */
export function useNow(granularity = 15): number {
  const bucket = useSyncExternalStore(subscribe, () => {
    void tick
    return Math.floor(nowMs() / (granularity * 1000))
  })
  void bucket
  return nowMs()
}

export function startSim(at: number) {
  setState((s) => ({ ...s, sim: { on: true, base: at, real: Date.now() } }))
}
export function stopSim() {
  setState((s) => ({ ...s, sim: { on: false, base: 0, real: 0 } }))
}
export function shiftSim(min: number) {
  const cur = nowMs()
  startSim(cur + min * 60000)
}
