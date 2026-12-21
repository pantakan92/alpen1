/** All trip times are Europe/Zurich wall-clock. The phone may be in Bangkok. */
export const TZ = 'Europe/Zurich'

const partsFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

export interface ZParts {
  date: string // YYYY-MM-DD
  hh: number
  mm: number
  ss: number
  minutes: number // minutes since local midnight
}

export function zParts(ms: number): ZParts {
  const p: Record<string, string> = {}
  for (const x of partsFmt.formatToParts(new Date(ms))) p[x.type] = x.value
  const hh = Number(p.hour) % 24
  const mm = Number(p.minute)
  const ss = Number(p.second)
  return { date: `${p.year}-${p.month}-${p.day}`, hh, mm, ss, minutes: hh * 60 + mm }
}

/** Offset (ms) of Zurich from UTC at given instant */
function zOffset(ms: number): number {
  const p = zParts(ms)
  const [y, mo, d] = p.date.split('-').map(Number)
  const asUTC = Date.UTC(y, mo - 1, d, p.hh, p.mm, p.ss)
  return asUTC - Math.floor(ms / 1000) * 1000
}

/** Epoch ms for a Zurich wall time on date. Times like "00:15" after "23:00" can pass nextDay. */
export function zEpoch(date: string, hhmm: string, nextDay = false): number {
  const [y, mo, d] = date.split('-').map(Number)
  const [h, m] = hhmm.split(':').map(Number)
  const guess = Date.UTC(y, mo - 1, d + (nextDay ? 1 : 0), h, m)
  const off = zOffset(guess)
  let t = guess - off
  const off2 = zOffset(t)
  if (off2 !== off) t = guess - off2
  return t
}

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function fmtDur(min: number): string {
  const a = Math.abs(Math.round(min))
  if (a < 60) return `${a} นาที`
  const h = Math.floor(a / 60)
  const m = a % 60
  return m ? `${h} ชม. ${m} นาที` : `${h} ชม.`
}

export function fmtShortDur(min: number): string {
  const a = Math.abs(Math.round(min))
  if (a < 60) return `${a}′`
  const h = Math.floor(a / 60)
  const m = a % 60
  return `${h}:${String(m).padStart(2, '0')}`
}

export function fmtClock(ms: number, withSec = false): string {
  const p = zParts(ms)
  const s = `${String(p.hh).padStart(2, '0')}:${String(p.mm).padStart(2, '0')}`
  return withSec ? `${s}:${String(p.ss).padStart(2, '0')}` : s
}

export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number)
  const [y2, m2, d2] = b.split('-').map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
}

const TH_MONTH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']
export function thDate(iso: string): string {
  const [, m, d] = iso.split('-').map(Number)
  return `${d} ${TH_MONTH[m - 1]}`
}

/** Bangkok clock for "home time" display */
export function bkkClock(ms: number): string {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ms))
}
