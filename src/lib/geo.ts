import { useSyncExternalStore } from 'react'
import { STATIONS, STAYS } from '../data/places'
import type { LatLng } from '../data'
import { getState, subscribe as subscribeStore } from './store'

/**
 * One shared location watcher for the whole app.
 * It runs only while the GPS setting is on, the page is visible and at least one screen asks for it.
 * In battery-saver mode it takes a coarse fix once a minute instead of watching continuously.
 */

export interface Fix {
  lat: number
  lng: number
  /** accuracy radius in metres */
  acc: number
  ts: number
}

export type GeoError = 'denied' | 'unavailable' | 'unsupported' | null

let fix: Fix | null = null
let error: GeoError = null
let users = 0
let watchId: number | null = null
let timer: number | undefined
const listeners = new Set<() => void>()
let snapshot: { fix: Fix | null; error: GeoError } = { fix, error }

function emit() {
  snapshot = { fix, error }
  listeners.forEach((l) => l())
}

function onPos(p: GeolocationPosition) {
  fix = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, ts: Date.now() }
  error = null
  emit()
}
function onErr(e: GeolocationPositionError) {
  error = e.code === e.PERMISSION_DENIED ? 'denied' : 'unavailable'
  emit()
}

function stop() {
  if (watchId != null) navigator.geolocation.clearWatch(watchId)
  watchId = null
  window.clearInterval(timer)
  timer = undefined
}

function sync() {
  const { gps, saver } = getState().settings
  const want = gps && users > 0 && document.visibilityState === 'visible'
  if (!('geolocation' in navigator)) {
    if (want && error !== 'unsupported') {
      error = 'unsupported'
      emit()
    }
    return
  }
  if (!want) return stop()
  if (saver) {
    if (watchId != null) stop()
    if (timer == null) {
      const once = () => navigator.geolocation.getCurrentPosition(onPos, onErr, { enableHighAccuracy: false, maximumAge: 60_000, timeout: 20_000 })
      once()
      timer = window.setInterval(once, 60_000)
    }
  } else {
    if (timer != null) stop()
    if (watchId == null) watchId = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 })
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', sync)
  subscribeStore(sync)
}

function subscribe(l: () => void) {
  listeners.add(l)
  users++
  sync()
  return () => {
    listeners.delete(l)
    users--
    sync()
  }
}

/** The latest position (null until the first fix) while the GPS setting is on. */
export function useGeo() {
  return useSyncExternalStore(subscribe, () => snapshot)
}

const EMPTY: typeof snapshot = { fix: null, error: null }
const noop = () => () => {}
/** Like useGeo, but only watches while `on` is true (hooks cannot be called conditionally). */
export function useGeoWhen(on: boolean) {
  return useSyncExternalStore(on ? subscribe : noop, () => (on ? snapshot : EMPTY))
}

/** Ask for permission from a user gesture, then turn the setting on. Resolves true when a fix came back. */
export function enableGps(set: (v: boolean) => void): Promise<boolean> {
  return new Promise((res) => {
    if (!('geolocation' in navigator)) return res(false)
    navigator.geolocation.getCurrentPosition(
      (p) => {
        onPos(p)
        set(true)
        res(true)
      },
      (e) => {
        onErr(e)
        res(false)
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    )
  })
}

/** A fix is useful for walking maths when it is recent and reasonably precise. */
export const freshFix = (f: Fix | null, now = Date.now()): f is Fix => !!f && now - f.ts < 3 * 60_000 && f.acc <= 250

export function distance(a: LatLng, b: LatLng) {
  const R = 6371e3
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Walking minutes at the mother's pace: streets are ~30% longer than a straight line; ~55 m/min (45 in relaxed mode). */
export function walkMinutes(m: number, relaxed = false) {
  return Math.max(1, Math.round((m * 1.3) / (relaxed ? 45 : 55)))
}

export function fmtDist(m: number) {
  if (m < 1000) return `${Math.round(m / 10) * 10} ม.`
  return `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} กม.`
}

/** Departure points we know. Stations come from the guide; the rest are the stop or platform used in the plan (approximate). */
const EXTRA: Record<string, LatLng> = {
  'Gruyères, ville': { lat: 46.5841, lng: 7.0803 },
  Gornergrat: { lat: 45.98324, lng: 7.78219 },
  Riffelberg: { lat: 45.9895, lng: 7.7518 },
  Colmar: { lat: 48.0735, lng: 7.347 },
  Kandersteg: { lat: 46.4953, lng: 7.6741 },
  Blausee: { lat: 46.5331, lng: 7.665 },
  Grindelwald: { lat: 46.6243, lng: 8.0345 },
  'Kleine Scheidegg': { lat: 46.5853, lng: 7.9613 },
  Wengen: { lat: 46.6058, lng: 7.9218 },
  Mürren: { lat: 46.5604, lng: 7.8937 },
  'Rigi Kulm': { lat: 47.056, lng: 8.4846 },
  'Interlaken West': { lat: 46.6833, lng: 7.8513 },
}

export function placeCoord(name: string | undefined): LatLng | null {
  if (!name) return null
  const st = STATIONS.find((s) => s.name === name)
  if (st) return { lat: st.lat, lng: st.lng }
  return EXTRA[name] ?? null
}

/** The nearest known place (station, stay) — for the assistant's context. */
export function nearestPlace(p: LatLng): { name: string; m: number } | null {
  const all = [
    ...STATIONS.map((s) => ({ name: `สถานี ${s.name}`, lat: s.lat, lng: s.lng })),
    ...Object.entries(EXTRA).map(([name, c]) => ({ name, ...c })),
    ...STAYS.map((s) => ({ name: `ที่พัก ${s.name}`, lat: s.lat, lng: s.lng })),
  ]
  let best: { name: string; m: number } | null = null
  for (const x of all) {
    const m = distance(p, x)
    if (!best || m < best.m) best = { name: x.name, m }
  }
  return best
}

/** Current fix for code outside React (assistant context). */
export const currentFix = () => fix
