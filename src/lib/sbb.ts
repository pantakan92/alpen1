/**
 * Live Swiss timetable via the public transport.opendata.ch API (no key).
 * Everything here is best-effort: any network error, timeout or unexpected
 * payload resolves to an error state and the UI falls back to the planned
 * timetable from the guide. Planned times are never overwritten.
 */
import { fmtClock, zParts } from './time'

const API = 'https://transport.opendata.ch/v1/connections'
const TTL = 60_000
const TIMEOUT = 9_000

export interface LiveConn {
  /** planned departure, epoch ms */
  dep: number
  /** planned departure HH:MM, Zurich */
  depHM: string
  /** delay in minutes when the operator reports one (null = no report) */
  delay: number | null
  /** expected departure HH:MM (planned + delay, or prognosis) */
  expHM: string
  platform: string | null
  /** platform differs from the planned one */
  platformChanged: boolean
  arr: number | null
  arrHM: string | null
  /** e.g. "IC 8", "R", "B 230" */
  line: string
  changes: number | null
}

export type LiveResult =
  | { ok: true; list: LiveConn[]; at: number }
  | { ok: false; reason: 'offline' | 'timeout' | 'http' | 'format' | 'network'; at: number }

/** "2026-12-27T08:36:00+0100" → epoch ms (Safari can't parse "+0100"). */
export function parseTime(s: unknown, ts?: unknown): number | null {
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) return ts * 1000
  if (typeof s !== 'string' || !s) return null
  const iso = s.replace(/([+-]\d{2})(\d{2})$/, '$1:$2')
  const t = Date.parse(iso)
  return Number.isFinite(t) ? t : null
}

const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
type Obj = Record<string, unknown>
const obj = (v: unknown): Obj | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : null)

/** Defensive parse of one element of `connections`. Returns null if it is unusable. */
export function parseConn(raw: unknown): LiveConn | null {
  const c = obj(raw)
  const from = obj(c?.from)
  if (!c || !from) return null
  const dep = parseTime(from.departure, from.departureTimestamp)
  if (dep == null) return null
  const prog = obj(from.prognosis)
  const progDep = parseTime(prog?.departure)
  let delay = num(from.delay)
  if (delay == null && progDep != null) delay = Math.round((progDep - dep) / 60000)
  const exp = progDep ?? (delay != null ? dep + delay * 60000 : dep)
  const plannedPlatform = str(from.platform)
  const progPlatform = str(prog?.platform)
  const platform = progPlatform ?? plannedPlatform
  const to = obj(c.to)
  const arrival = obj(to?.prognosis)
  const arr = parseTime(arrival?.arrival) ?? parseTime(to?.arrival, to?.arrivalTimestamp)
  // first vehicle section gives the line name
  let line = ''
  const sections = Array.isArray(c.sections) ? c.sections : []
  for (const s of sections) {
    const j = obj(obj(s)?.journey)
    if (j) {
      const cat = str(j.category) ?? ''
      const no = str(j.number) ?? ''
      line = `${cat} ${/^\d+$/.test(no) && no.length > 3 ? '' : no}`.trim() || str(j.name) || ''
      break
    }
  }
  if (!line && Array.isArray(c.products)) line = c.products.filter((p) => typeof p === 'string').slice(0, 2).join(' · ')
  return {
    dep,
    depHM: fmtClock(dep),
    delay,
    expHM: fmtClock(exp),
    platform,
    platformChanged: !!(progPlatform && plannedPlatform && progPlatform !== plannedPlatform),
    arr,
    arrHM: arr != null ? fmtClock(arr) : null,
    line,
    changes: num(c.transfers),
  }
}

const cache = new Map<string, LiveResult>()
const inflight = new Map<string, Promise<LiveResult>>()

/** Connections from → to around a Zurich wall time (date YYYY-MM-DD, time HH:MM). */
export function fetchConnections(from: string, to: string, date: string, time: string, force = false): Promise<LiveResult> {
  const key = `${from}|${to}|${date}|${time}`
  const hit = cache.get(key)
  if (!force && hit && Date.now() - hit.at < TTL) return Promise.resolve(hit)
  const running = inflight.get(key)
  if (running) return running
  const p = (async (): Promise<LiveResult> => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, reason: 'offline', at: Date.now() }
    const q = new URLSearchParams({ from, to, date, time, limit: '4' })
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT)
    try {
      const res = await fetch(`${API}?${q}`, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
      if (!res.ok) return { ok: false, reason: 'http', at: Date.now() }
      const data = obj(await res.json())
      const raw = data && Array.isArray(data.connections) ? data.connections : null
      if (!raw) return { ok: false, reason: 'format', at: Date.now() }
      const list = raw.map(parseConn).filter((x): x is LiveConn => !!x).sort((a, b) => a.dep - b.dep)
      return { ok: true, list, at: Date.now() }
    } catch (e) {
      return { ok: false, reason: (e as Error)?.name === 'AbortError' ? 'timeout' : 'network', at: Date.now() }
    } finally {
      clearTimeout(timer)
    }
  })().then((r) => {
    inflight.delete(key)
    // keep failures only briefly so a retry is possible soon
    cache.set(key, r.ok ? r : { ...r, at: Date.now() - TTL + 10_000 })
    return r
  })
  inflight.set(key, p)
  return p
}

/** The connection that is the planned train (same planned minute, ±2 min tolerance). */
export function findPlanned(list: LiveConn[], plannedMs: number): LiveConn | undefined {
  let best: LiveConn | undefined
  for (const c of list) {
    const d = Math.abs(c.dep - plannedMs)
    if (d <= 2 * 60000 && (!best || d < Math.abs(best.dep - plannedMs))) best = c
  }
  return best
}

export function zDateTime(ms: number) {
  const p = zParts(ms)
  return { date: p.date, time: fmtClock(ms) }
}

export const REASON_TH: Record<Exclude<LiveResult, { ok: true }>['reason'], string> = {
  offline: 'ออฟไลน์อยู่ · ใช้เวลาตามแผน',
  timeout: 'SBB ตอบช้า · ลองใหม่อีกครั้ง',
  http: 'ระบบตารางรถไม่ตอบ · ใช้เวลาตามแผน',
  format: 'อ่านข้อมูลตารางรถไม่ได้ · ใช้เวลาตามแผน',
  network: 'เชื่อมต่อตารางรถสดไม่ได้ · ใช้เวลาตามแผน',
}

/** The most recent successful live lookup for a route, if any (for the assistant's context). */
export function latestFor(from: string, to: string): Extract<LiveResult, { ok: true }> | null {
  let best: Extract<LiveResult, { ok: true }> | null = null
  for (const [k, r] of cache) {
    if (!r.ok || !k.startsWith(`${from}|${to}|`)) continue
    if (!best || r.at > best.at) best = r
  }
  return best && Date.now() - best.at < 30 * 60000 ? best : null
}
