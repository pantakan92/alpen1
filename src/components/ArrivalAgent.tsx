import {narration} from '../lib/tour'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { walkById, type Stop } from '../data'
import { useNow } from '../lib/clock'
import { tripStatus, todayView } from '../lib/engine'
import { distance, useGeo, type Fix } from '../lib/geo'
import { getState, setState, useStore } from '../lib/store'
import { speak } from '../lib/speech'
import { toast } from '../lib/bus'

/* The walk tour on screen (WalkView) takes priority over the one in today's plan. */
let focusWalk: string | null = null
const fl = new Set<() => void>()
export function setFocusWalk(id: string | null) {
  focusWalk = id
  fl.forEach((l) => l())
}
const useFocusWalk = () =>
  useSyncExternalStore(
    (l) => {
      fl.add(l)
      return () => fl.delete(l)
    },
    () => focusWalk,
  )

/** Mounted once in the app. Decides which walk tour is active and only then turns on the location watcher. */
export default function ArrivalAgent() {
  const gps = useStore((s) => s.settings.gps)
  const focus = useFocusWalk()
  const now = useNow(30)
  if (!gps) return null
  const trip=tripStatus(now)
  if (focus && walkById(focus)?.day.n!==trip.day?.n) return null
  let walkId = focus
  if (!walkId) {
    const st = tripStatus(now)
    if (st.day) walkId = todayView(st.day, now, getState()).current?.walkId ?? null
  }
  return walkId ? <Watch key={walkId} walkId={walkId} /> : null
}

/** Shared detector state: survives re-renders and screen changes within the session. */
const det = {
  lastMarked: null as { lat: number; lng: number } | null,
  armed: true,
  cand: null as { key: string; since: number } | null,
  auto: new Set<string>(),
}

/** Radius that counts as "here", widened by the fix's accuracy. */
const radius = (f: Fix) => Math.min(80, Math.max(35, f.acc + 25))

export function pickArrival(stops: { key: string; s: Stop }[], f: Fix, visited: Record<string, boolean>) {
  const r = radius(f)
  if (det.lastMarked && distance(f, det.lastMarked) > r * 1.6) det.armed = true
  for (const x of stops) {
    if (visited[x.key] || det.auto.has(x.key)) continue
    if (distance(f, x.s) > r) continue
    // an out-and-back tour passes the same point twice: wait until we have left it before counting it again
    if (!det.armed && det.lastMarked && distance(x.s, det.lastMarked) <= r) continue
    return x
  }
  return null
}

function Watch({ walkId }: { walkId: string }) {
  const { fix } = useGeo()
  const tick = useNow(10)
  const voice = useStore((s) => s.settings.voice)
  const visited = useStore((s) => s.stops)
  const last = useRef<string | null>(null)

  useEffect(() => {
    const found = walkById(walkId)
    if (!found || !fix) return
    if (fix.acc > 100 || Date.now() - fix.ts > 90_000) return
    const stops = found.walk.stops.map((s, i) => ({ key: `${walkId}:${i}`, s }))
    const hit = pickArrival(stops, fix, visited)
    if (!hit) {
      det.cand = null
      return
    }
    const t = Date.now()
    const close = distance(fix, hit.s) <= 25 && fix.acc <= 25
    if (!det.cand || det.cand.key !== hit.key) det.cand = { key: hit.key, since: t }
    // linger ~20 s (or be right on the spot) so walking past does not count
    if (!close && t - det.cand.since < 20_000) return
    if (last.current === hit.key) return
    last.current = hit.key
    det.cand = null
    det.auto.add(hit.key)
    det.lastMarked = { lat: hit.s.lat, lng: hit.s.lng }
    det.armed = false
    setState((s) => ({ ...s, stops: { ...s.stops, [hit.key]: true } }))
    if ((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) navigator.vibrate?.(120)
    toast(`📍 ถึง ${hit.s.name} แล้ว · เช็กอินให้อัตโนมัติ`)
    if (voice) speak(narration(hit.key,hit.s))
  }, [fix, tick, walkId, visited, voice])

  return null
}
