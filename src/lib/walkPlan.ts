import type { Walk } from '../data'
import type { Energy } from './store'

export type Mode = 'express' | 'classic' | 'explorer' | 'easy'
export const defaultMode = (energy: Energy): Mode =>
  energy === 'relax' ? 'easy' : energy === 'explorer' ? 'explorer' : 'classic'

export function walkPlan(walk: Walk, mode: Mode) {
  const list = walk.stops.map((s, i) => ({ s, i, key: `${walk.id}:${i}` }))
    .filter(({s}) => mode === 'explorer' || s.imp === 'must'
      || (mode === 'classic' && s.imp === 'should')
      || (mode === 'easy' && /พัก|อุ่น|ห้องน้ำ/.test(s.name)))
  return { list, minutes: list.reduce((a, x) => a + (x.s.liftUrl ? 0 : x.s.walk), 0) }
}
