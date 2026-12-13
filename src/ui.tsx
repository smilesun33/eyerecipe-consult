import React, { useEffect } from 'react'

/* --------------------------------- icons --------------------------------- */

const PATHS: Record<string, React.ReactNode> = {
  home: (
    <>
      <path d="M4 11l8-6.4 8 6.4v8.4a1 1 0 0 1-1 1h-4.6v-5.6H9.6V20.4H5a1 1 0 0 1-1-1z" />
    </>
  ),
  car: (
    <>
      <path d="M4 16.2v-3.1l1.9-4.9h12.2l1.9 4.9v3.1" />
      <path d="M4 16.2h16" />
      <circle cx="7.6" cy="16.4" r="1.5" />
      <circle cx="16.4" cy="16.4" r="1.5" />
      <path d="M6.2 11.6h11.6" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4.4" width="18" height="12" rx="1.8" />
      <path d="M9.4 20h5.2M12 16.4V20" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="3.9" />
      <path d="M12 2.6v2.1M12 19.3v2.1M2.6 12h2.1M19.3 12h2.1M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M18.7 5.3l-1.5 1.5M6.8 17.2l-1.5 1.5" />
    </>
  ),
  book: (
    <>
      <path d="M3.4 5.8c2.9-1.3 6.1-1.2 8.6.8v12.8c-2.5-2-5.7-2.1-8.6-.8z" />
      <path d="M20.6 5.8c-2.9-1.3-6.1-1.2-8.6.8v12.8c2.5-2 5.7-2.1 8.6-.8z" />
    </>
  ),
  eye: (
    <>
      <path d="M2.6 12S6.3 6.4 12 6.4 21.4 12 21.4 12 17.7 17.6 12 17.6 2.6 12 2.6 12z" />
      <circle cx="12" cy="12" r="2.7" />
    </>
  ),
  glasses: (
    <>
      <circle cx="6.4" cy="14.2" r="3.6" />
      <circle cx="17.6" cy="14.2" r="3.6" />
      <path d="M10 13.6c1.3-.9 2.7-.9 4 0M2.8 13.4L4 8.4h2.2M21.2 13.4L20 8.4h-2.2" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3.4l8.4 4.6L12 12.6 3.6 8z" />
      <path d="M3.6 12.5l8.4 4.6 8.4-4.6" />
      <path d="M3.6 16.6l8.4 4.6 8.4-4.6" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.2" />
      <path d="M15.4 15.4L20.6 20.6" />
    </>
  ),
  chart: (
    <>
      <path d="M4 19.2h16" />
      <path d="M5.6 19.2v-6M10.6 19.2V8.4M15.6 19.2v-9M20 19.2V5" />
    </>
  ),
  check: <path d="M4.8 12.4l4.8 4.8 9.6-10" />,
  right: <path d="M9.4 5.6L15.8 12l-6.4 6.4" />,
  left: <path d="M14.6 5.6L8.2 12l6.4 6.4" />,
  down: <path d="M5.6 9.4L12 15.8l6.4-6.4" />,
  up: <path d="M5.6 14.6L12 8.2l6.4 6.4" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  plus: <path d="M12 5.4v13.2M5.4 12h13.2" />,
  minus: <path d="M5.4 12h13.2" />,
  trash: (
    <>
      <path d="M4.8 6.6h14.4M9.4 6.6V4.8h5.2v1.8" />
      <path d="M6.6 6.6l.9 12.2a1.4 1.4 0 0 0 1.4 1.3h6.2a1.4 1.4 0 0 0 1.4-1.3l.9-12.2" />
    </>
  ),
  edit: (
    <>
      <path d="M4.5 19.5h4l10-10-4-4-10 10z" />
      <path d="M14.5 5.5l4 4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 11v5.3M12 7.8v.6" />
    </>
  ),
  drag: (
    <>
      <path d="M8.6 12h6.8" />
      <path d="M11 9.6L8.6 12 11 14.4M13 9.6L15.4 12 13 14.4" />
    </>
  ),
  refresh: (
    <>
      <path d="M4.4 12a7.6 7.6 0 1 0 2.3-5.5" />
      <path d="M4.2 4.6V10h5.4" />
    </>
  ),
  basket: (
    <>
      <path d="M3.6 8.4h16.8l-1.6 10.2a1.6 1.6 0 0 1-1.6 1.4H6.8a1.6 1.6 0 0 1-1.6-1.4z" />
      <path d="M8.4 8.4L10.6 3.8M15.6 8.4L13.4 3.8" />
    </>
  ),
  mark: <path d="M7 4.2h10v15.6l-5-3.4-5 3.4z" />,
  print: (
    <>
      <path d="M7 9V4.4h10V9" />
      <rect x="4" y="9" width="16" height="7.4" rx="1.6" />
      <path d="M7 14.4h10v5.2H7z" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.4" r="3.8" />
      <path d="M4.6 20a7.4 7.4 0 0 1 14.8 0" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.4V12l3.1 1.9" />
    </>
  ),
  pin: (
    <>
      <path d="M12 20.6s-6.2-5.4-6.2-10.4a6.2 6.2 0 1 1 12.4 0c0 5-6.2 10.4-6.2 10.4z" />
      <circle cx="12" cy="10.1" r="2.2" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3.4l1.9 5.2 5.2 1.9-5.2 1.9L12 17.6l-1.9-5.2L4.9 10.5l5.2-1.9z" />
      <path d="M18.4 15.6l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
    </>
  ),
  ruler: (
    <>
      <rect x="2.6" y="8.6" width="18.8" height="6.8" rx="1.4" />
      <path d="M7 8.6v2.6M10.4 8.6v3.8M13.8 8.6v2.6M17.2 8.6v3.8" />
    </>
  ),
  drop: <path d="M12 3.6c3.4 4 5.4 6.4 5.4 9.1a5.4 5.4 0 1 1-10.8 0c0-2.7 2-5.1 5.4-9.1z" />,
  shield: (
    <>
      <path d="M12 3.6l7 2.9v5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5v-5z" />
      <path d="M9 12.1l2 2 4-4" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <circle cx="12" cy="12" r="4.4" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  moon: <path d="M20.6 13.2A8.8 8.8 0 1 1 11 3.4a7.2 7.2 0 0 0 9.6 9.8z" />,
  phone: (
    <>
      <path d="M6.8 3.8h3l1.4 3.9-2 1.2a10.4 10.4 0 0 0 5 5l1.2-2 3.9 1.4v3a2 2 0 0 1-2.2 2A13.6 13.6 0 0 1 4.8 6a2 2 0 0 1 2-2.2z" />
    </>
  ),
  plusCircle: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 8.4v7.2M8.4 12h7.2" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="6.4" height="6.4" rx="1.4" />
      <rect x="13.6" y="4" width="6.4" height="6.4" rx="1.4" />
      <rect x="4" y="13.6" width="6.4" height="6.4" rx="1.4" />
      <rect x="13.6" y="13.6" width="6.4" height="6.4" rx="1.4" />
    </>
  ),
  arrowUpRight: (
    <>
      <path d="M7 17L17 7" />
      <path d="M9.4 7H17v7.6" />
    </>
  ),
}

export function Icon({
  name,
  size = 20,
  className = '',
  strokeWidth = 1.7,
}: {
  name: keyof typeof PATHS | string
  size?: number
  className?: string
  strokeWidth?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {PATHS[name] ?? null}
    </svg>
  )
}

/* -------------------------------- controls -------------------------------- */

export function Btn({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  type = 'button',
  title,
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'dark' | 'ghost' | 'soft' | 'plain'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  disabled?: boolean
  type?: 'button' | 'submit'
  title?: string
}) {
  const v = variant === 'plain' ? '' : `btn-${variant}`
  const s = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : ''
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`btn ${v} ${s} focus-ring ${className}`}
    >
      {children}
    </button>
  )
}

export function Chip({
  children,
  on,
  onClick,
  brand,
  className = '',
}: {
  children: React.ReactNode
  on?: boolean
  onClick?: () => void
  brand?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-on={on ? 'true' : 'false'}
      className={`chip focus-ring ${brand ? 'chip-brand' : ''} ${className}`}
    >
      {children}
    </button>
  )
}

export function Seg<T extends string>({
  value,
  options,
  onChange,
  label,
  className = '',
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  label?: string
  className?: string
}) {
  return (
    <div className={`seg ${className}`} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          data-on={o.value === value}
          className="seg-btn focus-ring"
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  label,
  display,
  minLabel,
  maxLabel,
  brandTrack,
}: {
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  label?: string
  display?: string
  minLabel?: string
  maxLabel?: string
  brandTrack?: boolean
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      {(label || display) && (
        <div className="mb-1 flex items-baseline justify-between gap-3">
          <span className="text-[12.5px] font-semibold text-[var(--sub)]">{label}</span>
          <span className="mono text-[14px] font-bold text-[var(--ink)]">{display}</span>
        </div>
      )}
      <input
        type="range"
        className={`rng ${brandTrack ? 'rng-brand' : ''}`}
        style={{ ['--fill' as string]: `${pct}%` }}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label || 'slider'}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {(minLabel || maxLabel) && (
        <div className="-mt-0.5 flex justify-between text-[11px] text-[var(--sub-2)]">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </div>
  )
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="focus-ring inline-flex h-[26px] w-[44px] shrink-0 items-center rounded-full p-[3px] transition-colors"
      style={{ background: on ? 'var(--brand)' : '#d6d9de' }}
    >
      <span
        className="h-5 w-5 rounded-full bg-white shadow transition-transform"
        style={{ transform: on ? 'translateX(18px)' : 'none' }}
      />
    </button>
  )
}

/* -------------------------------- surfaces -------------------------------- */

export function Sheet({
  open,
  onClose,
  children,
  title,
  subtitle,
  footer,
  wide,
}: {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  title?: React.ReactNode
  subtitle?: React.ReactNode
  footer?: React.ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <>
      <div className="sheet-backdrop fade" data-swipe-guard onClick={onClose} />
      <div className={`sheet sheet-bottom rise ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" data-swipe-guard>
        {(title || subtitle) && (
          <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] px-5 pb-4 pt-5 md:px-7">
            <div className="min-w-0">
              {title && <div className="h2">{title}</div>}
              {subtitle && <div className="mt-1 text-[12.5px] text-[var(--sub)]">{subtitle}</div>}
            </div>
            <button
              onClick={onClose}
              aria-label="닫기"
              className="focus-ring grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f1f2f4] text-[var(--sub)] hover:bg-[#e7e9ec]"
            >
              <Icon name="close" size={17} />
            </button>
          </div>
        )}
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 md:px-7">{children}</div>
        {footer && <div className="border-t border-[var(--line)] px-5 py-4 md:px-7">{footer}</div>}
      </div>
    </>
  )
}

export function Modal({
  open,
  onClose,
  children,
  title,
  className = '',
}: {
  open: boolean
  onClose: () => void
  children: React.ReactNode
  title?: React.ReactNode
  className?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <>
      <div className="sheet-backdrop fade" data-swipe-guard onClick={onClose} />
      <div className={`fixed inset-0 z-[61] grid place-items-center p-4 ${className}`} data-swipe-guard>
        <div className="fade max-h-[88svh] w-full max-w-[560px] overflow-hidden rounded-[22px] bg-white shadow-[var(--shadow-lg)]" role="dialog" aria-modal="true">
          {title && (
            <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
              <div className="h3">{title}</div>
              <button onClick={onClose} aria-label="닫기" className="grid h-8 w-8 place-items-center rounded-full bg-[#f1f2f4] text-[var(--sub)]">
                <Icon name="close" size={16} />
              </button>
            </div>
          )}
          <div className="thin-scroll max-h-[calc(88svh-64px)] overflow-y-auto p-5">{children}</div>
        </div>
      </div>
    </>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-[12px] font-bold text-[var(--sub)]">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-[var(--sub-2)]">{hint}</span>}
    </label>
  )
}

export function TextInput({
  value,
  onChange,
  placeholder,
  type = 'text',
  className = '',
  inputMode,
}: {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
  className?: string
  inputMode?: 'text' | 'numeric' | 'decimal'
}) {
  return (
    <input
      type={type}
      inputMode={inputMode}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`mt-1.5 h-11 w-full rounded-[12px] border border-[var(--line-2)] bg-white px-3.5 text-[15px] font-medium text-[var(--ink)] outline-none transition-shadow placeholder:text-[var(--sub-2)] focus:border-[var(--brand-2)] focus:ring-4 focus:ring-[rgba(31,78,140,0.10)] ${className}`}
    />
  )
}

export function Stat({ label, value, unit, tone }: { label: string; value: React.ReactNode; unit?: string; tone?: 'brand' | 'gold' | 'ok' }) {
  const color = tone === 'brand' ? 'var(--brand)' : tone === 'gold' ? 'var(--gold)' : tone === 'ok' ? 'var(--ok)' : 'var(--ink)'
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-bold tracking-tight text-[var(--sub-2)]">{label}</div>
      <div className="mt-1 flex items-baseline gap-0.5">
        <span className="mono text-[19px] font-extrabold leading-none tracking-tight" style={{ color }}>
          {value}
        </span>
        {unit && <span className="text-[11px] font-semibold text-[var(--sub)]">{unit}</span>}
      </div>
    </div>
  )
}

export function Meter({ value, tone = 'brand' }: { value: number; tone?: 'brand' | 'gold' }) {
  const p = Math.max(0, Math.min(100, value))
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#eceef1]">
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${p}%`, background: tone === 'gold' ? 'var(--gold)' : 'var(--brand)' }}
      />
    </div>
  )
}

export function Empty({ icon = 'search', title, body }: { icon?: string; title: string; body?: string }) {
  return (
    <div className="grid place-items-center py-16 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full bg-[#f1f2f4] text-[var(--sub-2)]">
        <Icon name={icon} size={22} />
      </div>
      <div className="mt-3 text-[14px] font-bold">{title}</div>
      {body && <div className="mt-1 max-w-[320px] text-[12.5px] leading-relaxed text-[var(--sub)]">{body}</div>}
    </div>
  )
}
