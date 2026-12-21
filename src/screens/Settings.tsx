import { OfflineCheck } from '../components/Field'
import { useRef, useState } from 'react'
import { Download, Upload, RotateCcw, Bell, Moon, Type, BatteryLow, Bot, Phone, FlaskConical, Info, Share2, Eye, EyeOff, Smartphone, LocateFixed, Volume2, Globe, MapPinned, ExternalLink } from 'lucide-react'
import { PHOTO_CREDITS } from '../data/places'
import { useStore, setSetting, exportData, importData, resetTripProgress, type Energy, type Theme, type AiProvider } from '../lib/store'
import { enableGps } from '../lib/geo'
import { speak } from '../lib/speech'
import { isStandalone } from '../lib/pwa'
import { back } from '../lib/router'
import { open, toast, confirmAsk } from '../lib/bus'
import { PageHeader, Section, Segmented, Toggle, Ext } from '../components/ui'
import CalendarCard from '../components/CalendarCard'

const OR_PRESETS = [
  { id: 'deepseek/deepseek-v4.1-flash-1214', label: 'DeepSeek V4.1 Flash' },
  { id: 'openrouter/auto', label: 'Auto' },
]

export default function SettingsView() {
  const s = useStore((x) => x.settings)
  const sim = useStore((x) => x.sim.on)
  const [showKey, setShowKey] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  const enableNotify = async (v: boolean) => {
    if (!v) return setSetting('notify', false)
    if (!('Notification' in window)) return toast('เบราว์เซอร์นี้ไม่รองรับการแจ้งเตือน')
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
    if (p === 'granted') {
      setSetting('notify', true)
      toast('เปิดแจ้งเตือนแล้ว (ทำงานขณะเปิดแอปอยู่)')
    } else toast('ไม่ได้รับอนุญาตให้แจ้งเตือน')
  }

  const doExport = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }))
    a.download = `alpen-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    toast('ส่งออกแล้ว (ไม่รวม API key และรูปถ่าย)')
  }

  const share = async () => {
    const url = location.href.split('#')[0]
    const data = { title: 'ALPEN · Swiss Guide', text: 'แอปทริปสวิส 26 ธ.ค. – 1 ม.ค.', url }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(url)
        toast('คัดลอกลิงก์แล้ว')
      }
    } catch {
      /* cancelled */
    }
  }

  return (
    <div className="pb-12">
      <PageHeader title="ตั้งค่า" onBack={() => back('kit')} />
      <div className="mx-auto max-w-xl px-4">
        <Section title="โหมดการเที่ยว" kicker="ใช้กำหนดค่าเริ่มต้นของทัวร์เดิน">
          <div className="card p-4">
            <Segmented<Energy>
              value={s.energy}
              onChange={(v) => setSetting('energy', v)}
              options={[
                { v: 'relax', label: 'สบาย ๆ' },
                { v: 'standard', label: 'มาตรฐาน' },
                { v: 'explorer', label: 'ลุยเต็มที่' },
              ]}
            />
            <p className="mt-2 text-[12.5px] text-mute dark:text-white/55">
              {s.energy === 'relax' ? 'เดินน้อย แวะพักบ่อย เหมาะกับคุณแม่' : s.energy === 'explorer' ? 'แสดงทุกจุดรวมจุดเสริม' : 'ตามแผนในคู่มือ'}
            </p>
          </div>
        </Section>

        <Section title="คำแนะนำระหว่างเที่ยว" kicker="Today">
          <Segmented<'guided'|'normal'|'independent'> value={s.guidance??'normal'} onChange={v=>setSetting('guidance',v)} options={[{v:'guided',label:'ทีละขั้น'},{v:'normal',label:'มาตรฐาน'},{v:'independent',label:'ย่อ'}]}/>
          <OfflineCheck/>
        </Section>
        <Section title="การแสดงผล">
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            <div className="p-4">
              <div className="mb-2 flex items-center gap-2 text-[14.5px] font-bold"><Moon size={17} /> ธีม</div>
              <Segmented<Theme> value={s.theme} onChange={(v) => setSetting('theme', v)} options={[{ v: 'auto', label: 'ตามเครื่อง' }, { v: 'light', label: 'สว่าง' }, { v: 'dark', label: 'มืด' }]} />
            </div>
            <Line icon={Type} title="ตัวอักษรใหญ่" sub="อ่านง่ายขึ้น เหมาะกับคุณแม่"><Toggle label="ตัวอักษรใหญ่" on={s.large} onChange={(v) => setSetting('large', v)} /></Line>
            <Line icon={BatteryLow} title="โหมดประหยัดแบต" sub="ไม่โหลดพยากรณ์สด ลดการรีเฟรช"><Toggle label="ประหยัดแบต" on={s.saver} onChange={(v) => setSetting('saver', v)} /></Line>
            <Line icon={Bell} title="แจ้งเตือนเวลาออกเดินทาง" sub="เตือนเมื่อใกล้ถึงเวลาต้องออก (ขณะเปิดแอป)"><Toggle label="แจ้งเตือน" on={s.notify} onChange={enableNotify} /></Line>
          </div>
        </Section>

        <Section title="ไกด์นำทางจากตำแหน่งจริง" kicker="GPS">
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            <Line icon={LocateFixed} title="ใช้ตำแหน่งของฉัน" sub="คำนวณเวลาเดินไปสถานี เช็กอินจุดแวะอัตโนมัติ · ทำงานขณะเปิดแอป ตำแหน่งไม่ถูกส่งไปไหน (ยกเว้นเปิดให้ AI ด้านล่าง)">
              <Toggle label="ใช้ตำแหน่ง" on={s.gps} onChange={async (v) => {
                if (!v) return setSetting('gps', false)
                const ok = await enableGps((x) => setSetting('gps', x))
                toast(ok ? 'เปิดตำแหน่งแล้ว' : 'ใช้ตำแหน่งไม่ได้ · อนุญาตตำแหน่งในการตั้งค่าเบราว์เซอร์')
              }} />
            </Line>
            <Line icon={Volume2} title="เล่าเรื่องเมื่อถึงจุดแวะ" sub="อ่านออกเสียงคำบรรยายจุดนั้นให้ฟังอัตโนมัติ (ต้องเปิดตำแหน่ง)">
              <Toggle label="เล่าเรื่องอัตโนมัติ" on={s.voice} onChange={(v) => { setSetting('voice', v); if (v && !speak('เปิดเสียงนำเที่ยวแล้ว')) toast('เครื่องนี้ไม่รองรับเสียงอ่าน') }} />
            </Line>
          </div>
        </Section>

        <Section title="ปฏิทินและการเตือน">
          <CalendarCard />
        </Section>

        <Section title="การ์ดครอบครัว" kicker="Family card">
          <div className="card p-4">
            <label className="flex items-center gap-2 text-[14.5px] font-bold"><Phone size={17} /> เบอร์ลูก (คนนำทริป)</label>
            <input type="tel" inputMode="tel" placeholder="+66 8x xxx xxxx" value={s.sonPhone} onChange={(e) => setSetting('sonPhone', e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-black/10 bg-white px-3.5 text-[16px] outline-none focus:border-forest dark:border-white/10 dark:bg-night-2" />
            <p className="mt-2 text-[12.5px] text-mute dark:text-white/55">แสดงในการ์ดสำหรับคุณแม่ ถ้าพลัดหลง เก็บในเครื่องนี้เท่านั้น</p>
            <button className="btn btn-soft mt-3 w-full" onClick={() => open({ kind: 'family' })}>ดูการ์ดครอบครัว</button>
          </div>
        </Section>

        <Section title="Ask ALPEN · AI" kicker="ไม่บังคับ">
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            <div className="p-4">
              <div className="flex items-center gap-2 text-[14.5px] font-bold"><Bot size={17} /> ผู้ให้บริการ AI</div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mute dark:text-white/55">
                ไม่ใส่ key ก็ใช้ได้: ALPEN ตอบจากข้อมูลทริปแบบออฟไลน์ · ใส่ key เพื่อถามอะไรก็ได้ (มีค่าใช้จ่ายตามการใช้งานในบัญชีของคุณ) · key เก็บในเครื่องนี้เท่านั้น ไม่ถูกส่งออกในไฟล์สำรอง
              </p>
              <Segmented<AiProvider> value={s.aiProvider} onChange={(v) => setSetting('aiProvider', v)} size="sm" options={[{ v: 'claude', label: 'Claude (Anthropic)' }, { v: 'openrouter', label: 'OpenRouter' }]} />
              {s.aiProvider === 'claude' ? (
                <>
                  <KeyInput value={s.apiKey} placeholder="sk-ant-…" show={showKey} onShow={() => setShowKey((x) => !x)} onChange={(v) => setSetting('apiKey', v)} />
                  <p className="mt-2 text-[12px] text-mute dark:text-white/55">สร้าง key ที่ Anthropic Console (console.anthropic.com)</p>
                </>
              ) : (
                <>
                  <KeyInput value={s.orKey} placeholder="sk-or-…" show={showKey} onShow={() => setShowKey((x) => !x)} onChange={(v) => setSetting('orKey', v)} />
                  <label className="mt-3 block text-[13px] font-bold">โมเดล</label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {OR_PRESETS.map((m) => (
                      <button key={m.id} type="button" onClick={() => setSetting('orModel', m.id)} className={`rounded-full border px-3 py-1.5 text-[12.5px] font-bold ${s.orModel === m.id ? 'border-forest bg-forest text-white' : 'border-black/10 text-mute dark:border-white/10 dark:text-white/65'}`}>{m.label}</button>
                    ))}
                  </div>
                  <input value={s.orModel} onChange={(e) => setSetting('orModel', e.target.value.trim())} spellCheck={false} autoCapitalize="off" placeholder="deepseek/deepseek-v4.1-flash-1214" className="mt-2 h-11 w-full rounded-xl border border-black/10 bg-white px-3.5 font-mono text-[14px] outline-none focus:border-forest dark:border-white/10 dark:bg-night-2" />
                  <p className="mt-2 text-[12px] leading-relaxed text-mute dark:text-white/55">
                    สร้าง key และเติมเครดิตที่ openrouter.ai · ใส่ชื่อโมเดลตามที่หน้า Models แสดง (เลือกจากปุ่มด้านบน หรือพิมพ์ชื่อเอง เปลี่ยนได้ทุกเมื่อ) ·{' '}
                    <Ext href="https://openrouter.ai/models" className="inline-flex items-center gap-0.5 font-bold text-forest dark:text-emerald-300">ดูรายชื่อโมเดล <ExternalLink size={12} /></Ext>
                  </p>
                </>
              )}
            </div>
            <Line icon={Globe} title="ค้นเว็บเมื่อจำเป็น" sub="ตอบเรื่องที่เปลี่ยนบ่อยได้ (เวลาเปิดวันนี้ งานอีเวนต์ ข่าว) · มีค่าใช้จ่ายเพิ่มต่อการค้น">
              <Toggle label="ค้นเว็บ" on={s.webSearch} onChange={(v) => setSetting('webSearch', v)} />
            </Line>
            <Line icon={MapPinned} title="ส่งตำแหน่งให้ AI" sub="ให้ AI แนะนำจากจุดที่อยู่จริง · พิกัดถูกส่งไปยังผู้ให้บริการ AI ที่เลือก (ต้องเปิดใช้ตำแหน่ง)">
              <Toggle label="ส่งตำแหน่งให้ AI" on={s.aiLocation} onChange={(v) => setSetting('aiLocation', v)} />
            </Line>
          </div>
        </Section>

        <Section title="ทดลองก่อนเดินทาง">
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => open({ kind: 'sim' })}>
              <FlaskConical size={18} className="text-gold" />
              <div className="flex-1"><div className="text-[14.5px] font-bold">โหมดจำลองเวลา</div><div className="text-[12.5px] text-mute dark:text-white/55">{sim ? 'กำลังเปิดอยู่' : 'ย้อน/เดินหน้าเวลาเพื่อดูหน้า Today'}</div></div>
            </button>
            <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => { void confirmAsk('ล้างความคืบหน้าทริป (จุดที่ไปแล้ว การขึ้นรถ)? รายจ่ายและบันทึกยังอยู่', 'ล้าง').then((ok) => { if (ok) { resetTripProgress(); toast('ล้างแล้ว') } }) }}>
              <RotateCcw size={18} className="text-mute" />
              <div className="flex-1"><div className="text-[14.5px] font-bold">ล้างความคืบหน้าทริป</div><div className="text-[12.5px] text-mute dark:text-white/55">ล้างข้อมูลทริปจริงเมื่อยืนยัน</div></div>
            </button>
          </div>
        </Section>

        <Section title="ข้อมูล">
          <div className="card divide-y divide-black/5 dark:divide-white/5">
            <button className="flex w-full items-center gap-3 p-4 text-left" onClick={doExport}><Download size={18} /><div className="flex-1 text-[14.5px] font-bold">สำรองข้อมูล (JSON)</div></button>
            <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => file.current?.click()}><Upload size={18} /><div className="flex-1 text-[14.5px] font-bold">นำเข้าข้อมูลสำรอง</div></button>
            <button className="flex w-full items-center gap-3 p-4 text-left" onClick={share}><Share2 size={18} /><div className="flex-1 text-[14.5px] font-bold">แชร์แอปให้คนในทริป</div></button>
            <input ref={file} type="file" accept="application/json" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              try {
                importData(await f.text())
                toast('นำเข้าแล้ว')
              } catch (err) {
                toast(err instanceof Error ? err.message : 'ไฟล์ไม่ถูกต้อง')
              }
              e.target.value = ''
            }} />
          </div>
          {!isStandalone() && (
            <div className="mt-3 flex gap-3 rounded-2xl bg-glacier/70 p-4 text-[13px] dark:bg-white/5">
              <Smartphone size={18} className="mt-0.5 shrink-0" />
              <div><b>ติดตั้งเป็นแอปบนมือถือ</b><br />iPhone: Safari → ปุ่มแชร์ → “เพิ่มไปยังหน้าจอโฮม” · Android: Chrome → ⋮ → “ติดตั้งแอป” · ใช้งานออฟไลน์ได้หลังเปิดครั้งแรก</div>
            </div>
          )}
        </Section>

        <Section title="เกี่ยวกับ">
          <div className="card space-y-3 p-4 text-[12.5px] leading-relaxed text-mute dark:text-white/55">
            <p className="flex gap-2"><Info size={15} className="mt-0.5 shrink-0" /> ข้อมูลเวลา ราคา และเวลาเปิดปิดมาจากแผนการเดินทาง (ALPEN Guide v3) อาจเปลี่ยนในวันจริง ตรวจกับ SBB / SNCF / ผู้ให้บริการก่อนเสมอ</p>
            <p>แผนที่ © OpenStreetMap contributors · พยากรณ์อากาศ Open-Meteo.com (CC BY 4.0)</p>
            <details>
              <summary className="cursor-pointer font-bold text-ink dark:text-white">เครดิตภาพ (Wikimedia Commons)</summary>
              <ul className="mt-2 space-y-1">
                {PHOTO_CREDITS.map((p) => <li key={p.file}>{p.title} — {p.by} · {p.lic}</li>)}
              </ul>
            </details>
            <p>ALPEN v1.0 · ข้อมูลทั้งหมดเก็บในเครื่องนี้</p>
          </div>
        </Section>
      </div>
    </div>
  )
}

function KeyInput({ value, placeholder, show, onShow, onChange }: { value: string; placeholder: string; show: boolean; onShow: () => void; onChange: (v: string) => void }) {
  return (
    <>
      <div className="mt-3 flex gap-2">
        <input type={show ? 'text' : 'password'} autoComplete="off" spellCheck={false} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value.trim())} className="h-12 min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3.5 font-mono text-[14px] outline-none focus:border-forest dark:border-white/10 dark:bg-night-2" />
        <button className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-black/[0.05] dark:bg-white/10" onClick={onShow} aria-label={show ? 'ซ่อน' : 'แสดง'}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </div>
      {value && <button className="mt-2 text-[12.5px] font-bold text-swiss" onClick={() => onChange('')}>ลบ key</button>}
    </>
  )
}

function Line({ icon: I, title, sub, children }: { icon: typeof Moon; title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <I size={18} className="shrink-0" />
      <div className="min-w-0 flex-1"><div className="text-[14.5px] font-bold">{title}</div><div className="text-[12.5px] text-mute dark:text-white/55">{sub}</div></div>
      {children}
    </div>
  )
}
