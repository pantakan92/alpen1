import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  TrainFront, Bus, CableCar, CarTaxiFront, Footprints, MapPin, Users, Luggage, BedDouble, Plane, Coffee, AlarmClock,
  X, ChevronLeft, ExternalLink, type LucideIcon,
} from 'lucide-react'
import type { EventKind } from '../data'
import { PHOTO_CREDITS } from '../data/places'

export const KIND_ICON: Record<EventKind, LucideIcon> = {
  train: TrainFront,
  bus: Bus,
  lift: CableCar,
  taxi: CarTaxiFront,
  walk: Footprints,
  visit: MapPin,
  meet: Users,
  bags: Luggage,
  stay: BedDouble,
  flight: Plane,
  prep: Coffee,
  deadline: AlarmClock,
}
export const KIND_LABEL: Record<EventKind, string> = {
  train: 'รถไฟ',
  bus: 'รถบัส',
  lift: 'กระเช้า',
  taxi: 'แท็กซี่',
  walk: 'เดิน',
  visit: 'เที่ยว',
  meet: 'จุดนัด',
  bags: 'กระเป๋า',
  stay: 'ที่พัก',
  flight: 'เที่ยวบิน',
  prep: 'เตรียมตัว',
  deadline: 'เส้นตาย',
}

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function Ext({ href, children, className, title }: { href: string; children: ReactNode; className?: string; title?: string }) {
  const external = /^https?:/.test(href)
  return (
    <a href={href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined} className={className} title={title}>
      {children}
    </a>
  )
}

export function Section({ title, kicker, action, children, className }: { title?: ReactNode; kicker?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('mt-6', className)}>
      {(title || kicker) && (
        <div className="mb-2.5 flex items-end justify-between gap-3 px-1">
          <div>
            {kicker && <div className={cx('text-[11px] font-bold text-gold', /[\u0E00-\u0E7F]/.test(kicker) ? 'tracking-normal' : 'uppercase tracking-[0.14em]')}>{kicker}</div>}
            {title && <h2 className="text-[17px] font-extrabold tracking-tight text-ink dark:text-white">{title}</h2>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

export function Sheet({ open, onClose, title, children, tall }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; tall?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    ref.current?.focus()
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] animate-in" onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        className={cx(
          'relative w-full max-w-xl rounded-t-[28px] bg-snow outline-none dark:bg-night animate-up safe-bottom',
          tall ? 'h-[92dvh]' : 'max-h-[88dvh]',
          'flex flex-col',
        )}
      >
        <div className="flex items-center gap-2 px-5 pt-3 pb-2">
          <div className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-black/15 dark:bg-white/20" />
          <div className="mt-3 flex-1 text-[18px] font-extrabold tracking-tight">{title}</div>
          <button onClick={onClose} className="mt-3 grid h-10 w-10 place-items-center rounded-full bg-black/5 dark:bg-white/10" aria-label="ปิด">
            <X size={20} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6">{children}</div>
      </div>
    </div>
  )
}

export function PageHeader({ title, sub, onBack, right }: { title: ReactNode; sub?: ReactNode; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-snow/85 backdrop-blur-xl dark:border-white/5 dark:bg-night/85 safe-top">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-2 px-3">
        {onBack && (
          <button onClick={onBack} className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10" aria-label="กลับ">
            <ChevronLeft size={24} />
          </button>
        )}
        <div className={cx('min-w-0 flex-1', !onBack && 'pl-2')}>
          <div className="truncate text-[17px] font-extrabold tracking-tight">{title}</div>
          {sub && <div className="-mt-0.5 truncate text-xs text-mute dark:text-white/55">{sub}</div>}
        </div>
        {right}
      </div>
    </header>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-forest' : 'bg-black/15 dark:bg-white/20')}
    >
      <span className={cx('absolute left-0 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform', on ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  )
}

export function Segmented<T extends string>({ value, options, onChange, size = 'md' }: { value: T; options: { v: T; label: ReactNode }[]; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="flex rounded-2xl bg-black/[0.05] p-1 dark:bg-white/[0.07]">
      {options.map((o) => (
        <button
          key={o.v}
          onClick={() => onChange(o.v)}
          className={cx(
            'flex-1 rounded-xl px-2 font-bold transition-all',
            size === 'sm' ? 'h-8 text-xs' : 'h-10 text-sm',
            value === o.v ? 'bg-white text-forest shadow-sm dark:bg-night-3 dark:text-white' : 'text-mute dark:text-white/60',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Check({ on, onChange, children, sub }: { on: boolean; onChange: () => void; children: ReactNode; sub?: ReactNode }) {
  return (
    <button onClick={onChange} className="flex w-full items-start gap-3 py-2.5 text-left">
      <span
        className={cx(
          'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 transition-all',
          on ? 'border-forest bg-forest text-white dark:border-emerald-400 dark:bg-emerald-500' : 'border-black/20 dark:border-white/25',
        )}
      >
        {on && (
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6">
            <path d="M3 8.5l3.2 3L13 5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className={cx('block text-[15px] leading-snug', on && 'text-mute line-through decoration-1 dark:text-white/45')}>{children}</span>
        {sub && <span className="mt-0.5 block text-xs text-mute dark:text-white/50">{sub}</span>}
      </span>
    </button>
  )
}

export function Photo({ name, className, alt, eager }: { name: string; className?: string; alt?: string; eager?: boolean }) {
  const [err, setErr] = useState(false)
  const credit = PHOTO_CREDITS.find((p) => p.file === name)
  if (err) return <div className={cx('bg-gradient-to-br from-forest to-forest-3', className)} />
  return (
    <img
      src={`./img/${name}.webp`}
      alt={alt ?? credit?.title ?? ''}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setErr(true)}
      className={cx('object-cover', className)}
    />
  )
}

export function ExtIcon() {
  return <ExternalLink size={13} className="inline opacity-60" />
}

export function Empty({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-glacier text-forest dark:bg-white/10 dark:text-white">
        <Icon size={26} />
      </div>
      <div className="mt-3 font-extrabold">{title}</div>
      {text && <p className="mt-1 text-sm text-mute dark:text-white/55">{text}</p>}
      {children}
    </div>
  )
}

export const URG_STYLE = {
  green: { bg: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300', ring: '#10b981', label: 'เวลาเหลือเยอะ' },
  yellow: { bg: 'bg-amber-400', soft: 'bg-amber-50 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300', ring: '#f59e0b', label: 'เริ่มเก็บของ' },
  orange: { bg: 'bg-orange-500', soft: 'bg-orange-50 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300', ring: '#f97316', label: 'ออกเดินทางเลย' },
  red: { bg: 'bg-swiss', soft: 'bg-red-50 text-red-800 dark:bg-red-500/15 dark:text-red-300', ring: '#e63946', label: 'เลยเวลา · ดูทางเลือก' },
} as const

export function Ring({ pct, color, size = 64, stroke = 6, children }: { pct: number; color: string; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const p = Math.max(0, Math.min(1, pct))
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="currentColor" strokeOpacity={0.1} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: 'stroke-dashoffset .6s ease' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
