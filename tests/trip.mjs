import assert from 'node:assert/strict'
import { createServer } from 'vite'
const vite = await createServer({configFile:false, optimizeDeps:{noDiscovery:true}, server:{middlewareMode:true, hmr:false, watch:null},appType:'custom'})
try {
  const load = name => vite.ssrLoadModule('/src/'+name+'.ts')
  const { DAYS, walkById } = await load('data/index')
  const {cues,rail,narration}=await load("lib/tour")
  for(const d of DAYS){
    for(const w of d.walks){
      assert.equal(cues[w.id].length,w.stops.length)
      w.stops.forEach((s,i)=>assert(narration(w.id+":"+i,s).includes(cues[w.id][i])))
    }
    for(const e of d.events.filter(e=>e.kind==="train")) assert(rail[e.id]?.length>15)
  }
  const { todayView, timedEvents } = await load('lib/engine')
  const { zEpoch, zParts } = await load('lib/time')
  const { usableService } = await load('lib/service')
  const { walkPreviews } = await load('lib/links')
  const { walkPlan } = await load('lib/walkPlan')
  const { parseConn } = await load('lib/sbb')
  const day = DAYS[1]
  const time = hm => zEpoch(day.date, hm)
  const state = {done:{},board:{},planB:{}}
  assert.equal(todayView(day,time('10:26'),state).confirm.id,'d2-t3')
  assert.equal(todayView(day,time('11:50'),state).confirm,undefined)
  assert.equal(todayView(day,time('11:50'),{...state,board:{'d2-t3':'missed'}}).confirm,undefined)
  const conn = parseConn({from:{departure:'2026-12-27T12:00:00+0100'},to:{arrival:'2026-12-27T12:33:00+0100'}})
  assert(usableService(conn,time('11:50'),time('10:24')))
  assert(!usableService(conn,time('11:56'),time('10:24')))
  assert(!usableService({...conn,dep:time('10:54')},time('11:50'),time('10:24')))
  assert(!usableService({...conn,arr:null},time('11:50'),time('10:24')))
  const adj = {mode:'dep',from:'d2-t3',depAt:conn.dep,arrAt:conn.arr,at:time('11:50')}
  const events = timedEvents(day,{...state,adjust:{2:[adj]}})
  assert.equal(events.find(e=>e.id==='d2-t3').end,'12:33')
  assert.equal(events.find(e=>e.id==='d2-gornergrat').start,'12:33')
  assert(!events.some(e=>e.shift?.cut?.some(n=>/พัก|Riedweg/.test(n))))
  assert.equal(zParts(zEpoch('2026-12-31','00:05',true)).date,'2027-01-01')
  assert.equal(walkById('zermatt-transfer').walk.stops.length,2)
  assert.match(walkById('zermatt-village').walk.stops[0].name,/GGB/)
  const {activities, previews, fold, spare} = await load("lib/field")
  assert.equal(fold("Mürren"),"murren")
  assert.equal(spare(time("12:05"),time("11:50"),10),5)
  assert.equal(spare(time("11:05"),time("11:50"),10),0)
  const {guideSteps, localGuide, questions, stepKey, observe} = await load('lib/guideSteps')
  const keys=new Set()
  for(const d of DAYS)for(const e of timedEvents(d,state)){
    const steps=guideSteps(e,d)
    assert(steps.length>=2,e.id)
    assert(steps.every(t=>t && !t.includes('undefined')),e.id)
    const k=stepKey(e,false)
    assert(!keys.has(k))
    keys.add(k)
    if(e.depart)assert.notEqual(stepKey(e,true),k)
    for(const q of questions)assert(localGuide(q,d,e,steps,15)?.length,e.id+' '+q)
  }
  console.log('Guided',keys.size,'events')
  const ids = new Set()
  for (const d of DAYS) {
    for (const e of d.events) if(e.walkId) assert(d.walks.some(w=>w.id===e.walkId),e.id)
    for (const w of d.walks) {
      assert(!ids.has(w.id),w.id)
      ids.add(w.id)
      assert(observe[w.id], w.id)
      assert(activities[w.id].length>0)
      for(const item of activities[w.id]) assert.equal(new URL(item[4]).protocol,"https:")
      w.stops.forEach((s,i)=>{if(!i || s.liftUrl)return;const prev=w.stops[i-1]; assert(Math.hypot(111000*(s.lat-prev.lat),77000*(s.lng-prev.lng))<=95*s.walk+50,w.id+" check distance to "+s.name)})
      for(const p of w.stops) assert(p.lat>45 && p.lat<49 && p.lng>5 && p.lng<11,w.id+' '+p.name)
      for (const mode of ['classic','easy','express','explorer']) {
        const {list,minutes} = walkPlan(w,mode)
        assert(Number.isFinite(minutes) && minutes>=0)
        const urls = previews(w,list)
        if(w.id==="oeschinensee"){assert(urls.every(u=>!(u.includes("46.49758")&&u.includes("46.50206"))));continue}
        let last
        for(const url of urls) {
          const q = new URL(url).searchParams
          assert.equal(q.get('travelmode'),'walking')
          assert(q.get('origin') && q.get('destination'))
          if(last) assert.equal(q.get('origin'),last)
          last = q.get('destination')
          assert((q.get('waypoints')?.split('|').length??0)<=3)
        }
      }
    }
  }
  const tab = new EventTarget()
  globalThis.window = Object.assign(tab,{setTimeout,clearTimeout})
  globalThis.document = new EventTarget()
  const saved = new Map()
  Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v)},configurable:true})
  const store = await load('lib/store')
  store.markBoard('d2-t3','missed')
  store.dismiss('miss:d2-t3')
  store.markBoard('d2-t3',null)
  store.markBoard('d2-t3','missed')
  assert(!store.getState().dismissed['miss:d2-t3'])
  store.addAdjust(2,adj)
  tab.dispatchEvent(new Event('pagehide'))
  assert.equal(JSON.parse(saved.get('alpen:v1')).adjust[2][0].arrAt,conn.arr)
  const backup = store.exportData()
  store.importData(backup)
  assert.throws(()=>store.importData('{"v":1,"stops":[],"settings":{}}'))
  const { startSim, stopSim } = await load('lib/clock')
  startSim(time('10:26'))
  store.markBoard('d2-t3','boarded')
  stopSim()
  assert.equal(store.getState().board['d2-t3'],'missed')
  const {fetchWeather} = await load('lib/weather')
  globalThis.fetch = async () => {throw Error('offline')}
  assert.equal((await fetchWeather(day,true)).source,'plan')
  console.log('PASS',DAYS.length,'days',ids.size,'walks')
} finally { await vite.close() }
