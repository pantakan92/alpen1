import { zParts } from './time'
import type { LiveConn } from './sbb'

export const boardingBuffer = 5 * 60000

export function usableService(c: LiveConn, now: number, planned: number) {
  return c.dep >= Math.max(now + boardingBuffer, planned)
    && zParts(c.dep).date === zParts(planned).date
    && c.arr !== null && c.arr > c.dep
}
