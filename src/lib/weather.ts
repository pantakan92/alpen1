import { useEffect, useState } from 'react'
import type { Day } from '../data'

export interface DayWeather {
  place: string
  alt?: number
  hi: number
  lo: number
  code: number | null
  rain: number | null
  wind: number | null
  hourly?: { t: string; temp: number; code: number; cloud: number; wind: number }[]
}
export interface WeatherResult {
  source: 'live' | 'plan'
  updated: number | null
  places: DayWeather[]
  error?: string
}

const CACHE = 'alpen:wx:'
const TTL = 60 * 60 * 1000

export function wmo(code: number | null): { th: string; icon: 'sun' | 'partly' | 'cloud' | 'fog' | 'rain' | 'snow' | 'storm' } {
  if (code == null) return { th: 'ค่าเฉลี่ย', icon: 'partly' }
  if (code === 0) return { th: 'ฟ้าใส', icon: 'sun' }
  if (code <= 2) return { th: 'มีเมฆบางส่วน', icon: 'partly' }
  if (code === 3) return { th: 'เมฆมาก', icon: 'cloud' }
  if (code <= 48) return { th: 'หมอก', icon: 'fog' }
  if (code <= 57) return { th: 'ฝนปรอย', icon: 'rain' }
  if (code <= 67) return { th: 'ฝนตก', icon: 'rain' }
  if (code <= 77) return { th: 'หิมะตก', icon: 'snow' }
  if (code <= 82) return { th: 'ฝนซู่', icon: 'rain' }
  if (code <= 86) return { th: 'หิมะตกหนัก', icon: 'snow' }
  return { th: 'พายุฟ้าคะนอง', icon: 'storm' }
}

function fallback(day: Day, error?: string): WeatherResult {
  return {
    source: 'plan',
    updated: null,
    error,
    places: day.weather.map((w) => ({ place: w.place, alt: w.alt, hi: w.hi, lo: w.lo, code: null, rain: null, wind: null })),
  }
}

interface OMDaily {
  daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; weather_code: number[]; precipitation_probability_max: (number | null)[]; wind_speed_10m_max: number[] }
  hourly: { time: string[]; temperature_2m: number[]; weather_code: number[]; cloud_cover: number[]; wind_speed_10m: number[] }
}

export async function fetchWeather(day: Day, force = false): Promise<WeatherResult> {
  const key = CACHE + day.date
  try {
    const cached = JSON.parse(localStorage.getItem(key) || 'null') as WeatherResult | null
    if (cached && !navigator.onLine) return { ...cached, error: 'ออฟไลน์' }
    if (cached && !force && cached.updated && Date.now() - cached.updated < TTL) return cached
  } catch {
    /* ignore */
  }
  const lats = day.weather.map((w) => w.lat).join(',')
  const lngs = day.weather.map((w) => w.lng).join(',')
  const elev = day.weather.map((w) => w.alt ?? 'nan').join(',')
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&elevation=${elev}` +
    `&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max,wind_speed_10m_max` +
    `&hourly=temperature_2m,weather_code,cloud_cover,wind_speed_10m&timezone=Europe%2FZurich&start_date=${day.date}&end_date=${day.date}`
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 8000)
    const res = await fetch(url, { signal: ctrl.signal })
    clearTimeout(t)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = (await res.json()) as OMDaily | OMDaily[]
    const arr = Array.isArray(json) ? json : [json]
    const places: DayWeather[] = arr.map((j, i) => ({
      place: day.weather[i].place,
      alt: day.weather[i].alt,
      hi: Math.round(j.daily.temperature_2m_max[0]),
      lo: Math.round(j.daily.temperature_2m_min[0]),
      code: j.daily.weather_code[0],
      rain: j.daily.precipitation_probability_max?.[0] ?? null,
      wind: Math.round(j.daily.wind_speed_10m_max[0]),
      hourly: j.hourly.time
        .map((tm, k) => ({ t: tm.slice(11, 16), temp: Math.round(j.hourly.temperature_2m[k]), code: j.hourly.weather_code[k], cloud: j.hourly.cloud_cover[k], wind: Math.round(j.hourly.wind_speed_10m[k]) }))
        .filter((h) => h.t >= '07:00' && h.t <= '20:00'),
    }))
    if (!places.length || places.length !== day.weather.length || places.some(p => !Number.isFinite(p.hi) || !Number.isFinite(p.lo))) throw new Error('ยังไม่มีพยากรณ์ของวันนี้')
    const out: WeatherResult = { source: 'live', updated: Date.now(), places }
    try { localStorage.setItem(key, JSON.stringify(out)) } catch { /* still use the network result */ }
    return out
  } catch (e) {
    try {
      const cached = JSON.parse(localStorage.getItem(key) || 'null') as WeatherResult | null
      if (cached) return { ...cached, error: 'ออฟไลน์ · แสดงข้อมูลล่าสุดที่บันทึกไว้' }
    } catch {
      /* ignore */
    }
    return fallback(day, e instanceof Error ? e.message : 'โหลดไม่สำเร็จ')
  }
}

export function useWeather(day: Day | undefined, enabled = true) {
  const [wx, setWx] = useState<WeatherResult | null>(day ? fallback(day) : null)
  const [loading, setLoading] = useState(false)
  const [nonce, setNonce] = useState(0)
  useEffect(() => {
    if (!day) return
    setWx(fallback(day))
    if (!enabled) return
    let alive = true
    setLoading(true)
    fetchWeather(day, nonce > 0).then((r) => {
      if (alive) {
        setWx(r)
        setLoading(false)
      }
    })
    return () => {
      alive = false
    }
  }, [day, enabled, nonce])
  return { wx, loading, refresh: () => setNonce((n) => n + 1) }
}
