import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { WifiOff } from 'lucide-react'

export interface Pin {
  id: string
  lat: number
  lng: number
  label: string
  /** html content inside the pin */
  text?: string
  tone?: 'forest' | 'gold' | 'red' | 'sky' | 'mute' | 'done'
  onClick?: () => void
}

export interface LeafMapProps {
  pins: Pin[]
  line?: [number, number][]
  dashed?: [number, number][]
  className?: string
  me?: { lat: number; lng: number; acc?: number } | null
  focus?: { lat: number; lng: number; zoom?: number } | null
  dark?: boolean
  fitKey?: string
  interactive?: boolean
  attribution?: 'bottomright' | 'topright'
  noticeClass?: string
  /** px at the bottom of the box that something else (a card) will cover */
  insetBottom?: number
}

const TONES: Record<NonNullable<Pin['tone']>, string> = {
  forest: '#163F36',
  gold: '#C59A56',
  red: '#E63946',
  sky: '#2B7BB9',
  mute: '#8A9893',
  done: '#9AA7A2',
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

export default function LeafMap({ pins, line, dashed, className, me, focus, dark, fitKey, interactive = true, attribution = 'bottomright', noticeClass = 'left-3 top-3', insetBottom = 0 }: LeafMapProps) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const tiles = useRef<L.TileLayer | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const meLayer = useRef<L.LayerGroup | null>(null)
  const [offline, setOffline] = useState(false)
  const latest = useRef({ pins, line })
  latest.current = { pins, line }
  const userMoved = useRef(false)

  const fit = () => {
    const m = map.current
    if (!m) return
    const sz = m.getSize()
    if (!sz.x || !sz.y) return
    const { pins: ps, line: ln } = latest.current
    const pts: [number, number][] = [...ps.map((p) => [p.lat, p.lng] as [number, number]), ...(ln ?? [])]
    if (pts.length === 1) m.setView(pts[0], 15, { animate: false })
    else if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { padding: [44, 44], maxZoom: 17, animate: false })
  }

  // init
  useEffect(() => {
    if (!el.current || map.current) return
    const m = L.map(el.current, {
      zoomControl: false,
      attributionControl: false,
      dragging: interactive,
      scrollWheelZoom: interactive,
      touchZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: false,
      keyboard: interactive,
      tap: undefined,
    } as L.MapOptions)
    L.control.attribution({ position: attribution, prefix: false }).addTo(m)
    if (interactive) L.control.zoom({ position: 'bottomleft' }).addTo(m)
    layer.current = L.layerGroup().addTo(m)
    meLayer.current = L.layerGroup().addTo(m)
    m.setView([46.8, 7.9], 8)
    map.current = m
    // once the person moves the map themselves, stop re-fitting on resize
    const mark = () => { userMoved.current = true }
    const node = el.current
    node.addEventListener('pointerdown', mark)
    node.addEventListener('wheel', mark, { passive: true })
    const ro = new ResizeObserver(() => {
      m.invalidateSize({ animate: false })
      if (!userMoved.current) fit()
    })
    ro.observe(node)
    return () => {
      node.removeEventListener('pointerdown', mark)
      node.removeEventListener('wheel', mark)
      ro.disconnect()
      m.remove()
      map.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive])

  // tiles (theme aware)
  useEffect(() => {
    const m = map.current
    if (!m) return
    tiles.current?.remove()
    let ok = 0
    let bad = 0
    const t = L.tileLayer(`https://{s}.basemaps.cartocdn.com/${dark ? 'dark_all' : 'rastertiles/voyager'}/{z}/{x}/{y}{r}.png`, {
      subdomains: 'abcd',
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>',
    })
    t.on('tileload', () => {
      ok++
      setOffline(false)
    })
    t.on('tileerror', () => {
      bad++
      if (bad >= 3 && ok === 0) setOffline(true)
    })
    t.addTo(m)
    tiles.current = t
  }, [dark])

  // pins + lines
  useEffect(() => {
    const m = map.current
    const g = layer.current
    if (!m || !g) return
    // pins that overlap on screen are fanned out side by side; re-laid out on every zoom
    const draw = () => {
      g.clearLayers()
      if (line && line.length > 1) L.polyline(line, { color: dark ? '#7fd1b3' : '#163F36', weight: 4, opacity: 0.85, lineJoin: 'round' }).addTo(g)
      if (dashed && dashed.length > 1) L.polyline(dashed, { color: '#C59A56', weight: 3, opacity: 0.9, dashArray: '6 8' }).addTo(g)
      const groups: { pt: L.Point; items: Pin[] }[] = []
      for (const p of pins) {
        const pt = m.latLngToContainerPoint([p.lat, p.lng])
        const hit = groups.find((q) => Math.abs(q.pt.x - pt.x) < 20 && Math.abs(q.pt.y - pt.y) < 20)
        if (hit) hit.items.push(p)
        else groups.push({ pt, items: [p] })
      }
      for (const grp of groups) {
        grp.items.forEach((p, i) => {
          const dx = Math.round((i - (grp.items.length - 1) / 2) * 24)
          const color = TONES[p.tone ?? 'forest']
          const icon = L.divIcon({
            className: '',
            html: `<div class="pin" style="--pin:${color}"><span>${esc(p.text ?? '')}</span></div>`,
            iconSize: [30, 30],
            iconAnchor: [15 - dx, 35],
          })
          const mk = L.marker([p.lat, p.lng], { icon, title: p.label, keyboard: true, riseOnHover: true }).addTo(g)
          mk.bindTooltip(esc(p.label), { direction: 'top', offset: [dx, -34] })
          if (p.onClick) mk.on('click', p.onClick)
        })
      }
    }
    draw()
    m.on('zoomend', draw)
    return () => {
      m.off('zoomend', draw)
    }
  }, [pins, line, dashed, dark])

  // fit bounds when the set changes
  useEffect(() => {
    userMoved.current = false
    fit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey])

  useEffect(() => {
    if (focus && map.current) {
      userMoved.current = true
      map.current.setView([focus.lat, focus.lng], focus.zoom ?? 16, { animate: true })
    }
  }, [focus])

  useEffect(() => {
    const g = meLayer.current
    if (!g) return
    g.clearLayers()
    if (!me) return
    if (me.acc && me.acc < 2000) L.circle([me.lat, me.lng], { radius: me.acc, color: '#2B7BB9', weight: 1, fillOpacity: 0.08 }).addTo(g)
    L.marker([me.lat, me.lng], { icon: L.divIcon({ className: '', html: '<div class="pin-me"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 1000 }).addTo(g)
  }, [me])

  return (
    <div className={`relative isolate overflow-hidden ${className ?? ''}`}>
      <div
        ref={el}
        className={`absolute inset-x-0 top-0 ${offline ? 'map-blank' : ''} bg-[#e8eee9] dark:bg-night-3`}
        style={{ bottom: insetBottom }}
      />
      {offline && (
        <div className={`pointer-events-none absolute ${noticeClass} z-[500] flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-bold text-ink shadow dark:bg-night-2 dark:text-white`}>
          <WifiOff size={14} /> โหลดภาพแผนที่ไม่ได้ · ยังเห็นหมุดและเส้นทาง
        </div>
      )}
    </div>
  )
}
