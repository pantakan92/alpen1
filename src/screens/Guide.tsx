import { Tour } from '../components/Tour'
import { Explore } from '../components/Field'
import { useState } from 'react'
import { Volume2, Square, BookOpen, ChevronRight, AlertTriangle, Camera, Thermometer, ShieldCheck, PartyPopper, Grid3X3, ShoppingBasket, Gift, CalendarDays, Lightbulb } from 'lucide-react'
import { DAYS } from '../data'
import {
  FOOD, SUPERMARKETS, SOUVENIRS, PHRASES, SIGNS, FUN_FACTS, BINGO, SPECIAL_EVENTS, HOLIDAYS, PHOTO_GUIDE, LAYERS, ALT_TEMPS, SAFETY, PRICES,
} from '../data/reference'
import { useStore, toggleCheck } from '../lib/store'
import { canSpeak, speak, stopSpeak } from '../lib/speech'
import { useRoute, go } from '../lib/router'
import { toast, open } from '../lib/bus'
import { PageHeader, Section, Photo, cx } from '../components/ui'

type Tab = 'live' | 'explore' | 'stories' | 'food' | 'talk' | 'fun' | 'photo' | 'safe'
const TABS: { v: Tab; label: string }[] = [
  { v: 'live', label: 'ไกด์นำเที่ยว' },
  { v: 'explore', label: 'ค้นหาและกิจกรรม' },
  { v: 'stories', label: 'เรื่องเล่า' },
  { v: 'food', label: 'กิน & ช้อป' },
  { v: 'talk', label: 'ภาษา & ป้าย' },
  { v: 'fun', label: 'สนุก' },
  { v: 'photo', label: 'ถ่ายรูป' },
  { v: 'safe', label: 'อากาศ & ปลอดภัย' },
]

export default function Guide() {
  const r = useRoute()
  const tab = (TABS.find((t) => t.v === r[1])?.v ?? 'stories') as Tab
  return (
    <div className="pb-10">
      <PageHeader title="Guide" sub="เรื่องเล่า อาหาร ภาษา และเคล็ดลับ" />
      <div className="sticky top-[calc(56px+env(safe-area-inset-top))] z-20 border-b border-black/5 bg-snow/90 backdrop-blur-xl dark:border-white/5 dark:bg-night/90">
        <div className="no-scrollbar mx-auto flex max-w-xl gap-1.5 overflow-x-auto px-4 py-2.5">
          {TABS.map((t) => (
            <button key={t.v} onClick={() => go(`guide/${t.v}`, true)} className={cx('h-9 shrink-0 rounded-full px-3.5 text-[13px] font-bold transition-colors', tab === t.v ? 'bg-forest text-white' : 'bg-black/[0.05] text-mute dark:bg-white/[0.07] dark:text-white/65')}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-xl px-4">
        {tab === 'live' && <Tour />}
        {tab === 'explore' && <Explore />}
        {tab === 'stories' && <Stories />}
        {tab === 'food' && <Food />}
        {tab === 'talk' && <Talk />}
        {tab === 'fun' && <Fun />}
        {tab === 'photo' && <PhotoGuide />}
        {tab === 'safe' && <Safe />}
      </div>
    </div>
  )
}

function useSpeaker() {
  const [id, setId] = useState<string | null>(null)
  const play = (key: string, text: string, lang: Parameters<typeof speak>[1]) => {
    if (id === key) {
      stopSpeak()
      setId(null)
      return
    }
    const ok = speak(text, lang, () => setId((cur) => (cur === key ? null : cur)))
    if (ok) setId(key)
    else toast('เครื่องนี้ไม่รองรับเสียงอ่าน')
  }
  return { id, play }
}

function Stories() {
  const stories = DAYS.flatMap((d) => d.walks.filter((w) => w.story).map((w) => ({ d, w })))
  const { id, play } = useSpeaker()
  const [openId, setOpenId] = useState<string | null>(null)
  return (
    <div className="mt-4 space-y-3">
      {stories.map(({ d, w }) => {
        const isOpen = openId === w.id
        return (
          <div key={w.id} className="card overflow-hidden">
            <button onClick={() => setOpenId(isOpen ? null : w.id)} className="flex w-full items-center gap-3 p-3 text-left">
              <Photo name={d.heroes[Math.min(1, d.heroes.length - 1)]} className="h-16 w-16 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <div className="text-[11.5px] font-bold text-gold">วันที่ {d.n} · {w.title}</div>
                <div className="font-extrabold leading-tight">{w.story!.title}</div>
              </div>
              <ChevronRight size={18} className={cx('text-mute transition-transform', isOpen && 'rotate-90')} />
            </button>
            {isOpen && (
              <div className="border-t border-black/5 p-4 dark:border-white/5">
                <p className="whitespace-pre-line text-[14.5px] leading-relaxed">{w.story!.text}</p>
                {w.story!.tip && <div className="mt-3 flex gap-2 rounded-xl bg-gold/10 p-3 text-[13px]"><Lightbulb size={16} className="mt-0.5 shrink-0 text-gold" />{w.story!.tip}</div>}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {canSpeak() && (
                    <button className="btn btn-soft h-11 text-[13.5px]" onClick={() => play(w.id, `${w.story!.title}. ${w.story!.text}`, 'th-TH')}>
                      {id === w.id ? <Square size={15} /> : <Volume2 size={16} />} {id === w.id ? 'หยุด' : 'ฟังเรื่องเล่า'}
                    </button>
                  )}
                  <button className={cx('btn btn-primary h-11 text-[13.5px]', !canSpeak() && 'col-span-2')} onClick={() => go(`walk/${w.id}`)}><BookOpen size={16} /> เปิดทัวร์เดิน</button>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function Food() {
  return (
    <>
      <Section title="อาหารที่ต้องลอง" kicker="Must eat">
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {FOOD.map((f) => (
            <div key={f.name} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-extrabold">{f.name}</span>
                <span className="shrink-0 text-[12.5px] font-semibold tabular-nums text-mute dark:text-white/55">{f.price}</span>
              </div>
              <div className="text-[12px] font-bold text-gold">{f.where}</div>
              <div className="mt-0.5 text-[13.5px] text-mute dark:text-white/60">{f.text}</div>
            </div>
          ))}
        </div>
      </Section>
      <Section title={<span className="flex items-center gap-2"><ShoppingBasket size={18} /> ซูเปอร์มาร์เก็ต</span>}>
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {SUPERMARKETS.map((s) => (
            <div key={s.name} className="px-4 py-3"><div className="font-bold">{s.name}</div><div className="text-[13px] text-mute dark:text-white/55">{s.text}</div></div>
          ))}
        </div>
      </Section>
      <Section title="ราคาโดยประมาณ">
        <PriceTable rows={PRICES} />
      </Section>
      <Section title={<span className="flex items-center gap-2"><Gift size={18} /> ของฝาก</span>}>
        <PriceTable rows={SOUVENIRS} />
      </Section>
      <Section title={<span className="flex items-center gap-2"><CalendarDays size={18} /> ร้านเปิดไหมช่วงวันหยุด</span>}>
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {HOLIDAYS.map((h) => (
            <div key={h.date} className="flex gap-3 px-4 py-3">
              <div className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl text-[16px] font-extrabold', h.warn ? 'bg-swiss/10 text-swiss' : 'bg-glacier text-forest dark:bg-white/10 dark:text-white')}>{h.date}</div>
              <div><div className="text-[13.5px] font-bold">{h.label}</div><div className="text-[13px] text-mute dark:text-white/55">{h.text}</div></div>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}

function PriceTable({ rows }: { rows: [string, string][] }) {
  return (
    <div className="card divide-y divide-black/5 dark:divide-white/5">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14px]">
          <span>{k}</span>
          <span className="shrink-0 font-bold tabular-nums">{v}</span>
        </div>
      ))}
    </div>
  )
}

function Talk() {
  const { id, play } = useSpeaker()
  const [lang, setLang] = useState<'de' | 'fr'>('de')
  return (
    <>
      <Section title="วลีที่ใช้บ่อย" kicker="แตะเพื่อฟังเสียง" action={
        <div className="flex rounded-full bg-black/[0.05] p-0.5 text-[12px] font-bold dark:bg-white/[0.07]">
          {(['de', 'fr'] as const).map((l) => (
            <button key={l} onClick={() => setLang(l)} className={cx('h-7 rounded-full px-3', lang === l ? 'bg-white text-forest shadow-sm dark:bg-night-3 dark:text-white' : 'text-mute')}>{l === 'de' ? 'เยอรมัน' : 'ฝรั่งเศส'}</button>
          ))}
        </div>
      }>
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {PHRASES.map((p, i) => {
            const text = lang === 'de' ? p.de : p.fr
            const say = lang === 'de' ? p.deSay : p.frSay
            const key = `${lang}${i}`
            return (
              <button key={key} onClick={() => play(key, text.split(' / ')[0], lang === 'de' ? 'de-CH' : 'fr-FR')} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-semibold text-mute dark:text-white/50">{p.th}</div>
                  <div className="text-[16px] font-extrabold leading-tight">{text}</div>
                  <div className="text-[13px] text-forest dark:text-emerald-300">{say}</div>
                </div>
                <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-full', id === key ? 'bg-forest text-white' : 'bg-black/5 dark:bg-white/10')}>
                  {id === key ? <Square size={15} /> : <Volume2 size={17} />}
                </span>
              </button>
            )
          })}
        </div>
        <button className="btn btn-soft mt-3 w-full" onClick={() => open({ kind: 'show', title: 'ยื่นให้คนท้องถิ่นอ่าน', text: "Hello! We are tourists from Thailand and don't speak German or French. Could you please help us? Thank you very much!" })}>
          เปิดการ์ด "ช่วยหน่อยได้ไหม" ตัวใหญ่
        </button>
      </Section>
      <Section title="ป้ายที่เจอบ่อย" kicker="Signs">
        <div className="grid grid-cols-2 gap-2">
          {SIGNS.map((s) => (
            <div key={s.de} className={cx('card p-3', s.alert && 'border-swiss/30 !bg-red-50/60 dark:!bg-red-500/10')}>
              <div className="text-[15px] font-extrabold leading-tight">{s.de}</div>
              <div className="text-[12px] text-mute dark:text-white/50">{s.fr}</div>
              <div className={cx('mt-1 text-[13px] font-bold', s.alert ? 'text-swiss' : 'text-forest dark:text-emerald-300')}>{s.alert && <AlertTriangle size={12} className="mr-1 inline" />}{s.th}</div>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}

function Fun() {
  const checks = useStore((s) => s.checks)
  const got = BINGO.filter((_, i) => checks[`bingo:${i}`]).length
  const lines = bingoLines(BINGO.map((_, i) => !!checks[`bingo:${i}`]))
  return (
    <>
      <Section title={<span className="flex items-center gap-2"><Grid3X3 size={18} /> Swiss Bingo</span>} kicker={`${got}/16 ช่อง · ${lines} แถว`}>
        <div className="grid grid-cols-4 gap-1.5">
          {BINGO.map((b, i) => {
            const on = !!checks[`bingo:${i}`]
            return (
              <button key={b} onClick={() => toggleCheck(`bingo:${i}`)} className={cx('aspect-square rounded-xl border p-1.5 text-[11px] font-bold leading-tight transition-all', on ? 'border-forest bg-forest text-white' : 'border-black/10 bg-white dark:border-white/10 dark:bg-night-2')}>
                {b}
              </button>
            )
          })}
        </div>
        {lines > 0 && <div className="mt-2 text-center text-[13px] font-bold text-gold"><PartyPopper size={15} className="mr-1 inline" /> บิงโก {lines} แถว!</div>}
      </Section>
      <Section title="รู้ไหม?" kicker="Fun facts">
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
          {FUN_FACTS.map((f) => (
            <div key={f.n} className="card w-[260px] shrink-0 snap-start p-4">
              <div className="text-[28px] font-extrabold leading-none text-gold/70">{f.n}</div>
              <div className="mt-2 font-extrabold leading-tight">{f.title}</div>
              <div className="mt-1 text-[13px] text-mute dark:text-white/60">{f.text}</div>
            </div>
          ))}
        </div>
      </Section>
      <Section title="งานพิเศษช่วงทริป" kicker="Events">
        <div className="space-y-2">
          {SPECIAL_EVENTS.map((e) => (
            <div key={e.title} className="card flex gap-3 p-4">
              <div className="w-14 shrink-0 text-center"><div className="text-[13px] font-extrabold text-swiss">{e.date}</div><div className="text-[11px] text-mute">วันที่ {e.day}</div></div>
              <div><div className="font-bold">{e.title}</div><div className="text-[13px] text-mute dark:text-white/55">{e.text}</div>{'time' in e && e.time && <div className="mt-1 text-[12px] font-semibold text-forest dark:text-emerald-300">{String(e.time)}</div>}</div>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}

function bingoLines(b: boolean[]) {
  const L: number[][] = []
  for (let i = 0; i < 4; i++) {
    L.push([0, 1, 2, 3].map((j) => i * 4 + j))
    L.push([0, 1, 2, 3].map((j) => j * 4 + i))
  }
  L.push([0, 5, 10, 15], [3, 6, 9, 12])
  return L.filter((l) => l.every((k) => b[k])).length
}

function PhotoGuide() {
  return (
    <>
      <Section title={<span className="flex items-center gap-2"><Camera size={18} /> ช่วงแสงสวย</span>}>
        <div className="grid grid-cols-2 gap-2">
          {PHOTO_GUIDE.light.map(([k, v]) => (
            <div key={k} className="card p-3"><div className="text-[12px] font-semibold text-mute dark:text-white/55">{k}</div><div className="text-[15px] font-extrabold">{v}</div></div>
          ))}
        </div>
      </Section>
      <Section title="ตั้งค่ากล้องบนหิมะ">
        <ul className="card space-y-2 p-4 text-[14px]">
          {PHOTO_GUIDE.settings.map((s) => <li key={s} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{s}</li>)}
        </ul>
      </Section>
      <Section title="ถ่ายคน · หุบเขา">
        <div className="card space-y-3 p-4 text-[14px]">
          <p>{PHOTO_GUIDE.people}</p>
          <p className="text-mute dark:text-white/60">{PHOTO_GUIDE.valley}</p>
        </div>
      </Section>
      <Section title="วันเมฆเยอะก็ถ่ายสวยได้">
        <div className="grid grid-cols-2 gap-2">
          {PHOTO_GUIDE.cloudy.map((c) => (
            <div key={c.title} className="card p-3"><div className="font-bold">{c.title}</div><div className="text-[12.5px] text-mute dark:text-white/55">{c.text}</div></div>
          ))}
        </div>
      </Section>
    </>
  )
}

function Safe() {
  const max = 6
  const min = -14
  return (
    <>
      <Section title={<span className="flex items-center gap-2"><Thermometer size={18} /> หนาวแค่ไหนตามความสูง</span>} kicker="ค่าเฉลี่ยปลายธันวาคม">
        <div className="card p-4">
          {ALT_TEMPS.map(([name, alt, lo, hi]) => (
            <div key={name} className="flex items-center gap-3 py-1.5">
              <div className="w-32 shrink-0"><div className="text-[13.5px] font-bold leading-tight">{name}</div><div className="text-[11px] text-mute">{alt.toLocaleString()} ม.</div></div>
              <div className="relative h-2.5 flex-1 rounded-full bg-black/[0.06] dark:bg-white/10">
                <div className="absolute h-full rounded-full bg-gradient-to-r from-sky-500 to-amber-400" style={{ left: `${((lo - min) / (max - min)) * 100}%`, right: `${100 - ((hi - min) / (max - min)) * 100}%` }} />
              </div>
              <div className="w-16 shrink-0 text-right text-[12.5px] font-bold tabular-nums">{lo}° / {hi}°</div>
            </div>
          ))}
        </div>
      </Section>
      <Section title="แต่งตัว 3 ชั้น">
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {LAYERS.map((l) => (
            <div key={l.title} className="flex gap-3 px-4 py-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest text-[13px] font-extrabold text-white">{l.n}</span>
              <div><div className="font-bold">{l.title}</div><div className="text-[13px] text-mute dark:text-white/55">{l.text}</div></div>
            </div>
          ))}
        </div>
      </Section>
      <Section title={<span className="flex items-center gap-2"><ShieldCheck size={18} /> ความปลอดภัยบนหิมะ</span>}>
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {SAFETY.map((s) => (
            <div key={s.title} className="px-4 py-3"><div className="font-bold">{s.title}</div><div className="text-[13px] text-mute dark:text-white/55">{s.text}</div></div>
          ))}
        </div>
      </Section>
    </>
  )
}
