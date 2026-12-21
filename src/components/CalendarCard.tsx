import { useState } from 'react'
import { CalendarPlus, ChevronRight } from 'lucide-react'
import { cx } from './ui'

/** Adds the base plan (with alarms) to the phone's own calendar app via the build-time .ics file. */
export default function CalendarCard({ className }: { className?: string }) {
  const [help, setHelp] = useState(false)
  const ios = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent)
  return (
    <div className={cx('card p-4', className)}>
      <div className="flex items-center gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gold/15 text-gold">
          <CalendarPlus size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-extrabold leading-tight">เตือนเวลารถทุกขบวนในปฏิทินมือถือ</div>
          <div className="text-[12.5px] text-mute dark:text-white/55">เตือนก่อนออก 30 และ 10 นาที · ดังแม้ปิดแอป</div>
        </div>
      </div>
      <a href="./alpen-trip.ics" target="_blank" rel="noopener" className="btn btn-primary mt-3 w-full">
        <CalendarPlus size={17} /> เพิ่มลงปฏิทิน
      </a>
      <button onClick={() => setHelp((h) => !h)} className="mt-2 flex w-full items-center justify-between text-[12.5px] font-bold text-mute dark:text-white/55">
        วิธีใช้และข้อควรรู้ <ChevronRight size={15} className={cx('transition-transform', help && 'rotate-90')} />
      </button>
      {help && (
        <ul className="mt-1.5 space-y-1 text-[12.5px] leading-relaxed text-mute dark:text-white/60">
          {ios ? (
            <li>• iPhone: กด "เพิ่มทั้งหมด" (Add All) แล้วเลือกปฏิทิน</li>
          ) : (
            <li>• Android: เปิดไฟล์ที่ดาวน์โหลด แล้วเลือกแอปปฏิทินของเครื่อง (เช่น Samsung Calendar) · ถ้าใช้แค่ Google ปฏิทิน ให้นำเข้าที่ calendar.google.com บนคอม (ตั้งค่า › นำเข้า)</li>
          )}
          <li>• กดครั้งเดียวพอ กดซ้ำอาจได้นัดซ้ำ</li>
          <li>• เป็นเวลาตามแผนหลัก ถ้าเปลี่ยนไปใช้แผน B ปฏิทินจะไม่เปลี่ยนตาม</li>
          <li>• ตั้งเวลามือถือเป็นอัตโนมัติ เมื่อถึงสวิสเวลาจะเปลี่ยนเป็นเวลาสวิสให้เอง</li>
        </ul>
      )}
    </div>
  )
}
