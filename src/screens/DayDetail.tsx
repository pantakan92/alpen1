import { defaultMode, walkPlan } from '../lib/walkPlan'
import { useState } from 'react'
import {
  Footprints, ChevronRight, Utensils, Camera, Navigation, AlertTriangle, Sparkles, Armchair, Lightbulb, Clock, Sunrise, Sunset, Moon,
  Target, Heart, Wallet, Shuffle, CheckCircle2, Video, BadgeCheck, Coffee, Coins,
} from 'lucide-react'
import { dayByN, type Day, type BudgetStatus } from '../data'
import { stayById } from '../data/places'
import { PLAN_B } from '../data/planb'
import { NIGHT_CHECK } from '../data/reference'
import { timedEvents } from '../lib/engine'
import { useStore, toggleCheck, setPlanB } from '../lib/store'
import { gHome } from '../lib/share'
import { gSearch } from '../lib/links'
import { go, back } from '../lib/router'
import { open, toast } from '../lib/bus'
import { WeatherCard } from '../components/Weather'
import { PageHeader, Photo, Section, Segmented, Check, Ext, cx } from '../components/ui'
import { Timeline } from './Today'
import AltitudeCard from '../components/AltitudeCard'
import { TiredDots } from './Journey'

type Tab = 'plan' | 'walk' | 'eat' | 'photo' | 'prep'

const BUDGET_LABEL: Record<BudgetStatus, { t: string; c: string }> = {
  paid: { t: 'จ่ายแล้ว', c: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
  pass: { t: 'รวมพาส', c: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  onsite: { t: 'จ่ายหน้างาน', c: 'bg-amber-400/20 text-amber-800 dark:text-amber-300' },
  todo: { t: 'ต้องซื้อ', c: 'bg-swiss/15 text-swiss' },
  optional: { t: 'ไม่บังคับ', c: 'bg-black/5 text-mute dark:bg-white/10 dark:text-white/60' },
}

export default function DayDetail({ n }: { n: number }) {
  const day = dayByN(n)
  const [tab, setTab] = useState<Tab>('plan')
  return (
    <div className="pb-10">
      <PageHeader
        title={`วันที่ ${day.n} · ${day.title}`}
        sub={`${day.dow} ${day.dateTh}`}
        onBack={() => back('journey')}
        right={
          <div className="flex gap-1">
            <button disabled={day.n <= 1} onClick={() => go(`day/${day.n - 1}`, true)} className="grid h-10 w-10 place-items-center rounded-full text-[13px] font-bold disabled:opacity-30" aria-label="วันก่อน">‹</button>
            <button disabled={day.n >= 7} onClick={() => go(`day/${day.n + 1}`, true)} className="grid h-10 w-10 place-items-center rounded-full text-[13px] font-bold disabled:opacity-30" aria-label="วันถัดไป">›</button>
          </div>
        }
      />
      <div className="relative h-52 overflow-hidden">
        <Photo name={day.heroes[0]} eager className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-xl px-5 pb-4 text-white">
          <div className="text-[12.5px] font-bold text-gold">{day.tagline}</div>
          <p className="mt-1 text-[14px] leading-relaxed text-white/90">{day.lead}</p>
        </div>
      </div>
      <div className="mx-auto max-w-xl px-4">
        <div className="sticky top-[calc(56px+env(safe-area-inset-top))] z-20 -mx-4 bg-snow/90 px-4 py-2.5 backdrop-blur-xl dark:bg-night/90">
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            size="sm"
            options={[
              { v: 'plan', label: 'แผน' },
              { v: 'walk', label: 'เดิน' },
              { v: 'eat', label: 'กิน' },
              { v: 'photo', label: 'ถ่ายรูป' },
              { v: 'prep', label: 'เตรียม' },
            ]}
          />
        </div>
        {tab === 'plan' && <PlanTab day={day} />}
        {tab === 'walk' && <WalkTab day={day} />}
        {tab === 'eat' && <EatTab day={day} />}
        {tab === 'photo' && <PhotoTab day={day} />}
        {tab === 'prep' && <PrepTab day={day} />}
      </div>
    </div>
  )
}

function Fact({ icon: I, k, v }: { icon: typeof Clock; k: string; v: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <I size={16} className="mt-0.5 shrink-0 text-forest dark:text-emerald-300" />
      <div className="min-w-0">
        <div className="text-[11.5px] font-semibold text-mute dark:text-white/50">{k}</div>
        <div className="text-[14px] font-bold leading-snug">{v}</div>
      </div>
    </div>
  )
}

function PlanTab({ day }: { day: Day }) {
  const st = useStore((s) => s)
  const events = timedEvents(day, st)
  const pbId = st.planB[day.n]
  const options = PLAN_B.filter((p) => p.applies.includes(day.n))
  return (
    <>
      <div className="mt-3 card grid grid-cols-2 gap-4 p-4">
        <Fact icon={Clock} k="ตื่น" v={day.wake} />
        <Fact icon={Footprints} k="ออกจากที่พัก" v={day.leave} />
        <Fact icon={Target} k="รถขบวนแรก" v={day.firstTrain} />
        <Fact icon={Moon} k="กลับถึง" v={day.returnBy} />
        <Fact icon={Footprints} k="เดินรวม" v={day.walkKm} />
        <div className="flex items-start gap-2.5">
          <Heart size={16} className="mt-0.5 shrink-0 text-forest dark:text-emerald-300" />
          <div>
            <div className="text-[11.5px] font-semibold text-mute dark:text-white/50">ความเหนื่อย</div>
            <TiredDots n={day.tired} className="mt-1.5" />
            <div className="mt-1 text-[11.5px] text-mute dark:text-white/50">{day.tiredWhy}</div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex gap-2 rounded-2xl bg-amber-50 p-3.5 text-[13.5px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
        <AlertTriangle size={17} className="mt-0.5 shrink-0" />
        <div><b>{day.notice.title}</b> · {day.notice.text}</div>
      </div>

      <Section title="สิ่งที่ห้ามพลาด" kicker="Priorities">
        <div className="space-y-2">
          {day.priorities.map((p, i) => (
            <div key={p.title} className="card flex gap-3 p-3.5">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-forest text-[12px] font-extrabold text-white">{i + 1}</span>
              <div>
                <div className="font-bold">{p.title}</div>
                <div className="text-[13px] leading-relaxed text-mute dark:text-white/55">{p.text}</div>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="ไทม์ไลน์" kicker={pbId ? `ใช้แผน ${pbId}` : 'Timeline'}>
        <Timeline day={day} events={events} live />
      </Section>

      {day.seats.length > 0 && (
        <Section title="นั่งฝั่งไหนวิวดี" kicker="Seats">
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            {day.seats.map((s) => (
              <div key={s.leg} className="flex items-center gap-3 px-4 py-3">
                <Armchair size={17} className="shrink-0 text-forest dark:text-emerald-300" />
                <div className="flex-1 text-[14px]">{s.leg}</div>
                <div className="text-[13.5px] font-bold">{s.side}</div>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section title="อากาศ">
        <WeatherCard day={day} />
        <div className="mt-2 flex items-center justify-center gap-4 text-[12.5px] text-mute dark:text-white/55">
          <span className="flex items-center gap-1"><Sunrise size={14} /> {day.sun.rise}</span>
          <span className="flex items-center gap-1"><Sunset size={14} /> {day.sun.set}</span>
          <span className="flex items-center gap-1"><Moon size={14} /> มืด {day.sun.dark}</span>
        </div>
        {day.webcams.length > 0 && (
          <button className="btn btn-soft mt-3 w-full" onClick={() => open({ kind: 'webcams', ids: day.webcams })}>
            <Video size={17} /> ดูกล้องสดก่อนตัดสินใจ
          </button>
        )}
      </Section>

      <Section title="ถ้าแผนไม่เป็นไปตามคาด" kicker="If things break">
        <div className="card divide-y divide-black/5 text-[14px] dark:divide-white/5">
          <div className="px-4 py-3"><div className="text-[12px] font-bold text-mute dark:text-white/50">ช้ากว่าแผน</div>{day.ifBroken.slow}</div>
          <div className="px-4 py-3"><div className="text-[12px] font-bold text-mute dark:text-white/50">เหนื่อย</div>{day.ifBroken.tired}</div>
          <div className="px-4 py-3"><div className="text-[12px] font-bold text-mute dark:text-white/50">อากาศไม่ดี</div>{day.ifBroken.weather}</div>
        </div>
        {options.length > 0 && (
          <div className="mt-3 space-y-2">
            {options.map((p) => (
              <div key={p.id} className={cx('card flex items-center gap-3 p-3.5', pbId === p.id && 'ring-2 ring-gold')}>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/15 text-[13px] font-extrabold text-gold">{p.id}</span>
                <button className="min-w-0 flex-1 text-left" onClick={() => go(`planb/${p.id}`)}>
                  <div className="font-bold">{p.title}</div>
                  <div className="truncate text-[12.5px] text-mute dark:text-white/55">{p.when}</div>
                </button>
                {pbId === p.id ? (
                  <button className="btn btn-ghost h-9 px-3 text-[13px]" onClick={() => { setPlanB(day.n, null); toast('กลับไปใช้แผนเดิมแล้ว') }}>ยกเลิก</button>
                ) : (
                  <button className="btn btn-primary h-9 px-3 text-[13px]" onClick={() => { setPlanB(day.n, p.id); toast(`วันที่ ${day.n} ใช้แผน ${p.id} แล้ว`) }}>ใช้แผนนี้</button>
                )}
              </div>
            ))}
          </div>
        )}
        {day.backups.length > 0 && (
          <ul className="mt-3 space-y-1.5 px-1 text-[13.5px]">
            {day.backups.map((b) => (
              <li key={b} className="flex gap-2"><Shuffle size={14} className="mt-1 shrink-0 text-gold" /> {b}</li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="ภารกิจวันนี้" kicker="Mission">
        <div className="card space-y-3 p-4 text-[14px]">
          <div className="flex gap-2.5"><Sparkles size={17} className="mt-0.5 shrink-0 text-gold" /><span>{day.mission}</span></div>
          <div className="flex gap-2.5"><Utensils size={17} className="mt-0.5 shrink-0 text-gold" /><span><b>ต้องลอง:</b> {day.mustTry}</span></div>
          <div className="flex gap-2.5"><Lightbulb size={17} className="mt-0.5 shrink-0 text-gold" /><span><b>รู้ไหม?</b> {day.didYouKnow}</span></div>
        </div>
      </Section>

      <Section title="สำหรับคุณแม่" kicker="Mom mode">
        <div className="card divide-y divide-black/5 text-[14px] dark:divide-white/5">
          {([
            ['เดิน', day.mom.walking],
            ['ทางชัน', day.mom.climb],
            ['บันได', day.mom.stairs],
            ['ห้องน้ำ', day.mom.toilets],
            ['ช่วงไม่มีห้องน้ำ', day.mom.noToilet],
            ['จุดอุ่น', day.mom.warm],
            ['นั่งรอได้ที่', day.mom.wait],
            ['ทางเลือกง่าย', day.mom.easy],
          ] as const).map(([k, v]) => (
            <div key={k} className="flex gap-3 px-4 py-2.5">
              <div className="w-24 shrink-0 text-[12.5px] font-semibold text-mute dark:text-white/50">{k}</div>
              <div className="flex-1">{v}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="งบวันนี้" kicker="Budget">
        <div className="card p-4">
          {day.budget.items.map((b) => (
            <div key={b.label} className="flex items-center gap-2 py-1.5 text-[14px]">
              <div className="flex-1">{b.label}</div>
              <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-bold', BUDGET_LABEL[b.status].c)}>{BUDGET_LABEL[b.status].t}</span>
              <div className="w-24 text-right font-semibold tabular-nums">{b.amount}</div>
            </div>
          ))}
          <div className="mt-2 flex items-center justify-between border-t border-black/5 pt-3 dark:border-white/5">
            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-mute dark:text-white/55"><Wallet size={15} /> ต่อคน</span>
            <span className="text-right"><b className="text-[16px]">{day.budget.perPerson}</b><br /><span className="text-[12px] text-mute dark:text-white/50">{day.budget.thb}</span></span>
          </div>
        </div>
      </Section>
    </>
  )
}

function WalkTab({ day }: { day: Day }) {
  const energy = useStore((s) => s.settings.energy)
  const stops = useStore((s) => s.stops)
  return (
    <div className="mt-3 space-y-3">
      {day.walks.map((w) => {
        const { list, minutes } = walkPlan(w, defaultMode(energy))
        const doneN = list.filter(x => stops[x.key]).length
        return (
          <button key={w.id} onClick={() => go(`walk/${w.id}`)} className="card block w-full p-4 text-left active:scale-[0.99] transition-transform">
            <div className="flex items-start gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-forest text-white"><Footprints size={20} /></div>
              <div className="min-w-0 flex-1">
                <div className="text-[16px] font-extrabold leading-tight">{w.title}</div>
                <div className="text-[13px] text-mute dark:text-white/55">{w.subtitle}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span className="chip">เริ่ม {w.start}</span>
                  <span className="chip">{list.length} จุด</span>
                  <span className="chip">เดิน {minutes}′</span>
                  {doneN > 0 && <span className="chip !bg-emerald-500/15 !text-emerald-700 dark:!text-emerald-300"><CheckCircle2 size={12} /> {doneN}/{list.length}</span>}
                </div>
              </div>
              <ChevronRight size={18} className="mt-3 text-mute" />
            </div>
          </button>
        )
      })}
    </div>
  )
}

function EatTab({ day }: { day: Day }) {
  const groups = Array.from(new Set(day.restaurants.map((r) => r.meal)))
  return (
    <>
      {groups.map((g) => (
        <Section key={g} title={g}>
          <div className="space-y-2">
            {day.restaurants.filter((r) => r.meal === g).map((r) => (
              <div key={r.name} className="card p-4">
                <div className="flex items-start gap-3">
                  <div className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', r.type === 'local' ? 'bg-swiss/10 text-swiss' : r.type === 'cafe' ? 'bg-gold/15 text-gold' : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300')}>
                    {r.type === 'local' ? <Utensils size={18} /> : r.type === 'cafe' ? <Coffee size={18} /> : <Coins size={18} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 font-extrabold">{r.name}{r.verified && <BadgeCheck size={15} className="text-sky-500" aria-label="ยืนยันแล้ว" />}</div>
                    <div className="text-[12.5px] text-mute dark:text-white/55">{r.price} · {r.hours}</div>
                    <div className="mt-1 text-[13.5px]">{r.menu}</div>
                  </div>
                </div>
                <Ext href={gSearch(r.q)} className="btn btn-soft mt-3 h-10 w-full text-[13.5px]"><Navigation size={15} /> เปิดใน Google Maps</Ext>
              </div>
            ))}
          </div>
        </Section>
      ))}
      <p className="mt-4 px-2 text-center text-[11.5px] text-mute dark:text-white/40">ช่วงวันหยุดร้านอาจปิดหรือเปลี่ยนเวลา · ตรวจเวลาใน Google Maps ก่อนเดินไป</p>
    </>
  )
}

function PhotoTab({ day }: { day: Day }) {
  return (
    <>
      <div className="mt-3 card flex gap-3 p-4 text-[14px]">
        <Camera size={18} className="mt-0.5 shrink-0 text-gold" />
        <div><b>เลนส์วันนี้:</b> {day.lens}<div className="mt-1 text-mute dark:text-white/60">{day.cameraTip}</div></div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {day.heroes.slice(0, 4).map((h) => (
          <Photo key={h} name={h} className="aspect-[4/3] w-full rounded-2xl" />
        ))}
      </div>
      <Section title="จุดถ่ายรูป">
        <div className="space-y-2">
          {day.photos.map((p) => (
            <div key={p.name} className="card p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="font-extrabold">{p.name}</div>
                <span className="chip">{p.time}</span>
              </div>
              <div className="mt-1 text-[13.5px]">{p.shot}</div>
              <div className="mt-1.5 flex flex-wrap gap-x-3 text-[12.5px] text-mute dark:text-white/55">
                <span>เลนส์ {p.lens}</span>
                <span>· {p.where}</span>
              </div>
            </div>
          ))}
        </div>
      </Section>
    </>
  )
}

function PrepTab({ day }: { day: Day }) {
  const checks = useStore((s) => s.checks)
  const stay = stayById(day.stayId)
  const prevDate = day.n > 1 ? dayByN(day.n - 1).date : '2026-12-25'
  const night = NIGHT_CHECK[prevDate] ?? []
  return (
    <>
      <AltitudeCard day={day} className="mt-4" />
      <Section title="คืนก่อนวันนี้" kicker="Night before">
        <div className="card px-4 py-1.5">
          {[...night, ...day.nightBefore.filter((x) => !night.includes(x))].map((t, i) => (
            <Check key={i} on={!!checks[`nb:${day.n}:${i}`]} onChange={() => toggleCheck(`nb:${day.n}:${i}`)}>{t}</Check>
          ))}
        </div>
      </Section>
      <Section title="ก่อนออกจากที่พัก" kicker="Before leaving">
        <div className="card px-4 py-1.5">
          {day.beforeLeave.map((t, i) => (
            <Check key={i} on={!!checks[`bl:${day.n}:${i}`]} onChange={() => toggleCheck(`bl:${day.n}:${i}`)}>{t}</Check>
          ))}
        </div>
      </Section>
      <Section title="พกติดตัว" kicker="Carry">
        <div className="card px-4 py-1.5">
          {day.carry.map((t, i) => (
            <Check key={i} on={!!checks[`cr:${day.n}:${i}`]} onChange={() => toggleCheck(`cr:${day.n}:${i}`)}>{t}</Check>
          ))}
        </div>
      </Section>
      <Section title="กระเป๋าใหญ่">
        <div className="card p-4 text-[14px]">
          <div>{day.bags}</div>
          {day.extra && <div className="mt-2 text-mute dark:text-white/55">{day.extra}</div>}
        </div>
      </Section>
      <Section title="จุดนัดพบ">
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {day.meetups.map((m) => <div key={m} className="px-4 py-3 text-[14px]">{m}</div>)}
        </div>
      </Section>
      <Section title="ที่พักคืนนี้">
        <div className="card p-4">
          <div className="font-extrabold">{stay.name}</div>
          <div className="text-[13px] text-mute dark:text-white/55">{stay.address} · {day.nightLabel}</div>
          <div className="mt-2 text-[13px]">{stay.fromStation}</div>
          <Ext href={gHome(stay)} className="btn btn-primary mt-3 w-full"><Navigation size={16} /> นำทางไปที่พัก</Ext>
        </div>
      </Section>
    </>
  )
}
