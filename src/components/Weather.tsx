import { Sun, CloudSun, Cloud, CloudFog, CloudRain, CloudSnow, CloudLightning, RefreshCw, Wind, Droplets } from 'lucide-react'
import type { Day } from '../data'
import { useWeather, wmo } from '../lib/weather'
import { useStore } from '../lib/store'
import { cx } from './ui'

const ICONS = { sun: Sun, partly: CloudSun, cloud: Cloud, fog: CloudFog, rain: CloudRain, snow: CloudSnow, storm: CloudLightning }

export function WxIcon({ code, size = 22, className }: { code: number | null; size?: number; className?: string }) {
  const I = ICONS[wmo(code).icon]
  return <I size={size} className={className} />
}

export function WeatherCard({ day, compact }: { day: Day; compact?: boolean }) {
  const saver = useStore((s) => s.settings.saver)
  const { wx, loading, refresh } = useWeather(day, !saver)
  if (!wx) return null
  const upd = wx.updated ? new Date(wx.updated).toLocaleString('th-TH', { day:'numeric', month:'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' }) : null
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-4 pt-3.5">
        <div className="text-[13px] font-bold text-mute dark:text-white/60">อากาศวันที่ {day.n} · {day.dateTh}</div>
        <button onClick={refresh} className="flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-mute hover:bg-black/5 dark:text-white/55" aria-label="รีเฟรชพยากรณ์">
          <RefreshCw size={12} className={cx(loading && 'animate-spin')} />
          {wx.source === 'live' ? `${wx.error ? 'บันทึกไว้' : 'พยากรณ์'} · ${upd}` : 'ค่าเฉลี่ยจากแผน'}
        </button>
      </div>
      <div className={cx('grid gap-px', wx.places.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
        {wx.places.map((p) => (
          <div key={p.place} className="px-4 py-3">
            <div className="flex items-center gap-2.5">
              <WxIcon code={p.code} size={30} className="text-forest dark:text-emerald-300" />
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold">
                  {p.place}
                  {p.alt ? <span className="ml-1 text-[11px] font-medium text-mute dark:text-white/45">{p.alt.toLocaleString()} ม.</span> : null}
                </div>
                <div className="text-[22px] font-extrabold leading-tight tracking-tight">
                  {p.hi}° <span className="text-[15px] font-semibold text-mute dark:text-white/50">/ {p.lo}°</span>
                </div>
              </div>
            </div>
            {!compact && (
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-mute dark:text-white/55">
                <span>{wmo(p.code).th}</span>
                {p.wind != null && (
                  <span className="inline-flex items-center gap-0.5">
                    <Wind size={11} /> {p.wind} กม./ชม.
                  </span>
                )}
                {p.rain != null && (
                  <span className="inline-flex items-center gap-0.5">
                    <Droplets size={11} /> {p.rain}%
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      {!compact && wx.places[0]?.hourly && (
        <div className="no-scrollbar flex gap-1 overflow-x-auto border-t border-black/5 px-3 py-2.5 dark:border-white/5">
          {wx.places[wx.places.length > 1 ? 1 : 0].hourly?.filter((_, i) => i % 2 === 0).map((h) => (
            <div key={h.t} className="flex min-w-[46px] flex-col items-center gap-0.5 text-[11px]">
              <span className="text-mute dark:text-white/50">{h.t}</span>
              <WxIcon code={h.code} size={16} />
              <span className="font-bold">{h.temp}°</span>
            </div>
          ))}
        </div>
      )}
      {wx.error && wx.source === 'plan' && !saver && (
        <div className="border-t border-black/5 px-4 py-2 text-[11px] text-mute dark:border-white/5 dark:text-white/45">
          {navigator.onLine ? 'ยังโหลดพยากรณ์สดไม่ได้ (พยากรณ์ล่วงหน้าได้ ~16 วัน)' : 'ออฟไลน์'} · แสดงค่าเฉลี่ยปลาย ธ.ค. จากแผน
        </div>
      )}
      {saver && <div className="border-t border-black/5 px-4 py-2 text-[11px] text-mute dark:border-white/5">โหมดประหยัดแบต: ปิดพยากรณ์สด</div>}
    </div>
  )
}
