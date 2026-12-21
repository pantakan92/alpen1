import { useState } from 'react'
import { Mountain, ChevronRight, Phone } from 'lucide-react'
import type { Day } from '../data'
import { tel } from '../lib/links'
import { Ext, cx } from './ui'

const HIGH = 2500

export function highPoint(day: Day) {
  return day.weather.reduce<Day['weather'][number] | undefined>((m, w) => (w.alt && w.alt >= HIGH && (!m || w.alt > (m.alt ?? 0)) ? w : m), undefined)
}

/** Shown on days that go above 2,500 m. General guidance only. */
export default function AltitudeCard({ day, className }: { day: Day; className?: string }) {
  const top = highPoint(day)
  const [open, setOpen] = useState(false)
  if (!top) return null
  return (
    <div className={cx('card overflow-hidden', className)}>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 p-4 text-left">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-sky-500/10 text-sky-700 dark:text-sky-300"><Mountain size={22} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-extrabold leading-tight">ขึ้นที่สูง {top.alt?.toLocaleString('en-US')} ม. · ดูแลร่างกาย</span>
          <span className="text-[12.5px] text-mute dark:text-white/55">อากาศเบาบาง ออกซิเจนน้อยกว่าพื้นราบราว 30%</span>
        </span>
        <ChevronRight size={18} className={cx('shrink-0 transition-transform', open && 'rotate-90')} />
      </button>
      {open && (
        <div className="space-y-3 border-t border-black/5 p-4 text-[13.5px] leading-relaxed dark:border-white/5">
          <div>
            <div className="text-[12px] font-bold text-mute dark:text-white/50">ระหว่างอยู่ข้างบน</div>
            <ul className="mt-0.5 space-y-0.5">
              <li>• เดินช้าครึ่งหนึ่งของปกติ เดินแล้วยังพูดได้ไม่หอบ</li>
              <li>• ขึ้นบันไดทีละขั้น หยุดพักบ่อย โดยเฉพาะคุณแม่</li>
              <li>• ดื่มน้ำอุ่นเรื่อย ๆ งดแอลกอฮอล์จนลงมาแล้ว</li>
              <li>• หนาวและลมแรง เข้าไปพักในอาคารได้ตลอด</li>
            </ul>
          </div>
          <div className="rounded-xl bg-amber-50 p-3 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">
            <div className="text-[12px] font-bold">ถ้ามีอาการ: ปวดหัว เวียนหัว คลื่นไส้ เหนื่อยผิดปกติ</div>
            <div className="mt-0.5">นั่งพักในที่อุ่น ดื่มน้ำ ถ้า 15–30 นาทียังไม่ดีขึ้น ให้นั่งรถไฟลงทันที การลงไปที่ต่ำช่วยได้เร็วที่สุด</div>
          </div>
          <div className="rounded-xl bg-red-50 p-3 text-red-900 dark:bg-red-500/10 dark:text-red-200">
            <div className="text-[12px] font-bold">อาการอันตราย ต้องขอความช่วยเหลือ</div>
            <div className="mt-0.5">หายใจลำบากแม้นั่งพัก · เจ็บหน้าอก · สับสนหรือเดินเซ · ริมฝีปากเขียว → แจ้งเจ้าหน้าที่สถานีและโทร 144</div>
            <Ext href={tel('144')} className="btn btn-red mt-2 h-10 w-full text-[13.5px]"><Phone size={15} /> โทร 144 รถพยาบาล</Ext>
          </div>
          <p className="text-[11.5px] text-mute dark:text-white/45">ข้อมูลทั่วไป ไม่ใช่คำแนะนำทางการแพทย์ · ถ้ามีโรคหัวใจหรือปอด ควรปรึกษาแพทย์ก่อนเดินทาง</p>
        </div>
      )}
    </div>
  )
}
