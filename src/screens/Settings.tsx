import { useRef, useState } from 'react'
import { Download, Upload, RotateCcw, Bell, Moon, Type, BatteryLow, Bot, Phone, FlaskConical, Info, Share2, Eye, EyeOff, Smartphone } from 'lucide-react'
import { PHOTO_CREDITS } from '../data/places'
import { useStore, setSetting, exportData, importData, resetTripProgress, type Energy, type Theme } from '../lib/store'
import { isStandalone } from '../lib/pwa'
import { back } from '../lib/router'
import { open, toast, confirmAsk } from '../lib/bus'
import { PageHeader, Section, Segmented, Toggle } from '../components/ui'
import CalendarCard from '../components/CalendarCard'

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
          <div className="card p-4">
            <div className="flex items-center gap-2 text-[14.5px] font-bold"><Bot size={17} /> Claude API key</div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-mute dark:text-white/55">
              ไม่ใส่ก็ใช้ได้: ALPEN ตอบจากข้อมูลทริปแบบออฟไลน์ · ใส่ key เพื่อถามอะไรก็ได้ด้วย Claude (ต้องมีอินเทอร์เน็ต มีค่าใช้จ่ายตามการใช้งานในบัญชี Anthropic Console ของคุณ) · key เก็บในเครื่องนี้เท่านั้น ไม่ถูกส่งออกในไฟล์สำรอง
            </p>
            <div className="mt-2 flex gap-2">
              <input type={showKey ? 'text' : 'password'} autoComplete="off" spellCheck={false} placeholder="sk-ant-…" value={s.apiKey} onChange={(e) => setSetting('apiKey', e.target.value.trim())} className="h-12 min-w-0 flex-1 rounded-xl border border-black/10 bg-white px-3.5 font-mono text-[14px] outline-none focus:border-forest dark:border-white/10 dark:bg-night-2" />
              <button className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-black/[0.05] dark:bg-white/10" onClick={() => setShowKey((x) => !x)} aria-label={showKey ? 'ซ่อน' : 'แสดง'}>{showKey ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
            {s.apiKey && <button className="mt-2 text-[12.5px] font-bold text-swiss" onClick={() => setSetting('apiKey', '')}>ลบ key</button>}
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
              <div className="flex-1"><div className="text-[14.5px] font-bold">ล้างความคืบหน้าทริป</div><div className="text-[12.5px] text-mute dark:text-white/55">ใช้หลังทดลองโหมดจำลอง</div></div>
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

function Line({ icon: I, title, sub, children }: { icon: typeof Moon; title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 p-4">
      <I size={18} className="shrink-0" />
      <div className="min-w-0 flex-1"><div className="text-[14.5px] font-bold">{title}</div><div className="text-[12.5px] text-mute dark:text-white/55">{sub}</div></div>
      {children}
    </div>
  )
}
