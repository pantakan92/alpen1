import { guideSteps,localGuide,stepKey,questions } from './guideSteps'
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

  if (questions.includes(qRaw.trim())) {
    const view=todayView(day,now,s)
    const ev=view.current??view.next
    if(!st.day || !ev)return 'ยังไม่มีช่วงเดินทางปัจจุบัน · เปิดโหมดจำลองใน Today เพื่อทดลองก่อนเที่ยว'
    const aboard=s.board[ev.id]==='boarded'
    const pending=guideSteps(ev,day,aboard).filter((_,i)=>!s.checks[stepKey(ev,aboard)+i])
    const timeLeft=Math.max(0,Math.floor((Math.min(ev.e,view.target?.leaveAt??ev.e)-now)/60000))
    if ((ev.depart||!view.current)&&[questions[3],questions[4]].includes(qRaw.trim())) return 'ตรวจรอบและชานชาลาก่อน · '+ev.title+' ตามแผน '+ev.start+' ยังยืนยันเวลาว่างไม่ได้'
    return localGuide(qRaw.trim(),day,ev,pending,timeLeft)??ev.detail
  }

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

const SYSTEM = `You are ALPEN, a calm, practical Thai-speaking travel companion for a family of three (a son who leads the trip, his partner, and his mother) on a winter trip in Switzerland and Alsace, 26 Dec 2026 – 1 Jan 2027.
Answer in Thai, short and scannable (2–6 lines, bullets allowed), suitable for reading on a phone in the cold.
Ground every schedule, price, address and booking detail in the trip data provided. If something is not in the data or may have changed (live timetables, opening hours, weather), say so plainly and tell them to check SBB, the operator, or MeteoSwiss. Never invent train times; live departures are only those listed under "Live SBB".
If the user's location is given, use it for nearby advice (how far, which way, what is close), but say distances are approximate.
You may answer general travel questions beyond the plan (culture, food, history, phrases) as a knowledgeable guide.
Prioritise safety (mountain weather, ice, darkness ~16:45) and the mother's comfort.`

const WEB_NOTE = 'Web search is available: use it for things that change (opening hours today, events, closures, news, weather alerts) or that are not in the trip data, and name the source briefly.'

export interface AskOpts {
  web: boolean
  onText: (t: string) => void
  signal?: AbortSignal
}

export interface AskResult {
  text: string
  web: boolean
}

function history(h: ChatMsg[]) {
  return h
    .filter((m) => m.text.trim())
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.text }))
}

/** Ask Claude with the user's own API key (browser → api.anthropic.com). Streams text into onText. */
export async function askClaude(h: ChatMsg[], apiKey: string, now: number, o: AskOpts): Promise<AskResult> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true, maxRetries: 1 })
  const st = tripStatus(now)
  const system = [
    { type: 'text' as const, text: SYSTEM },
    { type: 'text' as const, text: tripContext(), cache_control: { type: 'ephemeral' as const } },
    { type: 'text' as const, text: `${o.web ? `${WEB_NOTE}\n\n` : ''}NOW\n${liveContext(now)}` },
  ]
  const tools = [
    {
      type: 'web_search_20260318' as const,
      name: 'web_search' as const,
      max_uses: 3,
      user_location: { type: 'approximate' as const, country: st.day?.n === 3 ? 'FR' : 'CH', timezone: 'Europe/Zurich' },
    },
  ]

  const run = async (web: boolean): Promise<AskResult> => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const messages: any[] = history(h)
    let acc = ''
    let searched = false
    // a long server-side search may pause the turn: continue it a couple of times
    for (let round = 0; round < 3; round++) {
      const stream = client.beta.messages.stream(
        {
          model: 'claude-opus-5-5',
          max_tokens: 2500,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
          output_config: { effort: 'low' },
          system,
          messages,
          ...(web ? { tools } : {}),
        },
        { signal: o.signal },
      )
      stream.on('text', (t) => {
        acc += t
        o.onText(acc)
      })
      const final = await stream.finalMessage()
      if (final.content.some((b) => b.type === 'server_tool_use')) searched = true
      if (final.stop_reason === 'refusal') return { text: acc || 'ขออภัย คำถามนี้ตอบไม่ได้ ลองถามใหม่อีกแบบ', web: searched }
      if (final.stop_reason !== 'pause_turn') break
      messages.push({ role: 'assistant', content: final.content })
    }
    return { text: acc, web: searched }
  }

  if (!o.web) return run(false)
  try {
    return await run(true)
  } catch (e) {
    // web search not enabled for this key/organization: answer without it rather than fail
    if ((e as { status?: number })?.status === 400) return run(false)
    throw e
  }
}

/** Ask any model through OpenRouter (OpenAI-compatible chat completions, streamed). */
export async function askOpenRouter(h: ChatMsg[], key: string, model: string, now: number, o: AskOpts): Promise<AskResult> {
  const sys = `${SYSTEM}${o.web ? `\n${WEB_NOTE}` : ''}\n\n${tripContext()}\n\nNOW\n${liveContext(now)}`
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    signal: o.signal,
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': location.origin,
      'X-Title': 'ALPEN Swiss Guide',
    },
    body: JSON.stringify({
      model: model || 'openrouter/auto',
      stream: true,
      max_tokens: 1500,
      messages: [{ role: 'system', content: sys }, ...history(h)],
      ...(o.web ? { plugins: [{ id: 'web', max_results: 3 }] } : {}),
    }),
  })
  if (!res.ok || !res.body) {
    let msg = ''
    try {
      msg = ((await res.json()) as { error?: { message?: string } })?.error?.message ?? ''
    } catch {
      /* not json */
    }
    throw Object.assign(new Error(msg || `HTTP ${res.status}`), { status: res.status })
  }
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  let acc = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    let nl: number
    while ((nl = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, nl).trim()
      buf = buf.slice(nl + 1)
      if (!line.startsWith('data:')) continue // comments (": OPENROUTER PROCESSING") and blank lines
      const data = line.slice(5).trim()
      if (data === '[DONE]') return { text: acc, web: o.web }
      try {
        const j = JSON.parse(data) as { error?: { message?: string; code?: number }; choices?: { delta?: { content?: string } }[] }
        if (j.error) throw Object.assign(new Error(j.error.message ?? 'error'), { status: j.error.code ?? 500 })
        const t = j.choices?.[0]?.delta?.content
        if (t) {
          acc += t
          o.onText(acc)
        }
      } catch (e) {
        if ((e as { status?: number }).status) throw e
        /* partial or non-JSON line: skip */
      }
    }
  }
  return { text: acc, web: o.web }
}

export function aiError(e: unknown, provider: 'claude' | 'openrouter' = 'claude'): string {
  const err = e as { status?: number; name?: string; message?: string }
  const who = provider === 'claude' ? 'Claude' : 'OpenRouter'
  if (err?.name === 'AbortError') return 'ยกเลิกแล้ว'
  if (err?.status === 401) return 'API key ไม่ถูกต้อง ตรวจในหน้าตั้งค่า'
  if (err?.status === 402) return 'เครดิต OpenRouter ไม่พอ เติมเครดิตที่ openrouter.ai'
  if (err?.status === 404 && provider === 'openrouter') return 'ไม่พบโมเดลนี้ใน OpenRouter ตรวจชื่อโมเดลในหน้าตั้งค่า'
  if (err?.status === 429) return 'เรียกใช้ถี่เกินไป รอสักครู่แล้วลองใหม่'
  if (err?.status && err.status >= 500) return `เซิร์ฟเวอร์ ${who} ขัดข้องชั่วคราว ใช้คำตอบออฟไลน์ไปก่อน`
  return `ต่อ ${who} ไม่ได้ (ออฟไลน์?) ใช้คำตอบออฟไลน์แทน`
}
