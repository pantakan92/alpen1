import { registerHooks } from 'node:module'
import { test } from 'node:test'
import assert from 'node:assert/strict'

registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context) }
    catch (error) {
      if (!specifier.startsWith('.')) throw error
      for (const suffix of ['.ts', '/index.ts']) {
        try { return next(specifier + suffix, context) } catch {}
      }
      throw error
    }
  }
})
const storage = new Map()
globalThis.window = { setTimeout, clearTimeout, addEventListener() {} }
globalThis.localStorage = { getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k,v) }
const { DAYS } = await import('../src/data/index.ts')
const { STAYS, FLIGHTS } = await import('../src/data/places.ts')
const { PLAN_B } = await import('../src/data/planb.ts')
const { timedEvents, todayView, baseEvents, planBEvents } = await import('../src/lib/engine.ts')
const { getState, setState, markDone, exportData } = await import('../src/lib/store.ts')

test('confirmed Luzern hotel and chronological return flight', () => {
  const stay = STAYS.find(s => s.id === 'luzern')
  assert.equal(stay.name, 'ibis budget Hotel Luzern City')
  assert.match(stay.address, /Kellerstrasse 6/)
  assert.match(FLIGHTS.back.legs.at(-1).date, /3 ม.ค./)
})
test('public data has no booking references', () => {
  assert.equal(FLIGHTS.out.ref, '')
  assert.equal(FLIGHTS.back.ref, '')
  assert.ok(STAYS.every(s => !s.booking.includes(' · ')))
})
test('every applicable alternate plan has chronologically ordered events', () => {
  for (const p of PLAN_B) for (const n of p.applies) {
    const events = timedEvents(DAYS[n-1], {planB: {[n]: p.id}})
    assert.ok(events.length > 0)
    assert.ok(events.every(e => e.planB && e.e > e.s))
    assert.ok(events.every((e,i) => !i || e.s > events[i-1].s))
  }
  assert.deepEqual(planBEvents(DAYS[6], 'B1'), [])
})
test('elapsed departure is not assumed boarded and requires confirmation', () => {
  const day = DAYS[1]
  const ev = baseEvents(day).find(e => e.depart)
  const view = todayView(day, ev.s + 1000, {done:{},board:{},planB:{}})
  assert.equal(view.confirm.id, ev.id)
})
test('simulation never saves simulated progress; private codes excluded from export', async () => {
  markDone('real')
  setState(s => ({ ...s, bookingRefs: { test: 'fixture-private' } }))
  setState(s => ({ ...s, sim: { on: true, base: Date.now(), real: Date.now() } }))
  markDone('simulation')
  assert.ok(getState().done.simulation)
  await new Promise(r => setTimeout(r, 180))
  assert.ok([...storage.values()].every(v => !v.includes('"simulation"')))
  assert.ok(!exportData().includes('fixture-private'))
  setState(s => ({ ...s, sim: { ...s.sim, on: false } }))
  assert.ok(getState().done.real)
  assert.ok(!getState().done.simulation)
})
