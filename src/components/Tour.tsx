import { useEffect, useState } from 'react'
import { DAYS, walkById, type Day, type TripEvent } from '../data'
import { useStore } from '../lib/store'
import { todayView, tripStatus, baseEvents } from '../lib/engine'
import { useNow } from '../lib/clock'
import { fmtClock } from '../lib/time'
import { go } from '../lib/router'
import { useGeoWhen, distance, freshFix, fmtDist, placeCoord } from '../lib/geo'
import { seatFor } from '../lib/seat'
import { rail, cues, narration } from '../lib/tour'
import { observe } from '../lib/guideSteps'

import { speak, stopSpeak, canSpeak } from '../lib/speech'
import { gSearch } from '../lib/links'
import { Ext } from './ui'
import { TravelSteps } from './Companion'
import { OfflineCheck, Activities, SpareTime } from './Field'

export function Listen({ text }: { text: string }) {
  const [error, set] = useState(false)
  return canSpeak() ? (
    <span className="inline-flex gap-3 flex-wrap">
      <button
        className="underline"
        onClick={() => {
          set(false)
          speak(text, 'th-TH', undefined, () => set(true))
        }}
      >
        ฟังไกด์
      </button>
      <button onClick={stopSpeak}>หยุดเสียง</button>
      {error && 'อ่านเสียงไม่ได้ ลองติดตั้งเสียงไทยในเครื่อง'}
    </span>
  ) : (
    <small>เครื่องนี้ไม่มีระบบเสียงอ่าน</small>
  )
}
export function WindowGuide({ day, e, live = false }: { day: Day; e: TripEvent; live?: boolean }) {
  const seat = seatFor(day, e)
  const { fix } = useGeoWhen(live)
  const dest = placeCoord(e.to)
  const m = live && dest && freshFix(fix) && fix.acc <= 60 ? distance(fix, dest) : null
  const [alerts, enable] = useState(false)
  const [played, mark] = useState('')
  const near = m !== null && m < 1500
  useEffect(() => {
    if (!live || !alerts || !near || played === e.id || document.hidden) return
    mark(e.id)
    speak('ใกล้ ' + e.to + ' ตามตำแหน่งจีพีเอส เตรียมของและตรวจชื่อสถานีจากจอบนรถก่อนลง')
  }, [alerts, live, near, played, e.id, e.to])
  const text = [rail[e.id], seat?.text || (seat ? 'ลองนั่งฝั่ง' + seat.side + 'ตามทิศรถ' : '')].filter(Boolean).join('. ')
  return (
    <div className="space-y-2 rounded-2xl bg-forest/5 p-3 dark:bg-white/5">
      <b>ชมวิวบนรถไฟ · {e.title}</b>
      <p>{text}</p>
      {m !== null && (
        <p>
          GPS ห่างจาก {e.to} {fmtDist(m)} แนวตรง {m < 1500 ? '· เตรียมของและตรวจจอบนรถ' : ''}
        </p>
      )}
      {live && dest && (
        <button className="block underline" onClick={() => enable(!alerts)}>
          {alerts ? 'ปิด' : 'เปิด'}เสียงเตือนใกล้ปลายทาง · ต้องเปิด GPS และค้างหน้านี้
        </button>
      )}
      <small>อิงเส้นทางในแผน · วิวขึ้นกับแสงและอากาศ ตรวจป้ายก่อนลง</small>
      <br />
      <Listen text={text} />
    </div>
  )
}
export function LaunchTour() {
  return (
    <button className="btn btn-primary mt-3 w-full" onClick={() => go('guide/live')}>
      เปิดไกด์นำเที่ยว · เดินเที่ยวและชมวิวรถไฟ ›
    </button>
  )
}
export function Tour() {
  const now = useNow(10),
    actual = tripStatus(now).day
  const [n, set] = useState(0)
  const day = (n ? DAYS[n - 1] : actual) ?? DAYS[0]
  const live = !!actual && !n
  const st = useStore((s) => s)
  const v = todayView(day, now, st)
  const ev = live ? (v.current ?? v.next) : undefined
  const walk = ev?.walkId ? walkById(ev.walkId)?.walk : null
  const { fix } = useGeoWhen(live && st.settings.gps)
  const nearby =
    live && freshFix(fix) && fix.acc <= 60
      ? day.walks.flatMap((w) => w.stops.map((s) => ({ w, s, m: distance(fix, s) }))).sort((a, b) => a.m - b.m)[0]
      : null
  useEffect(() => () => stopSpeak(), [day.n, ev?.id])
  return (
    <div className="mt-3 space-y-3 text-sm">
      <select
        className="btn btn-soft w-full"
        aria-label="วันนำเที่ยว"
        value={actual ? n : n || 1}
        onChange={(e) => set(+e.target.value)}
      >
        {actual && <option value={0}>ตามเวลาตอนนี้</option>}
        {DAYS.map((d) => (
          <option key={d.n} value={d.n}>
            ดูแผนวันที่ {d.n} · {d.title}
          </option>
        ))}
      </select>
      <section className="card space-y-2 p-4">
        <b>
          {live ? (st.sim.on ? 'จำลอง' : 'ตามเวลาในแผน') + ' · ' + fmtClock(now) : 'ดูตัวอย่างแผนหลัก'} · {day.title}
        </b>
        {live && (
          <p>
            {nearby && nearby.m < 500
              ? 'GPS ใกล้ ' + nearby.s.name + ' · ' + fmtDist(nearby.m) + ' แนวตรง'
              : 'ยังระบุจุดเที่ยวใกล้ตัวไม่ได้ · ใช้ตารางเวลา'}
          </p>
        )}
        {nearby && nearby.m < 500 && (
          <button className="underline" onClick={() => go('walk/' + nearby.w.id)}>
            เปิดเส้นทางใกล้ฉัน · {nearby.w.title}
          </button>
        )}
        {live && !ev && <p>จบแผนวันนี้แล้ว</p>}
        {ev ? (
          <>
            <h3 className="text-lg font-bold">
              {v.current ? 'ช่วงนี้' : 'ถัดไป'} · {ev.title}
            </h3>
            {v.target && (
              <p>
                {v.target.label} {fmtClock(v.target.leaveAt)} ·{' '}
                {Math.floor((v.target.leaveAt - now) / 60000) > 0
                  ? 'เหลือ ' + Math.floor((v.target.leaveAt - now) / 60000) + ' นาที'
                  : 'ตรวจรอบหรือจุดนัดทันที'}
              </p>
            )}
            {rail[ev.id] && <WindowGuide day={day} e={ev} live={st.board[ev.id] === 'boarded'} />}
            {walk && (
              <>
                <button className="btn btn-primary w-full" onClick={() => go('walk/' + walk.id)}>
                  เริ่มเดิน · {walk.title}
                </button>
                {v.current && !ev.depart && (
                  <SpareTime walk={walk} now={now} deadline={Math.min(ev.e, v.target?.leaveAt ?? ev.e)} />
                )}
              </>
            )}
            <TravelSteps key={ev.id} ev={ev} day={day} />
          </>
        ) : (
          <>
            <p>{day.lead}</p>
            <p>{day.checkFirst}</p>
            <Listen text={day.lead + '. ' + day.didYouKnow} />
          </>
        )}
      </section>
      <details className="card space-y-2 p-4">
        <summary className="font-bold">พักอุ่น · ห้องน้ำ · ร้านอาหารของวันนี้</summary>
        <p>{day.mom.warm}</p>
        <p>{day.mom.toilets}</p>
        {day.restaurants.map((r) => (
          <p key={r.name + r.meal}>
            <Ext href={gSearch(r.q)} className="underline">
              {r.name}
            </Ext>{' '}
            · {r.menu} · {r.price} · {r.hours}
          </p>
        ))}
        <p>{day.ifBroken.tired}</p>
        <p>{day.ifBroken.weather}</p>
      </details>
      <h3 className="font-bold text-base">เมืองและเส้นทาง · แผนหลัก</h3>
      {day.walks.map((w) => (
        <details className="card space-y-3 p-4" key={w.id}>
          <summary className="font-bold">
            {w.title} · {w.stops.length} จุด
          </summary>
          <button className="btn btn-primary w-full" onClick={() => go('walk/' + w.id)}>
            เริ่มทัวร์เดิน
          </button>
          <p>{w.subtitle}</p>
          <p>{w.story?.text}</p>
          <p>{observe[w.id]}</p>
          <Listen text={[w.subtitle, w.story?.text, observe[w.id]].join('. ')} />
          <Activities w={w} />
          {w.stops.map((s, i) => (
            <div key={i}>
              <b>
                {i + 1}. {s.name} · {s.at}
              </b>
              <p>{s.note}</p>
              <p>{cues[w.id][i]}</p>
              <Listen text={narration(w.id + ':' + i, s)} />
            </div>
          ))}
        </details>
      ))}
      <h3 className="font-bold text-base">ชมวิวบนรถไฟ · แผนหลัก</h3>
      {baseEvents(day)
        .filter((e) => rail[e.id])
        .map((e) => (
          <details key={e.id} className="card p-4">
            <summary>
              {e.start} · {e.title}
            </summary>
            <WindowGuide e={e} day={day} />
            <TravelSteps ev={e} day={day} preview />
          </details>
        ))}
      <OfflineCheck />
    </div>
  )
}
