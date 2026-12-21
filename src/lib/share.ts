import type { LatLng } from '../data'
import { toast } from './bus'
import { fmtClock } from './time'

/** Google Maps public-transport directions to a point (includes walking legs when it's close). */
export const gHome = (p: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=transit`

export function getPosition(timeout = 12_000): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(Object.assign(new Error('unsupported'), { code: 0 }))
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout, maximumAge: 30_000 })
  })
}

function geoError(e: unknown): string {
  const code = (e as { code?: number })?.code
  if (code === 1) return 'ยังไม่ได้อนุญาตให้ใช้ตำแหน่ง · เปิดในตั้งค่าเบราว์เซอร์ > ตำแหน่ง'
  if (code === 3) return 'หาตำแหน่งนานเกินไป · ลองออกไปที่โล่งแล้วกดอีกครั้ง'
  if (code === 0) return 'เครื่องนี้ไม่รองรับตำแหน่ง'
  return 'หาตำแหน่งไม่ได้ · ลองใหม่อีกครั้ง'
}

/** Share text through the system share sheet (LINE, WhatsApp, SMS…); falls back to LINE's share page. */
export async function shareText(text: string, title = 'ALPEN'): Promise<boolean> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text })
      return true
    } catch (e) {
      if ((e as Error)?.name === 'AbortError') return false
      // fall through to LINE
    }
  }
  const w = window.open(`https://line.me/R/share?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  if (!w) {
    try {
      await navigator.clipboard.writeText(text)
      toast('คัดลอกข้อความแล้ว · วางในแชท LINE ได้เลย')
      return true
    } catch {
      toast('แชร์ไม่ได้ในเบราว์เซอร์นี้')
      return false
    }
  }
  return true
}

let sharing = false
/** Find my position and send it to the family chat. */
export async function shareMyLocation(hotel?: { name: string; address: string }) {
  if (sharing) return
  sharing = true
  toast('กำลังหาตำแหน่ง…')
  try {
    const pos = await getPosition()
    const { latitude: lat, longitude: lng, accuracy } = pos.coords
    const link = `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`
    const lines = [
      `📍 ตอนนี้อยู่ตรงนี้ (${fmtClock(Date.now())} เวลาสวิส)`,
      link,
      accuracy > 150 ? `ความแม่นยำประมาณ ±${Math.round(accuracy)} ม.` : '',
      hotel ? `ที่พักคืนนี้: ${hotel.name} · ${hotel.address}` : '',
    ].filter(Boolean)
    await shareText(lines.join('\n'), 'ตำแหน่งของฉัน')
  } catch (e) {
    toast(geoError(e))
  } finally {
    sharing = false
  }
}
