import { walkById, type EventKind, type Importance } from '../data'
import type { TimedEvent } from './engine'
import type { Adjust } from './store'
import { fmtClock } from './time'

/**
 * Re-planning when the group runs late or takes another train.
 *
 * Everything is recomputed in one pass from the ORIGINAL timetable plus the list of
 * corrections, so applying, replacing or removing a correction is always consistent.
 *
 * Rules (kept deliberately simple and conservative for a group with an older walker):
 * - free activities (visits, walks, waiting) start when the group is ready and may be
 *   shortened by part of their length to win time back; a walk tour then suggests stops to skip
 * - timetabled departures do not move: either the group is ready in time, or it takes the next
 *   service, estimated from a typical interval and flagged "check the real time"
 * - a booked taxi simply waits; the flight never moves (flagged critical if it would be missed)
 */

const MIN = 60000

/** How much of an activity's planned length may be given up to win time back. */
const SQUEEZE: Partial<Record<EventKind, number>> = {
  visit: 0.5,
  walk: 0.4,
  prep: 0.5,
  bags: 0.35,
  meet: 0.66,
  deadline: 0.5,
  lift: 0.2,
}

/** Typical interval between services when the planned one is missed (minutes). */
const HEADWAY: Partial<Record<EventKind, number>> = { train: 30, lift: 20, bus: 60 }

/** The platform buffer we like to keep before a departure. */
const PLATFORM = 5 * MIN

export interface Shifted {
  /** planned times before any correction */
  orig: { s: number; e: number; start: string; end?: string }
  /** how the group stands for a timetabled departure */
  catch?: 'ok' | 'tight' | 'missed'
  /** the time is an estimate (next service) — check the live timetable */
  est?: boolean
  /** minutes taken off this activity */
  squeezed?: number
  /** walk-tour stops suggested to skip */
  cut?: string[]
  /** the flight (or an absolute deadline) is at risk */
  critical?: boolean
}

export interface ReplanSummary {
  /** minutes behind the original plan at the end of the day's fixed points */
  delay: number
  /** departures affected, in order */
  departures: TimedEvent[]
  cuts: { ev: TimedEvent; names: string[] }[]
  critical: boolean
  since: number
  /** the first departure made on time again after the delay */
  backOnPlan?: TimedEvent
}

const isFixedDeparture = (e: TimedEvent) => !!e.depart && e.kind !== 'taxi'

function cutSuggestions(walkId: string | undefined, minutes: number, imp: Importance[] = ['optional', 'should']): string[] {
  if (!walkId || minutes <= 0) return []
  const walk = walkById(walkId)?.walk
  if (!walk) return []
  const names: string[] = []
  let won = 0
  for (const level of imp) {
    // last stops first: they come later in the tour, so skipping them is the least disruptive
    const cands = walk.stops.filter((s) => s.imp === level).reverse()
    for (const s of cands) {
      if (won >= minutes) break
      if (s.lens || /พัก|อุ่น|ห้องน้ำ|นัด|Riedweg/.test(s.name) || names.includes(s.name)) continue
      names.push(s.name)
      won += s.stay + Math.round(s.walk / 2)
    }
    if (won >= minutes) break
  }
  return names
}

/** Apply the day's corrections to its timed events. Returns new objects; the input is not changed. */
export function applyAdjust(list: TimedEvent[], adj: Adjust[] | undefined): TimedEvent[] {
  if (!adj?.length) return list
  const byId = new Map(adj.map((a) => [a.from, a]))
  const first = list.findIndex((e) => byId.has(e.id))
  if (first < 0) return list
  const out: TimedEvent[] = list.slice(0, first)
  let ready = -Infinity // when the group is free to start the next thing
  let behind = true // still off the original plan (stops tagging once a departure is made on time)

  for (let i = first; i < list.length; i++) {
    const ev = list[i]
    const a = byId.get(ev.id)
    const dur = ev.e - ev.s
    let s = ev.s
    let e = ev.e
    const x: Shifted = { orig: { s: ev.s, e: ev.e, start: ev.start, end: ev.end } }

    if (a?.mode === 'dep' && a.depAt >= ready) {
      // the group takes a known service
      s = a.depAt
      e = a.arrAt && a.arrAt > s ? a.arrAt : s + dur
      x.catch = 'ok'
    } else {
      let r = ready
      if (a?.mode === 'late' && ev.depart) r = Math.max(r, ev.s + a.delay * MIN)
      if (isFixedDeparture(ev)) {
        if (r <= ev.s) {
          if (behind && Number.isFinite(r)) x.catch = r > ev.s - PLATFORM ? 'tight' : 'ok'
          if (x.catch === 'ok' || !behind) behind = false
        } else {
          const h = (/Gornergrat|Riffelberg/i.test(ev.title) ? 24 : HEADWAY[ev.kind] ?? 30) * MIN
          const shift = Math.ceil((r + PLATFORM - ev.s) / h) * h
          s = ev.s + shift
          e = ev.e + shift
          x.catch = 'missed'
          x.est = true
        }
      } else if (ev.kind === 'flight') {
        if (r > ev.s - 2 * 60 * MIN) x.critical = true
      } else if (ev.depart) {
        // booked taxi: just starts when the group is ready
        if (r > ev.s) {
          s = r
          e = ev.e + (r - ev.s)
        }
      } else {
        if (r > ev.s) {
          s = r
          const keep = dur * (1 - (SQUEEZE[ev.kind] ?? 0))
          e = Math.max(ev.e, s + keep)
          const lost = Math.round((dur - (e - s)) / MIN)
          if (lost > 0) x.squeezed = lost
          if (ev.kind === 'deadline' && e > ev.e) x.critical = true
        }
        // the activity in progress runs over: it ends later
        if (a && a.mode !== 'dep') e += a.delay * MIN
      }
    }

    // a departure that is running late (the group is aboard): arrives later
    if (a?.mode === 'extend' && ev.depart) e += a.delay * MIN

    const moved = s !== ev.s || e !== ev.e
    if (moved) behind = true
    const next: TimedEvent = { ...ev, s, e }
    if (moved || x.catch || x.critical) {
      next.shift = x
      if (moved) {
        next.start = fmtClock(s)
        if (ev.end) next.end = fmtClock(e)
        if (ev.leaveBy) next.leaveBy = fmtClock(e - (ev.e - leaveByEpoch(ev)))
      }
      if (x.squeezed) {
        const names = cutSuggestions(ev.walkId, x.squeezed)
        if (names.length) x.cut = names
      }
    }
    out.push(next)
    // what the group is busy with until: activities with a real end, departures until arrival
    if (ev.kind === 'stay' || ev.kind === 'flight') ready = Math.max(ready, s)
    else if (ev.end || ev.depart) ready = Math.max(ready, e)
    else ready = Math.max(ready, s)
  }
  return out
}

function leaveByEpoch(ev: TimedEvent) {
  // leaveBy is the same day as the end in all of our data; keep the same distance to the end
  if (!ev.leaveBy) return ev.e
  const [h, m] = ev.leaveBy.split(':').map(Number)
  const [eh, em] = fmtClock(ev.e).split(':').map(Number)
  return ev.e - ((eh * 60 + em) - (h * 60 + m)) * MIN
}

export function summarize(events: TimedEvent[], adj: Adjust[] | undefined): ReplanSummary | null {
  if (!adj?.length) return null
  const touched = events.filter((e) => e.shift)
  if (!touched.length) return null
  const departures = touched.filter((e) => e.depart && e.shift?.catch)
  const lastFixed = [...touched].reverse().find((e) => isFixedDeparture(e) || e.kind === 'flight')
  const delay = lastFixed ? Math.max(0, Math.round((lastFixed.s - lastFixed.shift!.orig.s) / MIN)) : 0
  return {
    delay,
    departures,
    cuts: touched.filter((e) => e.shift?.cut?.length).map((ev) => ({ ev, names: ev.shift!.cut! })),
    critical: touched.some((e) => e.shift?.critical),
    since: Math.min(...adj.map((a) => a.at)),
    backOnPlan: departures.find((e, i) => i > 0 && e.shift?.catch !== 'missed' && e.s === e.shift?.orig.s && departures.slice(0, i).some((d) => d.s !== d.shift?.orig.s)),
  }
}

/** How late the group is for an event right now, rounded up to 5 minutes, measured against the original plan. */
export function lateNow(orig: TimedEvent, now: number, extraMin = 5) {
  const base = orig.leaveBy ? leaveByEpoch(orig) : orig.depart ? orig.s - PLATFORM : orig.e
  const min = (now + extraMin * MIN - base) / MIN
  return Math.max(5, Math.ceil(min / 5) * 5)
}

export const HEADWAY_NOTE = 'ประมาณจากความถี่รถปกติ · เช็กเวลาจริง'

/** Typical interval between services of this kind, in minutes. */
export const headwayMin = (k: EventKind) => HEADWAY[k] ?? 30
