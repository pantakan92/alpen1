import { ChevronRight, Footprints, Mountain, Moon, Shuffle, Battery } from 'lucide-react'
import { DAYS } from '../data'
import { PLAN_B, SWAPS, SKY_RULES } from '../data/planb'
import { stayById } from '../data/places'
import { useNow } from '../lib/clock'
import { tripStatus } from '../lib/engine'
import { useStore } from '../lib/store'
import { go } from '../lib/router'
import { PageHeader, Photo, Section, cx } from '../components/ui'

export function TiredDots({ n, className }: { n: number; className?: string }) {
  return (
    <span className={cx('inline-flex gap-0.5', className)} aria-label={`ความเหนื่อย ${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={cx('h-1.5 w-3 rounded-full', i <= n ? (n >= 4 ? 'bg-swiss' : n >= 3 ? 'bg-amber-400' : 'bg-emerald-500') : 'bg-current opacity-15')} />
      ))}
    </span>
  )
}

export default function Journey() {
  const now = useNow(60)
  const st = tripStatus(now)
  const planB = useStore((s) => s.planB)
  return (
    <div className="pb-8">
      <PageHeader title="Journey" sub="7 วัน · 26 ธ.ค. 2026 – 1 ม.ค. 2027" />
      <div className="mx-auto max-w-xl px-4">
        <div className="mt-4 space-y-3">
          {DAYS.map((d) => {
            const today = st.day?.n === d.n
            const pastDay = (st.phase === 'trip' && st.day && d.n < st.day.n) || st.phase === 'post'
            const pb = planB[d.n] ? PLAN_B.find((p) => p.id === planB[d.n]) : undefined
            return (
              <button key={d.n} onClick={() => go(`day/${d.n}`)} className={cx('card group relative block w-full overflow-hidden text-left transition-transform active:scale-[0.99]', today && 'ring-2 ring-gold')}>
                <div className="relative h-36">
                  <Photo name={d.heroes[0]} className="absolute inset-0 h-full w-full" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-extrabold text-forest">วันที่ {d.n}</span>
                    {today && <span className="rounded-full bg-gold px-2.5 py-1 text-[11px] font-extrabold text-white">วันนี้</span>}
                    {pastDay && <span className="rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">ผ่านแล้ว</span>}
                    {pb && <span className="rounded-full bg-gold px-2.5 py-1 text-[11px] font-extrabold text-white">แผน {pb.id}</span>}
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <div className="text-[12px] font-bold text-gold">{d.dow} {d.dateTh}</div>
                    <div className="text-[20px] font-extrabold leading-tight tracking-tight">{d.title}</div>
                  </div>
                </div>
                <div className="p-4">
                  <p className="line-clamp-2 text-[13.5px] leading-relaxed text-mute dark:text-white/60">{d.lead}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] font-semibold">
                    <span className="flex items-center gap-1"><Footprints size={14} className="text-forest dark:text-emerald-300" /> {d.walkKm}</span>
                    <span className="flex items-center gap-1"><Mountain size={14} className="text-forest dark:text-emerald-300" /> {d.climb}</span>
                    <span className="flex items-center gap-1"><Moon size={14} className="text-forest dark:text-emerald-300" /> {stayById(d.stayId).city}</span>
                    <span className="flex items-center gap-1.5"><Battery size={14} className="text-forest dark:text-emerald-300" /> <TiredDots n={d.tired} /></span>
                    <ChevronRight size={18} className="ml-auto text-mute transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        <Section title="แผนสำรอง" kicker="Plan B">
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            {PLAN_B.map((p) => (
              <button key={p.id} onClick={() => go(`planb/${p.id}`)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold/15 text-[13px] font-extrabold text-gold">{p.id}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{p.title}</div>
                  <div className="truncate text-[12.5px] text-mute dark:text-white/55">{p.when} · {p.days}</div>
                </div>
                <ChevronRight size={18} className="text-mute" />
              </button>
            ))}
          </div>
        </Section>

        <Section title="อ่านฟ้าจากกล้องสด" kicker="Sky rules">
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            {SKY_RULES.map((r) => (
              <div key={r.sky} className="flex items-center gap-3 px-4 py-3">
                <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', r.tone === 'go' ? 'bg-emerald-500' : r.tone === 'wait' ? 'bg-amber-400' : 'bg-swiss')} />
                <div className="flex-1 text-[14px]">{r.sky}</div>
                <div className="text-right text-[13px] font-bold">{r.action}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="สลับวันได้ไหม" kicker="Swaps">
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            {SWAPS.map((s) => (
              <div key={s.title} className="flex gap-3 px-4 py-3">
                <Shuffle size={17} className="mt-0.5 shrink-0 text-forest dark:text-emerald-300" />
                <div>
                  <div className="text-[14.5px] font-bold">{s.title}</div>
                  <div className="text-[13px] text-mute dark:text-white/55">{s.text}</div>
                </div>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}
