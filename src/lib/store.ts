import { useSyncExternalStore } from 'react'

export type Energy = 'relax' | 'standard' | 'explorer'
export type Theme = 'auto' | 'light' | 'dark'

export interface Expense {
  id: string
  ts: number
  day: number
  amount: number
  cur: 'CHF' | 'EUR' | 'THB'
  cat: string
  note: string
  who: string
}
export interface JournalEntry {
  id: string
  ts: number
  day: number
  text: string
  mood: number
  photo?: string // idb key
}
export interface LuggageItem {
  id: string
  ts: number
  place: string
  locker: string
  code: string
  until: string
  note: string
  photo?: string
  collected: boolean
}
export interface ChatMsg {
  role: 'user' | 'assistant'
  text: string
  ts: number
  src?: 'offline' | 'claude' | 'openrouter'
  /** the answer used live web search */
  web?: boolean
}

export type AiProvider = 'quick' | 'smart'

/** A correction to today's plan, applied on top of the original timetable (see lib/replan). */
export type Adjust =
  | { from: string; at: number; mode: 'dep'; depAt: number }
  | { from: string; at: number; mode: 'late' | 'extend'; delay: number }

export interface State {
  v: 1
  settings: {
    energy: Energy
    theme: Theme
    large: boolean
    saver: boolean
    notify: boolean
    sonPhone: string
    leader: string
    onboarded: boolean
    /** use the phone's location for walk times and stop check-in */
    gps: boolean
    /** read the stop story aloud on automatic arrival */
    voice: boolean
    aiProvider: AiProvider
    webSearch: boolean
    /** send the current position to the AI provider with each question */
    aiLocation: boolean
    aiLocationConsent?: boolean
  }
  bookingRefs: Record<string, string>
  sim: { on: boolean; base: number; real: number }
  done: Record<string, number>
  board: Record<string, 'boarded' | 'missed'>
  planB: Record<string, string>
  stops: Record<string, boolean>
  checks: Record<string, boolean>
  expenses: Expense[]
  journal: JournalEntry[]
  luggage: LuggageItem[]
  chat: ChatMsg[]
  dismissed: Record<string, boolean>
  /** per trip day: corrections when the group runs late or takes another train */
  adjust: Record<string, Adjust[]>
}

const KEY = 'alpen:v1'

const initial: State = {
  v: 1,
  settings: {
    energy: 'standard',
    theme: 'auto',
    large: false,
    saver: false,
    notify: false,
    sonPhone: '',
    leader: '',
    onboarded: false,
    gps: false,
    voice: false,
    aiProvider: 'quick',
    webSearch: false,
    aiLocation: false,
  },
  bookingRefs: {},
  sim: { on: false, base: 0, real: 0 },
  done: {},
  board: {},
  planB: {},
  stops: {},
  checks: {},
  expenses: [],
  journal: [],
  luggage: [],
  chat: [],
  dismissed: {},
  adjust: {},
}

function sanitize(parsed: Partial<State>) {
  const settings = parsed.settings as (State['settings'] & {apiKey?: string;orKey?:string;orModel?:string}) | undefined
  if (!settings) return
  delete settings.apiKey
  delete settings.orKey
  delete settings.orModel
  if (settings.aiProvider !== 'smart') settings.aiProvider = 'quick'
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initial
    const parsed = JSON.parse(raw) as Partial<State>
    sanitize(parsed)
    try { localStorage.setItem(KEY, JSON.stringify(parsed)) } catch { /* private mode */ }
    return { ...initial, ...parsed, settings: { ...initial.settings, ...(parsed.settings ?? {}), aiLocation: parsed.settings?.aiLocationConsent === true && parsed.settings.aiLocation === true }, sim: { ...initial.sim } }
  } catch {
    return initial
  }
}

let state: State = load()
let realState: State | null = null
const listeners = new Set<() => void>()
let saveTimer: number | undefined

function persist() {
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(realState ?? state))
    } catch {
      /* storage full: keep in memory */
    }
  }, 120)
}

export function getState() {
  return state
}

export function setState(fn: (s: State) => State) {
  const next = fn(state)
  if (!state.sim.on && next.sim.on) {
    realState = state
    // All mutations during simulation affect an isolated in-memory copy.
    state = { ...structuredClone(next), settings: { ...next.settings, gps: false, notify: false, aiLocation: false } }
  } else if (state.sim.on && !next.sim.on && realState) {
    state = realState
    realState = null
  } else {
    state = next
  }
  persist()
  listeners.forEach((l) => l())
}

export function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

window.addEventListener('storage', (e) => {
  if (e.key === KEY) {
    if (realState) realState = load()
    else state = load()
    listeners.forEach((l) => l())
  }
})

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state))
}

// ---------- helpers ----------
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

export function setSetting<K extends keyof State['settings']>(k: K, v: State['settings'][K]) {
  setState((s) => ({ ...s, settings: { ...s.settings, [k]: v, ...(k === 'aiLocation' ? { aiLocationConsent: v === true } : {}) } }))
}

export function toggleCheck(key: string, v?: boolean) {
  setState((s) => ({ ...s, checks: { ...s.checks, [key]: v ?? !s.checks[key] } }))
}

export function toggleStop(key: string) {
  setState((s) => ({ ...s, stops: { ...s.stops, [key]: !s.stops[key] } }))
}

export function markDone(id: string, done = true) {
  setState((s) => {
    const d = { ...s.done }
    if (done) d[id] = Date.now()
    else delete d[id]
    return { ...s, done: d }
  })
}

export function markBoard(id: string, v: 'boarded' | 'missed' | null) {
  setState((s) => {
    const b = { ...s.board }
    if (v) b[id] = v
    else delete b[id]
    return { ...s, board: b }
  })
}

export function setPlanB(day: number, id: string | null) {
  setState((s) => {
    const p = { ...s.planB }
    if (id) p[day] = id
    else delete p[day]
    return { ...s, planB: p }
  })
}

export function dismiss(key: string) {
  setState((s) => ({ ...s, dismissed: { ...s.dismissed, [key]: true } }))
}

export function resetTripProgress() {
  setState((s) => ({ ...s, done: {}, board: {}, stops: {}, dismissed: {}, adjust: {} }))
}

/** Add a correction for a day. A newer one on the same event replaces the older. */
export function addAdjust(day: number, a: Adjust) {
  setState((s) => {
    const list = (s.adjust[day] ?? []).filter((x) => x.from !== a.from)
    return { ...s, adjust: { ...s.adjust, [day]: [...list, a] } }
  })
}

export function clearAdjust(day: number) {
  setState((s) => {
    const a = { ...s.adjust }
    delete a[day]
    return { ...s, adjust: a }
  })
}

export function exportData(): string {
  const saved = realState ?? state
  return JSON.stringify({ ...saved, bookingRefs: {}, settings: { ...saved.settings } }, null, 2)
}

export function importData(json: string) {
  const parsed = JSON.parse(json) as State
  if (parsed?.v !== 1) throw new Error('ไฟล์ไม่ใช่ข้อมูล ALPEN')
  sanitize(parsed)
  setState((s) => ({ ...initial, ...parsed, sim: s.sim, bookingRefs: s.bookingRefs, settings: { ...initial.settings, ...parsed.settings, aiLocation: false, aiLocationConsent: false, aiProvider: s.settings.aiProvider } }))
}

