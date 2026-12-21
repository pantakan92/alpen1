import { useRef, useCallback, useEffect, useState } from 'react'
import { TrainFront, RefreshCw, Loader2, AlertTriangle, WifiOff } from 'lucide-react'
import { fetchConnections, findPlanned, zDateTime, REASON_TH, type LiveResult, type LiveConn } from '../lib/sbb'
import { fmtClock } from '../lib/time'
import { useStore } from '../lib/store'
import { boardingBuffer, usableService } from '../lib/service'
import { nowMs, useNow } from '../lib/clock'
import { useGeoWhen, freshFix, placeCoord, walkMinutes, distance } from '../lib/geo'
import { cx } from './ui'

interface Props {
  from: string
  to: string
  /** planned departure (epoch ms) — 'status' mode compares against it */
  planned: number
  /** 'status': is the planned train on time? 'next': next departures from now */
  mode?: 'status' | 'next'
  /** load on mount and refresh while the departure is near */
  auto?: boolean
  className?: string
  /** 'next' mode: offer a "take this one" button on each row */
  onPick?: (c: LiveConn) => void
  pickLabel?: string
}

/** Small live-departure panel. Never blocks the planned timetable: on any failure it says so and stays quiet. */
export default function LiveTrain({ from, to, planned, mode = 'status', auto = false, className, onPick, pickLabel = 'ขึ้นรอบนี้' }: Props) {
  const simulated = useStore((s) => s.sim.on)
  const clock = useNow(10)
  const gps = useStore(s => s.settings.gps)
  const relaxed = useStore(s => s.settings.energy === 'relax')
  const { fix } = useGeoWhen(mode === 'next' && gps && !simulated)
  const station = placeCoord(from)
  const meters = station && freshFix(fix) ? distance(fix, station) : 0
  const walk = meters > 60 && meters <= 3000 ? walkMinutes(meters, relaxed) : 0
  const request = useRef(0)
  const future = planned - Date.now() > 90 * 60000 || simulated
  const [res, setRes] = useState<LiveResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [asked, setAsked] = useState(auto)

  const load = useCallback(
    async (force = false) => {
      const id = ++request.current
      setBusy(true)
      const base = mode === 'next' ? Math.max(nowMs() + boardingBuffer + walk * 60000, planned) : planned - 2 * 60000
      const { date, time } = zDateTime(base)
      const r = await fetchConnections(from, to, date, time, force)
      if (request.current !== id) return
      setRes(r)
      setBusy(false)
    },
    [from, to, planned, mode, walk],
  )

  useEffect(() => {
    setRes(null)
    if (!asked) return
    void load()
    if (!auto) return
    // refresh every 2 min while the page is visible and the train is within ~90 min
    const id = setInterval(() => {
      const near = Math.abs(planned - nowMs()) < 90 * 60000
      if ((near || mode === 'next') && document.visibilityState === 'visible') void load(true)
    }, 120_000)
    return () => clearInterval(id)
  }, [asked, auto, load, planned, mode])

  if (!asked) {
    return (
      <button onClick={() => setAsked(true)} className={cx('inline-flex h-8 items-center gap-1.5 rounded-full bg-forest/[0.07] px-3 text-[12px] font-bold text-forest dark:bg-white/10 dark:text-emerald-300', className)}>
        <TrainFront size={13} /> เช็กเวลาสด SBB
      </button>
    )
  }

  const wrap = cx('rounded-xl px-3 py-2 text-[12.5px] leading-snug', className)
  if (!res) {
    return (
      <div className={cx(wrap, 'flex items-center gap-2 bg-black/[0.04] text-mute dark:bg-white/5 dark:text-white/55')}>
        <Loader2 size={14} className="animate-spin" /> กำลังเช็กเวลาจริงจาก SBB…
      </div>
    )
  }
  const refresh = (
    <button onClick={() => void load(true)} disabled={busy} aria-label="อัปเดต" className="ml-auto grid h-7 w-7 shrink-0 place-items-center rounded-full disabled:opacity-40">
      <RefreshCw size={13} className={busy ? 'animate-spin' : ''} />
    </button>
  )
  if (!res.ok) {
    return (
      <div className={cx(wrap, 'flex items-center gap-2 bg-black/[0.04] text-mute dark:bg-white/5 dark:text-white/55')}>
        {res.reason === 'offline' ? <WifiOff size={14} /> : <AlertTriangle size={14} />}
        <span>{REASON_TH[res.reason]}</span>
        {refresh}
      </div>
    )
  }

  const stamp = <span className="text-[10.5px] opacity-60">{future ? "ตารางล่วงหน้า · ไม่ใช่สถานะสด" : "transport.opendata.ch · ตรวจป้าย SBB"} · ดึงข้อมูล {fmtClock(res.at)}</span>

  if (mode === 'next') {
    const list = res.list.filter((c) => usableService(c, clock + walk * 60000, planned)).slice(0, 3)
    return (
      <div className={cx(wrap, 'bg-white/70 dark:bg-white/5')}>
        <div className="flex items-center gap-2 font-bold"><TrainFront size={14} /> เผื่อขึ้นรถ 5 นาที · {walk ? `เดินประมาณ ${walk} นาที` : 'ตรวจเวลาเดินเพิ่ม'} · {from} → {to}{refresh}</div>
        {list.length === 0 ? (
          <div className="mt-1 text-mute dark:text-white/55">ไม่พบรอบวันนี้ที่เผื่อขึ้นรถ 5 นาที · ตรวจ SBB หรือใช้แผนสำรอง</div>
        ) : (
          <ul className="mt-1 space-y-1">
            {list.map((c) => <NextRow key={c.dep} c={c} onPick={onPick} pickLabel={pickLabel} />)}
          </ul>
        )}
        <div className="mt-1">{stamp}</div>
      </div>
    )
  }

  const hit = findPlanned(res.list, planned)
  if (!hit) {
    const near = res.list.find((c) => c.dep >= planned - 60000) ?? res.list[0]
    return (
      <div className={cx(wrap, 'bg-amber-50 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200')}>
        <div className="flex items-center gap-2 font-bold"><AlertTriangle size={14} /> ไม่พบรถ {fmtClock(planned)} ในตารางสด{refresh}</div>
        <div className="mt-0.5">
          {near ? <>รอบใกล้สุด {near.depHM}{near.platform ? ` · ชานชาลา ${near.platform}` : ''}{near.line ? ` · ${near.line}` : ''} · </> : null}
          ตารางอาจเปลี่ยน ตรวจกับป้ายในสถานี
        </div>
        <div className="mt-0.5">{stamp}</div>
      </div>
    )
  }
  const late = (hit.delay ?? 0) > 0
  const tone = hit.platformChanged || (hit.delay ?? 0) >= 5 ? 'bad' : late ? 'warn' : 'good'
  return (
    <div
      className={cx(
        wrap,
        tone === 'good' && 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200',
        tone === 'warn' && 'bg-amber-50 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200',
        tone === 'bad' && 'bg-red-50 text-red-900 dark:bg-red-500/10 dark:text-red-200',
      )}
    >
      <div className="flex items-center gap-2">
        <TrainFront size={14} className="shrink-0" />
        <span className="font-bold">
          {future ? 'กำหนดตามตาราง' : hit.delay == null ? 'ตามตาราง · ไม่มีข้อมูลล่าช้า' : late ? `ช้า +${hit.delay} นาที · ออก ${hit.expHM}` : 'ตรงเวลา'}
          {hit.platform ? ` · ชานชาลา ${hit.platform}` : ''}
        </span>
        {refresh}
      </div>
      {hit.platformChanged && <div className="mt-0.5 font-bold">เปลี่ยนชานชาลาเป็น {hit.platform} · ดูป้ายในสถานีอีกครั้ง</div>}
      <div className="mt-0.5 flex flex-wrap items-center gap-x-2">
        {hit.line && <span>{hit.line}</span>}
        {hit.arrHM && <span>ถึง {hit.arrHM}</span>}
        {stamp}
      </div>
    </div>
  )
}

function NextRow({ c, onPick, pickLabel }: { c: LiveConn; onPick?: (c: LiveConn) => void; pickLabel: string }) {
  const late = (c.delay ?? 0) > 0
  return (
    <li className="flex items-center gap-2">
      <span className="w-11 font-extrabold tabular-nums">{c.depHM}</span>
      {late && <span className="font-bold text-swiss">+{c.delay}</span>}
      <span className="min-w-0 flex-1 truncate">
        {c.arrHM ? `ถึง ${c.arrHM}` : ''}
        {c.platform ? ` · ชานชาลา ${c.platform}` : ''}
        {c.line ? ` · ${c.line}` : ''}
        {c.changes ? ` · ต่อ ${c.changes}` : ''}
      </span>
      {onPick && (
        <button onClick={() => onPick(c)} className="shrink-0 rounded-full bg-forest px-2.5 py-1 text-[11.5px] font-bold text-white">{pickLabel}</button>
      )}
    </li>
  )
}
