export type Importance = 'must' | 'should' | 'optional'

export type EventKind =
  | 'train'
  | 'bus'
  | 'lift'
  | 'taxi'
  | 'walk'
  | 'visit'
  | 'meet'
  | 'bags'
  | 'stay'
  | 'flight'
  | 'prep'
  | 'deadline'

export interface LatLng {
  lat: number
  lng: number
}

export interface Stop extends LatLng {
  liftUrl?: string
  name: string
  /** planned arrival HH:MM (Europe/Zurich) */
  at: string
  walk: number
  stay: number
  imp: Importance
  note: string
  lens?: string
}

export interface Walk {
  id: string
  title: string
  subtitle: string
  start: string
  /** key milestones: [time, label] */
  marks: [string, string][]
  stops: Stop[]
  /** totals from the guide: walk / stop / buffer minutes */
  totals: { walk: number; stay: number; buffer: number }
  story?: { title: string; text: string; tip?: string }
  extras?: { name: string; meta: string }[]
  /** query used for "near me" buttons in Google Maps */
  area: string
}

export interface TripEvent {
  id: string
  start: string
  end?: string
  kind: EventKind
  title: string
  detail: string
  /** last moment to leave this activity */
  leaveBy?: string
  walkId?: string
  /** transit search helpers */
  from?: string
  to?: string
  seat?: string
  steps?: string[]
  /** what to do if this departure is missed */
  missed?: string
  /** marks a fixed departure the group must catch */
  depart?: boolean
}

export interface Restaurant {
  meal: string
  name: string
  type: 'local' | 'cafe' | 'budget'
  price: string
  menu: string
  hours: string
  verified?: boolean
  q: string
}

export interface PhotoSpot {
  name: string
  lens: string
  shot: string
  where: string
  time: string
}

export interface Priority {
  title: string
  text: string
}

export interface Day {
  n: number
  date: string
  dow: string
  dowShort: string
  dateTh: string
  title: string
  tagline: string
  lead: string
  summary: string
  heroes: string[]
  tired: number
  tiredWhy: string
  walkKm: string
  climb: string
  wake: string
  leave: string
  firstTrain: string
  returnBy: string
  stayId: string
  nightLabel: string
  bags: string
  extra: string
  lens: string
  checkFirst: string
  caution: string
  meetups: string[]
  beforeLeave: string[]
  carry: string[]
  nightBefore: string[]
  weather: { place: string; hi: number; lo: number; lat: number; lng: number; alt?: number }[]
  sun: { rise: string; set: string; dark: string }
  notice: { title: string; text: string }
  priorities: Priority[]
  didYouKnow: string
  cameraTip: string
  seats: { leg: string; side: string }[]
  ifBroken: { slow: string; tired: string; weather: string }
  backups: string[]
  events: TripEvent[]
  walks: Walk[]
  restaurants: Restaurant[]
  photos: PhotoSpot[]
  mission: string
  mustTry: string
  mom: { walking: string; climb: string; stairs: string; toilets: string; noToilet: string; warm: string; wait: string; easy: string }
  budget: { items: { label: string; status: BudgetStatus; amount: string }[]; perPerson: string; thb: string }
  showThis?: string
  webcams: string[]
}

export type BudgetStatus = 'paid' | 'pass' | 'onsite' | 'todo' | 'optional'

export interface Stay extends LatLng {
  id: string
  city: string
  name: string
  address: string
  phone: string
  phoneNote?: string
  nights: string
  checkIn: string
  checkOut: string
  booking: string
  payment: string
  paid: boolean
  fromStation: string
  station: string
  notes: string
  approx?: boolean
}

export interface PlanB {
  id: string
  title: string
  when: string
  days: string
  bags: string
  cost: string
  impact: string
  steps: [string, string][]
  links: { label: string; q: string }[]
  /** days (1-7) this plan can replace */
  applies: number[]
}
