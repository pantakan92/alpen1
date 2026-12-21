import { Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarClock, Route, Map as MapIcon, BookOpen, Briefcase, Sparkles, Siren, Loader2, Mountain, Heart, WifiOff } from 'lucide-react'
import { useRoute, go } from './lib/router'
import { useApplyTheme } from './lib/theme'
import { useToast, open, useOverlay, useAsk, answerAsk } from './lib/bus'
import { useNow } from './lib/clock'
import { tripStatus, todayView, urgency } from './lib/engine'
import { getState, useStore, setSetting, type Energy } from './lib/store'
import { fmtClock } from './lib/time'
import Overlays from './components/Overlays'
import ArrivalAgent from './components/ArrivalAgent'
import { Segmented, cx } from './components/ui'
import Today from './screens/Today'
import Journey from './screens/Journey'
import DayDetail from './screens/DayDetail'
import Guide from './screens/Guide'
import { KitHome, WalletView, PassView, ChecklistsView, StationsView, AirportView, AppsView, LeaderView, PlanBView } from './screens/Kit'
import { MoneyView, ExpensesView, LuggageView, JournalView } from './screens/Tools'
import SettingsView from './screens/Settings'

const MapScreen = lazy(() => import('./screens/MapScreen'))
const WalkView = lazy(() => import('./screens/WalkView'))

const TABS = [
  { id: 'today', label: 'Today', th: 'วันนี้', icon: CalendarClock, match: ['today'] },
  { id: 'journey', label: 'Journey', th: 'ทริป', icon: Route, match: ['journey', 'day', 'walk', 'planb'] },
  { id: 'map', label: 'Map', th: 'แผนที่', icon: MapIcon, match: ['map'] },
  { id: 'guide', label: 'Guide', th: 'คู่มือ', icon: BookOpen, match: ['guide'] },
  { id: 'kit', label: 'Trip Kit', th: 'ของใช้', icon: Briefcase, match: ['kit'] },
]

function Screen({ r }: { r: string[] }) {
  const [a, b] = r
  switch (a) {
    case 'today':
      return <Today />
    case 'journey':
      return <Journey />
    case 'day':
      return <DayDetail key={b} n={Number(b) || 1} />
    case 'walk':
      return <WalkView key={b} id={b ?? ''} />
    case 'planb':
      return <PlanBView id={b ?? ''} />
    case 'map':
      return <MapScreen />
    case 'guide':
      return <Guide />
    case 'kit':
      switch (b) {
        case 'wallet': return <WalletView />
        case 'pass': return <PassView />
        case 'money': return <MoneyView />
        case 'expenses': return <ExpensesView />
        case 'luggage': return <LuggageView />
        case 'journal': return <JournalView />
        case 'checklists': return <ChecklistsView />
        case 'stations': return <StationsView />
        case 'airport': return <AirportView />
        case 'apps': return <AppsView />
        case 'leader': return <LeaderView />
        case 'settings': return <SettingsView />
        default: return <KitHome />
      }
    default:
      return <Today />
  }
}

export default function App() {
  useApplyTheme()
  const r = useRoute()
  const onboarded = useStore((s) => s.settings.onboarded)
  const active = TABS.find((t) => t.match.includes(r[0]))?.id ?? 'today'
  useDepartureAlerts()
  const online = useOnline()

  return (
    <div className="min-h-dvh">
      {!online && (
        <div className="sticky top-0 z-[45] flex items-center justify-center gap-1.5 bg-ink px-3 py-1 text-[12px] font-bold text-white safe-top">
          <WifiOff size={13} /> ออฟไลน์ · แผนทั้งหมดยังใช้ได้ในเครื่อง
        </div>
      )}
      <main className="pb-[calc(var(--tabbar-h)+120px)]" key={r[0] + (r[0] === 'kit' ? r[1] ?? '' : '')}>
        <Suspense fallback={<div className="grid h-[60vh] place-items-center text-mute"><Loader2 className="animate-spin" /></div>}>
          <div className="animate-in">
            <Screen r={r} />
          </div>
        </Suspense>
      </main>
      <FloatingActions hidden={!onboarded} />
      <TabBar active={active} />
      <Overlays />
      <ArrivalAgent />
      <Toast />
      <ConfirmDialog />
      {!onboarded && <Welcome />}
    </div>
  )
}

function TabBar({ active }: { active: string }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-black/5 bg-white/90 backdrop-blur-xl dark:border-white/5 dark:bg-night-2/90" style={{ height: 'var(--tabbar-h)' }} aria-label="เมนูหลัก">
      <div className="mx-auto flex h-16 max-w-xl">
        {TABS.map((t) => {
          const on = t.id === active
          return (
            <button key={t.id} onClick={() => go(t.id)} aria-current={on ? 'page' : undefined} className={cx('relative flex flex-1 flex-col items-center justify-center gap-0.5 transition-colors', on ? 'text-forest dark:text-white' : 'text-mute/80 dark:text-white/45')}>
              {on && <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-swiss" />}
              <t.icon size={22} strokeWidth={on ? 2.4 : 2} />
              <span className="text-[10.5px] font-bold tracking-tight">{t.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

function FloatingActions({ hidden }: { hidden: boolean }) {
  const o = useOverlay()
  if (hidden || o) return null
  return (
    <div className="pointer-events-none fixed bottom-[calc(var(--tabbar-h)+14px)] right-[max(14px,calc(50%-274px))] z-40 flex flex-col items-end gap-2.5">
      <button onClick={() => open({ kind: 'sos' })} aria-label="ฉุกเฉิน SOS" className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full bg-swiss text-white shadow-lg ring-4 ring-white/70 active:scale-95 dark:ring-night/70">
        <Siren size={20} />
      </button>
      <button onClick={() => open({ kind: 'ask' })} aria-label="ถาม ALPEN" className="pointer-events-auto flex h-13 items-center gap-2 rounded-full bg-forest py-3.5 pl-4 pr-5 font-bold text-white shadow-[var(--shadow-float)] active:scale-95">
        <Sparkles size={19} className="text-gold" /> <span className="text-[14px]">Ask</span>
      </button>
    </div>
  )
}

function Toast() {
  const t = useToast()
  if (!t) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tabbar-h)+80px)] z-[80] flex justify-center px-6" role="status" aria-live="polite">
      <div key={t.id} className="animate-in rounded-full bg-ink/92 px-4 py-2.5 text-[14px] font-semibold text-white shadow-xl dark:bg-white dark:text-ink">{t.text}</div>
    </div>
  )
}

function useOnline() {
  const [on, setOn] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  useEffect(() => {
    const a = () => setOn(true)
    const b = () => setOn(false)
    window.addEventListener('online', a)
    window.addEventListener('offline', b)
    return () => {
      window.removeEventListener('online', a)
      window.removeEventListener('offline', b)
    }
  }, [])
  return on
}

/** Local alerts while the app is open: 30 / 15 min before leaving, and at departure. */
function useDepartureAlerts() {
  const now = useNow(15)
  const notify = useStore((s) => s.settings.notify)
  const fired = useRef<Set<string>>(new Set(JSON.parse(sessionStorage.getItem('alpen:fired') || '[]') as string[]))
  useEffect(() => {
    if (getState().sim.on || !notify || !('Notification' in window) || Notification.permission !== 'granted') return
    const st = tripStatus(now)
    if (!st.day) return
    const v = todayView(st.day, now, getState())
    const alerts: { key: string; title: string; body: string }[] = []
    if (v.target) {
      const min = (v.target.leaveAt - now) / 60000
      const u = urgency(min)
      if (u === 'yellow' || u === 'orange') {
        alerts.push({
          key: `${v.target.ev.id}:${u}`,
          title: u === 'orange' ? 'ออกเดินทางได้แล้ว' : 'อีกราว 30 นาทีต้องออก',
          body: `${v.target.label} ${fmtClock(v.target.leaveAt)} · ${v.target.ev.start} ${v.target.ev.title}`,
        })
      }
    }
    if (v.confirm) alerts.push({ key: `${v.confirm.id}:confirm`, title: `${v.confirm.start} รถออกแล้ว`, body: `ขึ้น ${v.confirm.title} แล้วหรือยัง? แตะเพื่อยืนยัน` })
    for (const a of alerts) {
      if (fired.current.has(a.key)) continue
      fired.current.add(a.key)
      sessionStorage.setItem('alpen:fired', JSON.stringify([...fired.current]))
      try {
        const n = new Notification(a.title, { body: a.body, icon: './icons/icon-192.png', tag: a.key })
        n.onclick = () => {
          window.focus()
          go('today')
          n.close()
        }
        navigator.vibrate?.([180, 80, 180])
      } catch {
        /* some mobile browsers only allow SW notifications */
      }
    }
  }, [now, notify])
}

function Welcome() {
  const [energy, setEnergy] = useState<Energy>(getState().settings.energy)
  const [phone, setPhone] = useState(getState().settings.sonPhone)
  const done = () => {
    setSetting('energy', energy)
    setSetting('sonPhone', phone.trim())
    setSetting('onboarded', true)
  }
  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-forest text-white animate-in" role="dialog" aria-modal="true" aria-label="ยินดีต้อนรับ">
      <div className="mx-auto flex min-h-full max-w-md flex-col px-6 pb-8 pt-14 safe-top">
        <div className="grid h-16 w-16 place-items-center rounded-[20px] bg-white/10 text-gold"><Mountain size={34} /></div>
        <h1 className="mt-6 text-[34px] font-extrabold leading-[1.05] tracking-tight">ALPEN</h1>
        <p className="mt-1 text-[16px] font-semibold text-white/80">Your Personal Swiss Guide</p>
        <ul className="mt-7 space-y-4 text-[15px] leading-snug text-white/90">
          <Feature icon={<CalendarClock size={20} />} title="รู้ว่าตอนนี้ต้องทำอะไร">นับถอยหลังเวลาออก รถขบวนต่อไป และขั้นตอนทีละสเต็ป</Feature>
          <Feature icon={<Route size={20} />} title="แผนเปลี่ยนก็ไม่หลง">ตกรถ ฟ้าปิด เหนื่อย กดเดียวเห็นทางเลือกและแผนสำรอง</Feature>
          <Feature icon={<Heart size={20} />} title="ดูแลคุณแม่">โหมดเดินสบาย จุดอุ่น ห้องน้ำ และการ์ดถ้าพลัดหลง</Feature>
          <Feature icon={<WifiOff size={20} />} title="ใช้ได้แม้ไม่มีเน็ต">ข้อมูลทั้งทริปอยู่ในเครื่อง</Feature>
        </ul>
        <div className="mt-8 rounded-3xl bg-white p-5 text-ink">
          <div className="text-[14px] font-extrabold">สไตล์การเที่ยวของกลุ่ม</div>
          <div className="mt-2"><Segmented<Energy> value={energy} onChange={setEnergy} options={[{ v: 'relax', label: 'สบาย ๆ' }, { v: 'standard', label: 'มาตรฐาน' }, { v: 'explorer', label: 'ลุย' }]} /></div>
          <div className="mt-4 text-[14px] font-extrabold">เบอร์ลูก (สำหรับการ์ดคุณแม่)</div>
          <input type="tel" inputMode="tel" placeholder="+66 8x xxx xxxx (ไม่บังคับ)" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-black/10 px-3.5 text-[16px] outline-none focus:border-forest" />
          <p className="mt-1.5 text-[11.5px] text-mute">เก็บในเครื่องนี้เท่านั้น · เปลี่ยนได้ในตั้งค่า</p>
        </div>
        <button onClick={done} className="btn mt-5 w-full bg-gold text-[16px] text-white">เริ่มใช้ ALPEN</button>
      </div>
    </div>
  )
}

function Feature({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/10 text-gold">{icon}</span>
      <span><b className="block text-white">{title}</b>{children}</span>
    </li>
  )
}

function ConfirmDialog() {
  const a = useAsk()
  useEffect(() => {
    if (!a) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && answerAsk(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [a])
  if (!a) return null
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-6" role="alertdialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/45 animate-in" onClick={() => answerAsk(false)} />
      <div className="relative w-full max-w-xs rounded-3xl bg-white p-5 text-center shadow-2xl animate-in dark:bg-night-2">
        <p className="text-[16px] font-bold leading-snug">{a.text}</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button autoFocus className="btn btn-soft" onClick={() => answerAsk(false)}>ยกเลิก</button>
          <button className="btn btn-red" onClick={() => answerAsk(true)}>{a.ok}</button>
        </div>
      </div>
    </div>
  )
}
