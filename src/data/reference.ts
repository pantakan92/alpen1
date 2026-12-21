export const RATES = { thbPerChf: 39.5, thbPerEur: 36.7, chfPerEur: 0.93 }

export const EMERGENCY = [
  { n: '112', label: 'ฉุกเฉินทั่วไป', where: 'สวิส + ฝรั่งเศส', main: true },
  { n: '144', label: 'รถพยาบาล', where: 'สวิส' },
  { n: '117', label: 'ตำรวจ', where: 'สวิส' },
  { n: '118', label: 'ดับเพลิง', where: 'สวิส' },
  { n: '1414', label: 'Rega กู้ภัยบนเขา', where: 'สวิส' },
  { n: '15', label: 'รถพยาบาล', where: 'ฝรั่งเศส' },
]

export const EMBASSIES = [
  { name: 'สถานเอกอัครราชทูตไทย กรุงเบิร์น', address: 'Kirchstrasse 56, 3097 Liebefeld (Bern)', phone: '+41319703030', display: '+41 31 970 30 30' },
  { name: 'สถานเอกอัครราชทูตไทย กรุงปารีส', address: '8 Rue Greuze, 75116 Paris', phone: '+33156265050', display: '+33 1 56 26 50 50' },
]

export const MEDICAL_PHRASES = [
  { lang: 'DE', text: 'Ich spreche kein Deutsch. Bitte rufen Sie 144.' },
  { lang: 'FR', text: "Je ne parle pas français. Appelez le 15, s'il vous plaît." },
  { lang: 'EN', text: "I don't speak German. Please call an ambulance (144)." },
]

export const FAMILY_CARD = {
  steps: ['อยู่ตรงนั้น ไม่ต้องเดินหา', 'ไปหน้าช่องขายตั๋วของสถานี', 'ยื่นการ์ดนี้ให้เจ้าหน้าที่', 'ห้ามขึ้นรถคนเดียว', 'โทรหาลูก'],
  en: "Hello, I am lost. I don't speak English or German. Please help me call my son.",
  de: 'Bitte helfen Sie mir, meinen Sohn anzurufen.',
  fr: "Aidez-moi à appeler mon fils, s'il vous plaît.",
}

export const PASS = {
  name: 'Swiss Travel Pass · 8 วัน · ชั้น 2',
  valid: '26 ธ.ค. 2026 – 2 ม.ค. 2027',
  validFrom: '2026-12-26',
  validTo: '2027-01-02',
  bought: 'Klook · 2 ธ.ค.',
  note: 'ใส่ในแอป SBB ไม่ได้ · แสดง PDF หรือกระดาษ A4 พร้อมพาสปอร์ต · ไม่มีตั๋ว ปรับ ~CHF 90',
  free: [
    'รถไฟสายหลักทั้งหมด',
    'Visp – Zermatt',
    'Luzern – Interlaken Express',
    'Interlaken – Grindelwald / Lauterbrunnen',
    'Lauterbrunnen – Wengen',
    'Lauterbrunnen – Grütschalp – Mürren',
    'Rigi (Arth-Goldau – Rigi Kulm)',
    'บัส 230 (Kandersteg – Blausee – Frutigen)',
    'รถรางและบัสในเมือง',
    'พิพิธภัณฑ์ส่วนใหญ่',
  ],
  half: ['Gornergrat', 'กระเช้า Oeschinensee', 'Allmendhubel'],
  quarter: ['Grindelwald / Wengen ↔ Kleine Scheidegg'],
  none: ['TER Basel ↔ Colmar (ฝรั่งเศส)', 'แท็กซี่ Eguisheim', 'ค่าเข้า Blausee'],
}

export type DocStatus = 'done' | 'todo' | 'onsite' | 'check'
export const DOCUMENTS: { title: string; detail: string; status: DocStatus; ref?: string }[] = [
  { title: 'Swiss Travel Pass 8 วัน', detail: 'ซื้อแล้ว (Klook 2 ธ.ค.) · พิมพ์ A4 + PDF', status: 'done' },
  { title: 'ตั๋วเครื่องบินขาไป SQ', detail: 'SQ713 + SQ346 · 25 กก.', status: 'done', ref: 'EVZUA7' },
  { title: 'ตั๋วเครื่องบินขากลับ Oman Air', detail: 'WY154 + WY817 · online check-in 31 ธ.ค.', status: 'done', ref: 'NKVKUT' },
  { title: 'Airbnb Bern', detail: 'จ่ายครบแล้ว', status: 'done', ref: 'HMHTCZMYJS' },
  { title: 'Happy Inn Lodge', detail: 'จ่ายที่โรงแรม CHF 358 · ไม่รับ Amex', status: 'onsite', ref: '6931956471' },
  { title: 'ibis Luzern Kriens', detail: 'จ่ายที่โรงแรม CHF 172.90', status: 'onsite', ref: '5798360411' },
  { title: 'ตั๋ว TER Basel ↔ Colmar', detail: 'ซื้อในแอป SNCF Connect ทั้งไป-กลับ', status: 'todo' },
  { title: 'แท็กซี่ Colmar ↔ Eguisheim', detail: 'ไป 10:15 กลับ 13:00 ขอเบอร์คนขับ', status: 'todo' },
  { title: 'มื้อเย็นคืน 31 ธ.ค.', detail: 'Restaurant Des Alpes · ตรวจอีเมลยืนยัน', status: 'check' },
  { title: 'ประกันการเดินทาง', detail: 'ค่ารักษา ≥ EUR 30,000 + กิจกรรมบนหิมะ', status: 'done' },
]

export const COUNTDOWN: { date: string; title: string; detail: string }[] = [
  { date: '2026-12-20', title: 'ซื้อตั๋ว TER Basel ↔ Colmar', detail: 'แอป SNCF Connect ทั้งไปและกลับ เก็บ QR ออฟไลน์' },
  { date: '2026-12-20', title: 'นัดแท็กซี่ Colmar ↔ Eguisheim', detail: 'ไป 10:15 (หรือ 09:50) กลับ 13:00 ขอเบอร์คนขับ' },
  { date: '2026-12-21', title: 'ตรวจใบยืนยันมื้อเย็นคืน 31 ธ.ค.', detail: 'ร้านส่วนใหญ่ทำเซ็ตพิเศษและเต็มเร็ว' },
  { date: '2026-12-21', title: 'ทักโฮสต์ Kai เรื่องกระเป๋า', detail: 'วางกระเป๋าก่อน 16:00 วันที่ 26 ได้ไหม' },
  { date: '2026-12-22', title: 'แลกเงิน CHF + EUR', detail: 'CHF 150–200 + EUR 80–100 ต่อคน ที่เหลือจ่ายบัตร' },
  { date: '2026-12-22', title: 'ตรวจเวลา Blausee Path of 1000 Lights', detail: 'ประกาศ 25 ธ.ค.–3 ม.ค. 16:00–20:00' },
  { date: '2026-12-23', title: '(ถ้าอยาก) จองฟองดูว์ Iglu-Dorf Zermatt', detail: 'มื้อกลางวันวันที่ 27' },
  { date: '2026-12-24', title: 'ติดตั้ง eSIM + แอป + แผนที่ออฟไลน์', detail: 'SBB Mobile · SNCF Connect · MeteoSwiss · Google Maps · Rega' },
  { date: '2026-12-24', title: 'พิมพ์ Swiss Travel Pass ใส่ A4', detail: 'พาสใส่ในแอป SBB ไม่ได้' },
]

export const NIGHT_CHECK: Record<string, string[]> = {
  '2026-12-25': ['ดาวน์โหลดแผนที่ออฟไลน์ทุกเมือง', 'พิมพ์พาสใส่ A4 · เก็บ PDF ไว้ในเครื่อง', 'ติดตั้ง eSIM ที่ครอบคลุมสวิส', 'เสื้อกันหนาวไว้ในกระเป๋าถือ'],
  '2026-12-26': ['ดูพยากรณ์ Zermatt vs Colmar ตอน 18:00 แล้วตัดสินใจ', 'ถ้าสลับวัน ต้องยืนยันการเปลี่ยน TER + แท็กซี่ก่อน', 'ตั้งปลุก 05:30'],
  '2026-12-27': ['ยืนยันแท็กซี่ Eguisheim (ไป 10:15 กลับ 13:00)', 'เตรียมพาสปอร์ต + ยูโร', 'เปิด QR ตั๋ว TER ออฟไลน์'],
  '2026-12-28': ['แพ็กกระเป๋า (เช็กเอาต์ 29 ธ.ค. ก่อน 11:00)', 'เช็กทางเดินหิมะ Oeschinensee ที่เปิดจริง', 'เตรียมบัตร/เหรียญตู้ Spiez'],
  '2026-12-29': ['ตรวจเส้นทาง + พยากรณ์ Kleine Scheidegg', 'เลือกแผน 30 ธ.ค.: ภูเขา หรือ B2 / B5'],
  '2026-12-30': ['แพ็กกระเป๋า (ย้ายไป Luzern)', 'ยืนยันร้านอาหารคืนข้ามปี', 'ตัดสินใจฝากกระเป๋าที่ Ost หรือ Happy Inn'],
  '2026-12-31': ['เช็กอินออนไลน์ WY154', 'ชั่งกระเป๋า 20 กก./คน · ถือขึ้น 7 กก.', 'แยกของ VAT refund + เอกสารไว้ด้านบน'],
}

export const PRICES: [string, string][] = [
  ['น้ำแร่ 1.5 ลิตร (ซูเปอร์)', 'CHF 0.6–1.2'],
  ['แซนด์วิช/สลัดพร้อมกิน', 'CHF 4–8'],
  ['มื้อตักเองที่ Coop/Migros', 'CHF 12–20'],
  ['ไส้กรอกจากแผง', 'CHF 7–10'],
  ['มื้อในร้านอาหาร', 'CHF 25–45'],
  ['ฟองดูว์ชีส', 'CHF 25–35 /คน'],
  ['ไวน์ร้อน', 'CHF 5–8 · EUR 4–5'],
  ['ล็อกเกอร์ในสถานี', 'CHF 6–12 /วัน'],
  ['ห้องน้ำในสถานีเมือง', '~CHF 2'],
]

export const MONEY_TIPS = [
  'บัตรแตะจ่ายใช้ได้เกือบทุกที่ รวมตู้ตั๋วและห้องน้ำ',
  'เครื่องรูดถามสกุลเงิน → เลือก CHF / EUR เสมอ อย่าเลือกบาท',
  'พกเงินสด CHF 50–100 และ EUR 50–80 ต่อคน สำหรับตลาดคริสต์มาสและร้านเล็ก',
  'ร้านสวิสบางแห่งรับยูโร แต่ทอนเป็นฟรังก์เรตแย่',
  'ไม่ต้องให้ทิป ถ้าประทับใจปัดเศษขึ้น 5–10%',
  'Tax free: ร้านเดียวขั้นต่ำ CHF 300 ขอเอกสารพร้อมพาสปอร์ต สแกนที่สนามบินก่อนเช็กอิน',
]

export const FOOD: { name: string; where: string; text: string; price: string }[] = [
  { name: 'ฟองดูว์ชีส', where: 'Gruyères', text: 'ชีสละลายกับไวน์ จิ้มขนมปัง สั่งขั้นต่ำ 2 คน', price: 'CHF 25–35/คน' },
  { name: 'ราเคล็ตต์', where: 'Zermatt · Valais', text: 'ชีสย่างขูดราดมันฝรั่งต้ม กับแตงกวาดองและหอมเล็ก', price: 'CHF 18–30' },
  { name: 'Rösti', where: 'Bern', text: 'มันฝรั่งขูดทอดกรอบเป็นแผ่น โปะไข่ดาว ชีส หรือเบคอน', price: 'CHF 18–28' },
  { name: 'Älplermagronen', where: 'ภูเขาทุกที่', text: 'มักกะโรนีอบมันฝรั่ง ชีส หอมเจียว กินกับซอสแอปเปิล', price: 'CHF 20–26' },
  { name: 'Walliserteller', where: 'Zermatt', text: 'จานเนื้อแห้ง ชีส ขนมปังไรย์ของแคว้น Valais', price: 'CHF 25–35' },
  { name: 'เมอแรงก์ + double crème', where: 'Gruyères', text: 'ของหวานประจำ Gruyères ครีมข้นมาก แบ่งกันกิน', price: 'CHF 8–12' },
  { name: 'Tarte flambée', where: 'Colmar', text: 'แป้งบางกรอบหน้าครีม หอม เบคอน', price: 'EUR 11–15' },
  { name: 'Choucroute', where: 'Colmar', text: 'กะหล่ำดองกับไส้กรอกและหมู', price: 'EUR 20–26' },
  { name: 'Kougelhopf · Bredele', where: 'Eguisheim · Colmar', text: 'ขนมปังหวานทรงมงกุฎ และคุกกี้คริสต์มาสของ Alsace', price: 'EUR 3–8' },
  { name: 'ไวน์ร้อน (vin chaud)', where: 'ตลาดคริสต์มาส', text: 'ไวน์อุ่นเครื่องเทศ บางร้านเก็บมัดจำแก้ว', price: 'CHF 5–8 · EUR 4–5' },
]

export const SUPERMARKETS: { name: string; text: string }[] = [
  { name: 'Migros', text: 'ราคากลาง คุณภาพดี ไม่ขายแอลกอฮอล์ · แบรนด์ถูก M-Budget' },
  { name: 'Coop', text: 'สาขาเยอะที่สุด ขายเบียร์/ไวน์ · แบรนด์ถูก Prix Garantie · Coop Restaurant ตักเอง' },
  { name: 'Denner', text: 'ถูกกว่า Coop/Migros ราว 10–20%' },
  { name: 'Coop Pronto · Migrolino · avec', text: 'ในสถานี เปิดเช้าถึงดึก รวมวันหยุด แพงกว่า 10–20%' },
]

export const SOUVENIRS: [string, string][] = [
  ['ชีส Le Gruyère AOP 200 ก.', 'CHF 5–8'],
  ['ช็อกโกแลต Cailler/Frey 100 ก.', 'CHF 2–3'],
  ['ขนม Kägi fret', 'CHF 3–4'],
  ['Rivella', 'CHF 1.5–2.5'],
  ['มันฝรั่ง Zweifel ปาปริก้า', 'CHF 3–4'],
  ['Ovomaltine Crunchy Cream', 'CHF 5–6'],
  ['ลูกอม Ricola', 'CHF 2–3'],
  ['Basler Läckerli', 'CHF 5–8'],
]

export const HOLIDAYS: { date: string; label: string; text: string; warn?: boolean }[] = [
  { date: '26', label: 'ส. · วันหยุด', text: 'Stephanstag ร้านในเมืองส่วนใหญ่ปิด ร้านในสถานีและสนามบินเปิด', warn: true },
  { date: '27', label: 'อา. · วันอาทิตย์', text: 'ร้านปิด ยกเว้นสถานีและเมืองท่องเที่ยว (Zermatt เปิด)' },
  { date: '28', label: 'จ. · วันปกติ', text: 'Colmar ร้านเปิด ตลาดคริสต์มาสถึง 29 ธ.ค.' },
  { date: '29', label: 'อ. · วันปกติ', text: 'ร้านเปิดราว 08:00–18:30' },
  { date: '30', label: 'พ. · วันปกติ', text: 'ร้านเปิดราว 08:00–18:30' },
  { date: '31', label: 'พฤ. · ส่งท้ายปี', text: 'ร้านปิดเร็ว ~16:00–17:00 ร้านอาหารต้องจอง', warn: true },
  { date: '1', label: 'ศ. · ปีใหม่', text: 'เกือบทุกร้านปิด ใช้ร้านในสถานี Luzern / สนามบิน', warn: true },
]

export const PHRASES: { th: string; de: string; deSay: string; fr: string; frSay: string }[] = [
  { th: 'สวัสดี', de: 'Grüezi', deSay: 'กรึ-เอ็ต-ซี', fr: 'Bonjour', frSay: 'บง-ชูร์' },
  { th: 'ขอบคุณ', de: 'Merci / Danke', deSay: 'แมร์-ซี / ดัง-เคอะ', fr: 'Merci', frSay: 'แมร์-ซี' },
  { th: 'ขอโทษ · ขอทางหน่อย', de: 'Entschuldigung', deSay: 'เอนท์-ชุล-ดิ-กุง', fr: 'Pardon', frSay: 'ปาร์-ดง' },
  { th: 'ขอบิลด้วย', de: 'Zahlen, bitte', deSay: 'ซา-เลิน บิท-เทอะ', fr: "L'addition, s'il vous plaît", frSay: 'ลา-ดิ-ซียง ซิล-วู-เปล' },
  { th: 'ขอน้ำเปล่า (น้ำก๊อก)', de: 'Leitungswasser, bitte', deSay: 'ไล-ทุงส์-วาส-เซอร์ บิท-เทอะ', fr: "Une carafe d'eau", frSay: 'อูน กา-ราฟ โด' },
  { th: 'ห้องน้ำอยู่ไหน', de: 'Wo ist die Toilette?', deSay: 'โว อิสท์ ดี ทัว-เลท-เทอะ', fr: 'Où sont les toilettes ?', frSay: 'อู ซง เล ทัว-เลต' },
  { th: 'ชานชาลาไปเมือง …', de: 'Welches Gleis nach …?', deSay: 'เวล-เชส ไกลส์ นาค', fr: 'Quel quai pour … ?', frSay: 'แกล เก ปูร์' },
  { th: 'สวัสดีปีใหม่', de: 'Es guets Neus!', deSay: 'เอส กุ๊ตส์ นอยส์', fr: 'Bonne année !', frSay: 'บอน อา-เน' },
  { th: 'ช่วยด้วย', de: 'Hilfe!', deSay: 'ฮิล-เฟอะ', fr: 'Au secours !', frSay: 'โอ ซือ-กูร์' },
]

export const SIGNS: { de: string; fr: string; th: string; alert?: boolean }[] = [
  { de: 'Ausgang', fr: 'Sortie', th: 'ทางออก' },
  { de: 'Eingang', fr: 'Entrée', th: 'ทางเข้า' },
  { de: 'Gleis', fr: 'Voie', th: 'ชานชาลา' },
  { de: 'Abfahrt', fr: 'Départ', th: 'ขาออก' },
  { de: 'Ankunft', fr: 'Arrivée', th: 'ขาเข้า' },
  { de: 'Verspätung', fr: 'Retard', th: 'ล่าช้า', alert: true },
  { de: 'Zug fällt aus', fr: 'Supprimé', th: 'รถไฟยกเลิก', alert: true },
  { de: 'Ersatzbus', fr: 'Bus de remplacement', th: 'รถบัสทดแทน', alert: true },
  { de: 'Schliessfächer', fr: 'Consigne', th: 'ตู้ฝากของ' },
  { de: 'Talstation', fr: 'Station inférieure', th: 'สถานีกระเช้าล่าง' },
  { de: 'Bergstation', fr: 'Station supérieure', th: 'สถานีบนเขา' },
  { de: 'Geschlossen', fr: 'Fermé', th: 'ปิด', alert: true },
  { de: 'Geöffnet', fr: 'Ouvert', th: 'เปิด' },
  { de: 'Winterwanderweg', fr: "Chemin d'hiver", th: 'ทางเดินหน้าหนาว (ป้ายชมพู)' },
  { de: 'Ruhezone', fr: 'Zone silence', th: 'ตู้เงียบ' },
  { de: 'Umsteigen', fr: 'Correspondance', th: 'เปลี่ยนรถ' },
  { de: 'Sektor', fr: 'Secteur', th: 'โซนชานชาลา (ตู้จอดตรงไหน)' },
  { de: 'WC / Toilette', fr: 'Toilettes', th: 'ห้องน้ำ' },
  { de: 'Gesperrt', fr: 'Interdit', th: 'ห้ามผ่าน / ปิดทาง', alert: true },
  { de: 'Lawinengefahr', fr: "Danger d'avalanche", th: 'อันตรายหิมะถล่ม', alert: true },
]

export const ALT_TEMPS: [string, number, number, number][] = [
  ['Gornergrat', 3089, -14, -8],
  ['Kleine Scheidegg', 2061, -10, -4],
  ['Rigi Kulm', 1797, -6, -2],
  ['Mürren', 1638, -6, -1],
  ['Zermatt', 1608, -9, 0],
  ['Oeschinensee', 1578, -8, -2],
  ['Gruyères', 830, -4, 2],
  ['Interlaken', 568, -4, 2],
  ['Bern', 540, -3, 3],
  ['Luzern', 436, -1, 4],
  ['Colmar', 194, 0, 5],
]

export const LAYERS = [
  { n: '1', title: 'ชั้นใน: ระบายเหงื่อ', text: 'ฮีทเทค / เมอริโน ไม่ใช่ผ้าฝ้าย (ฝ้ายเปียกแล้วหนาว)' },
  { n: '2', title: 'ชั้นกลาง: เก็บความอุ่น', text: 'ฟลีซ ไหมพรม หรือดาวน์บาง ๆ' },
  { n: '3', title: 'ชั้นนอก: กันลม กันน้ำ', text: 'แจ็กเก็ตถอดง่าย เพราะในรถไฟและร้านอุ่นมาก' },
  { n: '+', title: 'หัว มือ เท้า', text: 'หมวกคลุมหู ถุงมือแตะจอได้ ผ้าพันคอ ถุงเท้าหนา 2–3 คู่' },
  { n: '+', title: 'รองเท้า + แผ่นกันลื่น', text: 'พื้นยางดอกลึก กันน้ำ · แผ่นกันลื่น (Grödel) ร้านกีฬา ~CHF 25–40' },
]

export const PACKING: { group: string; items: string[] }[] = [
  { group: 'เอกสาร', items: ['พาสปอร์ต + วีซ่าเชงเก้น', 'ประกันการเดินทาง', 'Swiss Travel Pass (พิมพ์ + PDF)', 'ตั๋ว TER Basel–Colmar', 'ใบยืนยันมื้อคืน 31 ธ.ค.', 'การ์ดฉุกเฉินทุกคน'] },
  { group: 'เงิน + ไฟฟ้า', items: ['CHF และ EUR เล็กน้อย', 'บัตรเครดิต 2 ใบ', 'ซิม/eSIM ที่ครอบคลุมสวิส', 'ปลั๊กแปลง Type J (หรือหัวกลม Type C)', 'พาวเวอร์แบงก์'] },
  { group: 'เสื้อผ้า', items: ['ชั้นใน ฮีทเทค/เมอริโน', 'ฟลีซ / ดาวน์บาง', 'แจ็กเก็ตกันลมกันน้ำ', 'หมวก ถุงมือแตะจอ ผ้าพันคอ', 'ถุงเท้าหนา 2–3 คู่', 'รองเท้ากันลื่น / แผ่นกันลื่น'] },
  { group: 'ของใช้', items: ['ลิปบาล์ม ครีมทามือ', 'แว่นกันแดด ครีมกันแดด', 'ยาประจำตัว + ใบสั่งยา', 'ขวดน้ำ'] },
  { group: 'กล้อง', items: ['Sony A7IV + แบตสำรอง', '16–35mm · 50mm f/1.4 · 70–200mm', 'CPL', 'ขาตั้งกล้องเล็ก', 'ถุงซิปกันไอน้ำ'] },
]

export const CHECKOUT_LIST = [
  'ตรวจใต้เตียง ตู้ ห้องน้ำ',
  'สายชาร์จ + ปลั๊กแปลงที่ผนัง',
  'ยาสีฟัน แปรง ของในห้องน้ำ',
  'พาสปอร์ต + พาส ในกระเป๋าติดตัว',
  'ถ่ายรูปห้องก่อนออก (หลักฐาน)',
  'คืนกุญแจ / ล็อกประตูตามขั้นตอน',
]

export const SAFETY = [
  { title: 'เดินเฉพาะทางป้ายชมพู', text: 'Winterwanderweg ที่ปรับหิมะแล้ว ห้ามเดินบนลานสกีหรือทางเลื่อน สกีมาเร็วและเงียบ' },
  { title: 'ห้ามลงทะเลสาบน้ำแข็ง', text: 'ถ้าไม่มีป้ายอนุญาต · ฟ้ามืดราว 16:45 วางแผนลงจากเขาก่อนมืด' },
  { title: 'ลมแรงกระเช้าอาจหยุด', text: 'ดูสถานะเว็บผู้ให้บริการก่อนขึ้น' },
  { title: 'อากาศบางที่ 3,089 ม.', text: 'เดินช้า ๆ ดื่มน้ำ ปวดหัวมาก คลื่นไส้ หายใจไม่ทัน ให้ลงที่ต่ำทันที' },
  { title: 'ระวังปลายนิ้ว ใบหู จมูก', text: 'ชาหรือซีดขาวมาก ให้เข้าที่อุ่น' },
  { title: 'พื้นลื่นตอนเย็น', text: 'ทางลาดเมืองเก่าใส่รองเท้ากันลื่น' },
  { title: 'ยาประจำตัวอยู่กระเป๋าติดตัว', text: 'ไม่ใช่กระเป๋าโหลด · ร้านขายยา: กากบาทสีเขียว Apotheke / Pharmacie' },
]

export const APPS = [
  { name: 'SBB Mobile', use: 'ตารางรถไฟสวิส ชานชาลา ความล่าช้า', tips: ['แตะ Timetable กรอก From / To', 'แตะผลลัพธ์ดูชานชาลา (Pl.) และสถานีระหว่างทาง', 'ตัวเลขแดง +5 = ช้า 5 นาที · ขีดฆ่า = ยกเลิก', 'พาสของเราใส่ในแอปไม่ได้ ใช้ PDF/กระดาษ'], url: 'https://www.sbb.ch/en' },
  { name: 'Google Maps', use: 'นำทางเดิน + แผนที่ออฟไลน์', tips: ['ปุ่มนำทางใช้ตำแหน่งปัจจุบันเป็นต้นทาง', 'ออฟไลน์: รูปโปรไฟล์ → Offline maps → Select your own map', 'แชร์ตำแหน่ง: รูปโปรไฟล์ → Location sharing'], url: 'https://maps.google.com' },
  { name: 'MeteoSwiss', use: 'พยากรณ์ทางการของสวิส แยกยอดเขากับหมู่บ้าน', tips: ['ดูกราฟรายชั่วโมง เมฆ ลม อุณหภูมิ', 'เลือกจุดที่สูงสำหรับพยากรณ์ยอดเขา', 'ดูประกาศเตือนภัยสีส้ม/แดง'], url: 'https://www.meteoswiss.admin.ch/' },
  { name: 'SNCF Connect', use: 'ตั๋ว TER ฝรั่งเศส (วันที่ 3)', tips: ['เปิด Mes voyages (My trips)', 'เปิด QR ของแต่ละขา ตรวจเลขขบวน', 'จอฝรั่งเศส: Voie = ชานชาลา · Bâle = Basel'], url: 'https://www.sncf-connect.com/en-en/' },
  { name: 'Rega', use: 'ส่งพิกัดฉุกเฉินบนเขา', tips: ['ติดตั้งและลงทะเบียนก่อนออกเดินทาง'], url: 'https://www.rega.ch/en' },
]

export const PHOTO_GUIDE = {
  light: [
    ['แสงทองเช้า', '~08:15–09:05'],
    ['แสงทองเย็น', '~15:55–16:48'],
    ['alpenglow บนยอด', '~16:30–16:45'],
    ['blue hour', '~16:48–17:23'],
  ] as [string, string][],
  settings: [
    'ชดเชยแสง +0.7 ถึง +1.3 EV (หิมะทำให้วัดแสงมืด)',
    'CPL ลดแสงสะท้อน (ระวังฟ้าเข้มไม่เท่ากันกับเลนส์กว้าง)',
    'กลางคืนบนสะพานใช้ขาตั้งเล็ก ISO 400–800',
    'แบตสำรองเก็บในเสื้อด้านใน',
    'ใส่กล้องในถุงซิป 15–20 นาทีก่อนเข้าที่อุ่น กันไอน้ำ',
  ],
  people: 'หันหลังให้แสงตอนบ่าย ยอดเขาได้สีอุ่น · ให้คนยืนในแสงทองบ่ายแก่ หน้าไม่หรี่ตา · ลมแรงถ่ายเร็วแล้วเข้าไปอุ่นตัว · ภาพคู่กับรถไฟแดง ยืนห่างรางตามเส้นที่กำหนด',
  valley: 'ปลายธันวาคมแดดต่ำมาก หุบลึกอย่าง Lauterbrunnen แดดแทบไม่ถึงพื้น · Zermatt ได้แดดช่วงสั้นกลางวัน · หมู่บ้านบนผา (Mürren, Wengen) ได้แสงนานกว่า',
  cloudy: [
    { title: 'เทเลเก็บรายละเอียด', text: '70–200mm ตัดเฉพาะชาเลต์ หลังคาหิมะ' },
    { title: 'หมอกเป็นชั้น', text: 'ภูเขาซ้อนในหมอกให้ภาพนุ่มแบบภาพวาด' },
    { title: 'รถไฟคือพระเอก', text: 'รถไฟแดง/เหลืองเขียวเด่นมากบนพื้นหลังขาว' },
    { title: 'ไฟและคนในตลาด', text: 'Colmar ตลาดคริสต์มาส ไฟอุ่น 50mm f/1.4' },
  ],
}

export const FUN_FACTS = [
  { n: '01', title: 'ธงสวิสเป็นสี่เหลี่ยมจัตุรัส', text: 'หนึ่งในสองธงชาติทรงจัตุรัสของโลก อีกประเทศคือนครรัฐวาติกัน' },
  { n: '02', title: 'ประเทศเดียว 4 ภาษา', text: 'ภาษาราชการ เยอรมัน ฝรั่งเศส อิตาลี โรมานซ์ ทริปนี้ข้ามเส้นภาษาตั้งแต่วันแรก' },
  { n: '03', title: 'เมืองแห่งหมี', text: 'ชื่อ Bern ผูกกับหมี (Bär) ทั้งตราเมือง หอนาฬิกา และบ่อหมีริมแม่น้ำ' },
  { n: '04', title: 'สะพานไม้ที่รอดไฟ', text: 'Kapellbrücke สร้างศตวรรษที่ 14 ไฟไหม้ใหญ่ปี 1993 ภาพวาดบางภาพยังมีรอยไหม้' },
  { n: '05', title: 'หินที่เศร้าที่สุดในโลก', text: 'Mark Twain เขียนถึงอนุสาวรีย์สิงโตใน Luzern ว่าเศร้าและสะเทือนใจที่สุด' },
  { n: '06', title: '29 ยอดเหนือ 4,000 ม.', text: 'จากลาน Gornergrat มองเห็นยอดเขาสูงกว่า 4,000 ม. ราว 29 ยอด' },
  { n: '07', title: 'Rivendell อยู่ที่นี่', text: 'Tolkien เดินเที่ยว Lauterbrunnen ปี 1911 แล้วนำความทรงจำไปวาดหุบ Rivendell' },
  { n: '08', title: 'ช็อกโกแลตต่อหัว', text: 'คนสวิสกินช็อกโกแลตราว 10 กก. ต่อคนต่อปี ติดอันดับต้นของโลก' },
]

export const BINGO = [
  'ถ่ายรถไฟแดงคู่ Matterhorn', 'ดูหมีที่ Zytglogge ออกมาเดิน', 'กินฟองดูว์ให้หมดหม้อ', 'หานกกระเรียนในตรา Gruyères',
  'ดื่มไวน์ร้อนในตลาด Colmar', 'เห็นรังนกกระสาที่ Eguisheim', 'เดินทางไฟพันดวง Blausee', 'นับสามยอด Eiger Mönch Jungfrau',
  'เห็นน้ำตกกลายเป็นน้ำแข็ง', 'พูด "Grüezi" กับคนแปลกหน้า', 'ฟรี! ได้มาเที่ยวด้วยกัน', 'ขึ้นกระเช้าครบ 3 แบบ',
  'เซลฟี่เหนือทะเลหมอก Rigi', 'นับน้ำพุใน Bern ให้ได้ 5 อัน', 'เห็นยอดเขาสีชมพูตอนเย็น', 'ฉลองเที่ยงคืนที่ Luzern',
]

export const SPECIAL_EVENTS = [
  { date: '28 ธ.ค.', day: 3, title: 'ตลาดคริสต์มาส Eguisheim', text: 'ตลาดเล็กในตรอกวงกลมรอบปราสาท เปิด 27 พ.ย.–30 ธ.ค.', time: '10:00–19:00 · ฟรี' },
  { date: '28 ธ.ค.', day: 3, title: 'ตลาดคริสต์มาส Colmar · วันรองสุดท้าย', text: 'หลายจุดเปิดถึง 29 ธ.ค. · ชิงช้าสวรรค์และตลาดอาหารอยู่ถึง 3 ม.ค.', time: 'ถึง 29 ธ.ค. · ฟรี' },
  { date: '29 ธ.ค.', day: 4, title: 'Blausee · Path of 1000 Lights', text: 'ทางเดินในป่ารอบทะเลสาบเปิดไฟราวพันดวง งดถ้าลมแรง', time: '16:00–20:00 · รวมในบัตรเข้า' },
  { date: '30 ธ.ค.', day: 5, title: 'ลานสเก็ต Magic Park · Interlaken', text: 'ลานน้ำแข็ง ~1,000 ตร.ม. ในสวน Kursaal เดินจากที่พัก ~10 นาที', time: '15:00–22:00 · CHF 11 + รองเท้า 9' },
  { date: '31 ธ.ค.', day: 6, title: 'Eiszauber Luzern · ลานสเก็ตฟรี', text: 'ริมทะเลสาบข้าง KKL · Silvester Warm Up on Ice กับ DJ', time: '19:00–21:45 · ฟรี' },
  { date: '1 ม.ค.', day: 7, title: 'พลุปีใหม่ทางการ Luzern', text: 'จัด 20:15 ตอนนั้นเราอยู่บนเครื่องแล้ว · คืน 31 ธ.ค. มีระฆังโบสถ์และพลุของคนทั่วไป', time: '20:15 · ไม่ทัน' },
]

export const LEADER_NOTES = [
  { title: 'ทุกเช้าก่อนออกจากที่พัก', text: 'เช็กพยากรณ์และรอบรถ ดูกล้องหลังฟ้าสว่าง ตรวจพาส พาสปอร์ต กระเป๋า และบอกจุดนัดทุกคน (หน้าช่องขายตั๋วของสถานีที่เพิ่งลง)' },
  { title: 'อ่านจอรถไฟ', text: 'Abfahrt = ขาออก · Gleis = ชานชาลา · ดูรายชื่อสถานีบนจอ ไม่ดูแค่ปลายทาง · เลข 2 ข้างประตูคือชั้นของเรา · ไม่ต้องจองที่นั่ง' },
  { title: 'รถไฟแยกตู้ (วันที่ 5–6)', text: 'ขบวนจาก Interlaken Ost แยกที่ Zweilütschinen ตู้หน้าและหลังไปคนละหมู่บ้าน ดูป้ายบนตัวตู้' },
  { title: 'Basel: ชานชาลาฝรั่งเศส (วันที่ 3)', text: 'TER อยู่โซน France / SNCF ปลายสถานี ผ่านจุดตรวจ เผื่อ 10 นาที' },
  { title: 'ซื้อตั๋วภูเขาที่จ่ายเพิ่ม', text: 'ยื่นพาสของทุกคนพร้อมกัน บอกเส้นทางทั้งหมดครั้งเดียว (ใช้หน้า Show This) เก็บตั๋วจนลงสุดสาย' },
  { title: 'ตู้ล็อกเกอร์', text: 'ป้าย Schliessfächer / Consigne · จ่ายบัตรหรือเหรียญ · ถ่ายรูปเลขตู้และรหัส · ตู้ใหญ่มักเต็ม' },
  { title: 'ส่งต่อแผน', text: 'ถ้าคนนำทริปป่วยหรืออยากพัก ใครก็ได้ที่ถือแอปนี้พาทุกคนเที่ยวต่อได้ ทุกจุดมีเวลา "ออกไม่เกิน" ถ้าเลยให้ตัดจุดที่ไม่บังคับก่อน' },
]

export const AIRPORT_STEPS = [
  { when: '25 ธ.ค.', title: 'กรุงเทพฯ → สิงคโปร์', text: 'ตอนเช็กอินถามว่ากระเป๋าติดป้ายถึง ZRH หรือไม่ และได้บัตร SQ346 แล้วหรือยัง' },
  { when: 'Changi', title: '23:30 → 01:30', text: 'ตามป้าย Transfer หาจอ SQ346 ไป Zürich ตรวจอาคารและประตู เดินไปก่อนแวะร้าน' },
  { when: '26 ธ.ค.', title: 'ถึง Zürich 08:00', text: 'ตม. EES ครั้งแรก (สแกนนิ้ว + ถ่ายหน้า) → รับกระเป๋า → ตามป้ายรถไฟ' },
  { when: '1 ม.ค.', title: 'Zürich → Muscat', text: 'คืนภาษีก่อนโหลดกระเป๋า · เช็กป้ายกระเป๋าถึง BKK และบัตร WY817 · ถึง Muscat 05:50' },
  { when: 'Muscat', title: 'รอ 16 ชม. 10 นาที', text: 'ตั้งเตือน 19:00 เช็กจอ WY817 ออก 22:00 · ออกนอกสนามบินต้องตรวจสิทธิ์เข้าเมืองก่อน' },
]
export const AIRPORT_PHRASE = 'Is my luggage checked through to my final destination? Where is the transfer desk?'
