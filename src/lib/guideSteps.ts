import { walkById, type Day, type TripEvent } from '../data'
import { STATIONS } from '../data/places'
import { activities } from './field'

export const sources: Record<string, string> = {
  'Zürich Flughafen': 'https://www.sbb.ch/en/travel-information/stations/find-station/station.3016.zurich-airport.html',
  Bern: 'https://www.sbb.ch/en/travel-information/stations/find-station/bern-station.html',
  'Basel SBB': 'https://www.sbb.ch/en/travel-information/stations/find-station/basel-sbb-station.html',
  Spiez: 'https://www.sbb.ch/en/travel-information/stations/find-station/station.07483.html',
  'Interlaken Ost': 'https://www.sbb.ch/en/travel-information/stations/find-station/station.7492.7492.7492.html',
  Luzern:
    'https://www.sbb.ch/en/travel-information/stations/find-station/luzern-station/shops/shop-detail.html/geo-schliessfach-e714?lang=en',
  Visp: 'https://company.sbb.ch/content/dam/infrastruktur/trafimage/bahnhofplaene/plan-visp-a4.pdf#page=1',
  Zermatt: 'https://www.gornergrat.ch/en/stories/travelling-to-zermatt-gornergrat',
  Kandersteg: 'https://www.oeschinensee.ch/en/',
  'Kleine Scheidegg': 'https://www.jungfrau.ch/en-gb/arrival-at-station-car-parks/kleine-scheidegg-railway-station/',
  'Arth-Goldau': 'https://www.rigi.ch/en/inform/arrival/arrival-parking-goldau',
  VAT: 'https://www.flughafen-zuerich.ch/en/passengers/practical/services/services-for-travellers/value-added-tax',
  Colmar: 'https://www.ter.sncf.com/grand-est/se-deplacer/prochains-departs/colmar-87182014',
}
const stationByEvent: Record<string, string> = {
  'd1-arrive': 'Zürich Flughafen',
  'd1-bags': 'Bern',
  'd2-ticket': 'Zermatt',
  'd3-wait': 'Colmar',
  'd4-bags': 'Spiez',
  'd4-lift': 'Kandersteg',
  'd4-down': 'Kandersteg',
  'd4-lake': 'Kandersteg',
  'd6-checkout': 'Interlaken Ost',
  'd6-bags': 'Interlaken Ost',
  'd7-checkout': 'Luzern',
  'd7-airport': 'VAT',
}
export const stationKey = (ev: TripEvent) => stationByEvent[ev.id] || ev.from || ''
export const stationFor = (ev: TripEvent) => STATIONS.find((st) => st.name === stationKey(ev))
const tips: Record<string, string[]> = {
  'd1-arrive': [
    'ตาม Arrivals ผ่านจุดตรวจและดูหมายเลขสายพานจากเที่ยวบินของเรา',
    'นับกระเป๋าให้ครบ ผ่านศุลกากร แล้วตามป้าย Bahn / Train ไป Airport Centre',
    'เปิด SBB เลือก Zürich Flughafen → Bern ตรวจ Gleis ที่จอแล้วลงไปที่ชานชาลา',
  ],
  'd1-t2': [
    'ที่ Bulle ตรวจขบวนต่อไป Gruyères เมื่อถึงสถานีรถไฟให้หา Bus 260 ไป Gruyères, ville',
    'ดูชื่อป้ายบนรถก่อนลง จุดขึ้นกลับคือป้ายในหมู่บ้าน',
  ],
  'd2-t2': ['ลงที่ Visp แล้วดูจอขบวนไป Zermatt ตามเลขชานชาลาล่าสุด เดินทางลอดหากต้องข้ามฝั่ง'],
  'd2-ticket': [
    'ออกหน้าสถานีหลัก Zermatt แล้วมองข้ามลานไปยังป้าย Gornergrat Bahn',
    'เช็กกล้องและสถานะรถก่อนซื้อ แสดงพาส ขอ Zermatt–Gornergrat return และถามเรื่องลงแวะ Riffelberg',
    'เก็บตั๋วขากลับไว้จนออกจากสถานี ปฏิบัติตามป้ายเครื่องอ่านตั๋ว',
  ],
  'd2-t4': ['ตรวจว่ารอบลงจอด Riffelberg จริง ถ้าไม่จอดให้สอบถามเจ้าหน้าที่ก่อนขึ้น'],
  'd2-t6': ['ขึ้นที่สถานีหลัก Zermatt ลง Visp เพื่อเปลี่ยนขบวนไป Bern'],
  'd3-t1': ['ระหว่างทางเตรียม QR รถ TER และพาสปอร์ตแยกจากพาสสวิส'],
  'd3-t2': ['เมื่อถึง Basel SBB ดูเลขขบวน TER ที่จอ เทียบเวลาและรายการสถานีว่าจอด Colmar แล้วตามป้ายไปชานชาลาที่ระบุ'],
  'd3-wait': ['เปิดข้อความนัดรถ ตรวจทางออกและชื่อคนขับ รอกันที่จุดเดียวก่อนออกจากสถานี'],
  'd3-t3': ['เปิดตั๋ว TER ขากลับที่ Colmar ลง Basel SBB แล้วเปลี่ยนไปใช้พาสสำหรับช่วงกลับ Bern'],
  'd4-t1': ['ลง Spiez พร้อมกระเป๋าทุกใบ หาป้าย Schliessfächer ก่อนตามหาขบวนต่อ'],
  'd4-lift': [
    'ซื้อตั๋วกระเช้าไปกลับและตรวจช่วงเวลาขึ้น เก็บตั๋วไว้ใช้ขาลง',
    'ขึ้นกระเช้าถึงสถานีบน ตรวจป้ายทาง C กับเจ้าหน้าที่ ถ้าปิดให้งดเดินไปทะเลสาบ',
    'นัดจุดรอในอาคารและเวลานัดกลับก่อนแยกเดิน',
  ],
  'd4-lake': ['ชมจากฝั่งตามป้ายเปิดจริง งดลงบนน้ำแข็ง', 'ตรวจเวลาเดินกลับขึ้นเนินและรอบลงก่อนแวะพัก'],
  'd4-down': ['เดินกลับสถานีบนตามทางที่เปิด เผื่อทางขึ้นและคิว', 'ใช้ตั๋วขาลงที่สถานีบน ลงกระเช้าแล้วเดินกลับ Kandersteg Bahnhof ไปป้ายบัส'],
  'd4-bus2': ['จาก Blausee ให้เช็กป้ายทิศ Frutigen แล้วต่อรถไฟที่ Frutigen กลับ Spiez เพื่อรับกระเป๋า'],
  'd5-out': ['ตรวจชื่อสถานีบนแผนที่ ต้องไป Interlaken Ost', 'หากเริ่มที่ West ให้ดูจอหารอบที่จอด Ost แล้วลงที่ Ost'],
  'd5-t1': ['ดูป้ายข้างตู้โดยสารให้เขียนว่า Grindelwald ก่อนขึ้น อย่าดูเฉพาะป้ายชานชาลา'],
  'd5-t3': ['ตรวจขบวนฝั่ง Wengen / Lauterbrunnen แล้วลง Wengen ก่อนถึงปลายสาย'],
  'd5-t4': ['ขึ้นรถลง Lauterbrunnen จากนั้นดูจอหาขบวน Interlaken Ost แล้วตรวจป้ายบนตู้'],
  'd6-t1': ['เช็กป้ายบนตู้โดยสารว่าไป Lauterbrunnen ก่อนนั่ง'],
  'd6-blm': ['ตามป้าย Grütschalp ขึ้นกระเช้าแล้วเดินต่อเข้ารถไฟไป Mürren BLM'],
  'd6-allmendhubel': [
    'เริ่มที่ Allmendhubelbahn ใน Mürren ซื้อตั๋วไปกลับ ตรวจเที่ยวลง',
    'จากสถานีบนเดินเฉพาะทางเปิด กลับมาขึ้นรถรางลงสถานีเดิมแล้วเดินกลับ BLM',
  ],
  'd6-t2': ['จาก Mürren BLM นั่งรถไฟไป Grütschalp ต่อกระเช้าลง Lauterbrunnen แล้วต่อรถไฟไป Interlaken Ost'],
  'd6-bags': ['ใช้รูปเลขตู้หาจุดฝากใน Interlaken Ost นำหลักฐานเปิดตู้ให้ตรงช่อง', 'นับกระเป๋าให้ครบก่อนเดินไปดูจอรถไป Luzern'],
  'd7-t1': ['ลง Arth-Goldau แล้วตามป้าย Rigi Bahnen อย่าเพิ่งออกไปไกลจากสถานี'],
  'd7-t2': ['ผ่านลานหน้าสถานีไปทางเข้า Hochperron ที่ปลายชานชาลา 5 ดูป้ายปลายทาง Rigi Kulm'],
  'd7-t3': ['อ่านป้าย Arth-Goldau ก่อนขึ้น อย่าใช้สีรถอย่างเดียว หากเขียน Vitznau ให้ถามเจ้าหน้าที่'],
  'd7-t4': ['ที่ Luzern กลับไปยังตู้ตามรูป ใช้หลักฐานเปิดตู้ ตรวจทุกใบก่อนออก'],
  'd7-t5': ['ค้น Zürich Flughafen และดูว่าต้องเปลี่ยนที่ Zürich HB หรือไม่', 'ก่อนลงดูป้าย Flughafen และตรวจว่ามีสัมภาระครบ'],
  'd7-flight': ['เช็กประตูและเวลาขึ้นเครื่องจากจอเทียบกับ boarding pass', 'เมื่อถึง Muscat เปิดบัตรขาต่อไป ตรวจวัน เวลา และประตูอีกครั้ง'],
}

export function guideSteps(ev: TripEvent, day: Day, aboard = false) {
  const walk = ev.walkId ? walkById(ev.walkId)?.walk : undefined
  const steps: string[] = []
  if (ev.depart && ev.kind !== 'taxi' && !aboard) {
    steps.push('เริ่มที่ ' + (ev.from || ev.title) + ' · ดูเวลาและปลายทางบนจอจริง เทียบกับตั๋วหรือแอปผู้ให้บริการ')
    if (ev.kind === 'train') steps.push('ดู Gleis / Voie (ชานชาลา) ตรวจชั้นโดยสารตามตั๋ว และดูว่าขบวนแรกจอดที่สถานีลงหรือจุดเปลี่ยนรถ')
  }
  if (ev.kind === 'bags' && ev.id !== 'd6-bags')
    steps.push(
      'มองหาป้าย Lockers / Schliessfächer เลือกตู้ที่ใส่ของได้ครบและตรวจราคา',
      'ทำตามจอจนล็อกแล้ว ลองดึงประตู เก็บใบเปิดตู้และถ่ายรูปเลขตู้พร้อมโซน',
    )
  if (!aboard && ev.kind === 'taxi') steps.push('ยืนยันชื่อคนขับ ทะเบียน จุดส่ง และราคาทั้งคันกับที่จองก่อนขึ้น')
  if (ev.kind === 'meet') steps.push('ไปที่ ' + ev.title + ' แล้วนับคนและสัมภาระก่อนเคลื่อนต่อ')
  if (ev.kind === 'stay') steps.push('ตรวจชื่อที่พักและทางเข้าจากการจอง ตรวจของก่อนแยกเข้าห้อง')
  const specific = tips[ev.id]
  if (aboard && ev.depart) {
    steps.push(ev.kind === 'taxi' ? 'ยืนยันจุดลงและนัดเวลารับกับคนขับ' : 'ดูจอในรถและเทียบสถานีที่จะลงหรือเปลี่ยนรถกับแผน', ev.detail)
    if (['d1-t2', 'd2-t6', 'd3-t3', 'd4-bus2', 'd5-t4', 'd6-blm', 'd6-t2', 'd7-t5'].includes(ev.id))
      steps.push(...(specific ?? []))
  } else if (specific) steps.push(...specific)
  else if (ev.steps?.length) steps.push(...ev.steps)
  else steps.push(ev.detail)
  if (!aboard && specific && ['d1-t2', 'd3-t2', 'd6-blm'].includes(ev.id)) steps.push(...(ev.steps ?? []))
  if (walk && !ev.depart && !specific) {
    steps.push('เริ่มที่ ' + walk.stops[0].name + ' · ' + walk.stops[0].note)
    steps.push('เปิดทัวร์เดินด้านล่าง กดถึงแล้วเมื่อถึงแต่ละจุด ถ้าเวลาไม่พอให้ข้ามจุดเสริม')
  }
  if (ev.depart) steps.push('ก่อนถึง ' + (ev.to || 'จุดส่ง') + ' ตรวจป้ายหรือถามเจ้าหน้าที่ เตรียมของให้ครบ แล้วดูช่วงถัดไปใน Today')
  else if (ev.kind === 'stay') steps.push(...day.nightBefore)
  else if (ev.kind !== 'deadline' && ev.kind !== 'flight')
    steps.push('เช็กเวลานัดและทางไปจุดถัดไปก่อนออก · ' + (ev.leaveBy ? 'ออกภายใน ' + ev.leaveBy : 'ดูเวลาปัจจุบันใน Today'))
  return [...new Set(steps.filter(Boolean))]
}

export const questions = ['ทำขั้นไหนต่อ', 'ทางออกและป้าย', 'ตั๋วกับวิธีจอง', 'มีเวลาถ่ายรูปไหม', 'ถ้าอยู่ต่อ 30 นาที', 'จุดพักสำหรับคุณแม่']
export function localGuide(q: string, day: Day, ev: TripEvent, steps: string[], remaining: number) {
  const w = ev.walkId ? walkById(ev.walkId)?.walk : undefined
  const st = stationFor(ev)
  const a = w && activities[w.id]?.[0]
  switch (q) {
    case questions[0]:
      return ev.title + ' · ' + (steps[0] || 'ทำครบแล้ว ตรวจรายการถัดไปใน Today')
    case questions[1]:
      return st
        ? [st.name, st.signs.join(' / '), ...st.steps, st.note].join('\n')
        : w
          ? w.stops.map((p) => p.name).join(' → ')
          : ev.detail
    case questions[2]:
      return a
        ? [a[0], a[2], a[3], a[4]].join('\n')
        : day.budget.items.map((b) => b.label + ' · งบ ' + b.amount).join('\n') + '\nตรวจราคาและพาสที่เคาน์เตอร์ก่อนจ่าย'
    case questions[3]:
      return (
        'เวลาตามแผนที่เหลือ ' +
        remaining +
        ' นาที รวมเวลาเดินกลับ · ' +
        (w?.stops
          .filter((p) => p.lens)
          .map((p) => p.name + ' ' + p.lens)
          .join(' · ') || day.cameraTip)
      )
    case questions[4]:
      return (
        (remaining <= 30
          ? 'จะถึงหรือเกินกำหนด ' + (30 - remaining) + ' นาที ให้ตัดจุดเสริม'
          : 'จะเหลือ ' + (remaining - 30) + ' นาทีสำหรับเดินกลับและเผื่อคิว') + ' · ประเมินจากแผน ตรวจรอบจริงก่อนตัดสินใจ'
      )
    case questions[5]:
      return [day.mom.warm, day.mom.wait, day.mom.toilets, day.ifBroken.tired].join('\n')
  }
}

export function pocketPhrase(kind: string, target: string): [string, string, string] {
  if (kind === 'bags')
    return ['Where are the luggage lockers?', 'Wo sind die Schliessfächer?', 'Où sont les consignes à bagages ?']
  if (kind === 'train' || kind === 'bus')
    return [
      `Which service should I take to ${target}?`,
      `Wie komme ich nach ${target}?`,
      `Quelle correspondance pour ${target} ?`,
    ]
  if (kind === 'lift')
    return [
      'Is the lift running? Where can I buy a return ticket?',
      'Fährt die Bahn? Wo kaufe ich ein Retourbillett?',
      'Est-ce ouvert ? Où acheter un aller-retour ?',
    ]
  if (kind === 'food')
    return ['May I see the menu in English?', 'Haben Sie eine englische Speisekarte?', 'Avez-vous un menu en anglais ?']
  return [`Could you show me the way to ${target}?`, `Wo ist ${target}?`, `Où se trouve ${target} ?`]
}
export const stepKey = (e: TripEvent & { s: number }, aboard: boolean) =>
  'guide2:' + e.id + ':' + e.s + ':' + (aboard ? 'ride' : 'start') + ':'

export const observe: Record<string, string> = {
  gruyeres: 'มองย้อนตามแนวถนนจากหน้าปราสาท ลองหาจุดที่แนวหลังคาเปิดให้เห็นภูเขา',
  'bern-night': 'ลองเดินใต้ซุ้มโค้งแล้วสังเกตว่าร้านค้าและทางเดินเชื่อมต่อกันอย่างไร',
  'zermatt-transfer': 'แยกสองสถานีจากชื่อบนอาคาร ป้าย Gornergrat Bahn คือฝั่งขึ้นเขา ถ่ายรูปฝั่งที่ต้องกลับไว้',
  gornergrat: 'ลองเทียบทรงพีระมิดของ Matterhorn กับแนวยอดเขารอบด้านโดยใช้ป้ายพาโนรามาบนจุดชมวิว',
  riffelberg: 'รอให้รถไฟแดงอยู่บนฉากหลังหิมะ ถ่ายจากจุดรอผู้โดยสารโดยไม่ข้ามแนวกั้น',
  'zermatt-village-pm': 'ที่ Hinterdorf ลองหาแผ่นหินกลมคั่นระหว่างเสากับยุ้งไม้ ถ่ายจากทางสาธารณะ',
  riedweg: 'มองแนวหลังคาไล่ระดับจากล่างขึ้นบน แล้วลองถ่ายมุมเดิมเมื่อไฟหมู่บ้านเริ่มเปิด',
  eguisheim: 'สังเกตถนนที่โค้งตามแนวเมืองเก่า ใช้ชื่อถนนช่วยจำทางกลับจุดขึ้นรถ',
  colmar: 'เทียบหน้าบ้านฝั่งถนนกับฝั่งคลอง สังเกตโครงไม้และเงาสีบนผิวน้ำ',
  kandersteg: 'หากเห็นกระเช้าเหนือหมู่บ้าน ลองมองตามสายเคเบิลขึ้นไปจนถึงแนวป่า',
  oeschinensee: 'จากพื้นที่เปิดริมฝั่ง สังเกตเงาแนวผาบนหิมะและความต่างของแสงระหว่างสองฝั่ง',
  blausee: 'ลองมองจากสองมุมข้างน้ำเพื่อแยกเงาสะท้อนต้นไม้กับสีของน้ำ',
  grindelwald: 'มองผ่านช่องระหว่างอาคารไปทางภูเขา ใช้หลังคาบ้านเป็นตัวเทียบขนาดของหน้าผา',
  'kleine-scheidegg': 'มองป้ายทิศทางรถไฟทั้งสองด้าน แล้วเทียบทางลงฝั่ง Wengen กับฝั่ง Grindelwald',
  wengen: 'ลองมองลงไปในหุบเขาจากจุดชมวิวใกล้โบสถ์ เทียบตำแหน่งกับเส้นทางรถไฟขาลง',
  interlaken: 'ลองใช้ลานกว้าง Höhematte เป็นฉากหน้าให้แนวยอดเขาแทนการซูมจนเต็มภาพ',
  lauterbrunnen: 'สังเกตพื้นหุบเขาที่กว้างและกำแพงผาสองด้าน ลองเทียบขนาดกับยอดโบสถ์',
  murren: 'มองแนวหมู่บ้านที่เกาะไหล่เขาเทียบกับแนวผาฝั่งตรงข้ามจากทางเดินหลัก',
  allmendhubel: 'ใช้ป้ายบอกยอดเขาเทียบกับเส้นขอบฟ้า หากมองไม่เห็นให้เก็บภาพแนวรถรางแทน',
  'luzern-nye': 'บนสะพานไม้ลองเงยดูภาพใต้หลังคา แล้วมองกลับจากริมแม่น้ำเพื่อเห็นแนวสะพานทั้งเส้น',
  rigi: 'หากฟ้าเปิด ลองหาทะเลสาบจากหลายด้านของจุดชมวิว เทียบกับแผนผังบนยอด',
}
