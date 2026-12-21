import { DAYS } from '../data'
import { activities } from './field'
import { observe, guideSteps } from './guideSteps'
import { rail, narration } from './tour'
import { seatFor } from './seat'
export function downloadTour() {
  const rows = DAYS.flatMap((d) => [
    d.date + ' ' + d.title,
    d.lead,
    d.checkFirst,
    d.didYouKnow,
    d.caution,
    d.mom.toilets,
    d.mom.warm,
    d.meetups.join(' · '),
    d.ifBroken.tired,
    d.ifBroken.weather,
    ...d.events.flatMap((e) => [
      e.start + ' ' + e.title,
      ...guideSteps(e, d, false),
      rail[e.id],
      seatFor(d, e)?.text,
      e.missed,
    ]),
    ...d.walks.flatMap((w) => [
      w.title,
      w.story?.text,
      observe[w.id],
      ...activities[w.id].map((a) => a.join(' · ')),
      ...w.stops.map((s, i) => s.at + ' ' + narration(w.id + ':' + i, s) + ' (' + s.lat + ', ' + s.lng + ')'),
    ]),
    ...d.restaurants.map((r) => [r.name, r.menu, r.price, r.hours].join(' · ')),
  ])
  const a = document.createElement('a')
  a.download = 'ALPEN-offline.txt'
  a.href = URL.createObjectURL(
    new Blob(
      ['\uFEFFALPEN · แผนหลัก 7 วัน · ไม่มีข้อมูลสด ตรวจป้ายและรอบจริงก่อนเดินทาง\n\n' + rows.filter(Boolean).join('\n\n')],
      { type: 'text/plain;charset=utf-8' },
    ),
  )
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
