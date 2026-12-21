import type { LatLng } from '../data'

const enc = encodeURIComponent

export const gWalk = (p: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=walking`
export const gSearch = (q: string) => `https://www.google.com/maps/search/?api=1&query=${enc(q)}`
export const gNear = (what: string, p?: LatLng) =>
  p ? `https://www.google.com/maps/search/${enc(what)}/@${p.lat},${p.lng},16z` : gSearch(what)
export const gTransit = (from: string, to: string) =>
  `https://www.google.com/maps/dir/?api=1&origin=${enc(from + ' station')}&destination=${enc(to + ' station')}&travelmode=transit`
export const gTransitHere = (to: string) => `https://www.google.com/maps/dir/?api=1&destination=${enc(to + ' station')}&travelmode=transit`
export const SBB = 'https://www.sbb.ch/en'
export const SNCF = 'https://www.sncf-connect.com/en-en/'
export const METEO = 'https://www.meteoswiss.admin.ch/'
export const tel = (n: string) => `tel:${n.replace(/\s/g, '')}`

// Keep a shared endpoint between segments. Mobile browsers support three intermediate stops.
export function walkPreviews(points: LatLng[]) {
  const urls: string[] = []
  const coord = (p: LatLng) => `${p.lat},${p.lng}`
  for (let i = 0; i < points.length - 1; i += 4) {
    const segment = points.slice(i, i + 5)
    const via = segment.slice(1, -1).map(coord).join('|')
    urls.push(gWalk(segment.at(-1)!) + '&origin=' + coord(segment[0]) +
      (via ? '&waypoints=' + enc(via) : ''))
  }
  return urls
}
