import type { Day, TripEvent } from '../data'

export interface SeatTip {
  side: 'ซ้าย' | 'ขวา'
  /** the full tip from the guide, if the day has one for this leg */
  text?: string
}

const parts = (leg: string) => leg.split('→').map((x) => x.trim())

/** Which side of the train to sit on for this departure (from the event, matched with the day's seat tips). */
export function seatFor(day: Day, ev: Pick<TripEvent, 'title' | 'from' | 'to' | 'seat' | 'depart'>): SeatTip | null {
  if (!ev.depart) return null
  const tip = day.seats.find(({ leg }) => {
    const [a, b] = parts(leg)
    if (leg === ev.title) return true
    if (ev.from && ev.to && a === ev.from && b === ev.to) return true
    // multi-part legs, e.g. "Lauterbrunnen → Grütschalp → Mürren" vs the guide's "Grütschalp → Mürren"
    return !!b && b === ev.to && ev.title.includes(a)
  })
  const side = (ev.seat ?? (tip?.side.includes('ขวา') ? 'ขวา' : tip?.side.includes('ซ้าย') ? 'ซ้าย' : undefined)) as SeatTip['side'] | undefined
  if (!side) return null
  return { side, text: tip?.side }
}
