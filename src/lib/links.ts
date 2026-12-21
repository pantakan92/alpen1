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
