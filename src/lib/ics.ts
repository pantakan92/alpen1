/**
 * iCalendar (RFC 5545) export of the base trip plan, with alarms before every
 * fixed departure. Built at build time into /alpen-trip.ics so phones can add it
 * to their own calendar app, which rings even when ALPEN is closed.
 * Times are written in UTC, so no VTIMEZONE block is needed.
 */
import type { Day, TripEvent } from '../data'
import { timedEvents } from './engine'

const enc = new TextEncoder()

/** Escape a TEXT value. */
export function icsText(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Fold to ≤75 octets per line without splitting a UTF-8 character. */
export function fold(line: string): string {
  if (enc.encode(line).length <= 75) return line
  const out: string[] = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const b = enc.encode(ch).length
    const limit = out.length === 0 ? 75 : 74 // continuation lines start with a space
    if (bytes + b > limit) {
      out.push(cur)
      cur = ''
      bytes = 0
    }
    cur += ch
    bytes += b
  }
  out.push(cur)
  return out.join('\r\n ')
}

export function icsDate(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function alarms(ev: TripEvent): number[] {
  if (ev.depart) return [30, 10]
  if (ev.kind === 'meet') return [15]
  if (ev.kind === 'deadline') return [15]
  return []
}

const ICON: Partial<Record<TripEvent['kind'], string>> = { train: '🚆', bus: '🚌', lift: '🚡', taxi: '🚕', flight: '✈️', meet: '📍', deadline: '⏰' }

export function buildIcs(days: Day[], stampMs = Date.now()): string {
  const L: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ALPEN//Swiss Winter Trip//TH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:ALPEN · สวิส 26.12–01.01',
    'X-WR-TIMEZONE:Europe/Zurich',
  ]
  const stamp = icsDate(stampMs)
  for (const day of days) {
    for (const ev of timedEvents(day)) {
      const icon = ICON[ev.kind]
      const summary = `${icon ? icon + ' ' : ''}${ev.title}`
      const desc = [
        `วันที่ ${day.n} · ${day.title}`,
        ev.detail,
        ...(ev.steps ?? []).map((s, i) => `${i + 1}. ${s}`),
        ev.missed ? `ถ้าพลาด: ${ev.missed}` : '',
        ev.depart ? 'เวลาตามแผน · เช็กเวลาจริงในแอป ALPEN หรือ SBB' : '',
      ].filter(Boolean)
      L.push(
        'BEGIN:VEVENT',
        `UID:${ev.id}@alpen-trip`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${icsDate(ev.s)}`,
        `DTEND:${icsDate(Math.max(ev.e, ev.s + 5 * 60000))}`,
        `SUMMARY:${icsText(summary)}`,
        `DESCRIPTION:${icsText(desc.join('\n'))}`,
      )
      if (ev.from) L.push(`LOCATION:${icsText(ev.from)}`)
      if (ev.depart) L.push('TRANSP:OPAQUE')
      else L.push('TRANSP:TRANSPARENT')
      for (const m of alarms(ev)) {
        L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(`${ev.start} ${summary} · อีก ${m} นาที`)}`, `TRIGGER:-PT${m}M`, 'END:VALARM')
      }
      L.push('END:VEVENT')
    }
  }
  L.push('END:VCALENDAR')
  return L.map(fold).join('\r\n') + '\r\n'
}
