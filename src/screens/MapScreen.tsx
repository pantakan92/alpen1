import { defaultMode, walkPlan } from '../lib/walkPlan'
import { useMemo, useState } from 'react'
import { LocateFixed, Navigation, Bath, Coffee, Utensils, TrainFront, Home, Flag, X, Layers, Loader2 } from 'lucide-react'
import { DAYS } from '../data'
import { STAYS, STATIONS, ROUTE_NODES, DAY_ROUTES, stayById } from '../data/places'
import { useNow } from '../lib/clock'
import { tripStatus, todayView } from '../lib/engine'
import { useStore } from '../lib/store'
import { useTheme } from '../lib/theme'
import { gHome } from '../lib/share'
import { gWalk, gNear, gSearch } from '../lib/links'
import { go } from '../lib/router'
import { toast } from '../lib/bus'
import LeafMap, { type Pin } from '../components/LeafMap'
import { Ext, cx } from '../components/ui'

interface Sel {
  liftUrl?: string
  title: string
  sub: string
  lat: number
  lng: number
  walkId?: string
}

export default function MapScreen() {
  const now = useNow(60)
  const st = tripStatus(now)
  const store = useStore((s) => s)
  const dark = useTheme()
  const [dayN, setDayN] = useState<number>(st.day?.n ?? 0)
  const [layers, setLayers] = useState({ stops: true, stays: true, stations: true })
  const [showLayers, setShowLayers] = useState(false)
  const [me, setMe] = useState<{ lat: number; lng: number; acc?: number } | null>(null)
  const [locating, setLocating] = useState(false)
  const [focus, setFocus] = useState<{ lat: number; lng: number; zoom?: number } | null>(null)
  const [sel, setSel] = useState<Sel | null>(null)

  const day = dayN ? DAYS[dayN - 1] : undefined

  const { pins, dashed } = useMemo(() => {
    const out: Pin[] = []
    if (layers.stops && day) {
      const seen = new Set<string>()
      day.walks.forEach((w) =>
        w.stops.forEach((s, i) => {
          const k = `${s.lat.toFixed(4)},${s.lng.toFixed(4)}`
          if (seen.has(k)) return
          seen.add(k)
          const done = store.stops[`${w.id}:${i}`]
          out.push({ id: `${w.id}:${i}`, lat: s.lat, lng: s.lng, label: s.name, text: done ? '✓' : '•', tone: done ? 'done' : s.imp === 'must' ? 'red' : 'forest', onClick: () => setSel({ liftUrl:s.liftUrl, title: s.name, sub: `${w.title} · ${s.note}`, lat: s.lat, lng: s.lng, walkId: w.id }) })
        }),
      )
    }
    if (layers.stays) {
      const stays = day ? [stayById(day.stayId)] : STAYS
      stays.forEach((s) => out.push({ id: `stay:${s.id}`, lat: s.lat, lng: s.lng, label: s.name, text: 'H', tone: 'gold', onClick: () => setSel({ title: s.name, sub: `${s.address} · ${s.nights}`, lat: s.lat, lng: s.lng }) }))
    }
    if (layers.stations) {
      const names = day ? new Set(DAY_ROUTES[day.n]) : null
      STATIONS.filter((s) => !names || [...names].some((n) => s.name.includes(n.split(' ')[0]))).forEach((s) =>
        out.push({ id: `st:${s.id}`, lat: s.lat, lng: s.lng, label: s.name, text: 'S', tone: 'sky', onClick: () => setSel({ title: s.name, sub: `${s.title} · ${s.note}`, lat: s.lat, lng: s.lng }) }),
      )
    }
    const route = day ? DAY_ROUTES[day.n] : DAYS.flatMap((d) => DAY_ROUTES[d.n])
    const dashedLine = route.map((n) => ROUTE_NODES[n]).filter(Boolean)
    return { pins: out, dashed: dashedLine }
  }, [day, layers, store.stops])

  const nextTarget = useMemo(() => {
    if (!st.day) return null
    const v = todayView(st.day, now, store)
    const ev = v.current ?? v.next
    const w = ev?.walkId ? st.day.walks.find((x) => x.id === ev.walkId) : undefined
    const s = w && walkPlan(w, defaultMode(store.settings.energy)).list.find(x => !store.stops[x.key])?.s
    return s ? { liftUrl:s.liftUrl, name: s.name, lat: s.lat, lng: s.lng } : null
  }, [st.day, now, store])

  const locate = () => {
    if (!('geolocation' in navigator)) return toast('เครื่องนี้ไม่รองรับตำแหน่ง')
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false)
        const m = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }
        setMe(m)
        setFocus({ ...m, zoom: 15 })
      },
      (e) => {
        setLocating(false)
        toast(e.code === 1 ? 'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง · เปิดในการตั้งค่าเบราว์เซอร์' : e.code === 3 ? 'หาตำแหน่งนานเกินไป ลองใหม่ในที่โล่ง' : 'หาตำแหน่งไม่ได้')
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    )
  }

  const activeDay = day?.n === st.day?.n
  const planArea = activeDay && !store.planB[dayN] ? nextTarget : null
  const area = me ?? sel ?? planArea ?? undefined
  const areaLabel = me ? 'ตำแหน่ง GPS ที่ค้นล่าสุด' : sel ? `ใกล้ ${sel.title}` : planArea ? `ตามแผน · ${planArea.name}` : 'ค้นหาทั่วไป · เลือกหมุดหรือเปิด GPS เพื่อค้นหาใกล้จุดนั้น' 
  const quick = [
    { icon: Bath, label: 'ห้องน้ำ', href: gNear('public toilet', area) },
    { icon: Coffee, label: 'ที่อุ่น', href: gNear('cafe', area) },
    { icon: Utensils, label: 'อาหาร', href: gNear('restaurant', area) },
    { icon: TrainFront, label: 'สถานี', href: gNear('train station', area) },
    { icon: Home, label: 'ที่พัก', href: day || st.day ? gHome(stayById((day ?? st.day)!.stayId)) : gSearch('Bern Aarbergergasse 26') },
    ...(activeDay && !store.planB[dayN] && nextTarget ? [{ icon: Flag, label: nextTarget.liftUrl?'กระเช้า':'จุดถัดไป', href: nextTarget.liftUrl??gWalk(nextTarget) }] : []),
  ]

  return (
    <div className="relative h-[calc(100dvh-var(--tabbar-h))]">
      <LeafMap pins={pins} dashed={dashed} className="h-full w-full" noticeClass="left-3 bottom-[90px]" dark={dark} me={me} focus={focus} fitKey={`${dayN}:${layers.stops}:${layers.stays}:${layers.stations}`} />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[600] safe-top">
        <div className="pointer-events-auto mx-auto mt-2 max-w-xl px-3">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl bg-white/95 p-1.5 shadow-lg backdrop-blur dark:bg-night-2/95">
            {[0, ...DAYS.map((d) => d.n)].map((n) => (
              <button key={n} onClick={() => { setDayN(n); setSel(null) }} className={cx('h-9 shrink-0 rounded-xl px-3 text-[13px] font-bold', dayN === n ? 'bg-forest text-white' : 'text-mute dark:text-white/65')}>
                {n === 0 ? 'ทั้งทริป' : `วัน ${n}`}
              </button>
            ))}
          </div>
          <div className="mt-2 rounded-lg bg-white/95 px-3 py-1 text-[11px] dark:bg-night-2/95">{areaLabel}{store.planB[dayN] ? " · หมุดแสดงแผนหลัก ไม่ใช่แผนสำรอง" : ""}</div>
          <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-1">
            {quick.map((q) => (
              <Ext key={q.label} href={q.href} className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-3 text-[12.5px] font-bold shadow backdrop-blur dark:bg-night-2/95">
                <q.icon size={15} className="text-forest dark:text-emerald-300" /> {q.label}
              </Ext>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute right-3 top-[calc(env(safe-area-inset-top)+112px)] z-[600] flex flex-col gap-2">
        <button onClick={locate} className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-lg dark:bg-night-2" aria-label="ตำแหน่งของฉัน">
          {locating ? <Loader2 size={20} className="animate-spin" /> : <LocateFixed size={20} className={me ? 'text-sky-600' : ''} />}
        </button>
        <button onClick={() => setShowLayers((x) => !x)} className="grid h-11 w-11 place-items-center rounded-full bg-white shadow-lg dark:bg-night-2" aria-label="เลเยอร์">
          <Layers size={19} />
        </button>
        {showLayers && (
          <div className="absolute right-12 top-12 w-44 rounded-2xl bg-white p-2 shadow-xl dark:bg-night-2">
            {([['stops', 'จุดเที่ยว'], ['stays', 'ที่พัก'], ['stations', 'สถานี']] as const).map(([k, l]) => (
              <label key={k} className="flex h-10 items-center gap-2 px-2 text-[14px] font-semibold">
                <input type="checkbox" className="h-4 w-4 accent-[#163F36]" checked={layers[k]} onChange={(e) => setLayers((s) => ({ ...s, [k]: e.target.checked }))} /> {l}
              </label>
            ))}
          </div>
        )}
      </div>

      {sel && (
        <div className="absolute inset-x-0 bottom-3 z-[600] pl-3 pr-[76px]">
          <div className="card mx-auto max-w-xl p-4 shadow-xl animate-in">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <div className="font-extrabold leading-tight">{sel.title}</div>
                <div className="mt-0.5 line-clamp-2 text-[13px] text-mute dark:text-white/55">{sel.sub}</div>
              </div>
              <button onClick={() => setSel(null)} className="grid h-9 w-9 place-items-center rounded-full bg-black/5 dark:bg-white/10" aria-label="ปิด"><X size={17} /></button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Ext href={sel.liftUrl??gWalk(sel)} className="btn btn-primary h-11 text-[14px]"><Navigation size={16} /> นำทาง</Ext>
              {sel.walkId ? (
                <button className="btn btn-soft h-11 text-[14px]" onClick={() => go(`walk/${sel.walkId}`)}>ดูทัวร์เดิน</button>
              ) : (
                <button className="btn btn-soft h-11 text-[14px]" onClick={() => setFocus({ lat: sel.lat, lng: sel.lng, zoom: 17 })}>ซูมเข้า</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
