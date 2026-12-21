import { useState } from 'react'
import {
  Wallet, Ticket, Coins, Receipt, Luggage, NotebookPen, ListChecks, TrainFront, Plane, Smartphone, Compass, Settings as Cog, ChevronRight,
  Home, Phone, Copy, Navigation, CheckCircle2, Clock, AlertTriangle, ExternalLink, Info, Sparkles,
} from 'lucide-react'
import { STAYS, FLIGHTS, STATIONS } from '../data/places'
import { DOCUMENTS, PASS, COUNTDOWN, NIGHT_CHECK, PACKING, CHECKOUT_LIST, APPS, LEADER_NOTES, AIRPORT_STEPS, AIRPORT_PHRASE } from '../data/reference'
import { PLAN_B, planStepsForDay } from '../data/planb'
import { DAYS } from '../data'
import { useStore, toggleCheck, setPlanB, setState } from '../lib/store'
import { useNow } from '../lib/clock'
import { zParts, thDate } from '../lib/time'
import { gWalk, gSearch, tel, SBB } from '../lib/links'
import { go, back } from '../lib/router'
import { copy, open, toast } from '../lib/bus'
import { PageHeader, Section, Check, Ext, cx } from '../components/ui'

const ITEMS = [
  { path: 'wallet', icon: Wallet, label: 'เอกสาร & การจอง', sub: 'ที่พัก เที่ยวบิน รหัสจอง' },
  { path: 'pass', icon: Ticket, label: 'Swiss Travel Pass', sub: 'อะไรฟรี อะไรลดราคา' },
  { path: 'money', icon: Coins, label: 'แปลงเงิน', sub: 'CHF · EUR · THB' },
  { path: 'expenses', icon: Receipt, label: 'ค่าใช้จ่าย', sub: 'บันทึกและสรุปต่อคน' },
  { path: 'luggage', icon: Luggage, label: 'ฝากกระเป๋า', sub: 'เลขตู้ รหัส รูปถ่าย' },
  { path: 'journal', icon: NotebookPen, label: 'บันทึกการเดินทาง', sub: 'รูปและความรู้สึกรายวัน' },
  { path: 'checklists', icon: ListChecks, label: 'เช็กลิสต์', sub: 'ก่อนบิน · ก่อนนอน · แพ็กของ' },
  { path: 'stations', icon: TrainFront, label: 'คู่มือสถานี', sub: 'ทางออก ล็อกเกอร์ จุดนัด' },
  { path: 'airport', icon: Plane, label: 'สนามบิน & ต่อเครื่อง', sub: 'ขาไป ขากลับ' },
  { path: 'apps', icon: Smartphone, label: 'แอปที่ใช้', sub: 'SBB · SNCF · MeteoSwiss' },
  { path: 'leader', icon: Compass, label: 'คู่มือคนนำทริป', sub: 'อ่านจอ แยกตู้ ซื้อตั๋ว' },
  { path: 'settings', icon: Cog, label: 'ตั้งค่า', sub: 'โหมด ธีม ตัวอักษร AI สำรองข้อมูล' },
] as const

export function KitHome() {
  return (
    <div className="pb-10">
      <PageHeader title="Trip Kit" sub="ทุกอย่างที่ต้องใช้ ในที่เดียว" />
      <div className="mx-auto max-w-xl px-4">
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {ITEMS.map((it) => (
            <button key={it.path} onClick={() => go(`kit/${it.path}`)} className="card flex flex-col items-start p-4 text-left transition-transform active:scale-[0.98]">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-forest/[0.08] text-forest dark:bg-white/10 dark:text-emerald-300"><it.icon size={20} /></span>
              <span className="mt-2.5 text-[14.5px] font-extrabold leading-tight">{it.label}</span>
              <span className="mt-0.5 text-[12px] leading-snug text-mute dark:text-white/50">{it.sub}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Shell({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="pb-10">
      <PageHeader title={title} sub={sub} onBack={() => back('kit')} />
      <div className="mx-auto max-w-xl px-4">{children}</div>
    </div>
  )
}

function CopyChip({ v, label }: { v: string; label?: string }) {
  return (
    <button onClick={() => copy(v, `คัดลอก ${label ?? v} แล้ว`)} className="inline-flex items-center gap-1 rounded-lg bg-black/[0.05] px-2 py-1 font-mono text-[12.5px] font-bold dark:bg-white/10">
      {v} <Copy size={12} className="opacity-60" />
    </button>
  )
}

function PrivateBookingRef({ id }: { id: string }) {
  const value = useStore((s) => s.bookingRefs[id] ?? '')
  const [show, setShow] = useState(false)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input aria-label="รหัสจองส่วนตัว" type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false} placeholder="กรอกรหัสจอง" value={value} onChange={(e) => {
        const v = e.target.value
        setState((s) => ({ ...s, bookingRefs: { ...s.bookingRefs, [id]: v } }))
      }} className="w-36 rounded-lg border border-black/10 bg-transparent px-2 py-2 dark:border-white/20" />
      <button className="chip" onClick={() => setShow((v) => !v)}>{show ? 'ซ่อน' : 'แสดง'}</button>
      {show && value && <CopyChip v={value} />}
    </div>
  )
}

export function WalletView() {
  return (
    <Shell title="เอกสาร & การจอง">
      <p className="card mt-3 p-3 text-[13px]">กรอกรหัสจองจากใบยืนยันในเครื่องนี้เอง · ไม่เผยแพร่จากเว็บ ไม่รวมในไฟล์สำรองหรือส่งให้ AI · ไม่เข้ารหัส โปรดใช้เฉพาะอุปกรณ์ส่วนตัว</p>
      <Section title="ที่พัก">
        <div className="space-y-2.5">
          {STAYS.map((s) => (
            <div key={s.id} className="card p-4">
              <div className="flex items-start gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-forest text-white"><Home size={18} /></div>
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-bold text-gold">{s.city} · {s.nights}</div>
                  <div className="font-extrabold leading-tight">{s.name}</div>
                  <div className="text-[13px] text-mute dark:text-white/55">{s.address}</div>
                </div>
              </div>
              <div className="mt-3 grid gap-1.5 text-[13px]">
                <Row k="เช็กอิน" v={s.checkIn} />
                <Row k="เช็กเอาต์" v={s.checkOut} />
                <Row k="การจอง" v={<span className="flex flex-wrap items-center gap-1.5">{s.booking} <PrivateBookingRef id={s.id} /></span>} />
                <Row k="การจ่าย" v={<span className={s.paid ? 'text-emerald-700 dark:text-emerald-300' : 'font-bold text-amber-700 dark:text-amber-300'}>{s.payment}</span>} />
                <Row k="จากสถานี" v={s.fromStation} />
                <Row k="หมายเหตุ" v={s.notes} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Ext href={gWalk(s)} className="btn btn-primary h-11 text-[13.5px]"><Navigation size={15} /> นำทาง</Ext>
                <Ext href={tel(s.phone)} className="btn btn-soft h-11 text-[13.5px]"><Phone size={15} /> โทร{s.phoneNote ? ` (${s.phoneNote})` : ''}</Ext>
              </div>
              <button className="mt-2 w-full text-center text-[12.5px] font-bold text-forest dark:text-emerald-300" onClick={() => open({ kind: 'show', title: 'ยื่นให้คนขับ/คนท้องถิ่น', text: `${s.name}\n${s.address}` })}>แสดงที่อยู่ตัวใหญ่</button>
            </div>
          ))}
        </div>
      </Section>
      <Section title="เที่ยวบิน">
        {(['out', 'back'] as const).map((k) => {
          const f = FLIGHTS[k]
          return (
            <div key={k} className="card mb-2.5 p-4">
              <div className="flex items-center justify-between">
                <div className="font-extrabold">{k === 'out' ? 'ขาไป' : 'ขากลับ'} · {f.airline}</div>
                <span />
              </div>
              <div className="mt-2"><PrivateBookingRef id={k} /></div>
              {f.legs.map((l) => (
                <div key={l.no} className="mt-3 flex items-center gap-3">
                  <div className="w-14 text-[12px] font-bold text-mute">{l.no}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-[15px] font-extrabold tabular-nums">{l.from} {l.dep} <Plane size={13} className="text-gold" /> {l.to} {l.arr}</div>
                    <div className="text-[12px] text-mute dark:text-white/50">{l.date} · เวลาท้องถิ่น</div>
                  </div>
                </div>
              ))}
              <div className="mt-3 rounded-xl bg-glacier/60 px-3 py-2 text-[12.5px] dark:bg-white/5">{f.bags}</div>
            </div>
          )
        })}
      </Section>
      <Section title="สถานะเอกสาร">
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {DOCUMENTS.map((d) => (
            <div key={d.title} className="flex items-start gap-3 px-4 py-3">
              {d.status === 'done' ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" /> : d.status === 'todo' ? <AlertTriangle size={18} className="mt-0.5 shrink-0 text-swiss" /> : d.status === 'check' ? <Info size={18} className="mt-0.5 shrink-0 text-amber-500" /> : <Clock size={18} className="mt-0.5 shrink-0 text-sky-500" />}
              <div className="min-w-0 flex-1">
                <div className="text-[14.5px] font-semibold">{d.title}</div>
                <div className="text-[12.5px] text-mute dark:text-white/55">{d.detail}</div>
              </div>
              {d.ref && <CopyChip v={d.ref} />}
            </div>
          ))}
        </div>
      </Section>
    </Shell>
  )
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="w-20 shrink-0 text-mute dark:text-white/50">{k}</div>
      <div className="min-w-0 flex-1">{v}</div>
    </div>
  )
}

export function PassView() {
  const now = useNow(300)
  const date = zParts(now).date
  const active = date >= PASS.validFrom && date <= PASS.validTo
  const left = active ? Math.round((Date.parse(PASS.validTo) - Date.parse(date)) / 86400000) + 1 : null
  const [q, setQ] = useState('')
  const all = [
    ...PASS.free.map((x) => ({ x, t: 'ฟรี', c: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' })),
    ...PASS.half.map((x) => ({ x, t: 'ลด 50%', c: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' })),
    ...PASS.quarter.map((x) => ({ x, t: 'ลด 25%', c: 'bg-amber-400/20 text-amber-800 dark:text-amber-300' })),
    ...PASS.none.map((x) => ({ x, t: 'จ่ายเต็ม', c: 'bg-swiss/15 text-swiss' })),
  ]
  const filtered = q ? all.filter((a) => a.x.toLowerCase().includes(q.toLowerCase())) : all
  return (
    <Shell title="Swiss Travel Pass">
      <div className="mt-4 overflow-hidden rounded-[22px] bg-swiss p-5 text-white shadow-[var(--shadow-float)]">
        <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-white/80"><span className="grid h-5 w-5 place-items-center rounded bg-white text-[14px] font-black text-swiss">+</span> Swiss Travel Pass</div>
        <div className="mt-3 text-[22px] font-extrabold leading-tight">{PASS.name}</div>
        <div className="mt-1 text-[14px] text-white/85">{PASS.valid}</div>
        <div className="mt-4 flex items-center justify-between">
          <span className="rounded-full bg-white/20 px-3 py-1 text-[12.5px] font-bold">{active ? `ใช้ได้อีก ${left} วัน` : date < PASS.validFrom ? 'เริ่มใช้ 26 ธ.ค.' : 'หมดอายุแล้ว'}</span>
          <span className="text-[12px] text-white/75">{PASS.bought}</span>
        </div>
      </div>
      <div className="mt-3 flex gap-2 rounded-2xl bg-amber-50 p-3.5 text-[13.5px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
        <AlertTriangle size={17} className="mt-0.5 shrink-0" /> {PASS.note}
      </div>
      <Section title="พาสครอบคลุมอะไร" kicker="Coverage">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหา เช่น Gornergrat, Rigi" className="mb-2 h-11 w-full rounded-xl border border-black/10 bg-white px-3.5 text-[14.5px] outline-none focus:border-forest dark:border-white/10 dark:bg-night-2" />
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {filtered.map((a) => (
            <div key={a.x} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14px]">
              <span>{a.x}</span>
              <span className={cx('shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold', a.c)}>{a.t}</span>
            </div>
          ))}
          {!filtered.length && <div className="px-4 py-4 text-center text-[13px] text-mute">ไม่พบ · ถามเจ้าหน้าที่ว่า "Is this covered by Swiss Travel Pass?"</div>}
        </div>
      </Section>
      <button className="btn btn-soft mt-4 w-full" onClick={() => open({ kind: 'show', title: 'ยื่นให้พนักงานขายตั๋ว', text: 'We have the Swiss Travel Pass (3 people). Please give us the pass discount.' })}>
        ขอส่วนลดพาส (การ์ดภาษาอังกฤษ)
      </button>
    </Shell>
  )
}

export function ChecklistsView() {
  const checks = useStore((s) => s.checks)
  const [tab, setTab] = useState<'before' | 'night' | 'pack' | 'out'>('before')
  const tabs = [
    { v: 'before', l: 'ก่อนบิน' },
    { v: 'night', l: 'ก่อนนอน' },
    { v: 'pack', l: 'แพ็กของ' },
    { v: 'out', l: 'เช็กเอาต์' },
  ] as const
  const count = (keys: string[]) => `${keys.filter((k) => checks[k]).length}/${keys.length}`
  return (
    <Shell title="เช็กลิสต์">
      <div className="mt-3 flex gap-1.5">
        {tabs.map((t) => (
          <button key={t.v} onClick={() => setTab(t.v)} className={cx('h-9 flex-1 rounded-full text-[13px] font-bold', tab === t.v ? 'bg-forest text-white' : 'bg-black/[0.05] text-mute dark:bg-white/[0.07] dark:text-white/65')}>{t.l}</button>
        ))}
      </div>
      {tab === 'before' && (
        <Section title="ต้องทำก่อนเดินทาง" kicker={count(COUNTDOWN.map((_, i) => `cd:${i}`))}>
          <div className="card px-4 py-1.5">
            {COUNTDOWN.map((c, i) => (
              <Check key={i} on={!!checks[`cd:${i}`]} onChange={() => toggleCheck(`cd:${i}`)} sub={`${thDate(c.date)} · ${c.detail}`}>{c.title}</Check>
            ))}
          </div>
        </Section>
      )}
      {tab === 'night' &&
        Object.entries(NIGHT_CHECK).map(([d, items]) => (
          <Section key={d} title={`คืน ${thDate(d)}`} kicker={count(items.map((_, i) => `night:${d}:${i}`))}>
            <div className="card px-4 py-1.5">
              {items.map((t, i) => (
                <Check key={i} on={!!checks[`night:${d}:${i}`]} onChange={() => toggleCheck(`night:${d}:${i}`)}>{t}</Check>
              ))}
            </div>
          </Section>
        ))}
      {tab === 'pack' &&
        PACKING.map((g) => (
          <Section key={g.group} title={g.group} kicker={count(g.items.map((_, i) => `pack:${g.group}:${i}`))}>
            <div className="card px-4 py-1.5">
              {g.items.map((t, i) => (
                <Check key={i} on={!!checks[`pack:${g.group}:${i}`]} onChange={() => toggleCheck(`pack:${g.group}:${i}`)}>{t}</Check>
              ))}
            </div>
          </Section>
        ))}
      {tab === 'out' &&
        STAYS.map((s) => (
          <Section key={s.id} title={`เช็กเอาต์ ${s.city}`} kicker={s.checkOut}>
            <div className="card px-4 py-1.5">
              {CHECKOUT_LIST.map((t, i) => (
                <Check key={i} on={!!checks[`out:${s.id}:${i}`]} onChange={() => toggleCheck(`out:${s.id}:${i}`)}>{t}</Check>
              ))}
            </div>
          </Section>
        ))}
    </Shell>
  )
}

export function StationsView() {
  return (
    <Shell title="คู่มือสถานี" sub="ทางออก ล็อกเกอร์ ป้ายที่ต้องมองหา">
      <div className="mt-4 space-y-2.5">
        {STATIONS.map((s) => (
          <details key={s.id} className="card group overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
              <TrainFront size={19} className="shrink-0 text-forest dark:text-emerald-300" />
              <div className="min-w-0 flex-1">
                <div className="font-extrabold">{s.name}</div>
                <div className="text-[12.5px] text-mute dark:text-white/55">{s.dates} · {s.title}</div>
              </div>
              <ChevronRight size={18} className="text-mute transition-transform group-open:rotate-90" />
            </summary>
            <div className="border-t border-black/5 px-4 pb-4 pt-3 dark:border-white/5">
              <ol className="space-y-1.5 text-[14px]">
                {s.steps.map((t, i) => <li key={i} className="flex gap-2"><span className="w-5 shrink-0 font-bold text-gold">{i + 1}.</span>{t}</li>)}
              </ol>
              <div className="mt-3 flex flex-wrap gap-1.5">{s.signs.map((x) => <span key={x} className="rounded-md bg-[#1e3a8a] px-2 py-1 text-[12px] font-bold text-white">{x}</span>)}</div>
              {s.note && <div className="mt-3 text-[13px] text-mute dark:text-white/55">{s.note}</div>}
              <Ext href={gSearch(s.name)} className="btn btn-soft mt-3 h-10 w-full text-[13.5px]"><Navigation size={15} /> เปิดแผนที่สถานี</Ext>
            </div>
          </details>
        ))}
      </div>
      <Ext href={SBB} className="btn btn-primary mt-4 w-full">เปิด SBB ดูตารางเวลาจริง <ExternalLink size={15} /></Ext>
    </Shell>
  )
}

export function AirportView() {
  return (
    <Shell title="สนามบิน & ต่อเครื่อง">
      <div className="mt-4 space-y-2.5">
        {AIRPORT_STEPS.map((a) => (
          <div key={a.title} className="card flex gap-3 p-4">
            <div className="w-16 shrink-0 text-[12.5px] font-extrabold text-gold">{a.when}</div>
            <div><div className="font-bold">{a.title}</div><div className="mt-0.5 text-[13.5px] text-mute dark:text-white/60">{a.text}</div></div>
          </div>
        ))}
      </div>
      <button className="btn btn-soft mt-4 w-full" onClick={() => open({ kind: 'show', title: 'ถามเจ้าหน้าที่สนามบิน', text: AIRPORT_PHRASE })}>การ์ดถามเรื่องกระเป๋าต่อเครื่อง</button>
    </Shell>
  )
}

export function AppsView() {
  return (
    <Shell title="แอปที่ใช้ในทริป">
      <div className="mt-4 space-y-2.5">
        {APPS.map((a) => (
          <div key={a.name} className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="font-extrabold">{a.name}</div>
              {a.url && <Ext href={a.url} className="text-[12.5px] font-bold text-forest dark:text-emerald-300">เปิด <ExternalLink size={12} className="inline" /></Ext>}
            </div>
            <div className="text-[13px] text-mute dark:text-white/55">{a.use}</div>
            <ul className="mt-2 space-y-1 text-[13.5px]">{a.tips.map((t) => <li key={t} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{t}</li>)}</ul>
          </div>
        ))}
      </div>
    </Shell>
  )
}

export function LeaderView() {
  return (
    <Shell title="คู่มือคนนำทริป" sub="ส่งต่อให้ใครก็ได้ในกลุ่ม">
      <div className="mt-4 space-y-2.5">
        {LEADER_NOTES.map((l, i) => (
          <div key={l.title} className="card flex gap-3 p-4">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest text-[12px] font-extrabold text-white">{i + 1}</span>
            <div><div className="font-bold">{l.title}</div><div className="mt-0.5 text-[13.5px] text-mute dark:text-white/60">{l.text}</div></div>
          </div>
        ))}
      </div>
    </Shell>
  )
}

export function PlanBView({ id }: { id: string }) {
  const p = PLAN_B.find((x) => x.id === id)
  const planB = useStore((s) => s.planB)
  if (!p) return <Shell title="ไม่พบแผน"><p className="mt-6 text-center text-mute">ไม่พบแผนสำรองนี้</p></Shell>
  return (
    <div className="pb-10">
      <PageHeader title={`แผน ${p.id} · ${p.title}`} sub={p.days} onBack={() => back('journey')} />
      <div className="mx-auto max-w-xl px-4">
        <div className="mt-4 card space-y-2 p-4 text-[14px]">
          <Row k="ใช้เมื่อ" v={p.when} />
          <Row k="กระเป๋า" v={p.bags} />
          <Row k="ค่าใช้จ่าย" v={p.cost} />
          <Row k="ผลกระทบ" v={p.impact} />
        </div>
        <Section title="ลำดับตามวัน (เวลาโดยประมาณ · ตรวจ SBB)">
          {p.applies.map(n => <div key={n} className="card mb-2 px-4 py-2">
            <div className="py-2 font-bold">วันที่ {n} · {DAYS[n - 1].dateTh}</div>
            {planStepsForDay(p, n).map(([t, s], i) => (
              <div key={i} className="flex gap-3 py-2.5">
                <div className="w-14 shrink-0 text-[13.5px] font-extrabold tabular-nums">{t}</div>
                <div className="text-[14px]">{s}</div>
              </div>
            ))}
          </div>)}
        </Section>
        <Section title="ใช้กับวันไหน">
          <div className="space-y-2">
            {p.applies.map((n) => {
              const d = DAYS[n - 1]
              const on = planB[n] === p.id
              return (
                <div key={n} className="card flex items-center gap-3 p-3.5">
                  <div className="min-w-0 flex-1"><div className="text-[12px] font-bold text-gold">วันที่ {n} · {d.dateTh}</div><div className="truncate font-bold">{d.title}</div></div>
                  {on ? (
                    <button className="btn btn-ghost h-9 px-3 text-[13px]" onClick={() => { setPlanB(n, null); toast('กลับไปใช้แผนเดิมแล้ว') }}>ยกเลิก</button>
                  ) : (
                    <button className="btn btn-primary h-9 px-3 text-[13px]" onClick={() => { setPlanB(n, p.id); toast(`วันที่ ${n} ใช้แผน ${p.id} แล้ว`) }}>ใช้แผนนี้</button>
                  )}
                </div>
              )
            })}
          </div>
        </Section>
        <Section title="ลิงก์ที่เกี่ยวข้อง">
          <div className="flex flex-wrap gap-2">
            {p.links.map((l) => <Ext key={l.q} href={gSearch(l.q)} className="chip !py-2 !px-3 !text-[13px]"><Navigation size={13} /> {l.label}</Ext>)}
          </div>
        </Section>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[12px] text-mute dark:text-white/45"><Sparkles size={13} /> กดใช้แผนแล้วหน้า Today จะเปลี่ยนเป็นลำดับของแผนนี้ทันที</p>
      </div>
    </div>
  )
}

