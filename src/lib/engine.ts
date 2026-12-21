import { DAYS, dayByDate, type Day, type TripEvent } from '../data'
import { PLAN_B } from '../data/planb'
import type { State } from './store'
import { addDays, daysBetween, toMin, zEpoch, zParts } from './time'
import { applyAdjust, type Shifted } from './replan'

export type Phase = 'pre' | 'trip' | 'post'

export interface TripStatus {
  phase: Phase
  day?: Day
  /** days until trip start (pre) */
  daysToGo: number
  zDate: string
  zMin: number
}

/** Late-night (before 04:00) still belongs to the previous trip day. */
export function tripStatus(now: number): TripStatus {
  const p = zParts(now)
  let date = p.date
  if (p.minutes < 4 * 60) date = addDays(date, -1)
  const day = dayByDate(date)
  if (day) return { phase: 'trip', day, daysToGo: 0, zDate: p.date, zMin: p.minutes }
  // after the last day (flight 1 Jan evening) → post once 2 Jan
  if (date > DAYS[6].date) return { phase: 'post', daysToGo: 0, zDate: p.date, zMin: p.minutes }
  return { phase: 'pre', daysToGo: daysBetween(p.date, DAYS[0].date), zDate: p.date, zMin: p.minutes }
}

export interface TimedEvent extends TripEvent {
  s: number
  e: number
  idx: number
  planB?: boolean
  /** set when a correction moved or checked this event (see lib/replan) */
  shift?: Shifted
}

function nextDayFlag(hhmm: string) {
  return toMin(hhmm) < 4 * 60
}

export function planBEvents(day: Day, planId: string): TimedEvent[] {
  const plan = PLAN_B.find((p) => p.id === planId)
  if (!plan) return []
  const timed = plan.steps.filter(([t]) => /^\d{1,2}:\d{2}$/.test(t))
  return timed.map(([t, txt], i) => {
    const s = zEpoch(day.date, t)
    const nt = timed[i + 1]?.[0]
    const e = nt ? zEpoch(day.date, nt) : s + 90 * 60000
    return { id: `${day.n}-${planId}-${i}`, start: t, kind: 'visit', title: txt, detail: `แผน ${plan.id} · ${plan.title}`, s, e, idx: i, planB: true }
  })
}

type PlanState = Pick<State, 'planB'> & Partial<Pick<State, 'adjust'>>

/** The day's events with times, after plan B and any re-planning corrections. */
export function timedEvents(day: Day, st?: PlanState): TimedEvent[] {
  const pb = st?.planB?.[day.n]
  if (pb) {
    const ev = planBEvents(day, pb)
    if (ev.length) return ev
  }
  const base = baseEvents(day)
  return st?.adjust?.[day.n]?.length ? applyAdjust(base, st.adjust[day.n]) : base
}

/** The day's events exactly as planned (no plan B, no corrections). */
export function baseEvents(day: Day): TimedEvent[] {
  const list = day.events.map((ev, idx) => {
    const s = zEpoch(day.date, ev.start, nextDayFlag(ev.start) && idx > 0)
    return { ...ev, s, e: 0, idx }
  })
  list.forEach((ev, i) => {
    if (ev.end) {
      const nd = nextDayFlag(ev.end) && !nextDayFlag(ev.start)
      ev.e = zEpoch(day.date, ev.end, nd || (nextDayFlag(ev.end) && i > 0))
      if (ev.e < ev.s) ev.e += 86400000
    } else {
      const nx = list[i + 1]
      ev.e = nx ? Math.max(nx.s, ev.s + 5 * 60000) : ev.s + 60 * 60000
    }
  })
  return list
}

export type Urgency = 'green' | 'yellow' | 'orange' | 'red'
export function urgency(minLeft: number): Urgency {
  if (minLeft < 0) return 'red'
  if (minLeft <= 15) return 'orange'
  if (minLeft <= 30) return 'yellow'
  return 'green'
}

export interface TodayView {
  events: TimedEvent[]
  current?: TimedEvent
  next?: TimedEvent
  /** a departure in its 0–15 min confirmation window */
  confirm?: TimedEvent
  /** the next fixed thing the group must make */
  target?: { ev: TimedEvent; leaveAt: number; label: string }
  past: Set<string>
  progress: number
  finished: boolean
  notStarted: boolean
}

const CONFIRM_WINDOW = 15 * 60000

export function todayView(day: Day, now: number, st: Pick<State, 'done' | 'board' | 'planB'> & Partial<Pick<State, 'adjust'>>): TodayView {
  const events = timedEvents(day, st)
  const past = new Set<string>()
  let confirm: TimedEvent | undefined
  for (const ev of events) {
    const manual = st.done[ev.id] || st.board[ev.id]
    if (manual) {
      // boarded transit stays "current" while travelling
      if (st.board[ev.id] === 'boarded' && now < ev.e) continue
      past.add(ev.id)
      continue
    }
    if (ev.depart) {
      if (now >= ev.s + CONFIRM_WINDOW && now >= ev.e) past.add(ev.id)
      else if (now >= ev.s && now < ev.s + CONFIRM_WINDOW) confirm = confirm ?? ev
      else if (now >= ev.s + CONFIRM_WINDOW) {
        // auto-advance: assume boarded, travelling
      }
    } else if (now >= ev.e) past.add(ev.id)
  }
  const pending = events.filter((e) => !past.has(e.id))
  const current = pending.find((e) => e.s <= now)
  const next = pending.find((e) => e !== current && e.s > (current ? current.s : now - 1))
  // target: the next departure / meet in the future
  let target: TodayView['target']
  const fixed = pending.find((e) => (e.depart || e.kind === 'meet') && e.s > now && e !== current)
  if (current?.leaveBy && !current.depart) {
    const la = zEpoch(day.date, current.leaveBy)
    target = { ev: fixed ?? current, leaveAt: la, label: 'ต้องออกจากที่นี่ภายใน' }
  } else if (fixed) {
    const buffer = fixed.kind === 'meet' ? 0 : 5 * 60000
    target = { ev: fixed, leaveAt: fixed.s - buffer, label: fixed.kind === 'meet' ? 'ไปถึงจุดนัดภายใน' : 'ไปถึงชานชาลาภายใน' }
  }
  const doneCount = events.filter((e) => past.has(e.id)).length
  return {
    events,
    current,
    next,
    confirm,
    target,
    past,
    progress: events.length ? doneCount / events.length : 0,
    finished: pending.length === 0,
    notStarted: !!events[0] && now < events[0].s,
  }
}

/** Morning briefing: is it before the first event of the day? */
export function isMorning(day: Day, now: number) {
  const first = zEpoch(day.date, day.events[0].start)
  return now < first
}
