import type { PlanB } from './types'

export const PLAN_B: PlanB[] = [
  {
    id: 'B1',
    title: 'Thun + Spiez',
    when: 'ยอดเขาเมฆปิด แต่ในเมืองยังเดินได้',
    days: '29 · 30 · 31 ธ.ค.',
    bags: 'ไม่กระทบ (Thun/Spiez อยู่บนเส้นทางเดิม)',
    cost: 'รวมในพาส',
    impact: 'ข้ามวิวยอดเขาของวันนั้น ได้เมืองเก่าริมทะเลสาบและปราสาทแทน',
    steps: [
      ['09:00', 'Interlaken West → Thun (~30 นาที)'],
      ['09:30', 'เมืองเก่า Thun · Obere Hauptgasse ถนนสองชั้น'],
      ['10:30', 'Schloss Thun ปราสาทบนเนิน (รวมในพาส)'],
      ['12:00', 'กลางวันริมแม่น้ำ Aare'],
      ['13:30', 'Thun → Spiez เดินริมทะเลสาบ ดูปราสาท Spiez'],
      ['15:00', 'กลับเข้าแผนเดิม (รับกระเป๋า/ขึ้นรถตามวัน)'],
    ],
    links: [
      { label: 'Schloss Thun', q: 'Schloss Thun' },
      { label: 'Schloss Spiez', q: 'Schloss Spiez' },
    ],
    applies: [4, 5, 6],
  },
  {
    id: 'B2',
    title: 'Iseltwald + Brienz',
    when: 'รถไฟภูเขาปิด แต่ทะเลสาบยังดี',
    days: '30 · 31 ธ.ค.',
    bags: 'ไม่กระทบ',
    cost: 'บัส/เรือรวมในพาส · ท่าเรือ Iseltwald ~CHF 5',
    impact: 'ข้าม Kleine Scheidegg / Mürren ได้ทะเลสาบสีเขียวมรกตแทน',
    steps: [
      ['09:00', 'บัส 103 จาก Interlaken Ost → Iseltwald (~20 นาที)'],
      ['09:30', 'ท่าเรือ Iseltwald + คาบสมุทรเล็ก (ค่าเข้าท่า ~CHF 5)'],
      ['11:00', 'บัส/รถไฟ → Brienz'],
      ['11:30', 'Brienz หมู่บ้านแกะสลักไม้ · Brunngasse'],
      ['12:30', 'กลางวันริมทะเลสาบ'],
      ['14:30', 'กลับ Interlaken / เข้าแผนเดิม'],
    ],
    links: [
      { label: 'Iseltwald pier', q: 'Iseltwald Steg' },
      { label: 'Brienz Brunngasse', q: 'Brunngasse Brienz' },
    ],
    applies: [5, 6],
  },
  {
    id: 'B3',
    title: 'Bern ในร่ม',
    when: 'ฝนตกหนัก / พายุ',
    days: '26–29 ธ.ค.',
    bags: 'วันที่ 29: เก็บกระเป๋าที่ Bern แล้วไป Interlaken ตรง',
    cost: 'พิพิธภัณฑ์รวมในพาส',
    impact: 'วันที่ 29 จะข้าม Oeschinensee + Blausee',
    steps: [
      ['10:00', 'Bern Historical Museum + Einstein Museum (อาคารเดียวกัน)'],
      ['12:30', 'กลางวันใต้ซุ้มโค้งเมืองเก่า'],
      ['14:00', 'Zentrum Paul Klee (บัส 12)'],
      ['16:30', 'กลับเมือง · วันที่ 29 รับกระเป๋า → Interlaken'],
    ],
    links: [
      { label: 'Bernisches Historisches Museum', q: 'Bernisches Historisches Museum' },
      { label: 'Zentrum Paul Klee', q: 'Zentrum Paul Klee' },
    ],
    applies: [1, 2, 3, 4],
  },
  {
    id: 'B4',
    title: 'Blausee + Thun',
    when: 'กระเช้า Oeschinensee ปิด (ลมแรง)',
    days: '29 ธ.ค. เท่านั้น',
    bags: 'ฝากที่ Spiez ตามเดิม',
    cost: 'รวมในพาส + Blausee ~CHF 8',
    impact: 'ข้าม Oeschinensee ยังได้ Blausee ตอนไฟเปิด',
    steps: [
      ['08:34', 'ถึง Spiez ฝากกระเป๋า'],
      ['09:00', 'Spiez → Thun · เมืองเก่า + ปราสาท'],
      ['12:30', 'Thun → Frutigen'],
      ['14:15', 'บัส 230 → Blausee'],
      ['14:30', 'Blausee · สีน้ำตอนสว่าง'],
      ['16:00', 'Path of 1000 Lights'],
      ['18:08', 'บัส 230 กลับ → Spiez รับกระเป๋า → Interlaken'],
    ],
    links: [
      { label: 'Blausee', q: 'Blausee Naturpark' },
      { label: 'Schloss Thun', q: 'Schloss Thun' },
    ],
    applies: [4],
  },
  {
    id: 'B5',
    title: 'วันพักผ่อน',
    when: 'เหนื่อยสะสม / มีคนไม่สบาย',
    days: '30 · 31 ธ.ค.',
    bags: 'วันที่ 31 ไป Luzern เร็วขึ้น เช็กอิน 15:00',
    cost: 'รวมในพาส',
    impact: 'ข้ามภูเขาของวันนั้น ได้นอนพักและเดินเมืองช้า ๆ',
    steps: [
      ['30 ธ.ค.', 'Interlaken: Höhematte · Unterseen เมืองเก่า · คาเฟ่ · Magic Park'],
      ['30 ธ.ค.', 'หรือไป Grindelwald ไป-กลับ (36 นาทีต่อเที่ยว) นั่งคาเฟ่ดู Eiger'],
      ['31 ธ.ค.', 'Lauterbrunnen สั้น ๆ (น้ำตก Staubbach) แล้วไป Luzern ราวเที่ยง'],
      ['31 ธ.ค.', 'Luzern: Kapellbrücke · Löwendenkmal · เช็กอิน 15:00 งีบก่อนคืนปีใหม่'],
    ],
    links: [
      { label: 'Unterseen Altstadt', q: 'Unterseen Stadthausplatz' },
      { label: 'Löwendenkmal', q: 'Löwendenkmal Luzern' },
    ],
    applies: [5, 6],
  },
]

export const SWAPS: { title: string; text: string }[] = [
  { title: '27 ↔ 28 (Zermatt ↔ Colmar)', text: 'สลับได้เมื่อยืนยันเปลี่ยนตั๋ว TER และนัดแท็กซี่ใหม่ได้แล้วเท่านั้น' },
  { title: '29 · 30 · 31', text: 'สลับกันได้ แต่ยึดจุดรับ-ฝากกระเป๋า (Spiez 29 / Ost 31) ไว้เหมือนเดิม' },
  { title: '1 ม.ค. Rigi ↔ Luzern เมืองเก่า', text: 'ตัด Pilatus ออกแล้ว · ต้องถึงสนามบินก่อน 16:30' },
]

export const SKY_RULES: { sky: string; action: string; tone: 'go' | 'wait' | 'swap' }[] = [
  { sky: 'ยอดเขาฟ้าใสทั้งภาพ', action: 'ไปตามแผน', tone: 'go' },
  { sky: 'เมฆบางส่วน ยอดโผล่เป็นช่วง', action: 'ไปได้ ดูกล้องทุกชั่วโมง', tone: 'go' },
  { sky: 'หมู่บ้านมีหมอก แต่ยอดใส', action: 'ไป (ทะเลหมอก!)', tone: 'go' },
  { sky: 'ขาวทั้งภาพ แต่พยากรณ์ดีขึ้น', action: 'เที่ยวหมู่บ้านก่อน เช็กใหม่ 11:00', tone: 'wait' },
  { sky: 'ปิดทั้งวัน', action: 'สลับวัน หรือแผน B', tone: 'swap' },
  { sky: 'รถไฟ/กระเช้าหยุดวิ่ง', action: 'ใช้แผน B ของวันนั้น', tone: 'swap' },
]

export const WHAT_IF: { q: string; a: string; icon: string }[] = [
  { icon: 'train', q: 'ขึ้นรถไฟผิดขบวน', a: 'ลงสถานีถัดไป เปิดแอป SBB ค้นจากตำแหน่งปัจจุบัน พาสใช้ได้ทุกขบวนในสวิส (ยกเว้นรถภูเขาบางช่วงและฝรั่งเศส) ไม่ต้องตกใจ' },
  { icon: 'split', q: 'ขึ้นตู้ผิดส่วนที่ Zweilütschinen', a: 'ลงที่ Zweilütschinen หรือสถานีถัดไป แล้วนั่งกลับมาต่อตู้ที่ถูก รถวิ่งทุก 30 นาที' },
  { icon: 'locker', q: 'ตู้ล็อกเกอร์เต็ม', a: 'Bern: ถามโฮสต์ Kai · Spiez: ถือไปฝาก Happy Inn แล้วเลือกเที่ยวทะเลสาบเดียว · Ost: ฝาก Happy Inn แล้วกลับ West ก่อน 14:30 · Luzern: ฝากที่ ibis' },
  { icon: 'key', q: 'ตู้เปิดไม่ออก', a: 'เปิดรูปใบเสร็จ/รหัสที่ถ่ายไว้ แล้วไปเคาน์เตอร์ SBB (ป้าย Reisezentrum / Info)' },
  { icon: 'battery', q: 'มือถือแบตหมด', a: 'ใช้พาสกระดาษ + พาสปอร์ต · เก็บพาวเวอร์แบงก์ในเสื้อด้านใน (หนาวทำแบตลดไว) · แอปนี้ทำงานออฟไลน์' },
  { icon: 'wifi', q: 'ไม่มีอินเทอร์เน็ต', a: 'ใช้แผนที่ออฟไลน์ใน Google Maps · ดูจอในสถานี · สถานีใหญ่มี Wi-Fi ฟรี (SBB-FREE)' },
  { icon: 'food', q: 'ร้านอาหารเต็ม/ปิด', a: 'ร้านในสถานี Coop Pronto · Migrolino · avec เปิดทุกวันรวมวันหยุด' },
  { icon: 'users', q: 'พลัดหลงกัน', a: 'อยู่กับที่ ห้ามเดินหา · นัดหน้าเคาน์เตอร์ขายตั๋วของสถานีที่เพิ่งลง · ถ้าอยู่คนละขบวน ลงสถานีถัดไปแล้วรอที่เคาน์เตอร์' },
  { icon: 'bag', q: 'ลืมของบนรถไฟ', a: 'แจ้งเคาน์เตอร์ SBB หรือในแอป SBB (Lost property) โดยเร็ว บอกเวลา/ขบวน/ตู้' },
  { icon: 'pill', q: 'ไม่สบาย', a: 'ร้านขายยากากบาทสีเขียว Apotheke/Pharmacie · ฉุกเฉินโทร 144 (สวิส) / 15 (ฝรั่งเศส) · ปวดหัวบนยอดสูงให้ลงที่ต่ำทันที' },
]

export const MISSED: { day: number; dep: string; label: string; next: string }[] = [
  { day: 1, dep: '16:20', label: 'บัส 260 Gruyères', next: 'รอบถัดไปใน SBB หรือเดินลงสถานี ~15 นาที' },
  { day: 2, dep: '18:03', label: 'Zermatt → Visp', next: 'มีทุก 30 นาที · ถึง Bern ช้าลง 30–60 นาที' },
  { day: 3, dep: '19:23', label: 'TER Colmar → Basel', next: 'ถามเจ้าหน้าที่ SNCF ว่าตั๋วใช้รอบถัดไปได้ไหม · Basel → Bern ทุก 30 นาที' },
  { day: 4, dep: '18:08', label: 'บัส 230 Blausee', next: 'ชั่วโมงละเที่ยว ~19:08 แล้วรับกระเป๋าที่ Spiez' },
  { day: 4, dep: '19:06', label: 'Spiez → Interlaken West', next: '~19:35 · Happy Inn เช็กอินได้ถึง 23:00' },
  { day: 6, dep: '13:58', label: 'Mürren → Lauterbrunnen', next: '14:28 (ยังรับกระเป๋าทันก่อน 15:50)' },
  { day: 6, dep: '16:04', label: 'Ost → Luzern', next: '17:04 ถึง 18:55 · โทรแจ้งร้านอาหาร' },
  { day: 7, dep: '11:48', label: 'Rigi Kulm → Arth-Goldau', next: '12:48 ถึง 13:35 · ถึงสนามบินราว 16:10' },
]

/** reasons shown in the "แผนไม่เป็นไปตามคาด" sheet */
export const OFF_PLAN = [
  { id: 'sky', label: 'ฟ้าปิด / เมฆหนา', icon: 'cloud' },
  { id: 'missed', label: 'ตกรถ', icon: 'train' },
  { id: 'slow', label: 'ช้ากว่าแผน', icon: 'clock' },
  { id: 'cold', label: 'หนาวมาก', icon: 'snow' },
  { id: 'tired', label: 'เหนื่อย', icon: 'battery' },
  { id: 'closed', label: 'ทาง/กระเช้าปิด', icon: 'ban' },
  { id: 'rain', label: 'ฝน/หิมะหนัก', icon: 'rain' },
  { id: 'home', label: 'อยากกลับที่พักก่อน', icon: 'home' },
] as const

export type OffPlanId = (typeof OFF_PLAN)[number]['id']
