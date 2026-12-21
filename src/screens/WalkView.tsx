import {Listen} from '../components/Tour'
import {cues,narration} from '../lib/tour'
import { NextStop } from '../components/Companion'
import { Activities } from '../components/Field'
import { previews } from '../lib/field'
import { defaultMode, walkPlan } from '../lib/walkPlan'
import { useEffect, useMemo, useState } from 'react'
import { Navigation, Check, Volume2, Square, Clock, Footprints, Flag, BookOpen, MapPin, Lightbulb, RotateCcw, Camera, LocateFixed, Loader2 } from 'lucide-react'
import { walkById, type Stop, type Importance } from '../data'
import { useStore, toggleStop, setState, setSetting } from '../lib/store'
import { useGeo, freshFix, distance, walkMinutes, fmtDist, enableGps } from '../lib/geo'
import { setFocusWalk } from '../components/ArrivalAgent'
import { useTheme } from '../lib/theme'
import { gWalk, gNear, gSearch } from '../lib/links'
import { back } from '../lib/router'
import { toast } from '../lib/bus'
import { canSpeak, speak, stopSpeak } from '../lib/speech'
import { PageHeader, Segmented, Section, Ext, Empty, Toggle, cx } from '../components/ui'
import LeafMap, { type Pin } from '../components/LeafMap'

type Mode = 'express' | 'classic' | 'explorer' | 'easy'
const MODE_INFO: Record<Mode, { label: string; text: string }> = {
  express: { label: 'เร็ว', text: 'เฉพาะจุดห้ามพลาด · เวลาน้อย' },
  classic: { label: 'ตามแผน', text: 'ตามแผนที่วางไว้' },
  explorer: { label: 'เต็มที่', text: 'ทุกจุดรวมจุดเสริม' },
  easy: { label: 'สบาย', text: 'สบายสำหรับคุณแม่ · จุดหลักและแวะพักบ่อย' },
}
const IMP: Record<Importance, { t: string; c: string }> = {
  must: { t: 'ห้ามพลาด', c: 'bg-swiss/10 text-swiss' },
  should: { t: 'ควรไป', c: 'bg-forest/10 text-forest dark:bg-white/10 dark:text-emerald-300' },
  optional: { t: 'ถ้ามีเวลา', c: 'bg-black/5 text-mute dark:bg-white/10 dark:text-white/55' },
}

export default function WalkView({ id }: { id: string }) {
  const found = walkById(id)
  const energy = useStore((s) => s.settings.energy)
  const stops = useStore((s) => s.stops)
  const dark = useTheme()
  const [mode, setMode] = useState<Mode>(defaultMode(energy))
  const [speaking, setSpeaking] = useState(false)
  const [focus, setFocus] = useState<{ lat: number; lng: number } | null>(null)
  const guided=useStore(s=>s.settings.guidance==='guided')
  const gps = useStore((s) => s.settings.gps)

  useEffect(() => {
    if (!found) return
    setFocusWalk(found.walk.id)
    return () => setFocusWalk(null)
  }, [found])

  useEffect(()=>()=>stopSpeak(),[id])
  const list = useMemo(() => {
    if (!found) return []
    return walkPlan(found.walk, mode).list
  }, [found, mode])

  if (!found) {
    return (
      <div>
        <PageHeader title="ไม่พบเส้นทาง" onBack={() => back('journey')} />
        <div className="mx-auto max-w-xl p-4"><Empty icon={MapPin} title="ไม่พบทัวร์เดินนี้" text="ลองกลับไปเลือกจากหน้าวัน" /></div>
      </div>
    )
  }
  const { walk, day } = found
  const nextIdx = list.findIndex((x) => !stops[x.key])
  const done = list.filter((x) => stops[x.key]).length
  const walkMin = walkPlan(walk,mode).minutes
  const stayMin = list.reduce((a, x) => a + x.s.stay, 0)

  const pins: Pin[] = list.map((x, k) => ({
    id: x.key,
    lat: x.s.lat,
    lng: x.s.lng,
    label: `${k + 1}. ${x.s.name}`,
    text: stops[x.key] ? '✓' : String(k + 1),
    tone: stops[x.key] ? 'done' : k === nextIdx ? 'gold' : x.s.imp === 'must' ? 'red' : 'forest',
    onClick: () => document.getElementById(`stop-${x.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
  }))
  const line = list.map((x) => [x.s.lat, x.s.lng] as [number, number])

  const story = walk.story
  const toggleStory = (short: boolean) => {
    if (!story) return
    if (speaking) {
      stopSpeak()
      setSpeaking(false)
      return
    }
    const text = short ? story.text.split(/(?<=[.!?。]|\s{2})/).slice(0, 2).join(' ') || story.text.slice(0, 220) : `${story.title}. ${story.text}`
    const ok = speak(text, 'th-TH', () => setSpeaking(false))
    if (ok) setSpeaking(true)
    else toast('เครื่องนี้ไม่รองรับเสียงอ่าน')
  }

  return (
    <div className="pb-10">
      <PageHeader title={walk.title} sub={`วันที่ ${day.n} · ${walk.subtitle}`} onBack={() => back(`day/${day.n}`)} />
      <WalkMap pins={pins} line={line} dark={dark} fitKey={`${walk.id}:${mode}`} focus={focus} gps={gps} />
      <div className="mx-auto max-w-xl px-4">
        <div className="-mt-6 relative z-10 card p-4">
          <Segmented<Mode> value={mode} onChange={setMode} size="sm" options={(Object.keys(MODE_INFO) as Mode[]).map((m) => ({ v: m, label: MODE_INFO[m].label }))} />
          <div className="mt-2 text-center text-[12.5px] text-mute dark:text-white/55">{MODE_INFO[mode].text} · เส้นเชื่อมแสดงลำดับจุด
            {previews(walk,list).map((url,i,all) => (
              <Ext key={url} href={url} className="ml-2 underline">ดูเส้นทาง Google Maps{all.length > 1 ? ' ช่วง ' + (i + 1) : ''}</Ext>
            ))}</div>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            <Mini icon={Flag} k="เริ่ม" v={walk.start} />
            <Mini icon={MapPin} k="จุด" v={`${done}/${list.length}`} />
            <Mini icon={Footprints} k="เดิน" v={`${walkMin}′`} />
            <Mini icon={Clock} k="แวะ" v={`${stayMin}′`} />
          </div>
          {guided&&list[nextIdx]?<NextStop key={list[nextIdx].key} day={day} walk={walk} point={list[nextIdx]} n={nextIdx+1} total={list.length}/> : null}
          {list[nextIdx]?.s.liftUrl ? <p className="mt-2 text-sm">ช่วงถัดไปใช้กระเช้า ตรวจสถานะกับเจ้าหน้าที่ก่อนขึ้น</p> : (!guided||!gps) && <GpsBar next={nextIdx >= 0 ? list[nextIdx].s : undefined} relaxed={mode === 'easy' || energy === 'relax'} />}
          {mode === 'easy' && (
            <div className="mt-3 rounded-xl bg-glacier/70 px-3 py-2 text-[12.5px] dark:bg-white/5">คุณแม่: {day.mom.walking} · พักได้ที่ {day.mom.wait}</div>
          )}
        </div>

        {walk.marks.length > 0 && (
          <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4">
            {walk.marks.map(([t, l]) => (
              <div key={t + l} className="shrink-0 rounded-2xl border border-black/5 bg-white px-3 py-2 dark:border-white/5 dark:bg-night-2">
                <div className="text-[13px] font-extrabold tabular-nums">{t}</div>
                <div className="text-[11.5px] text-mute dark:text-white/55">{l}</div>
              </div>
            ))}
          </div>
        )}

        <Section
          title="จุดแวะ"
          action={done > 0 ? (
            <button className="flex items-center gap-1 text-[12.5px] font-bold text-mute" onClick={() => { setState((s) => { const st = { ...s.stops }; list.forEach((x) => delete st[x.key]); return { ...s, stops: st } }); toast('รีเซ็ตแล้ว') }}>
              <RotateCcw size={13} /> รีเซ็ต
            </button>
          ) : undefined}
        >
          <ol className="space-y-2.5">
            {list.map((x, k) => (
              <StopCard
                key={x.key}
                stopKey={x.key}
                lift={!!x.s.liftUrl}
                id={`stop-${x.key}`}
                n={k + 1}
                s={x.s}
                done={!!stops[x.key]}
                next={k === nextIdx}
                onToggle={() => toggleStop(x.key)}
                onFocus={() => setFocus({ lat: x.s.lat, lng: x.s.lng })}
              />
            ))}
          </ol>
          {nextIdx === -1 && list.length > 0 && (
            <div className="mt-3 rounded-2xl bg-emerald-50 p-4 text-center text-[14px] font-bold text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">ครบทุกจุดแล้ว เยี่ยมมาก!</div>
          )}
        </Section>

        {story && (
          <Section title={story.title} kicker="Story">
            <div className="card p-4">
              <p className="whitespace-pre-line text-[14.5px] leading-relaxed">{story.text}</p>
              {story.tip && <div className="mt-3 flex gap-2 rounded-xl bg-gold/10 p-3 text-[13px]"><Lightbulb size={16} className="mt-0.5 shrink-0 text-gold" />{story.tip}</div>}
              {canSpeak() && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button className="btn btn-soft h-11 text-[13.5px]" onClick={() => toggleStory(true)}>{speaking ? <Square size={15} /> : <Volume2 size={16} />} {speaking ? 'หยุด' : 'ฟังสั้น'}</button>
                  <button className="btn btn-primary h-11 text-[13.5px]" onClick={() => toggleStory(false)}>{speaking ? <Square size={15} /> : <BookOpen size={16} />} {speaking ? 'หยุด' : 'ฟังเต็ม'}</button>
                </div>
              )}
            </div>
          </Section>
        )}

        <Activities w={walk}/>
        {walk.extras && walk.extras.length > 0 && (
          <Section title="จุดเสริมใกล้ ๆ">
            <div className="card divide-y divide-black/5 dark:divide-white/5">
              {walk.extras.map((e) => (
                <div key={e.name} className="px-4 py-3">
                  <div className="text-[14.5px] font-bold">{e.name}</div>
                  <div className="text-[12.5px] text-mute dark:text-white/55">งบและเวลาเดิม · {e.meta} · <Ext className="underline" href={gSearch(e.name+' '+walk.area)}>ค้นหาตำแหน่ง</Ext></div>
                </div>
              ))}
            </div>
          </Section>
        )}

        <Section title="ใกล้ ๆ ตรงนี้">
          <div className="grid grid-cols-3 gap-2">
            {[['ห้องน้ำ', 'toilet'], ['คาเฟ่อุ่น ๆ', 'cafe'], ['ร้านขายยา', 'pharmacy']].map(([t, q]) => (
              <Ext key={q} href={gNear(`${q} ${walk.area}`, list[Math.max(0, nextIdx)]?.s)} className="btn btn-soft h-11 text-[13px]">{t}</Ext>
            ))}
          </div>
        </Section>
        <p className="mt-5 px-2 text-center text-[11.5px] text-mute dark:text-white/40">เวลาเดินจากคู่มือ รวมเผื่อ {walk.totals.buffer} นาที · พิกัดบางจุดเป็นค่าประมาณ ตรวจป้ายและทางเปิดจริงก่อนเดิน</p>
      </div>
    </div>
  )
}

function WalkMap({ gps, ...p }: { pins: Pin[]; line: [number, number][]; dark: boolean; fitKey: string; focus: { lat: number; lng: number } | null; gps: boolean }) {
  return gps ? <WalkMapMe {...p} /> : <LeafMap {...p} className="h-[38vh] min-h-[240px]" attribution="topright" insetBottom={24} noticeClass="right-3 bottom-8" />
}

function WalkMapMe(p: { pins: Pin[]; line: [number, number][]; dark: boolean; fitKey: string; focus: { lat: number; lng: number } | null }) {
  const { fix } = useGeo()
  const me = fix && Date.now() - fix.ts < 5 * 60_000 ? { lat: fix.lat, lng: fix.lng, acc: fix.acc } : null
  return <LeafMap {...p} me={me} className="h-[38vh] min-h-[240px]" attribution="topright" insetBottom={24} noticeClass="right-3 bottom-8" />
}

/** Location: automatic check-in at stops, distance to the next one, narration on arrival. */
function GpsBar({ next, relaxed }: { next?: Stop; relaxed: boolean }) {
  const gps = useStore((s) => s.settings.gps)
  const voice = useStore((s) => s.settings.voice)
  const [busy, setBusy] = useState(false)
  if (!gps) {
    return (
      <button
        className="mt-3 flex w-full items-center gap-3 rounded-xl bg-sky-50 px-3 py-2.5 text-left text-[12.5px] text-sky-900 dark:bg-sky-400/10 dark:text-sky-200"
        onClick={async () => {
          setBusy(true)
          const ok = await enableGps((v) => setSetting('gps', v))
          setBusy(false)
          toast(ok ? 'เปิดตำแหน่งแล้ว · ถึงจุดไหนจะเช็กอินให้เอง' : 'ใช้ตำแหน่งไม่ได้ · อนุญาตตำแหน่งในการตั้งค่าเบราว์เซอร์')
        }}
      >
        {busy ? <Loader2 size={18} className="shrink-0 animate-spin" /> : <LocateFixed size={18} className="shrink-0" />}
        <span><b>ใช้ตำแหน่งของฉัน</b> · บอกระยะถึงจุดถัดไป และเช็กอินให้อัตโนมัติเมื่อถึงจุด</span>
      </button>
    )
  }
  return <GpsLive next={next} relaxed={relaxed} voice={voice} />
}

function GpsLive({ next, relaxed, voice }: { next?: Stop; relaxed: boolean; voice: boolean }) {
  const { fix, error } = useGeo()
  const ok = freshFix(fix)
  const m = ok && next ? distance(fix, next) : null
  return (
    <div className="mt-3 rounded-xl bg-sky-50 px-3 py-2.5 text-[12.5px] text-sky-900 dark:bg-sky-400/10 dark:text-sky-200">
      <div className="flex items-center gap-2">
        <span className="relative flex h-2.5 w-2.5 shrink-0"><span className={cx('absolute inline-flex h-full w-full rounded-full bg-sky-500 opacity-60', ok && 'animate-ping')} /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sky-500" /></span>
        <span className="min-w-0 flex-1">
          {error === 'denied' ? 'ไม่ได้รับอนุญาตใช้ตำแหน่ง · เปิดในการตั้งค่าเบราว์เซอร์' : error === 'unsupported' ? 'เครื่องนี้ไม่รองรับตำแหน่ง' : !ok ? 'กำลังหาตำแหน่ง…' : m == null ? 'ครบทุกจุดแล้ว' : m > 5000 ? 'ยังไม่อยู่ในพื้นที่ทัวร์นี้' : (
            <><b>จุดถัดไป {next!.name}</b> · ห่าง ~{fmtDist(m)} · เดิน ~{walkMinutes(m, relaxed)} นาที</>
          )}
        </span>
      </div>
      <label className="mt-2 flex items-center gap-2 border-t border-sky-900/10 pt-2 dark:border-white/10">
        <Volume2 size={15} className="shrink-0" />
        <span className="flex-1">อ่านเรื่องเล่าให้ฟังเมื่อถึงจุด</span>
        <Toggle label="อ่านออกเสียงเมื่อถึงจุด" on={voice} onChange={(v) => { setSetting('voice', v); if (v && !speak('เปิดเสียงนำเที่ยวแล้ว')) toast('เครื่องนี้ไม่รองรับเสียงอ่าน') }} />
      </label>
    </div>
  )
}

function Mini({ icon: I, k, v }: { icon: typeof Clock; k: string; v: string }) {
  return (
    <div className="rounded-xl bg-black/[0.035] py-2 dark:bg-white/5">
      <I size={14} className="mx-auto text-forest dark:text-emerald-300" />
      <div className="mt-0.5 text-[13px] font-extrabold tabular-nums">{v}</div>
      <div className="text-[10.5px] text-mute dark:text-white/50">{k}</div>
    </div>
  )
}

function StopCard({ lift, stopKey, id, n, s, done, next, onToggle, onFocus }: { lift:boolean; stopKey:string; id: string; n: number; s: Stop; done: boolean; next: boolean; onToggle: () => void; onFocus: () => void }) {
  return (
    <li id={id} className={cx('card overflow-hidden transition-all', next && 'ring-2 ring-gold', done && 'opacity-70')}>
      <div className="flex gap-3 p-4">
        <button onClick={onFocus} aria-label="ดูบนแผนที่" className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-full text-[14px] font-extrabold text-white', done ? 'bg-black/30 dark:bg-white/25' : next ? 'bg-gold' : s.imp === 'must' ? 'bg-swiss' : 'bg-forest')}>
          {done ? <Check size={17} /> : n}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[15.5px] font-extrabold leading-tight">{s.name}</span>
            <span className={cx('rounded-full px-2 py-0.5 text-[10.5px] font-bold', IMP[s.imp].c)}>{IMP[s.imp].t}</span>
            {next && <span className="rounded-full bg-gold px-2 py-0.5 text-[10.5px] font-bold text-white">จุดถัดไป</span>}
          </div>
          <div className="mt-0.5 text-[12.5px] text-mute dark:text-white/55">
            ถึง ~{s.at} · {lift?'กระเช้า':'เดิน'} {s.walk}′ · แวะ {s.stay}′
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed">{s.note}</p>
          <div className="mt-2 text-sm"><p>{cues[stopKey.split(':')[0]]?.[Number(stopKey.split(':')[1])]}</p><Listen text={narration(stopKey,s)}/></div>
          {s.lens && <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-mute dark:text-white/55"><Camera size={13} /> {s.lens}</div>}
        </div>
      </div>
      <div className="grid grid-cols-2 border-t border-black/5 dark:border-white/5">
        <Ext href={s.liftUrl??gWalk(s)} className="flex h-11 items-center justify-center gap-1.5 text-[13.5px] font-bold text-forest dark:text-emerald-300"><Navigation size={15} /> {lift?'ตรวจรอบกระเช้า':'เดินจากตำแหน่งจริง'}</Ext>
        <button onClick={onToggle} className="flex h-11 items-center justify-center gap-1.5 border-l border-black/5 text-[13.5px] font-bold text-mute dark:border-white/5 dark:text-white/60">
          <Check size={15} /> {done ? 'ยกเลิก' : 'ถึงแล้ว'}
        </button>
      </div>
    </li>
  )
}
