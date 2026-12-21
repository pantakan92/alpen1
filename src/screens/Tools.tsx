import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownUp, Plus, Trash2, Camera, Luggage, NotebookPen, Receipt, ImageOff, Check, X, Download } from 'lucide-react'
import { DAYS } from '../data'
import { RATES, MONEY_TIPS } from '../data/reference'
import { useStore, setState, uid, type Expense, type JournalEntry, type LuggageItem } from '../lib/store'
import { useNow } from '../lib/clock'
import { tripStatus } from '../lib/engine'
import { savePhoto, loadPhoto, deletePhoto } from '../lib/photos'
import { back } from '../lib/router'
import { toast, confirmAsk } from '../lib/bus'
import { PageHeader, Section, Segmented, Empty, Sheet, cx } from '../components/ui'

type Cur = 'CHF' | 'EUR' | 'THB'
const toTHB = (amount: number, cur: Cur) => (cur === 'THB' ? amount : cur === 'CHF' ? amount * RATES.thbPerChf : amount * RATES.thbPerEur)
const fmt = (n: number, d = 2) => n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d })

function Shell({ title, sub, children, right }: { title: string; sub?: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="pb-10">
      <PageHeader title={title} sub={sub} onBack={() => back('kit')} right={right} />
      <div className="mx-auto max-w-xl px-4">{children}</div>
    </div>
  )
}

const inputCls = 'h-12 w-full rounded-xl border border-black/10 bg-white px-3.5 text-[16px] outline-none focus:border-forest dark:border-white/10 dark:bg-night-2'

/* ------------------------------------------------------------- MONEY */
export function MoneyView() {
  const [amt, setAmt] = useState('10')
  const [from, setFrom] = useState<Cur>('CHF')
  const v = parseFloat(amt.replace(',', '.')) || 0
  const thb = toTHB(v, from)
  const outs: { c: Cur; v: number }[] = [
    { c: 'THB', v: thb },
    { c: 'CHF', v: thb / RATES.thbPerChf },
    { c: 'EUR', v: thb / RATES.thbPerEur },
  ].filter((o) => o.c !== from) as { c: Cur; v: number }[]
  const quick = from === 'THB' ? [100, 500, 1000, 5000] : [5, 10, 20, 50, 100]
  return (
    <Shell title="แปลงเงิน" sub={`เรตอ้างอิง 1 CHF ≈ ${RATES.thbPerChf} ฿ · 1 EUR ≈ ${RATES.thbPerEur} ฿`}>
      <div className="mt-4 card p-4">
        <Segmented<Cur> value={from} onChange={setFrom} options={[{ v: 'CHF', label: 'CHF ฟรังก์' }, { v: 'EUR', label: 'EUR ยูโร' }, { v: 'THB', label: 'THB บาท' }]} />
        <div className="mt-4 flex items-center gap-2">
          <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(/[^\d.,]/g, ''))} className="h-16 min-w-0 flex-1 rounded-2xl bg-black/[0.04] px-4 text-[32px] font-extrabold tabular-nums outline-none dark:bg-white/[0.06]" aria-label="จำนวนเงิน" />
          <span className="text-[18px] font-bold text-mute">{from}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {quick.map((q) => <button key={q} onClick={() => setAmt(String(q))} className="chip !px-3 !py-1.5">{q}</button>)}
        </div>
        <div className="my-4 flex items-center gap-2 text-mute"><div className="h-px flex-1 bg-black/10 dark:bg-white/10" /><ArrowDownUp size={16} /><div className="h-px flex-1 bg-black/10 dark:bg-white/10" /></div>
        {outs.map((o) => (
          <div key={o.c} className="flex items-baseline justify-between py-1">
            <span className="text-[14px] font-semibold text-mute dark:text-white/55">{o.c}</span>
            <span className="text-[28px] font-extrabold tabular-nums tracking-tight">{fmt(o.v, o.c === 'THB' ? 0 : 2)}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 px-1 text-[11.5px] text-mute dark:text-white/45">เรตคงที่จากแผน (ไม่อัปเดตสด) ใช้ประมาณราคา · บัตรจะคิดเรตจริงของวันนั้น</p>
      <Section title="เคล็ดลับเรื่องเงิน">
        <ul className="card space-y-2 p-4 text-[14px]">
          {MONEY_TIPS.map((t) => <li key={t} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{t}</li>)}
        </ul>
      </Section>
    </Shell>
  )
}

/* ------------------------------------------------------------- EXPENSES */
const CATS = ['อาหาร', 'เดินทาง', 'ที่พัก', 'ตั๋ว/กระเช้า', 'ของฝาก', 'อื่น ๆ'] as const
const WHO = ['กองกลาง', 'ผม', 'แฟน', 'แม่'] as const

export function ExpensesView() {
  const list = useStore((s) => s.expenses)
  const now = useNow(300)
  const st = tripStatus(now)
  const [adding, setAdding] = useState(false)
  const [filter, setFilter] = useState<number>(0)
  const shown = filter ? list.filter((e) => e.day === filter) : list
  const total = shown.reduce((a, e) => a + toTHB(e.amount, e.cur), 0)
  const byCat = useMemo(() => {
    const m = new Map<string, number>()
    shown.forEach((e) => m.set(e.cat, (m.get(e.cat) ?? 0) + toTHB(e.amount, e.cur)))
    return [...m.entries()].sort((a, b) => b[1] - a[1])
  }, [shown])
  const exportCsv = () => {
    const rows = [['date', 'day', 'amount', 'currency', 'thb', 'category', 'who', 'note'], ...list.map((e) => [new Date(e.ts).toISOString(), e.day, e.amount, e.cur, Math.round(toTHB(e.amount, e.cur)), e.cat, e.who, e.note.replace(/"/g, "'")])]
    const csv = '\ufeff' + rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = 'alpen-expenses.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }
  return (
    <Shell title="ค่าใช้จ่าย" sub="บันทึกเก็บไว้ในเครื่องนี้" right={list.length ? <button onClick={exportCsv} className="grid h-10 w-10 place-items-center rounded-full" aria-label="ส่งออก CSV"><Download size={19} /></button> : undefined}>
      <div className="mt-4 overflow-hidden rounded-[22px] bg-forest p-5 text-white">
        <div className="text-[12px] font-bold text-gold">{filter ? `วันที่ ${filter}` : 'ทั้งทริป'}</div>
        <div className="mt-1 text-[34px] font-extrabold tabular-nums tracking-tight">฿{fmt(total, 0)}</div>
        <div className="text-[13px] text-white/75">≈ CHF {fmt(total / RATES.thbPerChf)} · เฉลี่ย ฿{fmt(total / 3, 0)}/คน</div>
        {byCat.length > 0 && (
          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/15">
            {byCat.map(([c, v], i) => <div key={c} style={{ width: `${(v / total) * 100}%`, opacity: 1 - i * 0.14 }} className="bg-gold" title={c} />)}
          </div>
        )}
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-white/80">
          {byCat.map(([c, v]) => <span key={c}>{c} ฿{fmt(v, 0)}</span>)}
        </div>
      </div>
      <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4">
        {[0, ...DAYS.map((d) => d.n)].map((n) => (
          <button key={n} onClick={() => setFilter(n)} className={cx('h-9 shrink-0 rounded-full px-3.5 text-[13px] font-bold', filter === n ? 'bg-forest text-white' : 'bg-black/[0.05] text-mute dark:bg-white/[0.07] dark:text-white/65')}>{n ? `วัน ${n}` : 'ทั้งหมด'}</button>
        ))}
      </div>
      <div className="mt-3">
        {shown.length === 0 ? (
          <Empty icon={Receipt} title="ยังไม่มีรายการ" text="กดปุ่ม + เพื่อจดค่าใช้จ่ายครั้งแรก" />
        ) : (
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            {[...shown].sort((a, b) => b.ts - a.ts).map((e) => (
              <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14.5px] font-bold">{e.note || e.cat}</div>
                  <div className="text-[12px] text-mute dark:text-white/50">วัน {e.day} · {e.cat} · {e.who}</div>
                </div>
                <div className="text-right">
                  <div className="text-[15px] font-extrabold tabular-nums">{e.cur} {fmt(e.amount)}</div>
                  {e.cur !== 'THB' && <div className="text-[11.5px] text-mute tabular-nums">฿{fmt(toTHB(e.amount, e.cur), 0)}</div>}
                </div>
                <button onClick={() => { void confirmAsk('ลบรายการนี้?', 'ลบ').then((ok) => ok && setState((s) => ({ ...s, expenses: s.expenses.filter((x) => x.id !== e.id) }))) }} className="grid h-9 w-9 place-items-center rounded-full text-mute hover:bg-black/5" aria-label="ลบ"><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        )}
      </div>
      <Fab onClick={() => setAdding(true)} label="เพิ่มค่าใช้จ่าย" />
      <ExpenseSheet open={adding} onClose={() => setAdding(false)} defaultDay={st.day?.n ?? 1} />
    </Shell>
  )
}

function Fab({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-label={label} className="fixed bottom-[calc(var(--tabbar-h)+16px)] left-[max(16px,calc(50%-272px))] z-40 flex h-14 items-center gap-2 rounded-full bg-swiss px-5 font-bold text-white shadow-[var(--shadow-float)] active:scale-95">
      <Plus size={22} /> {label}
    </button>
  )
}

function ExpenseSheet({ open, onClose, defaultDay }: { open: boolean; onClose: () => void; defaultDay: number }) {
  const [amount, setAmount] = useState('')
  const [cur, setCur] = useState<Cur>('CHF')
  const [cat, setCat] = useState<string>('อาหาร')
  const [who, setWho] = useState<string>('กองกลาง')
  const [note, setNote] = useState('')
  const [day, setDay] = useState(defaultDay)
  useEffect(() => {
    if (open) {
      setAmount('')
      setNote('')
      setDay(defaultDay)
      setCur(defaultDay === 3 ? 'EUR' : 'CHF')
    }
  }, [open, defaultDay])
  const save = () => {
    const a = parseFloat(amount.replace(',', '.'))
    if (!a || a <= 0) return toast('ใส่จำนวนเงินก่อน')
    const e: Expense = { id: uid(), ts: Date.now(), day, amount: a, cur, cat, note: note.trim(), who }
    setState((s) => ({ ...s, expenses: [...s.expenses, e] }))
    toast('บันทึกแล้ว')
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title="เพิ่มค่าใช้จ่าย">
      <div className="space-y-3">
        <div className="flex gap-2">
          <input autoFocus inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ''))} className={cx(inputCls, 'h-14 text-[24px] font-extrabold')} />
          <div className="w-40 shrink-0"><Segmented<Cur> value={cur} onChange={setCur} options={[{ v: 'CHF', label: 'CHF' }, { v: 'EUR', label: 'EUR' }, { v: 'THB', label: '฿' }]} /></div>
        </div>
        <Chips label="หมวด" value={cat} set={setCat} options={CATS} />
        <Chips label="ใครจ่าย" value={who} set={setWho} options={WHO} />
        <div>
          <div className="mb-1.5 text-[12.5px] font-bold text-mute">วันที่</div>
          <div className="flex gap-1.5">{DAYS.map((d) => <button key={d.n} onClick={() => setDay(d.n)} className={cx('h-10 flex-1 rounded-xl text-[13px] font-bold', day === d.n ? 'bg-forest text-white' : 'bg-black/[0.05] dark:bg-white/[0.07]')}>{d.n}</button>)}</div>
        </div>
        <input placeholder="บันทึก เช่น ฟองดูว์ Gruyères" value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} />
        <button onClick={save} className="btn btn-primary w-full"><Check size={18} /> บันทึก</button>
      </div>
    </Sheet>
  )
}

function Chips({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: readonly string[] }) {
  return (
    <div>
      <div className="mb-1.5 text-[12.5px] font-bold text-mute">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => <button key={o} onClick={() => set(o)} className={cx('h-9 rounded-full px-3.5 text-[13px] font-bold', value === o ? 'bg-forest text-white' : 'bg-black/[0.05] dark:bg-white/[0.07]')}>{o}</button>)}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------- PHOTOS */
function usePhoto(key?: string) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let u: string | null = null
    let alive = true
    if (key) loadPhoto(key).then((x) => { u = x; if (alive) setUrl(x) }).catch(() => setUrl(null))
    else setUrl(null)
    return () => {
      alive = false
      if (u) URL.revokeObjectURL(u)
    }
  }, [key])
  return url
}

function StoredPhoto({ k, className }: { k?: string; className?: string }) {
  const url = usePhoto(k)
  if (!k) return null
  if (!url) return <div className={cx('grid place-items-center bg-black/5 text-mute dark:bg-white/5', className)}><ImageOff size={20} /></div>
  return <img src={url} alt="" className={cx('object-cover', className)} />
}

function PhotoPicker({ value, onChange }: { value?: string; onChange: (k?: string) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  return (
    <div>
      <input ref={ref} type="file" accept="image/*" capture="environment" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]
        if (!f) return
        setBusy(true)
        try {
          const k = await savePhoto(f)
          onChange(k)
        } catch {
          toast('บันทึกรูปไม่ได้')
        } finally {
          setBusy(false)
          e.target.value = ''
        }
      }} />
      {value ? (
        <div className="relative">
          <StoredPhoto k={value} className="h-44 w-full rounded-2xl" />
          <button onClick={() => { deletePhoto(value); onChange(undefined) }} className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white" aria-label="ลบรูป"><X size={17} /></button>
        </div>
      ) : (
        <button onClick={() => ref.current?.click()} className="flex h-24 w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-black/15 text-[13px] font-bold text-mute dark:border-white/15">
          <Camera size={22} /> {busy ? 'กำลังบันทึก…' : 'ถ่ายรูป / เลือกรูป'}
        </button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------- LUGGAGE */
export function LuggageView() {
  const list = useStore((s) => s.luggage)
  const [adding, setAdding] = useState(false)
  const active = list.filter((l) => !l.collected)
  const old = list.filter((l) => l.collected)
  return (
    <Shell title="ฝากกระเป๋า" sub="จดเลขตู้ รหัส และถ่ายรูปไว้ กันลืม">
      <div className="mt-4 space-y-2.5">
        {active.length === 0 && <Empty icon={Luggage} title="ไม่มีกระเป๋าที่ฝากอยู่" text="วันที่ 4 ฝากที่ Spiez · วันที่ 6 ฝากที่ Interlaken Ost" />}
        {active.map((l) => <LuggageCard key={l.id} l={l} />)}
      </div>
      {old.length > 0 && (
        <Section title="รับคืนแล้ว">
          <div className="space-y-2 opacity-70">{old.map((l) => <LuggageCard key={l.id} l={l} />)}</div>
        </Section>
      )}
      <Fab onClick={() => setAdding(true)} label="ฝากกระเป๋า" />
      <LuggageSheet open={adding} onClose={() => setAdding(false)} />
    </Shell>
  )
}

function LuggageCard({ l }: { l: LuggageItem }) {
  const set = (patch: Partial<LuggageItem>) => setState((s) => ({ ...s, luggage: s.luggage.map((x) => (x.id === l.id ? { ...x, ...patch } : x)) }))
  return (
    <div className="card overflow-hidden">
      {l.photo && <StoredPhoto k={l.photo} className="h-40 w-full" />}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-extrabold">{l.place}</div>
            {l.until && <div className="text-[12.5px] text-mute dark:text-white/55">รับคืนก่อน {l.until}</div>}
          </div>
          {l.collected && <span className="chip">รับแล้ว</span>}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-black/[0.04] p-3 dark:bg-white/[0.06]"><div className="text-[11.5px] text-mute">เลขตู้</div><div className="text-[24px] font-extrabold tabular-nums">{l.locker || '—'}</div></div>
          <div className="rounded-xl bg-black/[0.04] p-3 dark:bg-white/[0.06]"><div className="text-[11.5px] text-mute">รหัส</div><div className="text-[24px] font-extrabold tracking-widest tabular-nums">{l.code || '—'}</div></div>
        </div>
        {l.note && <div className="mt-2 text-[13px] text-mute dark:text-white/60">{l.note}</div>}
        <div className="mt-3 flex gap-2">
          <button className={cx('btn h-10 flex-1 text-[13.5px]', l.collected ? 'btn-soft' : 'btn-primary')} onClick={() => set({ collected: !l.collected })}>{l.collected ? 'ยังไม่ได้รับ' : 'รับกระเป๋าแล้ว'}</button>
          <button className="btn btn-soft h-10 px-3" aria-label="ลบ" onClick={() => { void confirmAsk('ลบรายการนี้?', 'ลบ').then((ok) => { if (ok) { if (l.photo) deletePhoto(l.photo); setState((s) => ({ ...s, luggage: s.luggage.filter((x) => x.id !== l.id) })) } }) }}><Trash2 size={16} /></button>
        </div>
      </div>
    </div>
  )
}

function LuggageSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [f, setF] = useState({ place: '', locker: '', code: '', until: '', note: '', photo: undefined as string | undefined })
  useEffect(() => {
    if (open) setF({ place: '', locker: '', code: '', until: '', note: '', photo: undefined })
  }, [open])
  const save = () => {
    if (!f.place && !f.locker && !f.photo) return toast('ใส่สถานที่ เลขตู้ หรือรูปอย่างน้อยหนึ่งอย่าง')
    const item: LuggageItem = { id: uid(), ts: Date.now(), place: f.place || 'ตู้ล็อกเกอร์', locker: f.locker, code: f.code, until: f.until, note: f.note, photo: f.photo, collected: false }
    setState((s) => ({ ...s, luggage: [item, ...s.luggage] }))
    toast('บันทึกแล้ว')
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title="ฝากกระเป๋า">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {['Spiez สถานี', 'Interlaken Ost', 'Happy Inn Lodge', 'ibis Luzern', 'Luzern สถานี'].map((p) => (
            <button key={p} onClick={() => setF((x) => ({ ...x, place: p }))} className={cx('h-9 rounded-full px-3 text-[13px] font-bold', f.place === p ? 'bg-forest text-white' : 'bg-black/[0.05] dark:bg-white/[0.07]')}>{p}</button>
          ))}
        </div>
        <input placeholder="สถานที่" value={f.place} onChange={(e) => setF((x) => ({ ...x, place: e.target.value }))} className={inputCls} />
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="เลขตู้" value={f.locker} onChange={(e) => setF((x) => ({ ...x, locker: e.target.value }))} className={inputCls} />
          <input placeholder="รหัส / PIN" value={f.code} onChange={(e) => setF((x) => ({ ...x, code: e.target.value }))} className={inputCls} />
        </div>
        <input placeholder="รับคืนก่อน (เช่น 15:50)" value={f.until} onChange={(e) => setF((x) => ({ ...x, until: e.target.value }))} className={inputCls} />
        <input placeholder="หมายเหตุ" value={f.note} onChange={(e) => setF((x) => ({ ...x, note: e.target.value }))} className={inputCls} />
        <PhotoPicker value={f.photo} onChange={(k) => setF((x) => ({ ...x, photo: k }))} />
        <button onClick={save} className="btn btn-primary w-full"><Check size={18} /> บันทึก</button>
      </div>
    </Sheet>
  )
}

/* ------------------------------------------------------------- JOURNAL */
const MOODS = ['😫', '😕', '🙂', '😊', '🤩']

export function JournalView() {
  const list = useStore((s) => s.journal)
  const now = useNow(300)
  const st = tripStatus(now)
  const [adding, setAdding] = useState(false)
  return (
    <Shell title="บันทึกการเดินทาง" sub="เก็บในเครื่องนี้ · ไม่ส่งขึ้นอินเทอร์เน็ต">
      <div className="mt-4 space-y-3">
        {list.length === 0 && <Empty icon={NotebookPen} title="ยังไม่มีบันทึก" text="เขียนสั้น ๆ ทุกเย็น ว่าวันนี้ชอบอะไรที่สุด" />}
        {[...list].sort((a, b) => b.ts - a.ts).map((j) => (
          <div key={j.id} className="card overflow-hidden">
            {j.photo && <StoredPhoto k={j.photo} className="h-52 w-full" />}
            <div className="p-4">
              <div className="flex items-center justify-between">
                <div className="text-[12px] font-bold text-gold">วันที่ {j.day} · {DAYS[j.day - 1]?.title}</div>
                <span className="text-[22px]">{MOODS[j.mood] ?? ''}</span>
              </div>
              <p className="mt-1 whitespace-pre-line text-[14.5px] leading-relaxed">{j.text}</p>
              <div className="mt-2 flex items-center justify-between text-[11.5px] text-mute">
                <span>{new Date(j.ts).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                <button onClick={() => { void confirmAsk('ลบบันทึกนี้?', 'ลบ').then((ok) => { if (ok) { if (j.photo) deletePhoto(j.photo); setState((s) => ({ ...s, journal: s.journal.filter((x) => x.id !== j.id) })) } }) }} className="flex items-center gap-1 font-bold"><Trash2 size={13} /> ลบ</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <Fab onClick={() => setAdding(true)} label="เขียนบันทึก" />
      <JournalSheet open={adding} onClose={() => setAdding(false)} defaultDay={st.day?.n ?? 1} />
    </Shell>
  )
}

function JournalSheet({ open, onClose, defaultDay }: { open: boolean; onClose: () => void; defaultDay: number }) {
  const [text, setText] = useState('')
  const [mood, setMood] = useState(3)
  const [day, setDay] = useState(defaultDay)
  const [photo, setPhoto] = useState<string | undefined>()
  useEffect(() => {
    if (open) {
      setText('')
      setMood(3)
      setDay(defaultDay)
      setPhoto(undefined)
    }
  }, [open, defaultDay])
  const save = () => {
    if (!text.trim() && !photo) return toast('เขียนอะไรสักนิด หรือแนบรูป')
    const e: JournalEntry = { id: uid(), ts: Date.now(), day, text: text.trim(), mood, photo }
    setState((s) => ({ ...s, journal: [...s.journal, e] }))
    toast('บันทึกแล้ว')
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title="บันทึกวันนี้">
      <div className="space-y-3">
        <div className="flex gap-1.5">{DAYS.map((d) => <button key={d.n} onClick={() => setDay(d.n)} className={cx('h-10 flex-1 rounded-xl text-[13px] font-bold', day === d.n ? 'bg-forest text-white' : 'bg-black/[0.05] dark:bg-white/[0.07]')}>{d.n}</button>)}</div>
        <div className="flex justify-between rounded-2xl bg-black/[0.04] p-2 dark:bg-white/[0.06]">
          {MOODS.map((m, i) => <button key={m} onClick={() => setMood(i)} className={cx('grid h-12 w-12 place-items-center rounded-xl text-[26px] transition-transform', mood === i ? 'scale-110 bg-white shadow dark:bg-night-3' : 'opacity-50')} aria-label={`อารมณ์ ${i + 1}`}>{m}</button>)}
        </div>
        <textarea rows={5} placeholder="วันนี้ประทับใจอะไรที่สุด?" value={text} onChange={(e) => setText(e.target.value)} className={cx(inputCls, 'h-auto py-3 leading-relaxed')} />
        <PhotoPicker value={photo} onChange={setPhoto} />
        <button onClick={save} className="btn btn-primary w-full"><Check size={18} /> บันทึก</button>
      </div>
    </Sheet>
  )
}
