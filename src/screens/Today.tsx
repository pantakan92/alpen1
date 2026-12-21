import { LaunchTour,WindowGuide } from '../components/Tour'
import {rail} from '../lib/tour'
import { TravelSteps } from '../components/Companion'
import { OfflineCheck, SpareTime } from '../components/Field'
import { defaultMode, walkPlan } from '../lib/walkPlan'
import { useMemo, useState } from 'react'
import {
  Navigation, Camera, Ticket, TrainFront, Home, Shuffle, CheckCircle2, AlertTriangle, ChevronRight, Sunrise, Sunset, Moon,
  Backpack, Clock, MapPin, Plane, CalendarClock, FlaskConical, Footprints, Heart, Sparkles, Info, CircleDot, Check, XCircle, MapPinned,
  Armchair, RotateCcw, WandSparkles, LocateFixed, Scissors,
} from 'lucide-react'
import { DAYS, walkById, type Day } from '../data'
import { stayById, FLIGHTS } from '../data/places'
import { PLAN_B, MISSED } from '../data/planb'
import { COUNTDOWN, DOCUMENTS, NIGHT_CHECK } from '../data/reference'
import { useNow, nowMs } from '../lib/clock'
import { todayView, tripStatus, urgency, isMorning, baseEvents, type TimedEvent } from '../lib/engine'
import { getState, useStore, markBoard, markDone, toggleCheck, setPlanB, dismiss, addAdjust, clearAdjust, setSetting } from '../lib/store'
import { summarize, lateNow, HEADWAY_NOTE } from '../lib/replan'
import { seatFor } from '../lib/seat'
import { currentFix, useGeoWhen, freshFix, distance, walkMinutes, fmtDist, placeCoord, enableGps } from '../lib/geo'
import type { LiveConn } from '../lib/sbb'
import { fmtClock, fmtDur, zEpoch, bkkClock, thDate, daysBetween } from '../lib/time'
import { gWalk, gSearch, gTransit, gTransitHere, SBB } from '../lib/links'
import { go } from '../lib/router'
import { gHome, shareMyLocation } from '../lib/share'
import { open, toast } from '../lib/bus'
import { WeatherCard } from '../components/Weather'
import { usableService } from '../lib/service'
import LiveTrain from '../components/LiveTrain'
import CalendarCard from '../components/CalendarCard'
import AltitudeCard from '../components/AltitudeCard'
import { KIND_ICON, KIND_LABEL, Section, Ext, Photo, Check as CheckRow, URG_STYLE, Ring, cx } from '../components/ui'

export default function Today() {
  const now = useNow(10)
  const st = tripStatus(now)
  const sim = useStore((s) => s.sim.on)
  return (
    <div className="pb-6">
      {sim && <SimBanner now={now} />}
      {st.phase === 'pre' && <PreTrip now={now} daysToGo={st.daysToGo} zDate={st.zDate} />}
      {st.phase === 'trip' && st.day && <TripDay day={st.day} now={now} />}
      {st.phase === 'post' && <PostTrip />}
    </div>
  )
}

/** Departures we can look up in the live Swiss timetable. */
export const liveable = (e: TimedEvent) => !!(e.depart && e.from && e.to && (e.kind === 'train' || e.kind === 'bus' || e.kind === 'lift'))

function SimBanner({ now }: { now: number }) {
  return (
    <button onClick={() => open({ kind: 'sim' })} className="flex w-full items-center justify-center gap-2 bg-gold px-4 py-1.5 text-[12px] font-bold text-white">
      <FlaskConical size={14} /> โหมดจำลองเวลา · {thDate(new Date(now).toISOString().slice(0, 10))} {fmtClock(now)} (สวิส) · แตะเพื่อเปลี่ยน
    </button>
  )
}

/* ------------------------------------------------------------------ PRE TRIP */

function PreTrip({ now, daysToGo, zDate }: { now: number; daysToGo: number; zDate: string }) {
  const checks = useStore((s) => s.checks)
  const todo = COUNTDOWN.map((c, i) => ({ ...c, key: `cd:${i}` }))
  const open1 = todo.filter((t) => !checks[t.key])
  const nightKey = Object.keys(NIGHT_CHECK).find((d) => d === zDate)
  const flightIn = zEpoch('2026-12-25', '20:00') - now
  return (
    <>
      <div className="relative h-[330px] overflow-hidden">
        <Photo name="zermatt-village" eager className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-b from-forest/30 via-forest/40 to-forest/95" />
        <div className="relative mx-auto flex h-full max-w-xl flex-col justify-end px-5 pb-6 text-white safe-top">
          <div className="text-[12px] font-bold uppercase tracking-[0.2em] text-gold">Swiss Winter · 26.12 – 01.01</div>
          <div className="mt-2 flex items-end gap-3">
            <div className="text-[76px] font-extrabold leading-[0.85] tracking-tighter">{daysToGo}</div>
            <div className="pb-1.5 text-[20px] font-bold leading-tight">
              วัน
              <br />
              <span className="text-white/75 text-[15px] font-semibold">ก่อนถึงสวิส</span>
            </div>
          </div>
          <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-white/85">
            {flightIn > 0 && flightIn < 36 * 3600000
              ? `บิน SQ713 ออก 20:00 (เวลาไทย) อีก ${fmtDur((flightIn) / 60000)} · เตรียมเอกสารให้พร้อม`
              : '7 วัน 5 เมือง 2 ประเทศ · Bern · Zermatt · Colmar · Interlaken · Luzern'}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-xl px-4">
        <div className="-mt-5 card relative z-10 p-4">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-glacier text-forest dark:bg-white/10 dark:text-white">
              <FlaskConical size={22} />
            </div>
            <div className="flex-1">
              <div className="font-extrabold">ลองใช้ก่อนเดินทาง</div>
              <div className="text-[13px] text-mute dark:text-white/55">จำลองเวลาไปวันไหนก็ได้ เพื่อดูหน้า Today ตอนอยู่สวิสจริง</div>
            </div>
          </div>
          <button onClick={() => open({ kind: 'sim' })} className="btn btn-primary mt-3 w-full">
            เปิดโหมดจำลอง
          </button>
        </div>

        <LaunchTour/>
        <CalendarCard className="mt-3" />
        <OfflineCheck/>

        {nightKey && (
          <Section title="คืนนี้ก่อนนอน" kicker="Night checklist">
            <div className="card px-4 py-1.5">
              {NIGHT_CHECK[nightKey].map((t, i) => (
                <CheckRow key={i} on={!!checks[`night:${nightKey}:${i}`]} onChange={() => toggleCheck(`night:${nightKey}:${i}`)}>
                  {t}
                </CheckRow>
              ))}
            </div>
          </Section>
        )}

        <Section title="ต้องทำก่อนบิน" kicker={`เหลือ ${open1.length} รายการ`} action={<button className="text-[13px] font-bold text-forest dark:text-emerald-300" onClick={() => go('kit/checklists')}>ทั้งหมด</button>}>
          <div className="card px-4 py-1.5">
            {todo.map((t) => {
              const late = !checks[t.key] && t.date < zDate
              const today = t.date === zDate
              return (
                <CheckRow
                  key={t.key}
                  on={!!checks[t.key]}
                  onChange={() => toggleCheck(t.key)}
                  sub={
                    <>
                      <span className={cx('font-bold', late ? 'text-swiss' : today ? 'text-gold' : '')}>
                        {late ? 'เลยกำหนด · ' : today ? 'วันนี้ · ' : ''}
                        {thDate(t.date)}
                      </span>{' '}
                      · {t.detail}
                    </>
                  }
                >
                  {t.title}
                </CheckRow>
              )
            })}
          </div>
        </Section>

        <Section title="เอกสารและการจอง" action={<button className="text-[13px] font-bold text-forest dark:text-emerald-300" onClick={() => go('kit/wallet')}>กระเป๋าเอกสาร</button>}>
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            {DOCUMENTS.filter((d) => d.status !== 'done').map((d) => (
              <div key={d.title} className="flex items-start gap-3 px-4 py-3">
                <span className={cx('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', d.status === 'todo' ? 'bg-swiss' : d.status === 'check' ? 'bg-amber-400' : 'bg-sky-500')} />
                <div className="flex-1">
                  <div className="text-[15px] font-semibold">{d.title}</div>
                  <div className="text-[12.5px] text-mute dark:text-white/55">{d.detail}</div>
                </div>
                <span className="chip">{d.status === 'todo' ? 'ยังไม่ทำ' : d.status === 'check' ? 'ตรวจ' : 'จ่ายหน้างาน'}</span>
              </div>
            ))}
            <div className="flex items-center gap-2 px-4 py-3 text-[13px] text-mute dark:text-white/55">
              <CheckCircle2 size={16} className="text-emerald-600" /> เรียบร้อยแล้ว {DOCUMENTS.filter((d) => d.status === 'done').length} รายการ (พาส ตั๋วเครื่องบิน Airbnb ประกัน)
            </div>
          </div>
        </Section>

        <Section title="เส้นทางทั้งทริป" kicker="7 days">
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
            {DAYS.map((d) => (
              <button key={d.n} onClick={() => go(`day/${d.n}`)} className="card relative h-[168px] w-[150px] shrink-0 snap-start overflow-hidden text-left">
                <Photo name={d.heroes[0]} className="absolute inset-0 h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 text-white">
                  <div className="text-[11px] font-bold text-gold">วันที่ {d.n} · {d.dateTh}</div>
                  <div className="mt-0.5 text-[14px] font-extrabold leading-tight">{d.title}</div>
                </div>
              </button>
            ))}
          </div>
        </Section>

        <Section title="เที่ยวบินขาไป">
          <div className="card p-4">
            {FLIGHTS.out.legs.map((l, i) => (
              <div key={l.no} className={cx('flex items-center gap-3', i > 0 && 'mt-3 border-t border-black/5 pt-3 dark:border-white/5')}>
                <Plane size={18} className="text-forest dark:text-emerald-300" />
                <div className="flex-1">
                  <div className="text-[15px] font-bold">
                    {l.from} {l.dep} → {l.to} {l.arr}
                  </div>
                  <div className="text-[12px] text-mute dark:text-white/55">
                    {l.no} · {l.date} · เวลาท้องถิ่น
                  </div>
                </div>
              </div>
            ))}
            <div className="mt-3 rounded-xl bg-glacier/60 px-3 py-2 text-[12.5px] dark:bg-white/5">
              {FLIGHTS.out.bags} · ดูรหัสจองใน Trip Kit
            </div>
          </div>
        </Section>

        <Section title="วันแรกที่ Bern & Gruyères">
          <WeatherCard day={DAYS[0]} />
        </Section>
        <p className="mt-4 px-2 text-center text-[11.5px] text-mute dark:text-white/40">วันที่เหลือ {daysBetween(zDate, '2026-12-26')} วัน · เวลาทั้งหมดในแอปเป็นเวลาสวิส (ช้ากว่าไทย 6 ชม.)</p>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ TRIP DAY */

function TripDay({ day, now }: { day: Day; now: number }) {
  const s = useStore((x) => x)
  const v = useMemo(() => todayView(day, now, s), [day, now, s])
  const pb = s.planB[day.n] ? PLAN_B.find((p) => p.id === s.planB[day.n]) : undefined
  const stay = stayById(day.stayId)
  const morning = isMorning(day, now)
  const evening = fmtClock(now) >= '18:00'
  const nightKey = day.date
  const missedHere = Object.entries(s.board).filter(([id, b]) => b === 'missed' && v.events.some((e) => e.id === id) && !s.dismissed[`miss:${id}`])
  return (
    <>
      <Hero day={day} now={now} progress={v.progress} />
      <div className="mx-auto max-w-xl px-4">
        <LaunchTour/>
        {pb && (
          <div className="-mt-4 relative z-10 mb-1 flex items-center gap-3 rounded-2xl bg-gold px-4 py-3 text-white shadow-lg">
            <Shuffle size={20} />
            <div className="flex-1 text-[14px] font-bold">วันนี้ใช้แผนสำรอง {pb.id} · {pb.title}<div className="text-xs font-normal">เวลาโดยประมาณ · ตรวจ SBB ก่อนเดินทาง</div></div>
            <button className="rounded-full bg-white/20 px-3 py-1 text-[12px] font-bold" onClick={() => { setPlanB(day.n, null); toast('กลับไปใช้แผนเดิมแล้ว') }}>
              ยกเลิก
            </button>
          </div>
        )}

        {missedHere.map(([id]) => {
          const ev = v.events.find((e) => e.id === id)!
          const row = MISSED.find((m) => m.day === day.n && m.dep === ev.start)
          return (
            <div key={id} className="relative z-10 mt-3 rounded-2xl border border-swiss/30 bg-red-50 p-4 dark:bg-red-500/10">
              <div className="flex items-center gap-2 font-extrabold text-swiss"><AlertTriangle size={18} /> พลาด {ev.start} {ev.title}</div>
              <p className="mt-1.5 text-[14px] leading-relaxed">{row?.next ?? ev.missed ?? 'เปิด SBB ค้นรอบถัดไปจากตำแหน่งปัจจุบัน แล้วตัดจุดที่ไม่บังคับออก'}</p>
              {liveable(ev) && <LiveTrain from={ev.from!} to={ev.to!} planned={ev.s} mode="next" auto className="mt-2" onPick={(c) => takeService(day, ev, c)} />}

              <div className="mt-3 flex gap-2">
                <Ext href={ev.to ? gTransitHere(ev.to) : SBB} className="btn btn-red flex-1 text-[14px]"><TrainFront size={17} /> หารอบใหม่</Ext>
                <button className="btn btn-soft text-[14px]" onClick={() => dismiss(`miss:${id}`)}>รับทราบ</button>
              </div>
            </div>
          )
        })}

        {!pb && <ReplanCard day={day} events={v.events} now={now} />}

        {morning && !pb && <Briefing day={day} />}

        {v.confirm && <ConfirmCard day={day} ev={v.confirm} />}

        {v.finished ? (
          <DayDone day={day} />
        ) : (
          <NowCard day={day} v={v} now={now} />
        )}

        {v.next && !v.finished && <NextUp ev={v.next} now={now} later={v.events.filter((e) => e.s > v.next!.s && !v.past.has(e.id)).slice(0, 1)} />}

        {s.settings.guidance==='guided'&&v.next&&!v.finished&&<details className="card mt-3 p-4 text-sm" key={v.next.id}><summary>เตรียมตัวช่วงถัดไป · {v.next.title}</summary><TravelSteps ev={v.next} day={day} preview/></details>}
        <QuickActions day={day} v={v} />

        {evening && NIGHT_CHECK[nightKey] && (
          <Section title="ก่อนนอนคืนนี้" kicker="Prep tomorrow">
            <div className="card px-4 py-1.5">
              {NIGHT_CHECK[nightKey].map((t, i) => (
                <CheckRow key={i} on={!!s.checks[`night:${nightKey}:${i}`]} onChange={() => toggleCheck(`night:${nightKey}:${i}`)}>
                  {t}
                </CheckRow>
              ))}
            </div>
          </Section>
        )}

        <Section title="ไทม์ไลน์วันนี้" action={<button onClick={() => go(`day/${day.n}`)} className="text-[13px] font-bold text-forest dark:text-emerald-300">รายละเอียด</button>}>
          <Timeline day={day} events={v.events} past={v.past} current={v.current} now={now} live />
        </Section>

        <Section title="อากาศ">
          <WeatherCard day={day} />
        </Section>

        <AltitudeCard day={day} className="mt-4" />

        <Section title={<span className="flex items-center gap-2"><Heart size={17} className="text-swiss" /> สำหรับคุณแม่</span>}>
          <div className="card grid grid-cols-1 gap-2.5 p-4 text-[14px]">
            <Row k="เดิน" v={day.mom.walking} />
            <Row k="ทางชัน" v={day.mom.climb} />
            <Row k="จุดอุ่น" v={day.mom.warm} />
            <Row k="นั่งรอได้ที่" v={day.mom.wait} />
            <Row k="ห้องน้ำ" v={day.mom.toilets} />
          </div>
        </Section>

        <Section title="คืนนี้พักที่">
          <div className="card p-4">
            <div className="flex items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-forest text-white"><Home size={20} /></div>
              <div className="min-w-0 flex-1">
                <div className="font-extrabold leading-tight">{stay.name}</div>
                <div className="mt-0.5 text-[13px] text-mute dark:text-white/55">{stay.address}</div>
                <div className="mt-1 text-[12.5px] text-mute dark:text-white/55">{day.nightLabel}</div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Ext href={gHome(stay)} className="btn btn-primary text-[14px]"><Navigation size={16} /> นำทางกลับ</Ext>
              <Ext href={`tel:${stay.phone}`} className="btn btn-soft text-[14px]">โทรที่พัก</Ext>
            </div>
          </div>
        </Section>
      </div>
    </>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-3">
      <div className="w-[88px] shrink-0 text-[13px] font-semibold text-mute dark:text-white/50">{k}</div>
      <div className="flex-1 leading-snug">{v}</div>
    </div>
  )
}

function Hero({ day, now, progress }: { day: Day; now: number; progress: number }) {
  return (
    <div className="relative h-[300px] overflow-hidden">
      <Photo name={day.heroes[0]} eager className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/10 to-forest/95" />
      <div className="relative mx-auto flex h-full max-w-xl flex-col px-5 pb-8 text-white safe-top">
        <div className="mt-16 flex items-center gap-2 text-[12px] font-bold">
          <span className="rounded-full bg-white/20 px-2.5 py-1 backdrop-blur">วันที่ {day.n}/7</span>
          <span className="rounded-full bg-white/20 px-2.5 py-1 backdrop-blur">{day.dow} {day.dateTh}</span>
        </div>
        <div className="mt-auto">
          <div className="text-[12.5px] font-bold text-gold">{day.tagline}</div>
          <h1 className="mt-1 text-[30px] font-extrabold leading-[1.05] tracking-tight">{day.title}</h1>
          <div className="mt-3 flex items-center gap-4 text-[13px] text-white/85">
            <span className="text-[26px] font-extrabold tabular-nums tracking-tight text-white">{fmtClock(now)}</span>
            <span className="leading-tight">สวิส<br /><span className="text-white/60">ไทย {bkkClock(now)}</span></span>
            <div className="ml-auto w-24">
              <div className="h-1.5 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-gold transition-all" style={{ width: `${Math.round(progress * 100)}%` }} /></div>
              <div className="mt-1 text-right text-[11px] text-white/70">ผ่านไป {Math.round(progress * 100)}%</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Briefing({ day }: { day: Day }) {
  const seen = useStore((s) => s.dismissed[`brief:${day.n}`])
  const [openB, setOpenB] = useState(!seen)
  return (
    <div className="-mt-4 relative z-10 card overflow-hidden">
      <button onClick={() => setOpenB((o) => !o)} className="flex w-full items-center gap-3 bg-glacier px-4 py-3 text-left dark:bg-forest/60">
        <Sunrise size={20} className="text-forest dark:text-gold" />
        <div className="flex-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-forest/70 dark:text-white/60">Morning briefing</div>
          <div className="font-extrabold text-forest dark:text-white">สรุปก่อนออกจากที่พัก</div>
        </div>
        <ChevronRight size={18} className={cx('transition-transform', openB && 'rotate-90')} />
      </button>
      {openB && (
        <div className="space-y-3 p-4 text-[14px]">
          <p className="leading-relaxed">{day.summary}</p>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat icon={Clock} k="ตื่น" v={day.wake} />
            <Stat icon={Footprints} k="ออก" v={day.leave.split(' ')[0]} />
            <Stat icon={Moon} k="กลับ" v={day.returnBy.replace('ถึงที่พัก', '').replace('ถึง', '').trim()} />
          </div>
          <div className="rounded-xl bg-amber-50 p-3 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
            <div className="flex items-center gap-1.5 text-[12px] font-bold"><AlertTriangle size={14} /> ระวังวันนี้</div>
            <div className="mt-0.5">{day.caution}</div>
          </div>
          <div>
            <div className="text-[12px] font-bold text-mute dark:text-white/50">เช็กก่อนออก</div>
            <div className="mt-0.5">{day.checkFirst}</div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-[12px] font-bold text-mute dark:text-white/50"><Backpack size={14} /> พกวันนี้</div>
            <div className="mt-1 flex flex-wrap gap-1.5">{day.carry.map((c) => <span key={c} className="chip">{c}</span>)}</div>
          </div>
          <div>
            <div className="text-[12px] font-bold text-mute dark:text-white/50">จุดนัดวันนี้</div>
            <ul className="mt-0.5 space-y-0.5">{day.meetups.map((m) => <li key={m} className="flex gap-2"><Users2 />{m}</li>)}</ul>
          </div>
          <div className="flex items-center gap-2 text-[12.5px] text-mute dark:text-white/55">
            <Sunrise size={14} /> {day.sun.rise} <Sunset size={14} className="ml-2" /> {day.sun.set} <Moon size={14} className="ml-2" /> มืด ~{day.sun.dark}
          </div>
          <div className="flex gap-2">
            {day.webcams.length > 0 && <button className="btn btn-soft flex-1 text-[14px]" onClick={() => open({ kind: 'webcams', ids: day.webcams })}><Camera size={16} /> ดูกล้องสด</button>}
            <button className="btn btn-primary flex-1 text-[14px]" onClick={() => { dismiss(`brief:${day.n}`); setOpenB(false) }}>พร้อมแล้ว</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Users2() {
  return <CircleDot size={14} className="mt-1 shrink-0 text-gold" />
}

function Stat({ icon: I, k, v }: { icon: typeof Clock; k: string; v: string }) {
  return (
    <div className="rounded-xl bg-black/[0.035] px-2 py-2 dark:bg-white/5">
      <I size={15} className="mx-auto text-forest dark:text-emerald-300" />
      <div className="mt-0.5 text-[11px] text-mute dark:text-white/50">{k}</div>
      <div className="text-[13px] font-extrabold leading-tight">{v}</div>
    </div>
  )
}

function ConfirmCard({ day, ev }: { day: Day; ev: TimedEvent }) {
  return (
    <div className="relative z-10 mt-3 overflow-hidden rounded-[22px] bg-forest p-4 text-white shadow-[var(--shadow-float)]">
      <div className="flex items-center gap-2 text-[12px] font-bold text-gold"><TrainFront size={15} /> {ev.start} ถึงเวลารถออกแล้ว</div>
      <div className="mt-1 text-[20px] font-extrabold leading-tight">{ev.title}</div>
      <div className="mt-1 text-[13px] text-white/75">ยังไม่ได้ยืนยันว่าขึ้นรถแล้ว · โปรดตรวจสอบสถานะจริง</div>
      {liveable(ev) && <LiveTrain from={ev.from!} to={ev.to!} planned={ev.s} auto className="mt-2" />}
      <SeatTip day={day} ev={ev} className="mt-2 bg-white/10 text-white" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="btn bg-white text-forest" onClick={() => { markBoard(ev.id, 'boarded'); toast('เดินทางปลอดภัย!') }}><Check size={18} /> ขึ้นรถแล้ว</button>
        <button className="btn btn-red" onClick={() => markBoard(ev.id, 'missed')}><XCircle size={18} /> พลาดรถ</button>
      </div>
    </div>
  )
}

function NowCard({ day, v, now }: { day: Day; v: ReturnType<typeof todayView>; now: number }) {
  const energy = useStore(s => s.settings.energy)
  const guidance = useStore(s=>s.settings.guidance) ?? 'normal'
  const [showSteps, setShowSteps] = useState(true)
  const ev = v.current
  const board = useStore((s) => (ev ? s.board[ev.id] : undefined))
  const target = v.target

  if (!ev) {
    // free time before the next thing
    const nx = v.next
    return (
      <div className="relative z-10 mt-3 card p-5">
        <div className="text-[12px] font-bold text-gold">ตอนนี้</div>
        <div className="mt-1 text-[22px] font-extrabold">{v.notStarted ? 'ยังไม่ถึงกิจกรรมแรก' : 'เวลาว่าง'}</div>
        {nx && <p className="mt-1 text-[14px] text-mute dark:text-white/60">ถัดไป {nx.start} · {nx.title} (อีก {fmtDur((nx.s - now) / 60000)})</p>}
        {target && target.ev.s - now < 3 * 3600000 && <TargetBlock day={day} v={v} now={now} />}
      </div>
    )
  }
  const Icon = KIND_ICON[ev.kind]
  const travelling = ev.depart && board === 'boarded'
  const inConfirm = ev.depart && !board && now >= ev.s
  const walk = ev.walkId ? walkById(ev.walkId)?.walk : undefined
  const tour = walk && walkPlan(walk, defaultMode(energy))
  const pct = ev.e > ev.s ? (now - ev.s) / (ev.e - ev.s) : 0
  return (
    <div className="relative z-10 mt-3 card overflow-hidden">
      <div className="p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-forest text-white">
            <Icon size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[12px] font-bold text-gold">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-gold" /></span>
              {travelling ? 'กำลังเดินทาง' : inConfirm ? 'ตามแผน · ยังไม่ยืนยัน' : 'ตอนนี้ตามแผน'} · {KIND_LABEL[ev.kind]}
            </div>
            <div className="mt-0.5 text-[21px] font-extrabold leading-tight tracking-tight">{ev.title}</div>
            <div className="mt-0.5 text-[13px] text-mute dark:text-white/55">
              {ev.start}
              {ev.end ? `–${ev.end}` : ''} · {ev.detail}
            </div>
          </div>
        </div>

        {travelling && (
          <div className="mt-4">
            <div className="flex justify-between text-[12px] font-semibold text-mute dark:text-white/55">
              <span>{ev.from ?? 'ออก'} {ev.start}</span>
              <span>{ev.to ?? 'ถึง'} {ev.end ?? fmtClock(ev.e)}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div className="h-full rounded-full bg-forest transition-all dark:bg-emerald-400" style={{ width: `${Math.min(100, Math.max(3, pct * 100))}%` }} />
            </div>
            <div className="mt-1.5 text-[13px]">ถึงในอีก <b>{fmtDur((ev.e - now) / 60000)}</b>{ev.seat ? ` · นั่งฝั่ง${ev.seat}` : ''}</div>
            {ev.shift?.est && liveable(ev) && <LiveTrain from={ev.from!} to={ev.to!} planned={ev.s} mode="next" className="mt-2" onPick={(c) => takeService(day, ev, c)} pickLabel="ขึ้นคันนี้" />}
          </div>
        )}

        {!travelling && !inConfirm && <TargetBlock day={day} v={v} now={now} />}

         {rail[ev.id]&&<WindowGuide day={day} e={ev}/>}
         {guidance==='guided' ? <TravelSteps ev={ev} day={day}/>:<details className="mt-3 text-sm"><summary>วิธีไปทีละขั้น</summary><TravelSteps ev={ev} day={day}/></details>}
        {walk && !ev.depart && <SpareTime walk={walk} now={now} deadline={Math.min(ev.e,v.target?.leaveAt??ev.e,ev.leaveBy?zEpoch(day.date,ev.leaveBy):ev.e)}/>}
        {guidance==='normal' && ev.steps && ev.steps.length > 0 && (
          <div className="mt-4">
            <button onClick={() => setShowSteps((x) => !x)} className="flex w-full items-center justify-between text-[13px] font-bold text-mute dark:text-white/55">
              ทำทีละขั้น ({ev.steps.length}) <ChevronRight size={16} className={cx('transition-transform', showSteps && 'rotate-90')} />
            </button>
            {showSteps && (
              <ol className="mt-2 space-y-2">
                {ev.steps.map((t, i) => (
                  <li key={i} className="flex gap-3 text-[14.5px] leading-snug">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-forest/10 text-[12px] font-extrabold text-forest dark:bg-white/10 dark:text-white">{i + 1}</span>
                    <span className="pt-0.5">{t}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {walk && (
          <button onClick={() => go(`walk/${walk.id}`)} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-glacier/70 p-3 text-left dark:bg-white/5">
            <Footprints size={20} className="text-forest dark:text-emerald-300" />
            <div className="flex-1">
              <div className="text-[14px] font-extrabold">ทัวร์เดิน {walk.title}</div>
              <div className="text-[12px] text-mute dark:text-white/55">{tour?.list.length} จุด · เดิน {tour?.minutes} นาที · จุดถัดไปและนำทาง</div>
            </div>
            <ChevronRight size={18} />
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 border-t border-black/5 dark:border-white/5">
        <button className="flex h-12 items-center justify-center gap-1.5 text-[14px] font-bold text-forest dark:text-emerald-300" onClick={() => { markDone(ev.id); toast('ไปต่อ!') }}>
          <CheckCircle2 size={17} /> เสร็จแล้ว ไปต่อ
        </button>
        <button className="flex h-12 items-center justify-center gap-1.5 border-l border-black/5 text-[14px] font-bold text-mute dark:border-white/5 dark:text-white/60" onClick={() => open({ kind: 'offplan' })}>
          <Shuffle size={16} /> ไม่เป็นไปตามแผน
        </button>
      </div>
      {day.notice && v.progress < 0.2 && (
        <div className="flex gap-2 border-t border-black/5 bg-amber-50/70 px-4 py-2.5 text-[12.5px] text-amber-900 dark:border-white/5 dark:bg-amber-400/10 dark:text-amber-200">
          <Info size={15} className="mt-0.5 shrink-0" /> <span><b>{day.notice.title}</b> · {day.notice.text}</span>
        </div>
      )}
    </div>
  )
}


function TargetBlock({ day, v, now }: { day: Day; v: ReturnType<typeof todayView>; now: number }) {
  const target = v.target
  const gps = useStore((s) => s.settings.gps)
  const relaxed = useStore((s) => s.settings.energy === 'relax')
  const near = !!target && target.ev.s - now < 3 * 3600000
  // where the group has to be: the departure's station, or for a meeting point the station of the departure after it
  const placeName = target ? (target.ev.depart ? target.ev.from : v.events.find((e) => e.s >= target.ev.s && e.depart && e.from)?.from) : undefined
  const place = placeCoord(placeName)
  const { fix } = useGeoWhen(gps && near && !!place)
  if (!target) return null

  let walk: { m: number; min: number; leave: number } | null = null
  if (place && freshFix(fix)) {
    const m = distance(fix, place)
    if (m <= 3000) {
      const min = m <= 60 ? 0 : walkMinutes(m, relaxed)
      const buffer = target.ev.kind === 'meet' ? 0 : 5 * 60000
      walk = { m, min, leave: target.ev.s - buffer - min * 60000 }
    }
  }
  const geoFirst = !!walk && walk.leave < target.leaveAt
  const leaveAt = geoFirst ? walk!.leave : target.leaveAt
  const label = geoFirst ? 'ต้องออกเดินภายใน' : target.label
  const minLeft = (leaveAt - now) / 60000
  const urg = urgency(minLeft)
  const U = URG_STYLE[urg]
  const est = target.ev.shift?.est
  return (
    <>
      <div className={cx('mt-4 flex items-center gap-4 rounded-2xl p-3.5', U.soft)}>
        <Ring pct={Math.min(1, Math.max(0, minLeft) / 60)} color={U.ring} size={66}>
          <div className="text-center leading-none">
            <div className="text-[19px] font-extrabold tabular-nums">{ringValue(minLeft)}</div>
            <div className="mt-0.5 text-[9.5px] font-bold opacity-75">{Math.abs(minLeft) >= 60 ? 'ชม.' : 'นาที'}</div>
          </div>
        </Ring>
        <div className="min-w-0 flex-1">
          <div className="text-[12px] font-bold opacity-80">{U.label}</div>
          <div className="text-[16px] font-extrabold leading-tight">{label} {fmtClock(leaveAt)}</div>
          <div className="mt-0.5 truncate text-[12.5px] opacity-80">{est ? '~' : ''}{target.ev.start} {target.ev.title}</div>
        </div>
      </div>
      {walk && (
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-[12.5px] text-sky-900 dark:bg-sky-400/10 dark:text-sky-200">
          <LocateFixed size={14} className="shrink-0" />
          {walk.min === 0 ? (
            <span>อยู่ที่ {placeName} แล้ว{target.ev.depart ? ' · ดูป้ายชานชาลาได้เลย' : ''}</span>
          ) : (
            <span>ห่าง {placeName} ~{fmtDist(walk.m)} · เดิน ~{walk.min} นาที (ตามจังหวะคุณแม่){geoFirst ? '' : ` · ออก ${fmtClock(walk.leave)} ก็ยังทัน แต่แนะนำตามแผน`}</span>
          )}
        </div>
      )}
      {!gps && place && near && minLeft < 90 && <GpsNudge />}
      <SeatTip day={day} ev={target.ev} className="mt-2" />
      {liveable(target.ev) && near && (
        est ? (
          <>
            <div className="mt-2 text-[12px] text-mute dark:text-white/55">เวลานี้{HEADWAY_NOTE} · เลือกขบวนจริงด้านล่างเพื่อให้แอปคำนวณต่อ</div>
            <LiveTrain key={`${target.ev.id}:next`} from={target.ev.from!} to={target.ev.to!} planned={target.ev.shift!.orig.s} mode="next" auto className="mt-1.5" onPick={(c) => takeService(day, target.ev, c)} />
          </>
        ) : (
          <LiveTrain key={target.ev.id} from={target.ev.from!} to={target.ev.to!} planned={target.ev.s} auto className="mt-2" />
        )
      )}
      {urg === 'red' && (
        <div className="mt-2 rounded-xl bg-swiss/10 px-3 py-2.5 text-[13px] text-swiss">
          <div>เลยเวลาออกแล้ว · {target.ev.missed ?? 'ตัดจุดที่ไม่บังคับ แล้วตรวจรอบถัดไปใน SBB'}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className="inline-flex h-9 items-center gap-1.5 rounded-full bg-swiss px-3.5 text-[13px] font-bold text-white" onClick={() => replanNow(day, v, now)}>
              <WandSparkles size={15} /> ช้าอยู่? ให้แอปปรับแผนให้
            </button>
            <button className="h-9 px-1 font-bold underline" onClick={() => open({ kind: 'offplan' })}>ดูทางเลือก</button>
          </div>
        </div>
      )}
    </>
  )
}

function GpsNudge() {
  const [busy, setBusy] = useState(false)
  return (
    <button
      className="mt-2 flex w-full items-center gap-2 rounded-xl bg-black/[0.035] px-3 py-2 text-left text-[12.5px] text-mute dark:bg-white/5 dark:text-white/60"
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        const ok = await enableGps((x) => setSetting('gps', x))
        setBusy(false)
        toast(ok ? 'เปิดตำแหน่งแล้ว · คำนวณเวลาเดินจากจุดที่อยู่จริง' : 'ใช้ตำแหน่งไม่ได้ · อนุญาตตำแหน่งในการตั้งค่าเบราว์เซอร์')
      }}
    >
      <LocateFixed size={14} className="shrink-0" /> ใช้ตำแหน่งจริงคำนวณเวลาเดินไปสถานี
    </button>
  )
}

export function SeatTip({ day, ev, className, compact }: { day: Day; ev: TimedEvent; className?: string; compact?: boolean }) {
  const tip = seatFor(day, ev)
  if (!tip) return null
  if (compact) return <span className="inline-flex items-center gap-1 rounded-md bg-gold/15 px-1.5 text-[10.5px] font-bold text-[#8a6a2f] dark:text-gold"><Armchair size={11} /> นั่ง{tip.side}</span>
  return (
    <div className={cx('flex items-start gap-2 rounded-xl bg-gold/10 px-3 py-2 text-[12.5px] leading-snug', className)}>
      <Armchair size={15} className="mt-0.5 shrink-0 text-gold" />
      <span><b>ขึ้นแล้วนั่งฝั่ง{tip.side}</b> (มือ{tip.side}เมื่อหันหน้าไปทางที่รถวิ่ง){tip.text && tip.text !== `นั่ง${tip.side}` ? ` · ${tip.text}` : ''}</span>
    </div>
  )
}

/* ------------------------------------------------------------------ RE-PLANNING */

/** The group takes a specific live service instead of the planned one. */
function takeService(day: Day, ev: TimedEvent, c: LiveConn) {
  const now = nowMs()
  const fix = currentFix()
  const station = placeCoord(ev.from)
  const { settings, sim } = getState()
  const meters = !sim.on && settings.gps && station && freshFix(fix) ? distance(fix, station) : 0
  const walk = meters > 60 && meters <= 3000 ? walkMinutes(meters, settings.energy === 'relax') : 0
  if (!usableService(c, now + walk * 60000, ev.shift?.orig.s ?? ev.s)) {
    toast('รอบนี้เวลาไม่พอหรือไม่มีเวลาถึง · อัปเดตตารางอีกครั้ง')
    return
  }
  addAdjust(day.n, { from: ev.id, at: now, mode: 'dep', depAt: c.dep, arrAt: c.arr! })
  markBoard(ev.id, null)
  dismiss(`miss:${ev.id}`)
  toast(`ปรับแผนแล้ว · ขึ้น ${c.depHM} · ดูแผนใหม่ด้านบน`)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

/** "We are late": correct from the activity in progress, or from the departure we are heading to. */
function replanNow(day: Day, v: ReturnType<typeof todayView>, now: number) {
  const base = baseEvents(day)
  const cur = v.current && !v.current.depart ? v.current : undefined
  const ev = cur ?? v.target?.ev
  if (!ev) return
  const orig = base.find((e) => e.id === ev.id) ?? ev
  addAdjust(day.n, { from: ev.id, at: nowMs(), mode: cur ? 'extend' : 'late', delay: lateNow(orig, now) })
  toast('ปรับแผนแล้ว · ดูแผนใหม่ด้านบน')
  window.scrollTo({ top: 0, behavior: 'smooth' })
}



function ReplanCard({ day, events, now }: { day: Day; events: TimedEvent[]; now: number }) {
  const adj = useStore((s) => s.adjust[day.n])
  const sum = useMemo(() => summarize(events, adj), [events, adj])
  if (!sum) return null
  const touched = events.filter((e) => e.shift && (e.s !== e.shift.orig.s || e.e !== e.shift.orig.e || e.shift.catch))
  const firstEst = touched.find((e) => e.shift?.est && liveable(e) && e.s > now - 10 * 60000)
  return (
    <div className="relative z-10 mt-3 overflow-hidden rounded-[22px] border border-gold/40 bg-white shadow-[var(--shadow-card)] dark:bg-night-2">
      <div className="flex items-center gap-3 bg-gold/15 px-4 py-3">
        <WandSparkles size={20} className="text-gold" />
        <div className="min-w-0 flex-1">
          <div className="font-extrabold">แผนใหม่วันนี้</div>
          <div className="text-[12px] text-mute dark:text-white/55">ปรับเมื่อ {fmtClock(sum.since)} · เวลาเดิมขีดฆ่าไว้ให้เทียบ</div>
        </div>
      </div>
      <div className="space-y-2.5 p-4">
        {sum.critical && (
          <div className="flex gap-2 rounded-xl bg-swiss/10 p-3 text-[13.5px] font-bold text-swiss">
            <AlertTriangle size={17} className="mt-0.5 shrink-0" />
            <span>เสี่ยงไม่ทันจุดสำคัญ (สนามบิน/เที่ยวบิน) · ข้ามทุกอย่างที่ไม่จำเป็นแล้วไปตรงเลย และเช็กรอบรถจริงใน SBB</span>
          </div>
        )}
        <ul className="space-y-2">
          {touched.map((e) => {
            const I = KIND_ICON[e.kind]
            const moved = e.s !== e.shift!.orig.s
            const c = e.shift!.catch
            return (
              <li key={e.id} className="flex items-start gap-2.5 text-[13.5px]">
                <I size={16} className="mt-0.5 shrink-0 text-forest dark:text-emerald-300" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-1.5">
                    {moved && <s className="text-[12px] text-mute dark:text-white/40">{e.shift!.orig.start}</s>}
                    <b className="tabular-nums">{e.shift!.est ? '~' : ''}{e.start}</b>
                    <span className="truncate">{e.title}</span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-1.5 text-[11.5px] font-bold">
                    {c === 'ok' && <span className="rounded-md bg-emerald-500/15 px-1.5 text-emerald-700 dark:text-emerald-300">{moved ? 'ขึ้นรอบนี้' : 'ทันรถเดิม'}</span>}
                    {c === 'tight' && <span className="rounded-md bg-amber-400/20 px-1.5 text-amber-800 dark:text-amber-200">ทันแบบเฉียด · เผื่อเวลาน้อย</span>}
                    {c === 'missed' && <span className="rounded-md bg-swiss/10 px-1.5 text-swiss">ไม่ทันรอบเดิม → รอบถัดไปโดยประมาณ</span>}
                    {e.shift!.squeezed ? <span className="rounded-md bg-black/[0.05] px-1.5 text-mute dark:bg-white/10 dark:text-white/60">สั้นลง {e.shift!.squeezed} นาที</span> : null}
                    {e.shift!.critical && <span className="rounded-md bg-swiss px-1.5 text-white">เสี่ยง</span>}
                  </div>
                  {e.shift!.cut && (
                    <div className="mt-1 flex items-start gap-1.5 text-[12.5px] text-mute dark:text-white/60">
                      <Scissors size={13} className="mt-0.5 shrink-0" /> แนะนำข้าม: {e.shift!.cut.join(' · ')}
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
        {sum.backOnPlan && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-[13px] font-bold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 size={16} /> กลับมาตามแผนเดิมได้ตั้งแต่ {sum.backOnPlan.start} {sum.backOnPlan.title}
          </div>
        )}
        {!sum.backOnPlan && sum.delay > 0 && !sum.critical && (
          <div className="rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">ช่วงที่เหลือของวันช้ากว่าเดิม ~{fmtDur(sum.delay)} · ถึงที่พักช้าลงตามนั้น</div>
        )}
        {firstEst && (
          <div>
            <div className="text-[12px] text-mute dark:text-white/55">~{firstEst.start} {HEADWAY_NOTE} · เลือกขบวนจริงเพื่อให้แผนแม่นขึ้น</div>
            <LiveTrain key={`replan:${firstEst.id}`} from={firstEst.from!} to={firstEst.to!} planned={firstEst.shift!.orig.s} mode="next" className="mt-1.5" onPick={(c) => takeService(day, firstEst, c)} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button className="btn btn-soft h-10 text-[13px]" onClick={() => open({ kind: 'offplan' })}><Shuffle size={15} /> ช้าเพิ่ม / เปลี่ยน</button>
          <button className="btn btn-ghost h-10 text-[13px]" onClick={() => { clearAdjust(day.n); toast('กลับไปใช้แผนเดิมแล้ว') }}><RotateCcw size={15} /> กลับไปแผนเดิม</button>
        </div>
      </div>
    </div>
  )
}

function NextUp({ ev, now, later }: { ev: TimedEvent; now: number; later: TimedEvent[] }) {
  const list = [ev, ...later]
  return (
    <Section title="ถัดไป">
      <div className="card divide-y divide-black/5 dark:divide-white/5">
        {list.map((e) => {
          const I = KIND_ICON[e.kind]
          return (
            <div key={e.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-12 text-[15px] font-extrabold tabular-nums">{e.start}</div>
              <I size={18} className="text-forest dark:text-emerald-300" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14.5px] font-semibold">{e.title}</div>
                <div className="truncate text-[12px] text-mute dark:text-white/50">{e.detail}</div>
              </div>
              <div className="text-right text-[11.5px] font-semibold text-mute dark:text-white/50">อีก<br />{fmtDur((e.s - now) / 60000)}</div>
            </div>
          )
        })}
      </div>
    </Section>
  )
}

function QuickActions({ day, v }: { day: Day; v: ReturnType<typeof todayView> }) {
  const stay = stayById(day.stayId)
  const ev = v.current ?? v.next
  const transit = [v.current, ...v.events.filter((e) => !v.past.has(e.id))].find((e) => e && e.depart && e.from && e.to)
  const state = useStore(s => s)
  const walk = ev?.walkId ? walkById(ev.walkId)?.walk : undefined
  const navTarget = walk && walkPlan(walk, defaultMode(state.settings.energy)).list.find(x => !state.stops[x.key])?.s
  const station = placeCoord(transit?.from)
  const items = [
    { icon: Navigation, label: 'นำทาง', href: navTarget ? navTarget.liftUrl??gWalk(navTarget) : station ? gWalk(station) : transit?.from ? gSearch(transit.from + ' station') : gHome(stay), sub: navTarget?.name ?? transit?.from },
    { icon: TrainFront, label: 'เช็กรถ', href: transit?.from && transit?.to ? gTransit(transit.from, transit.to) : SBB },
    { icon: Ticket, label: 'ตั๋ว/พาส', onClick: () => (day.showThis ? open({ kind: 'show', text: day.showThis, title: 'ยื่นให้พนักงาน' }) : go('kit/pass')) },
    { icon: Home, label: 'กลับที่พัก', href: gHome(stay) },
    { icon: MapPinned, label: 'ส่งตำแหน่ง', onClick: () => void shareMyLocation(stay) },
    { icon: Shuffle, label: 'เปลี่ยนแผน', onClick: () => open({ kind: 'offplan' }) },
  ]
  return (
    <div className="mt-4 grid grid-cols-3 gap-2.5">
      {items.map((it) => {
        const inner = (
          <>
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-forest/[0.08] text-forest dark:bg-white/10 dark:text-emerald-300">
              <it.icon size={21} />
            </span>
            <span className="mt-1.5 text-[12.5px] font-bold">{it.label}</span>
          </>
        )
        return it.href ? (
          <Ext key={it.label} href={it.href} className="card flex flex-col items-center py-3.5 active:scale-[0.97] transition-transform">{inner}</Ext>
        ) : (
          <button key={it.label} onClick={it.onClick} className="card flex flex-col items-center py-3.5 active:scale-[0.97] transition-transform">{inner}</button>
        )
      })}
    </div>
  )
}

export function Timeline({ day, events, past, current, now, live }: { day?: Day; events: TimedEvent[]; past?: Set<string>; current?: TimedEvent; now?: number; live?: boolean }) {
  const guided=useStore(s=>s.settings.guidance==='guided')
  return (
    <div className="card px-4 py-2">
      {events.map((e, i) => {
        const I = KIND_ICON[e.kind]
        const isPast = past?.has(e.id)
        const isCur = current?.id === e.id
        return (
          <div key={e.id} className="relative flex gap-3 py-2.5">
            {i < events.length - 1 && <span className="absolute left-[15px] top-10 bottom-[-10px] w-px bg-black/10 dark:bg-white/10" />}
            <span
              className={cx(
                'relative z-[1] grid h-8 w-8 shrink-0 place-items-center rounded-full',
                isCur ? 'bg-gold text-white ring-4 ring-gold/25' : isPast ? 'bg-black/[0.06] text-mute dark:bg-white/10 dark:text-white/40' : e.depart ? 'bg-forest text-white' : 'bg-glacier text-forest dark:bg-white/10 dark:text-emerald-200',
              )}
            >
              {isPast ? <Check size={15} /> : <I size={15} />}
            </span>
            <div className={cx('min-w-0 flex-1', isPast && 'opacity-55')}>
              <div className="flex items-baseline gap-2">
                {e.shift && e.s !== e.shift.orig.s && <s className="text-[11.5px] text-mute dark:text-white/40">{e.shift.orig.start}</s>}
                <span className={cx('text-[14px] font-extrabold tabular-nums', e.shift && e.s !== e.shift.orig.s && 'text-gold')}>{e.shift?.est ? '~' : ''}{e.start}</span>
                {e.end && <span className="text-[12px] text-mute dark:text-white/45">–{e.end}</span>}
                {e.leaveBy && <span className="rounded-md bg-swiss/10 px-1.5 text-[10.5px] font-bold text-swiss">ออก ≤ {e.leaveBy}</span>}
                {day && !isPast && <SeatTip day={day} ev={e} compact />}
                {isCur && <span className="ml-auto text-[11px] font-bold text-gold">ตอนนี้</span>}
                {!isCur && !isPast && now && e.s > now && i > 0 && e.depart && <span className="ml-auto text-[11px] text-mute dark:text-white/45">อีก {fmtDur((e.s - now) / 60000)}</span>}
              </div>
              <div className="text-[14.5px] font-semibold leading-snug">{e.title}</div>
              <div className="text-[12.5px] leading-snug text-mute dark:text-white/50">{e.detail}</div>
              {guided&&day&&<details className="mt-1 text-sm"><summary>วิธีไปทีละขั้น</summary><TravelSteps day={day} ev={e} preview/></details>}
              {live && !isPast && liveable(e) && <LiveTrain from={e.from!} to={e.to!} planned={e.s} className="mt-1.5" />}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function DayDone({ day }: { day: Day }) {
  const next = DAYS[day.n]
  return (
    <div className="relative z-10 mt-3 card p-5 text-center">
      <Sparkles className="mx-auto text-gold" size={28} />
      <div className="mt-2 text-[20px] font-extrabold">จบวันที่ {day.n} แล้ว!</div>
      <p className="mt-1 text-[14px] text-mute dark:text-white/60">บันทึกความทรงจำของวันนี้ แล้วพักผ่อนให้เต็มที่</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button className="btn btn-primary text-[14px]" onClick={() => go('kit/journal')}>เขียนบันทึก</button>
        {next ? <button className="btn btn-soft text-[14px]" onClick={() => go(`day/${next.n}`)}>ดูพรุ่งนี้</button> : <button className="btn btn-soft text-[14px]" onClick={() => go('kit/expenses')}>สรุปค่าใช้จ่าย</button>}
      </div>
    </div>
  )
}

function PostTrip() {
  const journal = useStore((s) => s.journal)
  const exp = useStore((s) => s.expenses)
  return (
    <div className="mx-auto max-w-xl px-4 pt-20 safe-top">
      <div className="card p-6 text-center">
        <Sparkles className="mx-auto text-gold" size={34} />
        <h1 className="mt-3 text-[24px] font-extrabold">ยินดีต้อนรับกลับบ้าน</h1>
        <p className="mt-1 text-[14px] text-mute dark:text-white/60">ทริปสวิส 7 วันจบลงแล้ว ความทรงจำยังอยู่ครบในแอป</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-glacier p-3 dark:bg-white/5"><div className="text-[24px] font-extrabold">{journal.length}</div><div className="text-[12px]">บันทึก</div></div>
          <div className="rounded-2xl bg-glacier p-3 dark:bg-white/5"><div className="text-[24px] font-extrabold">{exp.length}</div><div className="text-[12px]">รายจ่าย</div></div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="btn btn-primary" onClick={() => go('kit/journal')}><CalendarClock size={16} /> บันทึก</button>
          <button className="btn btn-soft" onClick={() => go('journey')}><MapPin size={16} /> ทบทวนทริป</button>
        </div>
      </div>
    </div>
  )
}

function ringValue(min: number) {
  const a = Math.abs(Math.round(min))
  const sign = min < 0 ? '−' : ''
  return a >= 60 ? `${sign}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}` : `${sign}${a}`
}
