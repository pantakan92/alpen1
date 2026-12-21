import type { Walk, Day } from '../data'
import { zEpoch } from './time'
import { walkPreviews } from './links'

export type Activity = [name:string, minutes:number, cost:string, how:string, url:string, location:string]
const jung = 'https://www.jungfrau.ch/en-gb/jungfrau-ski-region/slope-report/?resort=grindelwald_wengen'
const lift = 'https://schilthorn.ch/en/Infos/Timetable__and__Tariff'
const lake = 'https://www.oeschinensee.ch/en/reservation/'
const bridge = 'https://zermatt.swiss/en/p/viewpoint-kirchbruecke-bridge-01tVj000005Dpl7IAC'
export const activities:Record<string, Activity[]> = {
  gruyeres:[['Château de Gruyères',60,'ผู้ใหญ่ CHF 13','แสดงพาสและถามสิทธิ์ที่เคาน์เตอร์ก่อนจ่าย ตรวจเวลารับคนสุดท้าย','https://www.chateau-gruyeres.ch/en/information/','Château de Gruyères']],
  'bern-night':[['Zytglogge',15,'ชมภายนอกฟรี','ไม่ต้องจอง ถ้าจะเข้าชมหอนาฬิกาต้องเลือกทัวร์แยก ตรวจรอบก่อนเดินไป','https://bern.com/en/explore/guided-city-tours/tour-of-the-clock-tower','Zytglogge Bern']],
  'zermatt-transfer':[['รถไฟขึ้น Gornergrat',35,'ไปกลับฤดูหนาว CHF 102 · หากได้ส่วนลด 50% เหลือ CHF 51','เลือก Zermatt–Gornergrat ไปกลับ ระบุ Swiss Travel Pass ตรวจการแวะ Riffelberg ก่อนจ่าย','https://www.gornergrat.ch/en/pages/prices-gornergrat-bahn','Gornergrat Bahn Zermatt']],
  gornergrat:[['ZOOOM the Matterhorn',20,'รวมในตั๋วไปกลับ Zermatt–Gornergrat','เก็บตั๋วรถไฟไว้แสดงที่ทางเข้า ตรวจเวลาเปิดก่อนลงจากจุดชมวิว','https://www.gornergrat.ch/en/products/zooom-the-matterhorn','ZOOOM the Matterhorn Gornergrat']],
  riffelberg:[['ถ่ายรถไฟแดงจากสถานี',10,'ไม่มีงบเพิ่มเมื่อใช้ตั๋วที่แวะได้','ตรวจว่าขบวนกลับจอดที่นี่ ถ่ายจากพื้นที่ผู้โดยสารเท่านั้น','https://www.gornergrat.ch/en/','Riffelberg Bahnhof']],
  'zermatt-village-pm':[['Matterhorn Museum',60,'CHF 12 · Swiss Travel Pass เข้าฟรี','27 ธ.ค. เปิด 15:00–18:00 แสดงพาสที่ทางเข้า ใช้แทนช่วงขึ้น Riedweg หากเวลาไม่พอ','https://zermatt.swiss/en/p/product-01tVj000005DjZ9IAK','Matterhorn Museum Zermatlantis']],
  riedweg:[['ถ่าย Matterhorn จากสะพาน',15,'ฟรี','ไม่ต้องจอง ใช้เป็นมุมสำรองแทนการขึ้นเนิน',bridge,'Kirchbrücke Zermatt']],
  eguisheim:[['ชมบ้านไม้รอบเมืองเก่า',25,'เดินฟรี · ค่าแท็กซี่แยก','ไม่ต้องจองเดิน เลือกเส้นทางสั้นและยืนยันจุดรับกับคนขับก่อนแยกกัน','https://www.tourisme-eguisheim-rouffach.com/','Rue du Rempart Eguisheim']],
  colmar:[['Musée Unterlinden',75,'ตรวจราคา EUR ตามประเภทผู้เข้าชม','เลือก Billetterie หรือซื้อตั๋วที่เคาน์เตอร์ ตรวจรอบวันหยุด','https://www.musee-unterlinden.com/visites-et-activites/infos-2/informations-pratiques/','Musée Unterlinden Colmar']],
  kandersteg:[['เดินชมหมู่บ้าน',20,'เดินฟรี','ไม่ต้องจอง เช็กรอบกระเช้าก่อนแวะ',lake,'Dorfstrasse Kandersteg']],
  oeschinensee:[['กระเช้าไปกลับ',25,'งบเดิม CHF 16 หลังส่วนลด · เช็กราคาอีกครั้ง','เลือกวันและช่วงเวลาขึ้น ตรวจสิทธิ์พาสและการจองช่วงเวลาแยกจากตั๋ว เดินเฉพาะทางที่ประกาศเปิด',lake,'Gondelbahn Kandersteg Oeschinensee Talstation']],
  blausee:[['เดินรอบทะเลสาบ',45,'งบเดิม CHF 8 · ตรวจราคาวันหยุด','เลือกวันเข้าชม ตรวจรอบไฟและรถบัสกลับก่อนซื้อบัตร','https://www.blausee.ch/en/welcome/','Naturpark Blausee Eingang']],
  grindelwald:[['First Cliff Walk',120,'ตรวจค่ากระเช้าไปกลับเพิ่มเติม','เช็กสถานะเปิด เลือกตั๋ว Grindelwald–First แล้วตรวจเที่ยวลงสุดท้ายก่อนจ่าย','https://www.jungfrau.ch/en-gb/grindelwaldfirst/first-cliff-walk-by-tissot/','Firstbahn Grindelwald']],
  'kleine-scheidegg':[['ชมแนวเขาจากสถานี',15,'ไม่รวมค่ารถขึ้นเขา','ไม่ต้องจองชมวิว ตรวจเส้นทางฤดูหนาวและชานชาลาไป Wengen',jung,'Kleine Scheidegg Bahnhof']],
  wengen:[['เดินไปจุดชมวิวโบสถ์',20,'ฟรี','ไม่ต้องจอง ตรวจทางเปิดและเวลากลับสถานี',jung,'Reformierte Kirche Wengen']],
  interlaken:[['เดินเล่น Höhematte',20,'ฟรี','ไม่ต้องจอง ชมวิวจากทางสาธารณะรอบสนาม','https://www.interlaken.ch/en','Höhematte Interlaken']],
  lauterbrunnen:[['ชม Staubbach จากหมู่บ้าน',25,'ฟรี','ไม่ต้องจอง ชมจากถนนในหมู่บ้าน ตรวจทางปิดฤดูหนาว',jung,'Dorfstrasse Lauterbrunnen']],
  murren:[['เดินชมหมู่บ้าน Mürren',20,'ไม่รวมค่ารถขึ้นหมู่บ้าน','ไม่ต้องจอง ตรวจเวลาเดินต่อถึงสถานีรถราง',lift,'Mürren Allmendhubelbahn']],
  allmendhubel:[['รถราง Allmendhubel',30,'งบเดิม CHF 7 หลังส่วนลด · ยืนยันที่สถานี','เลือก Mürren–Allmendhubel ไปกลับ แสดงพาสก่อนจ่าย ตรวจรอบลงและวันซ่อมบำรุง',lift,'Mürren Allmendhubelbahn']],
  'luzern-nye':[['ถ่ายภาพสะพานไม้',15,'ฟรี','ไม่ต้องจอง ตรวจทางเดินและจุดนัดพบคืนปีใหม่','https://www.luzern.com/en/','Kapellbrücke Luzern']],
  rigi:[['รถไฟ Rigi Kulm',45,'รถไฟ Rigi Bahnen รวมใน Swiss Travel Pass','ตรวจเส้นทางในสิทธิ์พาสและรอบลงไปต่อรถสนามบิน เตรียมพาสให้ตรวจ','https://www.rigi.ch/en/inform/prices/discounts-for-individuals','Rigi Kulm Bahnhof']]
}

export function previews(w: Walk, points: {i:number;s:Walk['stops'][number]}[]) {
  if(w.id!=='oeschinensee') return walkPreviews(points.map(p=>p.s))
  return [[1,4],[5,6]].flatMap(([lo,hi])=>walkPreviews(points.filter(p=>p.i>=lo && p.i<=hi).map(p=>p.s)))
}
export function photoWindow(day:Day, now:number) {
  const set=zEpoch(day.date,day.sun.set)
  const minutes=Math.ceil((set-60*60000-now)/60000)
  return minutes>1440 ? 'เริ่มเผื่อแสงเย็น 1 ชม. ก่อนอาทิตย์ตก' : minutes>0 ? 'อีก '+minutes+' นาทีถึงช่วงแสงเย็นโดยประมาณ' : now<set ? 'เหลือประมาณ '+Math.ceil((set-now)/60000)+' นาทีถึงอาทิตย์ตก' : 'ผ่านช่วงแสงเย็นแล้ว'
}
export function spare(deadline:number, now:number, reserve:number) {
  return Math.max(0,Math.floor((deadline-now)/60000)-reserve)
}
export const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
