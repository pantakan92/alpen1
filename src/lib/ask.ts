import { askFamily, logout } from './family'
import { DAYS, type Day } from '../data'
import { stayById, FLIGHTS } from '../data/places'
import { PLAN_B, WHAT_IF, planStepsForDay } from '../data/planb'
import { EMERGENCY, PASS, PHRASES, RATES, FOOD } from '../data/reference'
import type { ChatMsg } from './store'
import { todayView, tripStatus } from './engine'
import { fmtClock, fmtDur } from './time'
import { getState } from './store'
import { seatFor } from './seat'
import { latestFor } from './sbb'
import { currentFix, freshFix, nearestPlace } from './geo'

const has = (q: string, ...k: string[]) => k.some((w) => q.includes(w))

/** Deterministic offline answers drawn straight from the trip plan. */
export function offlineAnswer(qRaw: string, now: number): string {
  const q = qRaw.toLowerCase()
  const st = tripStatus(now)
  const day: Day = st.day ?? (st.phase === 'pre' ? DAYS[0] : DAYS[6])
  const s = getState()

  const dayMatch = q.match(/(?:วันที่|day)\s*([1-7])\b/) || q.match(/\b(2[6-9]|3[01])\s*ธ/)
  let target = day
  if (dayMatch) {
    const n = Number(dayMatch[1])
    target = n <= 7 ? DAYS[n - 1] : DAYS[n - 26]
  } else if (has(q, 'พรุ่งนี้', 'tomorrow')) target = DAYS[Math.min(day.n, 6)]

  if (has(q, 'ฉุกเฉิน', 'emergency', 'เจ็บ', 'ป่วย', 'รถพยาบาล', 'หมอ', 'ตำรวจ')) {
    return `เบอร์ฉุกเฉิน: ${EMERGENCY.map((e) => `${e.n} ${e.label} (${e.where})`).join(' · ')}\nกดปุ่ม SOS สีแดงเพื่อโทรได้ทันที`
  }
  if (has(q, 'หลง', 'lost', 'พลัด')) {
    return 'อยู่กับที่ ห้ามเดินหา · นัดเจอหน้าเคาน์เตอร์ขายตั๋วของสถานีที่เพิ่งลง · ถ้าอยู่คนละขบวน ลงสถานีถัดไปแล้วรอที่เคาน์เตอร์ · คุณแม่ใช้ Family Card ในหน้า SOS'
  }
  if (has(q, 'ตกรถ', 'พลาดรถ', 'missed', 'ไม่ทันรถ')) {
    const events = todayView(target, now, s).events.filter(e => e.depart)
    const recent = target.n === day.n ? events.filter(e => e.s <= now && e.s >= now - 3 * 3600000 && s.board[e.id] !== 'boarded') : []
    return (recent.length ? 'ขบวนตามแผนที่อาจพลาด (ยังไม่ยืนยัน):\n' + recent.map(e => '• ' + e.start + ' ' + e.title).join('\n') + '\n' : '') + 'เปิด SBB ค้นรอบถัดไปจากสถานีที่อยู่จริง และตรวจว่าตั๋วเดิมใช้ได้หรือไม่ ก่อนตัดจุดเที่ยวที่ไม่บังคับออก'
  }
  if (has(q, 'ที่พัก', 'โรงแรม', 'hotel', 'นอน', 'เช็กอิน', 'check')) {
    const stay = stayById(target.stayId)
    return `คืนนี้ (${target.dateTh}): ${stay.name}\n${stay.address}\nเช็กอิน: ${stay.checkIn}\nเช็กเอาต์: ${stay.checkOut}\n${stay.payment}\n${stay.fromStation}`
  }
  if (has(q, 'กระเป๋า', 'ล็อกเกอร์', 'locker', 'bag')) {
    return `วันที่ ${target.n}: ${target.bags}`
  }
  if (has(q, 'อากาศ', 'หนาว', 'weather', 'องศา', 'หิมะ')) {
    return `วันที่ ${target.n} (ค่าเฉลี่ยจากแผน): ${target.weather.map((w) => `${w.place} ${w.lo}° ถึง ${w.hi}°`).join(' · ')}\nพระอาทิตย์ขึ้น ${target.sun.rise} ตก ${target.sun.set} มืด ~${target.sun.dark}\nดูพยากรณ์สดได้ที่การ์ดอากาศในหน้า Today`
  }
  if (has(q, 'กิน', 'ร้าน', 'อาหาร', 'food', 'eat', 'หิว')) {
    return `วันที่ ${target.n} ร้านที่เลือกไว้:\n${target.restaurants.map((r) => `• ${r.meal}: ${r.name} (${r.price}) ${r.hours}`).join('\n')}\nเมนูต้องลอง: ${target.mustTry}`
  }
  if (has(q, 'ห้องน้ำ', 'toilet', 'wc')) {
    return `ห้องน้ำวันที่ ${target.n}: ${target.mom.toilets}\nไม่มีห้องน้ำช่วง: ${target.mom.noToilet}\nสถานีเมืองมักคิด ~CHF 1.50–2 จ่ายบัตรได้`
  }
  if (has(q, 'แม่', 'mom', 'เดินไหว', 'เหนื่อย')) {
    const m = target.mom
    return `สำหรับคุณแม่ วันที่ ${target.n}:\n• เดิน: ${m.walking}\n• ทางชัน: ${m.climb}\n• จุดอุ่น: ${m.warm}\n• จุดนั่งรอ: ${m.wait}\n• แบบง่าย: ${m.easy}`
  }
  if (has(q, 'แผนสำรอง', 'plan b', 'ฟ้าปิด', 'ฝน', 'เมฆ')) {
    const plans = PLAN_B.filter((p) => p.applies.includes(target.n))
    return `วันที่ ${target.n}:\n• ฟ้าปิด: ${target.ifBroken.weather}\n• เหนื่อย: ${target.ifBroken.tired}\n• ช้า: ${target.ifBroken.slow}\n${plans.length ? `แผนสำรองที่ใช้ได้: ${plans.map((p) => `${p.id} ${p.title}`).join(' · ')}` : ''}`
  }
  if (has(q, 'นั่งฝั่ง', 'ฝั่งไหน', 'ที่นั่ง', 'seat', 'วิวดี')) {
    const tips = target.events.map((e) => ({ e, t: seatFor(target, e) })).filter((x) => x.t)
    return tips.length
      ? `วันที่ ${target.n} นั่งฝั่งไหนวิวดี (ซ้าย/ขวา เมื่อหันหน้าไปทางที่รถวิ่ง):\n${tips.map(({ e, t }) => `• ${e.start} ${e.title}: นั่ง${t!.side}${t!.text && t!.text !== `นั่ง${t!.side}` ? ` · ${t!.text}` : ''}`).join('\n')}`
      : `วันที่ ${target.n} ไม่มีขาไหนที่ต้องเลือกฝั่ง นั่งฝั่งไหนก็ได้`
  }
  if (has(q, 'พาส', 'pass', 'ตั๋ว', 'ticket')) {
    return `${PASS.name} (${PASS.valid})\nฟรี: ${PASS.free.slice(0, 6).join(', ')} ฯลฯ\nลด 50%: ${PASS.half.join(', ')}\nลด 25%: ${PASS.quarter.join(', ')}\nไม่รวม: ${PASS.none.join(', ')}\nค่าใช้จ่ายเพิ่มวันที่ ${target.n}: ${target.extra}`
  }
  if (has(q, 'เงิน', 'แลก', 'บาท', 'chf', 'eur', 'ยูโร', 'ฟรังก์')) {
    const CUR = '(chf|eur|thb|฿|บาท|ยูโร|ฟรังก์|ฟรังค์|ฟรัง|franc)'
    const m = q.match(new RegExp(`${CUR}?\\s*(\\d+(?:[.,]\\d+)?)\\s*${CUR}?`))
    if (m) {
      const v = Number(m[2].replace(',', '.'))
      const tok = m[3] ?? m[1] ?? 'chf'
      const cur = /eur|ยูโร/.test(tok) ? 'EUR' : /thb|฿|บาท/.test(tok) ? 'THB' : 'CHF'
      if (cur === 'EUR') return `EUR ${v} ≈ ${Math.round(v * RATES.thbPerEur).toLocaleString()} บาท ≈ CHF ${(v * RATES.chfPerEur).toFixed(2)}`
      if (cur === 'THB') return `${v.toLocaleString()} บาท ≈ CHF ${(v / RATES.thbPerChf).toFixed(2)} ≈ EUR ${(v / RATES.thbPerEur).toFixed(2)}`
      return `CHF ${v} ≈ ${Math.round(v * RATES.thbPerChf).toLocaleString()} บาท ≈ EUR ${(v / RATES.chfPerEur).toFixed(2)}\n(เรตประมาณ ${RATES.thbPerChf} บาท/CHF)`
    }
    return `เรตโดยประมาณ: 1 CHF ≈ ${RATES.thbPerChf} บาท · 1 EUR ≈ ${RATES.thbPerEur} บาท · ใช้ตัวแปลงเงินใน Trip Kit ได้`
  }
  if (has(q, 'บิน', 'flight', 'เครื่อง', 'สนามบิน', 'airport')) {
    const o = FLIGHTS.out, b = FLIGHTS.back
    return `ขาไป: ${o.legs.map((l) => `${l.no} ${l.date} ${l.dep} ${l.from}→${l.to} ${l.arr}`).join(' · ')}\nขากลับ: ${b.legs.map((l) => `${l.no} ${l.date} ${l.dep} ${l.from}→${l.to} ${l.arr}`).join(' · ')}\nวันที่ 1 ม.ค. ถึงสนามบินก่อน 16:30 · อย่างช้า 17:35`
  }
  if (has(q, 'พูด', 'ภาษา', 'ขอบคุณ', 'สวัสดี', 'say')) {
    return PHRASES.map((p) => `${p.th}: ${p.de} (${p.deSay}) / ${p.fr} (${p.frSay})`).join('\n')
  }
  if (has(q, 'ฟองดูว์', 'ราเคล็ตต์', 'อาหารท้องถิ่น', 'เมนู')) {
    return FOOD.map((f) => `• ${f.name} (${f.where}) ${f.price}`).join('\n')
  }
  for (const w of WHAT_IF) {
    if (q.includes(w.q.slice(0, 6))) return w.a
  }
  if (has(q, 'รถไฟ', 'ขบวน', 'รถบัส', 'train', 'bus', 'รถต่อไป', 'รถออก')) {
    if (!st.day) return `ยังไม่ถึงวันเดินทาง · รถขบวนแรกวันที่ 1: ${DAYS[0].firstTrain}`
    const v = todayView(st.day, now, s)
    const deps = v.events.filter((e) => e.depart && !v.past.has(e.id) && e.s + 15 * 60000 > now)
    if (!deps.length) return 'วันนี้ไม่มีรถที่ต้องขึ้นแล้ว · เปิด SBB ถ้าต้องเดินทางเพิ่ม'
    const [a, b2] = deps
    const lines = [`รถคันต่อไป: ${a.start} ${a.title}${a.s > now ? ` (อีก ${fmtDur((a.s - now) / 60000)})` : ' (ถึงเวลาแล้ว)'}`, a.detail]
    if (a.seat) lines.push(`นั่งฝั่ง${a.seat}`)
    if (b2) lines.push(`คันถัดไป: ${b2.start} ${b2.title}`)
    lines.push('ตรวจชานชาลา/ความล่าช้าในแอป SBB ก่อนเสมอ')
    return lines.join('\n')
  }
  if (has(q, 'ตอนนี้', 'ทำอะไร', 'ต่อไป', 'next', 'now', 'กี่โมง', 'ออก')) {
    if (!st.day) return `ยังไม่ถึงวันเดินทาง · อีก ${st.daysToGo} วันจะถึงวันที่ 26 ธ.ค. ลองโหมดจำลองในตั้งค่าเพื่อดูหน้าวันจริง`
    const v = todayView(st.day, now, s)
    const parts: string[] = []
    if (v.current) parts.push(`ตอนนี้: ${v.current.start} ${v.current.title}`)
    if (v.target) parts.push(`${v.target.label} ${fmtClock(v.target.leaveAt)} (อีก ${fmtDur((v.target.leaveAt - now) / 60000)}) → ${v.target.ev.title}`)
    if (v.next) parts.push(`ถัดไป: ${v.next.start} ${v.next.title}`)
    return parts.join('\n') || 'วันนี้ครบทุกกิจกรรมแล้ว พักผ่อนได้เลย'
  }
  return `วันที่ ${target.n} · ${target.title}\n${target.lead}\nออกจากที่พัก ${target.leave} · รถแรก ${target.firstTrain} · กลับ ${target.returnBy}\n\nถามได้เช่น: "ที่พักคืนนี้" "ร้านอาหารวันที่ 3" "ถ้าพลาดรถ" "แผนสำรอง" "CHF 50 เท่าไร" "ห้องน้ำ" "คุณแม่เดินไหวไหม"`
}

/** Live state: time, today's position in the plan, corrections, location, live departures. Changes every call — not cached. */
function liveContext(now: number): string {
  const st = tripStatus(now)
  const s = getState()
  const lines: string[] = []
  lines.push(`Current Zurich time: ${fmtClock(now)} on ${st.zDate}. Trip phase: ${st.phase}.`)
  if (st.day) {
    const day = st.day
    const v = todayView(day, now, s)
    lines.push(`Today is day ${day.n}: ${day.title}.`)
    if (v.current) lines.push(`Current activity: ${v.current.start} ${v.current.title} — ${v.current.detail}`)
    if (v.next) lines.push(`Next: ${v.next.start} ${v.next.title}`)
    if (v.target) lines.push(`Must ${v.target.label} ${fmtClock(v.target.leaveAt)} for ${v.target.ev.start} ${v.target.ev.title}.`)
    const pb = s.planB[day.n]
    if (pb) lines.push(`Plan B active today: ${pb}`)
    const shifted = v.events.filter((e) => e.shift && e.s !== e.shift.orig.s)
    if (shifted.length) {
      lines.push(`The group is running late; the app re-planned today (est = estimated next service, verify): ${shifted.map((e) => `${e.title} ${e.shift!.orig.start}→${e.start}${e.shift!.est ? ' (est)' : ''}`).join('; ')}`)
    }
    const missed = Object.entries(s.board).filter(([id, b]) => b === 'missed' && v.events.some((e) => e.id === id))
    if (missed.length) lines.push(`Missed today: ${missed.map(([id]) => v.events.find((e) => e.id === id)!.title).join(', ')}`)
    const deps = v.events.filter((e) => e.depart && e.from && e.to && !v.past.has(e.id) && e.s + 15 * 60000 > now).slice(0, 3)
    for (const d of deps) {
      const seat = seatFor(day, d)
      if (seat) lines.push(`Seat tip for ${d.title}: sit on the ${seat.side === 'ขวา' ? 'right' : 'left'} (facing the direction of travel)${seat.text ? ` — ${seat.text}` : ''}.`)
      const live = latestFor(d.from!, d.to!)
      if (live) {
        const rows = live.list.slice(0, 4).map((c) => `${c.depHM}${c.delay ? ` +${c.delay}min` : ''}${c.platform ? ` pl.${c.platform}` : ''}${c.arrHM ? ` arr ${c.arrHM}` : ''}`)
        lines.push(`Live SBB ${d.from} → ${d.to} (fetched ${fmtClock(live.at)}): ${rows.join(', ')}`)
      }
    }
  }
  lines.push(`Energy mode: ${s.settings.energy}.`)
  const f = currentFix()
  if (s.settings.aiLocation && s.settings.gps && freshFix(f)) {
    const near = nearestPlace(f)
    lines.push(`User's phone location: ${f.lat.toFixed(4)}, ${f.lng.toFixed(4)} (±${Math.round(f.acc)} m)${near ? `; nearest known place: ${near.name}, ~${Math.round(near.m)} m away` : ''}.`)
  }
  return lines.join('\n')
}

/** The whole trip plan. Stable between calls, so it can be cached. */
function tripContext(): string {
  const days = DAYS.map((d) => {
    const ev = d.events.map((e) => `${e.start}${e.end ? '–' + e.end : ''} ${e.title}${e.leaveBy ? ` (leave by ${e.leaveBy})` : ''}`).join('; ')
    const stay = stayById(d.stayId)
    return `Day ${d.n} ${d.date} ${d.title}. Stay: ${stay.name}, ${stay.address}. Bags: ${d.bags}. Extra cost: ${d.extra}. Events: ${ev}. If slow: ${d.ifBroken.slow} If tired: ${d.ifBroken.tired} If weather bad: ${d.ifBroken.weather} Restaurants: ${d.restaurants.map((r) => `${r.name} ${r.price} ${r.hours}`).join('; ')}. Mom: ${d.mom.walking}; wait at ${d.mom.wait}.${d.seats.length ? ` Seats: ${d.seats.map((x) => `${x.leg}: ${x.side}`).join('; ')}.` : ''}`
  }).join('\n')
  const plans = PLAN_B.map((p) => `${p.id} ${p.title} (${p.when}; days ${p.days}): ${p.applies.map(n => 'day ' + n + ' (estimated): ' + planStepsForDay(p, n).map(x => x.join(' ')).join('; ')).join(' | ')}`).join('\n')
  return `Group: 3 Thai travellers (son who leads, his partner, his mother).\n\nITINERARY\n${days}\n\nPLAN B\n${plans}\n\nPASS: free ${PASS.free.join(', ')}; 50% off ${PASS.half.join(', ')}; 25% off ${PASS.quarter.join(', ')}; not covered ${PASS.none.join(', ')}.\nEMERGENCY: ${EMERGENCY.map((e) => `${e.n} ${e.label} ${e.where}`).join('; ')}.`
}

export async function askOnline(h: ChatMsg[], now:number, signal:AbortSignal,image?:string): Promise<{text:string;web:boolean}> {
  const {settings,sim}=getState()
  if(sim.on) throw new Error('Simulation')
  const messages=h.slice(-8).map(m=>({role:m.role,content:m.text.slice(0,3000)}))
  return askFamily({messages,image,context:liveContext(now)+'\n'+tripContext(),mode:settings.aiProvider,web:settings.webSearch},signal)
}
export function aiError(e:unknown){
  const err=e as {status?:number;name?:string}
  if(err.name==='AbortError') return 'ยกเลิกแล้ว'
  if(err.status===401){logout();return 'กรุณาเข้าสู่ระบบ AI อีกครั้ง'}
  if(err.status===402)return 'วงเงิน AI ไม่พอ ใช้ข้อมูลในเครื่องแทน'
  if(err.status===429)return 'ถึงขีดจำกัดการใช้งาน กรุณาลองใหม่ภายหลัง'
  return 'ติดต่อ AI ไม่ได้ ใช้ข้อมูลในเครื่องแทน'
}
