import { useEffect, useState } from 'react'
import { DAYS, type Walk } from '../data'
import { activities, fold, spare, photoWindow } from '../lib/field'
import { useNow } from '../lib/clock'
import { useStore, toggleCheck } from '../lib/store'
import { canSpeak, speak, stopSpeak } from '../lib/speech'
import { go } from '../lib/router'
import { gSearch, gWalk } from '../lib/links'
import { freshFix, distance, useGeoWhen, walkMinutes } from '../lib/geo'
import { fmtClock } from '../lib/time'
import { type TimedEvent } from '../lib/engine'
import { Ext } from './ui'

export function OfflineCheck(){
  const [result,set]=useState('แตะเพื่อตรวจแผน คู่มือ และไฟล์แอป')
  async function check(){
    try{
      set('กำลังตรวจไฟล์ในเครื่อง…')
      if(!navigator.serviceWorker?.controller || !('caches' in window)) return set('เปิดออนไลน์ให้โหลดเสร็จ แล้วเปิดแอปใหม่และตรวจอีกครั้ง')
      const base=new URL('.',location.href)
      const names=(await caches.keys()).filter(n=>n.includes('precache') && n.includes(base.href))
      const keys=(await Promise.all(names.map(async n=>(await caches.open(n)).keys()))).flat()
      const paths=keys.map(k=>new URL(k.url).pathname)
      const scripts=[...document.scripts].filter(s=>s.src.startsWith(base.href))
      const ready=paths.includes(base.pathname+'index.html') && scripts.length>0 && scripts.every(s=>paths.includes(new URL(s.src).pathname)) && ['WalkView','MapScreen','LeafMap'].every(n=>paths.some(p=>p.includes('/'+n+'-')))
      set(ready?'พบแผน คู่มือ และหน้าทัวร์ในเครื่อง · รูป '+paths.filter(p=>p.endsWith('.webp')).length+' ไฟล์':'ยังตรวจไฟล์ได้ไม่ครบ · เปิดออนไลน์แล้วลองใหม่')
    }catch{set('เบราว์เซอร์ตรวจแคชไม่ได้ ลองเปิดในโหมดเครื่องบิน')}
  }
  return <details className="card mt-3 p-4 text-sm"><summary className="font-bold">ความพร้อมออฟไลน์</summary>
    <button className="btn btn-soft mt-2 w-full" onClick={check}>ตรวจไฟล์ในเครื่อง</button><p className="my-2" role="status">{result}</p>
    แผนที่พื้นหลัง เส้นทาง Google Maps รอบสดและการจองต้องใช้อินเทอร์เน็ต เก็บตั๋ว QR แยกในมือถือแล้วลองเปิดแอปใหม่ในโหมดเครื่องบิน</details>
}

export function Activities({w}:{w:Walk}){
  const checks=useStore(s=>s.checks)
  return <div className="my-3 space-y-2 text-sm">{activities[w.id]?.map(([name,min,cost,how,url,location])=>{
    const key='book:'+w.id+name
    return <article className="card space-y-2 p-4" key={name}><b>{name}</b><p>ประมาณ {min} นาที ไม่รวมเดินทางไปจุดเริ่มและคิว</p>
      <p>{cost}</p><p>{how}</p><div className="flex flex-wrap gap-3 font-bold underline">
      <Ext href={gSearch(location)}>ดูตำแหน่ง</Ext><Ext href={url}>ตรวจราคาและวิธีเข้าชม</Ext></div>
      <button className="btn btn-soft w-full" onClick={()=>toggleCheck(key)}>{checks[key]?'✓ เตรียมแล้ว · ยกเลิกเครื่องหมาย':'ทำเครื่องหมายว่าเตรียมแล้ว'}</button>
      <small>ข้อมูลประกอบทริป 21 ธ.ค. 2026 · ตรวจวันเปิด สิทธิ์ และราคาก่อนจ่าย การกดเครื่องหมายไม่ใช่การจอง</small></article>
  })}</div>
}

export function Explore(){
  const [q,set]=useState('')
  const [filter,select]=useState(0)
  const query=fold(q)
  const now=useNow(30)
  useEffect(()=>()=>stopSpeak(),[])
  const results=DAYS.filter(d=>!filter||d.n===filter).map(d=>{
    const match=(...a:unknown[])=>fold(JSON.stringify(a)).includes(query)
    const all=match(d.title,d.tagline)
    const walks=d.walks.filter(w=>all||match(w,activities[w.id],w.title==='Zermatt Village'?'เซอร์แมท เซอร์แมตต์':''))
    const restaurants=d.restaurants.filter(r=>all||match(r))
    const photos=d.photos.filter(p=>all||match(p))
    const events=d.events.filter(e=>all||match(e))
    const items=d.budget.items.filter(b=>all||match(b))
    if(![walks,restaurants,photos,events,items].some(a=>a.length))return null
    return <section key={d.n} className="mt-5 space-y-2 text-sm"><button className="text-left text-lg font-bold" onClick={()=>go('day/'+d.n)}>วันที่ {d.n} · {d.title} ›</button>
      <p>{d.lead}</p><details className="card space-y-2 p-4"><summary className="font-bold">ก่อนออกเที่ยว · ตั๋ว · จุดพัก · แผนสำรอง</summary>
      <p>{d.checkFirst} · {d.caution}</p><p>{d.didYouKnow}</p><p>ห้องน้ำ {d.mom.toilets}</p><p>พักอุ่น {d.mom.warm}</p><p>ถ้าเหนื่อย {d.ifBroken.tired}</p><p>ถ้าอากาศไม่ดี {d.ifBroken.weather}</p>
      {d.budget.items.map(b=><p key={b.label}>{b.label} · งบ {b.amount}</p>)}
      <button className="underline" onClick={()=>go('kit/pass')}>ดูสิทธิ์ Swiss Travel Pass</button></details>
      {walks.map(w=><details className="card space-y-2 p-4" key={w.id}><summary className="font-bold">{w.title} · {activities[w.id]?.[0][0]}</summary><p>{w.subtitle}</p><p>{w.story?.text}</p>
        {canSpeak()&&<div className="flex flex-wrap gap-3 underline">{['สั้น','ปกติ','เจาะลึก'].map((t,i)=><button key={t} onClick={()=>speak([w.title,w.subtitle,i&&w.story?.text,i===2&&w.stops.map(s=>s.name+' '+s.note).join('. ')].filter(Boolean).join('. '))}>ฟัง{t}</button>)}<button onClick={stopSpeak}>หยุด</button></div>}
        <Activities w={w}/>{w.stops.map((s,i)=><p key={i}><Ext className="font-bold underline" href={s.liftUrl??gSearch(s.lat+','+s.lng)}>{s.name}</Ext> · {s.note}</p>)}
        <button className="btn btn-primary w-full" onClick={()=>go('walk/'+w.id)}>เปิดทัวร์เดิน</button></details>)}
      {!!photos.length&&<details className="card space-y-2 p-4"><summary className="font-bold">ถ่ายภาพ · อาทิตย์ตกตามแผน {d.sun.set}</summary><p>{photoWindow(d,now)} · เงาภูเขาอาจบังแสงก่อน</p><p>{d.cameraTip}</p>
      {photos.map(p=><p key={p.name}><b>{p.name}</b> · {p.lens} · {p.time}<br/>{p.where} · {p.shot}</p>)}</details>}
      {!!restaurants.length&&<details className="card space-y-2 p-4"><summary>อาหารและร้านใกล้เคียง</summary>{restaurants.map(r=><p key={r.name+r.meal}><Ext href={gSearch(r.q)} className="underline">{r.name}</Ext> · {r.menu} · {r.price} · {r.hours}</p>)}</details>}
      {!!query&&events.map(e=><button className="block text-left" key={e.id} onClick={()=>go('day/'+d.n)}>{e.start} {e.title} ›</button>)}
    </section>
  }).filter(Boolean)
  return <div className="mt-3"><input type="search" aria-label="ค้นหาทั้งทริป" className="card w-full p-4" placeholder="เมือง จุดแวะ อาหาร เลนส์ รถไฟ หรือตั๋ว" value={q} onChange={e=>set(e.target.value)}/>
    <div className="mt-2 flex flex-wrap gap-2">{[0,...DAYS.map(d=>d.n)].map(n=><button key={n} className={'btn '+(filter===n?'btn-primary':'btn-soft')} onClick={()=>select(n)}>{n||'ทุกวัน'}</button>)}</div>
    {results.length?results:<p className="p-4">ไม่พบ ลองเลือกทุกวันหรือใช้ชื่อเมืองสั้น ๆ</p>}</div>
}

export function Guided({ev}:{ev:TimedEvent}){
  const checks=useStore(s=>s.checks)
  const steps=ev.steps?.length?ev.steps:[ev.detail,ev.depart?'ตรวจชื่อปลายทาง เวลา และชานชาลาที่ป้ายจริงก่อนขึ้น':'ตรวจเวลาที่ต้องออกและจุดนัดถัดไป']
  const key='step:'+ev.id+':'+ev.s+':'
  const i=steps.findIndex((_,j)=>!checks[key+j])
  const dest=ev.from||ev.title
  return <div className="mt-3 space-y-2 text-sm"><b>{i<0?'ครบขั้นตอนแล้ว':('ขั้น '+(i+1)+' / '+steps.length)}</b><p>{steps[i]}</p>
    {i>=0&&<button className="btn btn-soft w-full" onClick={()=>toggleCheck(key+i,true)}>ทำขั้นนี้แล้ว</button>}
    {i!==0&&<button className="underline" onClick={()=>toggleCheck(key+(i<0?steps.length-1:i-1),false)}>ย้อนหนึ่งขั้น</button>}
    <details><summary>หาทางไม่เจอ</summary><p className="my-2 text-lg">Could you show me the way to {dest}?</p>
    <Ext href={gSearch(dest)} className="underline">ค้นหาในแผนที่</Ext> · <button onClick={()=>go('guide/talk')}>ภาษาและป้าย</button></details></div>
}

export function SpareTime({walk,deadline,now}:{walk:Walk;deadline:number;now:number}){
  const settings=useStore(s=>s.settings)
  const visited=useStore(s=>s.stops)
  const {fix}=useGeoWhen(settings.gps)
  const [minutes,set]=useState(30)
  const left=spare(deadline,now,10)
  const available=Math.min(minutes,left)
  const here=freshFix(fix)&&fix.acc<=80?fix:null
  const choices=walk.stops.flatMap((p,i)=>{
    if(p.liftUrl||visited[walk.id+':'+i]||!p.stay||p.imp==='must')return []
    const m=here?distance(here,p):0
    if(m>500)return []
    if(!here && (!i || !visited[walk.id+':'+(i-1)]))return []
    const total=p.stay+2*(here?walkMinutes(m,settings.energy==='relax'):p.walk)
    return total<=available?[{p,total}]:[]
  })
  return <details className="card mt-3 space-y-2 p-4 text-sm"><summary className="font-bold">มีเวลาเหลือ ทำอะไรดี?</summary>
    <p>กลับจุดเดิมภายใน {fmtClock(deadline)} · กันไว้ 10 นาที เหลือ {left} นาที</p>
    <select className="btn btn-soft" value={minutes} onChange={e=>set(+e.target.value)}>{[15,30,45,60,90].map(n=><option key={n} value={n}>มีเวลา {n} นาที</option>)}</select>
    <p>{here?'ประเมินไปกลับจาก GPS ใกล้ตัว':'ไม่มี GPS แม่นพอ ใช้เวลาไปกลับจากจุดก่อนหน้าตามคู่มือเท่านั้น'} · ตรวจทางเปิดและสภาพอากาศก่อนออก</p>
    {choices.length?choices.map(({p,total})=><p key={p.name}><Ext className="underline" href={gWalk(p)}>{p.name}</Ext> · รวมประมาณ {total} นาที · เหลือ {available-total} นาที</p>):<p>ไม่มีจุดเสริมที่เข้าเงื่อนไข ให้พักใกล้จุดนัดหรือต่อรถตามแผน</p>}</details>
}
