import { useEffect, useRef, useState } from 'react'
import type { Day, Walk, Stop } from '../data'
import { walkById } from '../data'
import { useStore, toggleCheck, toggleStop } from '../lib/store'
import { canSpeak, speak, stopSpeak } from '../lib/speech'
import { useGeoWhen, distance, freshFix, walkMinutes, fmtDist } from '../lib/geo'
import { observe, guideSteps, stationKey, stationFor, sources, stepKey, pocketPhrase } from '../lib/guideSteps'
import { activities } from '../lib/field'
import type { TimedEvent } from '../lib/engine'
import { go } from '../lib/router'
import { gWalk, gSearch, gTransit, SBB } from '../lib/links'
import { shareMyLocation } from '../lib/share'
import { Ext, Photo } from './ui'

function Help({ target, kind, day }: { target: string; kind: string; day: Day }) {
  const [food, setFood] = useState(false)
  const lines = pocketPhrase(food ? 'food' : kind, target)
  const langs = ['en-GB', 'de-CH', 'fr-FR'] as const
  return (
    <details className="space-y-2">
      <summary className="font-bold">หาทางไม่เจอ · ขอความช่วยเหลือ</summary>
      <p>หยุดในที่ปลอดภัย ส่งจุดนัดให้คนในกลุ่ม แล้วแสดงข้อความนี้กับเจ้าหน้าที่</p>
      <button className="underline" onClick={() => setFood(!food)}>
        {food ? 'กลับไปถามทาง' : 'ขอเมนูภาษาอังกฤษ'}
      </button>
      {lines.map((line, i) => (
        <button key={line} className="block text-left text-base" onClick={() => speak(line, langs[i])}>
          <b>{langs[i].slice(0, 2).toUpperCase()}</b> {line}
        </button>
      ))}
      <p>จุดนัดตามแผน · {day.meetups.join(' · ') || day.mom.wait}</p>
      <button className="underline" onClick={() => void shareMyLocation()}>
        แชร์ตำแหน่งของฉัน
      </button>{' '}
      · <button onClick={() => go('guide/talk')}>ภาษาและป้าย</button>
    </details>
  )
}

export function TravelSteps({ day, ev, preview = false }: { day: Day; ev: TimedEvent; preview?: boolean }) {
  const state = useStore((s) => s)
  const aboard = !preview && state.board[ev.id] === 'boarded'
  const steps = guideSteps(ev, day, aboard)
  const key = stepKey(ev, aboard)
  const i = steps.findIndex((_, j) => !state.checks[key + j])
  const station = stationFor(ev)
  const source = sources[stationKey(ev)]
  const route = ev.walkId ? walkById(ev.walkId)?.walk : undefined
  const activity = route && activities[route.id]?.[0]
  const dest =
    ev.to || station?.name || route?.area || ev.from || (ev.kind === 'flight' ? 'Oman Air' : 'the information desk')
  const from = ev.from || station?.name
  const url =
    ev.from && ev.to
      ? gTransit(ev.from, ev.to)
      : station
        ? gSearch(station.name + ' station')
        : route
          ? gSearch(route.area)
          : SBB
  return (
    <div className="mt-3 space-y-2 text-sm">
      {station && !aboard && (
        <p>
          <b>{station.name}</b> · มองหาป้าย {station.signs.join(' / ')}
        </p>
      )}
      {preview ? (
        <ol className="list-decimal space-y-1 pl-5">
          {steps.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ol>
      ) : (
        <>
          <b>{i < 0 ? 'ครบขั้นตอนแล้ว' : 'ขั้น ' + (i + 1) + ' / ' + steps.length}</b>
          {i >= 0 && (
            <>
              <p>{steps[i]}</p>
              {canSpeak() && (
                <button className="underline" onClick={() => speak(steps[i])}>
                  ฟังขั้นนี้
                </button>
              )}
              <button className="btn btn-soft w-full" onClick={() => toggleCheck(key + i, true)}>
                ทำขั้นนี้แล้ว
              </button>
            </>
          )}
          {i !== 0 && (
            <button className="underline" onClick={() => toggleCheck(key + (i < 0 ? steps.length - 1 : i - 1), false)}>
              ย้อนหนึ่งขั้น
            </button>
          )}
        </>
      )}
      {activity && (
        <details>
          <summary>ตั๋วและกิจกรรม · {activity[0]}</summary>
          <p>
            {activity[2]} · {activity[3]}
          </p>
          <Ext className="underline" href={activity[4]}>
            ตรวจรายละเอียดกับผู้ให้บริการ
          </Ext>
        </details>
      )}
      {route && (
        <button className="underline" onClick={() => go('walk/' + route.id)}>
          เปิดทัวร์เดิน · {route.title}
        </button>
      )}
      <div className="flex flex-wrap gap-3 underline">
        {source && <Ext href={source}>ดูคู่มือทางการ · {stationKey(ev)}</Ext>}
        {(from || route) && <Ext href={url}>ดูแผนที่</Ext>}
        {from && <Ext href={gSearch(from + ' station Switzerland')}>ดูรูปสถานีใน Maps</Ext>}
        {ev.depart && (
          <Ext href={day.n === 3 && /Colmar/.test(ev.title) ? 'https://www.sncf-connect.com/' : SBB}>ตรวจเที่ยวจริง</Ext>
        )}
      </div>
      {ev.depart && (
        <details>
          <summary>ขึ้นผิดหรือเปลี่ยนไม่ทัน</summary>
          <p>ถามเจ้าหน้าที่ว่าขบวนนี้จอด {dest} หรือไม่ หากขึ้นแล้วให้ถามจุดเปลี่ยนที่เหมาะสม หากยังไม่ได้ขึ้นให้ตรวจรอบใหม่และสิทธิ์ตั๋วเดิมก่อน</p>
          <p>{ev.missed || day.ifBroken.slow}</p>
        </details>
      )}
      <Help target={dest} day={day} kind={ev.kind} />
    </div>
  )
}

export function NextStop({
  day,
  walk,
  point,
  n,
  total,
}: {
  day: Day
  walk: Walk
  point: { s: Stop; key: string }
  n: number
  total: number
}) {
  const { s, key } = point
  const settings = useStore((st) => st.settings)
  const { fix } = useGeoWhen(settings.gps)
  const meters = freshFix(fix) && fix.acc <= 60 && distance(fix, s) < 5000 ? distance(fix, s) : null
  const best = useRef(Infinity)
  const [away, setAway] = useState(false)
  useEffect(() => {
    if (!fix || meters === null || s.liftUrl) return
    best.current = Math.min(best.current, meters)
    setAway(meters > best.current + Math.max(100, fix.acc * 3))
  }, [fix, meters, s])
  const image = day.heroes.find((x) => x.startsWith(walk.id.split('-')[0]))
  const warning = meters !== null && away ? 'ระยะถึงจุดหมายเพิ่มขึ้น อาจเป็นทางอ้อม หยุดตรวจป้ายและแผนที่' : null
  return (
    <div className="mt-3 space-y-2 text-sm">
      <b>
        จุด {n}/{total} · {s.name}
      </b>
      <p>{s.note}</p>
      <details>
        <summary>ที่นี่มีอะไรให้สังเกต</summary>
        <p>{observe[walk.id]}</p>
        <p>{walk.story?.text}</p>
        {canSpeak() && (
          <button className="underline" onClick={() => speak(observe[walk.id])}>
            ฟังไกด์ท้องถิ่น
          </button>
        )}
      </details>
      {warning && (
        <p role="status" className="font-bold text-swiss">
          {warning}
        </p>
      )}
      {!s.liftUrl && meters !== null && (
        <p>
          {fmtDist(meters)} เส้นตรง · เดินประมาณ {walkMinutes(meters, settings.energy === 'relax')} นาที ไม่รวมทางชันและคิว
        </p>
      )}
      {image && (
        <details>
          <summary>ภาพบรรยากาศของพื้นที่</summary>
          <Photo name={image} className="mt-2 h-36 w-full rounded-xl" />
        </details>
      )}
      {s.lens && (
        <p>
          เลนส์ {s.lens} · {day.cameraTip}
        </p>
      )}
      <p>จุดพักในแผนวันนี้ · {day.mom.wait}</p>
      <div className="flex flex-wrap gap-3 underline">
        <Ext href={s.liftUrl ?? gWalk(s)}>{s.liftUrl ? 'ตรวจรอบกระเช้า' : 'นำทางจากตำแหน่งจริง'}</Ext>
        <Ext href={gSearch(s.lat + ',' + s.lng)}>ดูหมุดและภาพใน Maps</Ext>
        {canSpeak() && <button onClick={() => speak(s.name + '. ' + s.note)}>ฟังไกด์</button>}
      </div>
      <button
        className="btn btn-primary w-full"
        onClick={() => {
          stopSpeak()
          toggleStop(key)
        }}
      >
        ถึงแล้ว ไปจุดถัดไป
      </button>
      <Help target={walk.area + ' · ' + s.name} kind={s.liftUrl ? 'lift' : 'walk'} day={day} />
    </div>
  )
}
