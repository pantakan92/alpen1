import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Phone, Siren, Building2, Home, Navigation, MapPinned, Heart, Volume2, ChevronRight, Send, Loader2, Sparkles, Trash2, Cloud, TrainFront, Clock, Snowflake,
  BatteryLow, Ban, CloudRain, ExternalLink, Video, FlaskConical, Play, Square, Maximize2, ArrowLeft, StopCircle, WandSparkles, Globe, type LucideIcon,
} from 'lucide-react'
import { DAYS, dayByN, type Day } from '../data'
import { WEBCAMS, stayById } from '../data/places'
import { EMERGENCY, EMBASSIES, MEDICAL_PHRASES, FAMILY_CARD } from '../data/reference'
import { PLAN_B, SKY_RULES, WHAT_IF, OFF_PLAN, type OffPlanId } from '../data/planb'
import { useOverlay, close, open, toast, confirmAsk } from '../lib/bus'
import { useStore, setState, setPlanB, addAdjust, markBoard, getState, type ChatMsg } from '../lib/store'
import { nowMs, useNow, startSim, stopSim, shiftSim } from '../lib/clock'
import { tripStatus, todayView, timedEvents } from '../lib/engine'
import { useRoute } from '../lib/router'
import { walkById } from '../data'
import { activities } from '../lib/field'
import { observe, questions } from '../lib/guideSteps'
import { offlineAnswer, askClaude, askOpenRouter, aiError } from '../lib/ask'
import { gWalk, gTransitHere, SBB, tel, METEO } from '../lib/links'
import { speak, canSpeak, stopSpeak } from '../lib/speech'
import { zEpoch, fmtClock, zParts, thDate } from '../lib/time'
import { go } from '../lib/router'
import { gHome, shareMyLocation } from '../lib/share'
import { Sheet, Ext, cx } from './ui'

export default function Overlays() {
  const o = useOverlay()
  return (
    <>
      <Sheet open={o?.kind === 'sos'} onClose={close} title={<span className="flex items-center gap-2 text-swiss"><Siren size={20} /> ฉุกเฉิน</span>} tall>
        <SOS />
      </Sheet>
      <Sheet open={o?.kind === 'ask'} onClose={close} title={<span className="flex items-center gap-2"><Sparkles size={19} className="text-gold" /> Ask ALPEN</span>} tall>
        {o?.kind === 'ask' && <Ask initial={o.q} />}
      </Sheet>
      <Sheet open={o?.kind === 'offplan'} onClose={close} title="แผนไม่เป็นไปตามคาด?" tall>
        <OffPlan />
      </Sheet>
      <Sheet open={o?.kind === 'webcams'} onClose={close} title={<span className="flex items-center gap-2"><Video size={19} /> กล้องสด</span>}>
        {o?.kind === 'webcams' && <Webcams ids={o.ids} />}
      </Sheet>
      <Sheet open={o?.kind === 'sim'} onClose={close} title={<span className="flex items-center gap-2"><FlaskConical size={19} className="text-gold" /> โหมดจำลองเวลา</span>}>
        <Sim />
      </Sheet>
      {o?.kind === 'show' && <ShowThis text={o.text} title={o.title} />}
      {o?.kind === 'family' && <FamilyCard />}
    </>
  )
}

/* ------------------------------------------------------------------ SOS */
function SOS() {
  const now = useNow(60)
  const st = tripStatus(now)
  const day = st.day ?? DAYS[0]
  const stay = stayById(day.stayId)
  const [whatIf, setWhatIf] = useState<number | null>(null)
  return (
    <div className="space-y-4">
      <Ext href={tel('112')} className="flex items-center gap-4 rounded-[22px] bg-swiss p-5 text-white shadow-[var(--shadow-float)] active:scale-[0.99]">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-white/20"><Phone size={28} /></span>
        <span className="flex-1">
          <span className="block text-[34px] font-black leading-none">112</span>
          <span className="text-[14px] font-semibold text-white/90">ฉุกเฉินทุกอย่าง · สวิส + ฝรั่งเศส · โทรได้แม้ไม่มีซิม</span>
        </span>
      </Ext>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => void shareMyLocation(stay)} className="flex items-center gap-2.5 rounded-2xl bg-forest p-3.5 text-left text-white active:scale-[0.98]">
          <MapPinned size={22} className="shrink-0" />
          <span><span className="block text-[14.5px] font-extrabold leading-tight">ส่งตำแหน่ง</span><span className="text-[11.5px] text-white/75">LINE / แชทครอบครัว</span></span>
        </button>
        <Ext href={gHome(stay)} className="flex items-center gap-2.5 rounded-2xl bg-gold p-3.5 text-left text-white active:scale-[0.98]">
          <Home size={22} className="shrink-0" />
          <span><span className="block text-[14.5px] font-extrabold leading-tight">พากลับที่พัก</span><span className="text-[11.5px] text-white/80">นำทางรถ + เดิน</span></span>
        </Ext>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {EMERGENCY.filter((e) => !e.main).map((e) => (
          <Ext key={e.n + e.where} href={tel(e.n)} className="card flex flex-col items-center px-2 py-3 text-center">
            <span className="text-[22px] font-black text-swiss">{e.n}</span>
            <span className="text-[12px] font-bold leading-tight">{e.label}</span>
            <span className="text-[10.5px] text-mute">{e.where}</span>
          </Ext>
        ))}
      </div>

      <details className="card space-y-3 p-4 text-sm">
        <summary className="font-bold">ช่วยฉันหน่อย · หลงทาง รถผิดขบวน หรือเน็ตหลุด</summary>
        <p>{st.day?'จุดนัดวันนี้ · '+day.meetups.join(' · '):'นอกช่วงทริป · ตรวจวันและที่พักก่อนใช้'}</p>
        {[
          ['หลงทางหรือพลัดหลง','หยุดในจุดที่ปลอดภัย ส่งตำแหน่งจากปุ่มด้านบนแล้วตกลงจุดนัดเดียวกัน','I am separated from my family. Could you help me call them?'],
          ['ขึ้นรถผิด','ให้เจ้าหน้าที่ดูตั๋วและปลายทาง ถามจุดเปลี่ยนก่อนลง','Where should I change to get back on my route?'],
          ['พลาดรถ','ตรวจรอบใหม่และสิทธิ์ตั๋วก่อนขึ้น '+(st.day?day.ifBroken.slow:''),'Is my ticket valid on the next service?'],
          ['ไม่มีเน็ตหรือแบตใกล้หมด','จดที่พักด้านล่าง เปิดคู่มือที่บันทึกไว้ และเช็กรอบจากจอสถานี','Could you write down the next departure and platform?'],
          ['กระเป๋าหาย','จดเวลา เลขขบวนและจุดที่เห็นล่าสุด ติดต่อเจ้าหน้าที่','Where is the lost property office?'],
          ['อากาศไม่ดี','ดูประกาศปิดเส้นทางก่อนเดินต่อ '+(st.day?day.ifBroken.weather:''),'Which routes are open today?'],
          ['กลับที่พัก','ตรวจชื่อที่พักด้านล่างแล้วยื่นที่อยู่ให้เจ้าหน้าที่','How can I get to this address?'],
        ].map(([q,a,line])=><details key={q}><summary>{q}</summary><p>{a}</p><button className="text-left text-lg font-bold" onClick={()=>open({kind:'show',text:line,title:q})}>{line} ›</button></details>)}
      </details>
      <button onClick={() => open({ kind: 'family' })} className="flex w-full items-center gap-3 rounded-2xl bg-gold/15 p-4 text-left">
        <Heart size={22} className="text-gold" />
        <span className="flex-1"><span className="block font-extrabold">การ์ดคุณแม่ · ถ้าพลัดหลง</span><span className="text-[12.5px] text-mute dark:text-white/55">เปิดเต็มจอ ยื่นให้เจ้าหน้าที่</span></span>
        <ChevronRight size={18} />
      </button>

      <div className="card p-4">
        <div className="flex items-center gap-2 text-[12px] font-bold text-mute"><Home size={15} /> คืนนี้พักที่</div>
        <div className="mt-1 font-extrabold">{stay.name}</div>
        <div className="text-[13px] text-mute dark:text-white/55">{stay.address}</div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Ext href={gHome(stay)} className="btn btn-primary h-11 px-2 text-[13px]"><Navigation size={15} /> นำทาง</Ext>
          <Ext href={tel(stay.phone)} className="btn btn-soft h-11 px-2 text-[13px]"><Phone size={15} /> โทร</Ext>
          <button className="btn btn-soft h-11 px-2 text-[13px]" onClick={() => open({ kind: 'show', title: 'พาไปที่นี่', text: `${stay.name}\n${stay.address}` })}><Maximize2 size={15} /> แสดง</button>
        </div>
      </div>

      <div className="card divide-y divide-black/5 dark:divide-white/5">
        {EMBASSIES.map((e) => (
          <div key={e.name} className="flex items-center gap-3 p-4">
            <Building2 size={20} className="shrink-0 text-forest dark:text-emerald-300" />
            <div className="min-w-0 flex-1"><div className="text-[14px] font-bold leading-tight">{e.name}</div><div className="text-[12px] text-mute dark:text-white/55">{e.address}</div></div>
            <Ext href={tel(e.phone)} className="btn btn-soft h-10 shrink-0 px-3 text-[12.5px]">{e.display}</Ext>
          </div>
        ))}
      </div>

      <div>
        <div className="mb-2 px-1 text-[13px] font-extrabold">ประโยคขอความช่วยเหลือ</div>
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {MEDICAL_PHRASES.map((m) => (
            <div key={m.lang} className="flex items-center gap-3 p-3.5">
              <span className="w-8 shrink-0 text-[12px] font-black text-mute">{m.lang}</span>
              <span className="flex-1 text-[14px] font-semibold">{m.text}</span>
              {canSpeak() && <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/5 dark:bg-white/10" aria-label="ฟังเสียง" onClick={() => speak(m.text, m.lang === 'DE' ? 'de-CH' : m.lang === 'FR' ? 'fr-FR' : 'en-GB')}><Volume2 size={17} /></button>}
              <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/5 dark:bg-white/10" aria-label="แสดงตัวใหญ่" onClick={() => open({ kind: 'show', text: m.text, title: 'ช่วยด้วย' })}><Maximize2 size={16} /></button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 px-1 text-[13px] font-extrabold">ถ้าเกิดเหตุ…</div>
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {WHAT_IF.map((w, i) => (
            <button key={w.q} onClick={() => setWhatIf(whatIf === i ? null : i)} className="block w-full px-4 py-3 text-left">
              <div className="flex items-center justify-between gap-2 text-[14.5px] font-bold">{w.q}<ChevronRight size={16} className={cx('shrink-0 text-mute transition-transform', whatIf === i && 'rotate-90')} /></div>
              {whatIf === i && <div className="mt-1.5 text-[13.5px] leading-relaxed text-mute dark:text-white/65">{w.a}</div>}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ FAMILY CARD */
function FamilyCard() {
  const phone = useStore((s) => s.settings.sonPhone)
  const now = useNow(300)
  const st = tripStatus(now)
  const stay = stayById((st.day ?? DAYS[0]).stayId)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-white text-ink animate-in" role="dialog" aria-modal="true">
      <div className="mx-auto max-w-xl px-5 pb-10 safe-top">
        <button onClick={close} className="mt-3 flex h-11 items-center gap-1 text-[15px] font-bold text-forest"><ArrowLeft size={20} /> ปิด</button>
        <div className="mt-2 rounded-3xl bg-swiss p-5 text-white">
          <div className="text-[28px] font-black leading-tight">Please help me</div>
          <p className="mt-2 text-[20px] font-semibold leading-snug">{FAMILY_CARD.en}</p>
          <p className="mt-3 text-[18px] leading-snug text-white/90">{FAMILY_CARD.de}</p>
          <p className="mt-1 text-[18px] leading-snug text-white/90">{FAMILY_CARD.fr}</p>
        </div>
        <div className="mt-4 rounded-3xl border-4 border-forest p-5 text-center">
          <div className="text-[14px] font-bold text-mute">My son · Mein Sohn · Mon fils</div>
          {phone ? (
            <a href={tel(phone)} className="mt-1 block text-[34px] font-black tracking-wide text-forest">{phone}</a>
          ) : (
            <div className="mt-2 text-[16px] font-bold text-swiss">ยังไม่ได้ใส่เบอร์ลูก · ใส่ในหน้าตั้งค่า</div>
          )}
        </div>
        <div className="mt-4 rounded-3xl bg-glacier p-5">
          <div className="text-[14px] font-bold text-mute">Hotel tonight</div>
          <div className="mt-1 text-[20px] font-extrabold leading-tight">{stay.name}</div>
          <div className="text-[17px]">{stay.address}</div>
        </div>
        <div className="mt-5">
          <div className="text-[18px] font-extrabold">ถ้าหลงกับลูก ทำแบบนี้</div>
          <ol className="mt-2 space-y-2">
            {FAMILY_CARD.steps.map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-[20px] font-bold"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-white">{i + 1}</span>{s}</li>
            ))}
          </ol>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button onClick={() => void shareMyLocation(stay)} className="btn h-16 bg-forest text-[17px] text-white"><MapPinned size={22} /> ส่งตำแหน่ง</button>
          <Ext href={gHome(stay)} className="btn h-16 bg-gold text-[17px] text-white"><Home size={22} /> กลับที่พัก</Ext>
        </div>
        <Ext href={tel('112')} className="btn btn-red mt-2 h-14 w-full text-[18px]"><Phone size={20} /> ฉุกเฉิน 112</Ext>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ SHOW THIS */
function ShowThis({ text, title }: { text: string; title?: string }) {
  const [big, setBig] = useState(true)
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-white text-ink animate-in" role="dialog" aria-modal="true">
      <div className="flex items-center justify-between px-4 pt-3 safe-top">
        <button onClick={close} className="flex h-11 items-center gap-1 text-[15px] font-bold text-forest"><ArrowLeft size={20} /> ปิด</button>
        <button onClick={() => setBig((b) => !b)} className="h-11 px-3 text-[14px] font-bold text-mute">{big ? 'ตัวเล็กลง' : 'ตัวใหญ่ขึ้น'}</button>
      </div>
      {title && <div className="px-6 text-[14px] font-bold text-mute">{title}</div>}
      <div className="flex flex-1 items-center overflow-y-auto px-6 pb-10">
        <p className={cx('whitespace-pre-line font-extrabold leading-snug', big ? 'text-[34px]' : 'text-[24px]')}>{text}</p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ WEBCAMS */
function Webcams({ ids }: { ids: string[] }) {
  const list = ids.length ? WEBCAMS.filter((w) => ids.includes(w.id)) : WEBCAMS
  const others = WEBCAMS.filter((w) => !list.includes(w))
  return (
    <div className="space-y-3">
      <div className="card divide-y divide-black/5 dark:divide-white/5">
        {list.map((w) => <CamRow key={w.id} w={w} />)}
      </div>
      <div className="rounded-2xl bg-glacier/60 p-3.5 dark:bg-white/5">
        <div className="mb-1.5 text-[12.5px] font-bold">อ่านภาพจากกล้อง</div>
        {SKY_RULES.slice(0, 5).map((r) => (
          <div key={r.sky} className="flex items-center gap-2 py-0.5 text-[12.5px]">
            <span className={cx('h-2 w-2 shrink-0 rounded-full', r.tone === 'go' ? 'bg-emerald-500' : r.tone === 'wait' ? 'bg-amber-400' : 'bg-swiss')} />
            <span className="flex-1">{r.sky}</span><b>{r.action}</b>
          </div>
        ))}
      </div>
      {others.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer px-4 py-3 text-[14px] font-bold">กล้องอื่น ๆ ({others.length})</summary>
          <div className="divide-y divide-black/5 dark:divide-white/5">{others.map((w) => <CamRow key={w.id} w={w} />)}</div>
        </details>
      )}
      <p className="px-1 text-center text-[11.5px] text-mute dark:text-white/45">กล้องเปิดในเว็บของผู้ให้บริการ · ดูหลังฟ้าสว่าง (~08:15)</p>
    </div>
  )
}

function CamRow({ w }: { w: (typeof WEBCAMS)[number] }) {
  return (
    <Ext href={w.url} className="flex items-center gap-3 px-4 py-3.5">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest text-white"><Video size={18} /></span>
      <span className="min-w-0 flex-1"><span className="block font-bold">{w.name}</span><span className="text-[12.5px] text-mute dark:text-white/55">{w.use}</span></span>
      <ExternalLink size={16} className="text-mute" />
    </Ext>
  )
}

/* ------------------------------------------------------------------ OFF PLAN */
const OP_ICON: Record<string, LucideIcon> = { cloud: Cloud, train: TrainFront, clock: Clock, snow: Snowflake, battery: BatteryLow, ban: Ban, rain: CloudRain, home: Home }

function OffPlan() {
  const now = useNow(60)
  const st = tripStatus(now)
  const [dayN, setDayN] = useState(st.day?.n ?? 1)
  const [reason, setReason] = useState<OffPlanId | null>(null)
  const day = dayByN(dayN)
  return (
    <div>
      {!st.day && (
        <div className="no-scrollbar -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1">
          {DAYS.map((d) => <button key={d.n} onClick={() => setDayN(d.n)} className={cx('h-9 shrink-0 rounded-full px-3 text-[13px] font-bold', dayN === d.n ? 'bg-forest text-white' : 'bg-black/[0.05] dark:bg-white/[0.07]')}>วัน {d.n}</button>)}
        </div>
      )}
      {!reason ? (
        <>
          <p className="mb-3 text-[14px] text-mute dark:text-white/60">วันที่ {day.n} · {day.title} — เกิดอะไรขึ้น?</p>
          <div className="grid grid-cols-2 gap-2">
            {OFF_PLAN.map((r) => {
              const I = OP_ICON[r.icon] ?? Cloud
              return (
                <button key={r.id} onClick={() => setReason(r.id)} className="card flex flex-col items-start gap-2 p-4 text-left active:scale-[0.98]">
                  <I size={22} className="text-forest dark:text-emerald-300" />
                  <span className="text-[14.5px] font-bold leading-tight">{r.label}</span>
                </button>
              )
            })}
          </div>
        </>
      ) : (
        <>
          <button onClick={() => setReason(null)} className="mb-3 flex items-center gap-1 text-[13.5px] font-bold text-forest dark:text-emerald-300"><ArrowLeft size={16} /> เลือกเหตุใหม่</button>
          <OffPlanResult day={day} reason={reason} now={now} />
        </>
      )}
    </div>
  )
}

/** "We are N minutes behind": the app re-plans the rest of today. */
function SlowReplan({ day, now }: { day: Day; now: number }) {
  if (tripStatus(now).day?.n !== day.n) return null
  const st = getState()
  const v = todayView(day, now, st)
  const cur = v.current
  // in the middle of something: it runs over; otherwise we will reach the next departure late
  const ev = cur ?? v.next
  if (!ev) return null
  const aboard = !!cur?.depart
  const mode = cur ? 'extend' : 'late'
  const apply = (min: number) => {
    addAdjust(day.n, { from: ev.id, at: nowMs(), mode, delay: min })
    toast(`ปรับแผนแล้ว · ช้ากว่าเดิม ${min} นาที`)
    close()
    go('today')
  }
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em] text-gold"><WandSparkles size={14} /> ให้แอปปรับแผนที่เหลือของวันนี้</div>
      <div className="mt-1 text-[14px]">{aboard ? `รถ ${ev.start} ${ev.title} ช้ากี่นาที?` : `ตอนนี้ (${ev.start} ${ev.title}) ช้ากว่าแผนประมาณเท่าไร?`}</div>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {[15, 30, 45, 60].map((m) => <button key={m} className="btn btn-soft h-11 text-[14px]" onClick={() => apply(m)}>+{m}′</button>)}
      </div>
      <div className="mt-2 text-[12px] text-mute dark:text-white/55">แอปจะย่นจุดที่ยืดหยุ่นได้ แนะนำจุดที่ควรข้าม และบอกว่ายังทันรถขบวนถัดไปไหม · ยกเลิกได้ทุกเมื่อ</div>
    </div>
  )
}

/** Pick the departure that was missed: Today then shows live alternatives and re-plans. */
function MarkMissed({ day, now }: { day: Day; now: number }) {
  if (tripStatus(now).day?.n !== day.n) return null
  const state = getState()
  const candidates = timedEvents(day, state).filter((e) => e.depart && e.s <= now && e.s >= now - 3 * 3600000 && !state.board[e.id] && !state.done[e.id]).reverse()
  const list = candidates.slice(0, 3)
  if (!list.length) return <Advice title="ยังไม่มีขบวนที่พลาด">ถ้าคาดว่าจะไม่ทันขบวนถัดไป ให้ค้นรอบอื่นก่อน และกดพลาดรถเมื่อถึงเวลาออกจริง</Advice>
  return (
    <div className="card p-4">
      <div className="text-[12px] font-bold uppercase tracking-[0.12em] text-gold">พลาดขบวนไหน?</div>
      <div className="mt-2 space-y-2">
        {list.map((e) => (
          <button key={e.id} className="btn btn-soft h-11 w-full justify-start text-[14px]" onClick={() => { markBoard(e.id, 'missed'); close(); go('today') }}>
            <TrainFront size={16} /> {e.start} {e.title}
          </button>
        ))}
      </div>
      <div className="mt-2 text-[12px] text-mute dark:text-white/55">เลือกเฉพาะขบวนที่พลาดจริง · หน้า Today จะแสดงทางเลือกจากตารางที่ค้นได้</div>
    </div>
  )
}

function Advice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-4">
      <div className="text-[12px] font-bold uppercase tracking-[0.12em] text-gold">{title}</div>
      <div className="mt-1 text-[14.5px] leading-relaxed">{children}</div>
    </div>
  )
}

function OffPlanResult({ day, reason, now }: { day: Day; reason: OffPlanId; now: number }) {
  const planB = useStore((s) => s.planB)
  const stay = stayById(day.stayId)
  const plans = PLAN_B.filter((p) => p.applies.includes(day.n))
  const nextDeparture = timedEvents(day, getState()).find((e) => e.depart && e.s > now)
  const weatherish = reason === 'sky' || reason === 'rain' || reason === 'closed'
  return (
    <div className="space-y-3">
      {weatherish && (
        <>
          <Advice title="คำแนะนำวันนี้">{day.ifBroken.weather}</Advice>
          {day.webcams.length > 0 && <button className="btn btn-soft w-full" onClick={() => open({ kind: 'webcams', ids: day.webcams })}><Video size={17} /> เช็กกล้องสดก่อนตัดสินใจ</button>}
          <Ext href={METEO} className="btn btn-ghost w-full">MeteoSwiss <ExternalLink size={14} /></Ext>
        </>
      )}
      {reason === 'missed' && (
        <>
          {nextDeparture && <Advice title="ขบวนถัดไปตามแผน">{nextDeparture.start} {nextDeparture.title} · ยังไม่ถือว่าพลาด</Advice>}
          <MarkMissed day={day} now={now} />

          <Ext href={SBB} className="btn btn-primary w-full"><TrainFront size={17} /> เปิด SBB หารอบใหม่</Ext>
        </>
      )}
      {reason === 'slow' && (
        <>
          <SlowReplan day={day} now={now} />
          <Advice title="ช้ากว่าแผน">{day.ifBroken.slow}</Advice>
        </>
      )}
      {(reason === 'tired' || reason === 'cold') && (
        <>
          <Advice title={reason === 'cold' ? 'หนาวมาก' : 'เหนื่อย'}>{day.ifBroken.tired}</Advice>
          <Advice title="ทางเลือกง่ายสำหรับคุณแม่">{day.mom.easy}</Advice>
          <Advice title="จุดอุ่น / ที่นั่งรอ">{day.mom.warm} · {day.mom.wait}</Advice>
        </>
      )}
      {reason === 'home' && (
        <>
          <Advice title="กลับที่พัก">{stay.name} · {stay.fromStation}</Advice>
          <div className="grid grid-cols-2 gap-2">
            <Ext href={gTransitHere(stay.station)} className="btn btn-primary"><TrainFront size={17} /> รถไปสถานี {stay.station}</Ext>
            <Ext href={gWalk(stay)} className="btn btn-soft"><Navigation size={17} /> เดินไปที่พัก</Ext>
          </div>
        </>
      )}
      {(weatherish || reason === 'tired' || reason === 'cold') && plans.length > 0 && (
        <div>
          <div className="mb-2 mt-2 px-1 text-[13px] font-extrabold">แผนสำรองที่ใช้กับวันนี้ได้</div>
          <div className="space-y-2">
            {plans.map((p) => {
              const on = planB[day.n] === p.id
              return (
                <div key={p.id} className={cx('card p-4', on && 'ring-2 ring-gold')}>
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/15 text-[13px] font-extrabold text-gold">{p.id}</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-extrabold">{p.title}</div>
                      <div className="text-[12.5px] text-mute dark:text-white/55">{p.when}</div>
                      <div className="mt-1.5 text-[13px]"><b>ผลกระทบ:</b> {p.impact}</div>
                      <div className="text-[13px]"><b>กระเป๋า:</b> {p.bags} · <b>ค่าใช้จ่าย:</b> {p.cost}</div>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button className="btn btn-soft h-10 text-[13px]" onClick={() => { close(); go(`planb/${p.id}`) }}>ดูรายละเอียด</button>
                    {on ? (
                      <button className="btn btn-ghost h-10 text-[13px]" onClick={() => { setPlanB(day.n, null); toast('กลับไปใช้แผนเดิมแล้ว') }}>ยกเลิกแผนนี้</button>
                    ) : (
                      <button className="btn btn-primary h-10 text-[13px]" onClick={() => { setPlanB(day.n, p.id); toast(`ใช้แผน ${p.id} แล้ว · หน้า Today อัปเดตแล้ว`); close() }}>ใช้แผนนี้</button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
      {day.backups.length > 0 && (
        <div className="rounded-2xl bg-glacier/60 p-4 text-[13.5px] dark:bg-white/5">
          <div className="mb-1 font-bold">ทางเลือกอื่นของวันนี้</div>
          <ul className="space-y-1">{day.backups.map((b) => <li key={b}>• {b}</li>)}</ul>
        </div>
      )}
      <button className="btn btn-soft w-full" onClick={() => open({ kind: 'ask', q: `วันที่ ${day.n}: ${OFF_PLAN.find((r) => r.id === reason)?.label} ควรทำยังไงดี` })}><Sparkles size={17} className="text-gold" /> ถาม ALPEN เพิ่ม</button>
    </div>
  )
}

/* ------------------------------------------------------------------ ASK */
const SUGGEST = ['ตอนนี้ต้องทำอะไร', 'รถขบวนต่อไปกี่โมง', 'นั่งฝั่งไหนวิวดี', 'ห้องน้ำใกล้สุด', 'คืนนี้พักที่ไหน', 'แผนสำรองวันนี้', '20 ฟรังก์กี่บาท', 'คุณแม่เหนื่อย ทำไงดี', 'พาสครอบคลุมอะไร']

function Ask({ initial }: { initial?: string }) {
  const chat = useStore((s) => s.chat)
  const ai = useStore((s) => s.settings)
  const ready = ai.aiProvider === 'openrouter' ? !!ai.orKey : !!ai.apiKey
  const providerName = ai.aiProvider === 'openrouter' ? 'OpenRouter' : 'Claude'
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState('')
  const ctrl = useRef<AbortController | null>(null)
  const end = useRef<HTMLDivElement>(null)
  const clock=useNow(30)
  const state=useStore(s=>s)
  const day=tripStatus(clock).day
  const view=day&&todayView(day,clock,state)
  const [screen,walkId]=useRoute()
  const tour=screen==='walk' && walkId ? walkById(walkId) : undefined
  const local:Record<string,string>={}
  if(tour&&ai.guidance==='guided'){
    const {walk,day:tourDay}=tour
    const a=activities[walk.id]?.[0]
    local['ที่นี่มีอะไรให้ดู']=[walk.title,observe[walk.id],walk.story?.text].filter(Boolean).join('\n')
    if(a)local['กิจกรรมที่นี่ราคาเท่าไหร่']=[a[0],a[2],a[3],a[4]].join('\n')
    local['จุดพักของวันนี้']=[tourDay.title,tourDay.mom.warm,tourDay.mom.wait,tourDay.mom.toilets].join('\n')
  }
  const guided=ai.guidance==='guided'&&day ? (view?.current?.depart ? [questions[0],questions[1],questions[2]] : questions) : []
  const sentInitial = useRef(false)

  const push = (m: ChatMsg) => setState((s) => ({ ...s, chat: [...s.chat, m].slice(-40) }))

  const send = async (q: string) => {
    const question = q.trim()
    if (!question || busy) return
    setText('')
    const userMsg: ChatMsg = { role: 'user', text: question, ts: Date.now() }
    push(userMsg)
    if(Object.hasOwn(local,question)){
      push({role:'assistant',text:local[question],ts:Date.now(),src:'offline'})
      return
    }
    const online = navigator.onLine
    if (questions.includes(question) || !ready || !online) {
      push({ role: 'assistant', text: offlineAnswer(question, nowMs()), ts: Date.now(), src: 'offline' })
      return
    }
    setBusy(true)
    setLive('')
    const c = new AbortController()
    ctrl.current = c
    try {
      const history = [...chat.slice(-12), userMsg]
      const opts = { web: ai.webSearch, onText: setLive, signal: c.signal }
      const r = ai.aiProvider === 'openrouter' ? await askOpenRouter(history, ai.orKey, ai.orModel, nowMs(), opts) : await askClaude(history, ai.apiKey, nowMs(), opts)
      push({ role: 'assistant', text: r.text || offlineAnswer(question, nowMs()), ts: Date.now(), src: r.text ? ai.aiProvider : 'offline', web: r.text ? r.web : undefined })
    } catch (e) {
      const msg = aiError(e, ai.aiProvider)
      push({ role: 'assistant', text: `${offlineAnswer(question, nowMs())}\n\n(${msg})`, ts: Date.now(), src: 'offline' })
    } finally {
      setBusy(false)
      setLive('')
      ctrl.current = null
    }
  }

  useEffect(() => {
    if (initial && !sentInitial.current) {
      sentInitial.current = true
      send(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial])

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [chat.length, live])

  useEffect(() => () => ctrl.current?.abort(), [])

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1 space-y-3 pb-3">
        {chat.length === 0 && (
          <div className="rounded-2xl bg-glacier/60 p-4 text-[14px] leading-relaxed dark:bg-white/5">
            สวัสดีครับ ผมรู้แผนทริปทั้ง 7 วัน ถามได้เลย เช่น รถขบวนต่อไป ห้องน้ำ ที่พัก แผนสำรอง แปลงเงิน
            <div className="mt-2 text-[12.5px] text-mute dark:text-white/55">{ready ? `เชื่อมต่อ ${providerName} แล้ว · รู้เวลา แผนวันนี้${ai.gps && ai.aiLocation ? ' และตำแหน่งของคุณ' : ''} · ออฟไลน์จะตอบจากข้อมูลในเครื่อง` : 'โหมดออฟไลน์ · ตอบจากข้อมูลทริปในเครื่อง (ใส่ API key ในตั้งค่าเพื่อถามอะไรก็ได้)'}</div>
          </div>
        )}
        {chat.map((m, i) => <Bubble key={i} m={m} />)}
        {busy && (
          <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[14.5px] leading-relaxed shadow-sm dark:bg-night-2">
            {live ? <span className="whitespace-pre-line">{live}</span> : <span className="flex items-center gap-2 text-mute"><Loader2 size={16} className="animate-spin" /> กำลังคิด…</span>}
          </div>
        )}
        <div ref={end} />
      </div>
      <div className="sticky bottom-0 -mx-5 border-t border-black/5 bg-snow px-5 pt-2 dark:border-white/5 dark:bg-night">
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 pb-2">
          {ready && (
            <button
              onClick={() => { setState((s) => ({ ...s, settings: { ...s.settings, webSearch: !s.settings.webSearch } })); toast(ai.webSearch ? 'ปิดค้นเว็บ' : 'เปิดค้นเว็บ · ตอบเรื่องที่เปลี่ยนบ่อยได้ดีขึ้น (มีค่าใช้จ่ายเพิ่ม)') }}
              aria-pressed={ai.webSearch}
              className={cx('flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[12.5px] font-bold', ai.webSearch ? 'bg-sky-600 text-white' : 'bg-black/[0.05] text-mute dark:bg-white/[0.08] dark:text-white/60')}
            >
              <Globe size={13} /> ค้นเว็บ{ai.webSearch ? ' เปิด' : ''}
            </button>
          )}
          {[...Object.keys(local),...(tour?[]:guided),...SUGGEST].map((s) => <button key={s} onClick={() => send(s)} disabled={busy} className="h-8 shrink-0 rounded-full bg-black/[0.05] px-3 text-[12.5px] font-semibold disabled:opacity-50 dark:bg-white/[0.08]">{s}</button>)}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(text) }} className="flex items-end gap-2 pb-1">
          {chat.length > 0 && !busy && (
            <button type="button" onClick={() => { void confirmAsk('ล้างแชททั้งหมด?', 'ล้าง').then((ok) => ok && setState((s) => ({ ...s, chat: [] }))) }} className="grid h-12 w-10 shrink-0 place-items-center text-mute" aria-label="ล้างแชท"><Trash2 size={18} /></button>
          )}
          <textarea
            rows={1}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text) } }}
            placeholder="ถามอะไรก็ได้เกี่ยวกับทริป…"
            className="max-h-32 min-h-12 flex-1 resize-none rounded-2xl border border-black/10 bg-white px-4 py-3 text-[16px] outline-none focus:border-forest dark:border-white/10 dark:bg-night-2"
          />
          {busy ? (
            <button type="button" onClick={() => ctrl.current?.abort()} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-black/10 dark:bg-white/15" aria-label="หยุด"><StopCircle size={20} /></button>
          ) : (
            <button type="submit" disabled={!text.trim()} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-forest text-white disabled:opacity-40" aria-label="ส่ง"><Send size={19} /></button>
          )}
        </form>
      </div>
    </div>
  )
}

function Bubble({ m }: { m: ChatMsg }) {
  const [speaking, setSpeaking] = useState(false)
  if (m.role === 'user') return <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-forest px-4 py-2.5 text-[14.5px] text-white">{m.text}</div>
  return (
    <div className="max-w-[90%]">
      <div className="rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[14.5px] leading-relaxed shadow-sm dark:bg-night-2">
        <span className="whitespace-pre-line">{m.text}</span>
      </div>
      <div className="mt-1 flex items-center gap-2 px-1 text-[11px] text-mute dark:text-white/45">
        <span>{m.src === 'claude' ? 'Claude' : m.src === 'openrouter' ? 'OpenRouter' : 'ออฟไลน์ · จากแผนทริป'}{m.src && m.src !== 'offline' ? (m.web ? ' · ค้นเว็บ' : ' · อิงข้อมูลทริป') : ''}</span>
        {canSpeak() && (
          <button className="flex items-center gap-0.5 font-bold" onClick={() => { if (speaking) { stopSpeak(); setSpeaking(false) } else { speak(m.text, 'th-TH', () => setSpeaking(false)); setSpeaking(true) } }}>
            {speaking ? <Square size={11} /> : <Play size={11} />} {speaking ? 'หยุด' : 'อ่านออกเสียง'}
          </button>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ SIM */
const PRESETS: { label: string; date: string; time: string; sub: string }[] = [
  { label: 'คืนก่อนบิน', date: '2026-12-25', time: '21:00', sub: 'เช็กลิสต์ก่อนนอน' },
  { label: 'วันที่ 1 · เช้า', date: '2026-12-26', time: '07:30', sub: 'สรุปเช้า · ก่อนถึงสนามบิน' },
  { label: 'วันที่ 1 · 09:50', date: '2026-12-26', time: '09:50', sub: 'รถไฟเพิ่งออก → ถามว่าขึ้นแล้วหรือยัง' },
  { label: 'วันที่ 1 · 15:38', date: '2026-12-26', time: '15:38', sub: 'Gruyères ใกล้เวลาต้องออก (สีส้ม)' },
  { label: 'วันที่ 2 · 11:50', date: '2026-12-27', time: '11:50', sub: 'บน Gornergrat ต้องลงภายใน 12:05' },
  { label: 'วันที่ 3 · 14:30', date: '2026-12-28', time: '14:30', sub: 'เดินเล่นตลาดคริสต์มาส Colmar' },
  { label: 'วันที่ 4 · 16:00', date: '2026-12-29', time: '16:00', sub: 'Blausee' },
  { label: 'วันที่ 6 · 23:40', date: '2026-12-31', time: '23:40', sub: 'นับถอยหลังปีใหม่ Luzern' },
  { label: 'วันที่ 7 · 13:00', date: '2027-01-01', time: '13:00', sub: 'ก่อนไปสนามบิน' },
]

function Sim() {
  const sim = useStore((s) => s.sim)
  const now = useNow(1)
  const p = zParts(now)
  const [date, setDate] = useState(p.date)
  const [time, setTime] = useState(fmtClock(now))
  const label = useMemo(() => `${thDate(p.date)} ${fmtClock(now, true)}`, [p.date, now])
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-forest p-4 text-white">
        <div className="text-[12px] font-bold text-gold">{sim.on ? 'กำลังจำลอง · เวลาสวิส' : 'เวลาจริง · เวลาสวิส'}</div>
        <div className="mt-0.5 text-[28px] font-extrabold tabular-nums">{label}</div>
        {sim.on && (
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {[-60, -15, 15, 60].map((m) => <button key={m} onClick={() => shiftSim(m)} className="h-10 rounded-xl bg-white/15 text-[13px] font-bold">{m > 0 ? '+' : '−'}{Math.abs(m) >= 60 ? `${Math.abs(m) / 60} ชม.` : `${Math.abs(m)} น.`}</button>)}
          </div>
        )}
      </div>
      <div className="space-y-2">
        {PRESETS.map((pr) => (
          <button key={pr.label} onClick={() => { startSim(zEpoch(pr.date, pr.time)); close(); go('today'); toast(`จำลอง ${pr.label}`) }} className="card flex w-full items-center gap-3 p-3.5 text-left">
            <Play size={16} className="shrink-0 text-gold" />
            <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-bold">{pr.label}</span><span className="text-[12.5px] text-mute dark:text-white/55">{pr.sub}</span></span>
          </button>
        ))}
      </div>
      <div className="card p-4">
        <div className="text-[13px] font-bold">กำหนดเอง (เวลาสวิส)</div>
        <div className="mt-2 flex gap-2">
          <input type="date" value={date} min="2026-12-20" max="2027-01-03" onChange={(e) => setDate(e.target.value)} className="h-11 min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3 dark:border-white/10 dark:bg-night-2" />
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-11 w-28 rounded-xl border border-black/10 bg-white px-3 dark:border-white/10 dark:bg-night-2" />
        </div>
        <button className="btn btn-primary mt-3 w-full" onClick={() => { if (!date || !time) return; startSim(zEpoch(date, time)); close(); go('today') }}>เริ่มจำลอง</button>
      </div>
      {sim.on && <button className="btn btn-red w-full" onClick={() => { stopSim(); close(); toast('กลับสู่เวลาจริงแล้ว') }}>ปิดโหมดจำลอง · กลับเวลาจริง</button>}
      <p className="text-center text-[11.5px] text-mute dark:text-white/45">ข้อมูลที่เปลี่ยนระหว่างจำลองอยู่ในหน่วยความจำเท่านั้น · ออกโหมดจำลองแล้วจะกลับสู่ข้อมูลจริง</p>
    </div>
  )
}
