import React from 'react'

/* ------------------------------- icons ------------------------------- */

const P: Record<string, React.ReactNode> = {
  car: (
    <>
      <path d="M3.5 16.5v-3l1.9-5h13.2l1.9 5v3" />
      <path d="M3.5 16.5h17" />
      <circle cx="7" cy="16.8" r="1.6" />
      <circle cx="17" cy="16.8" r="1.6" />
      <path d="M6 11.5h12" />
    </>
  ),
  monitor: (
    <>
      <rect x="3" y="4.5" width="18" height="12" rx="1.6" />
      <path d="M9.5 20h5M12 16.5V20" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" />
    </>
  ),
  phone: (
    <>
      <rect x="6.5" y="2.5" width="11" height="19" rx="2.2" />
      <path d="M10.5 5.5h3" />
    </>
  ),
  layers: (
    <>
      <path d="M12 3.5l8.5 4.6L12 12.7 3.5 8.1 12 3.5z" />
      <path d="M3.5 12.6L12 17.2l8.5-4.6" />
      <path d="M3.5 16.6L12 21.2l8.5-4.6" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6.2 6.2 12 6.2 21.5 12 21.5 12 17.8 17.8 12 17.8 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  glasses: (
    <>
      <circle cx="6.4" cy="14" r="3.6" />
      <circle cx="17.6" cy="14" r="3.6" />
      <path d="M10 13.4c1.3-.9 2.7-.9 4 0M2.8 13.2L4 8.2h2.2M21.2 13.2L20 8.2h-2.2" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="M15.4 15.4L20.5 20.5" />
    </>
  ),
  check: <path d="M4.5 12.5l5 5 10-10.5" />,
  arrow: (
    <>
      <path d="M4.5 12h15" />
      <path d="M13.5 6l6 6-6 6" />
    </>
  ),
  left: <path d="M14.5 5.5L8 12l6.5 6.5" />,
  right: <path d="M9.5 5.5L16 12l-6.5 6.5" />,
  down: <path d="M5.5 9.5L12 16l6.5-6.5" />,
  moon: <path d="M21 12.8 A 9 9 0 1 1 11.2 3 A 7.5 7.5 0 0 0 21 12.8 Z" fill="currentColor" stroke="none" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.2V12l3.2 2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.2M12 7.8v.6" />
    </>
  ),
  drag: (
    <>
      <path d="M8.5 12h7" />
      <path d="M11 9.5L8.5 12l2.5 2.5M13 9.5l2.5 2.5L13 14.5" />
    </>
  ),
  doc: (
    <>
      <path d="M6 2.8h7.5L18 7.3v13.9H6z" />
      <path d="M13.5 2.8v4.5H18M9 12h6M9 15.4h6" />
    </>
  ),
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  reset: (
    <>
      <path d="M4.2 12a7.8 7.8 0 1 0 2.4-5.6" />
      <path d="M4 4.5V10h5.4" />
    </>
  ),
}

export function Icon({
  name,
  size = 20,
  className = '',
  strokeWidth = 1.6,
}: {
  name: keyof typeof P | string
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
      {P[name] ?? null}
    </svg>
  )
}

/* ------------------------------- segmented ------------------------------- */

export function Seg<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  className = '',
}: {
  options: { value: T; label: string; hint?: string }[]
  value: T
  onChange: (v: T) => void
  ariaLabel?: string
  className?: string
}) {
  return (
    <div className={'seg ' + className} role="tablist" aria-label={ariaLabel}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="tab"
          aria-selected={o.value === value}
          data-on={o.value === value}
          className="seg-btn focus-ring"
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.hint ? <span className="ml-1.5 text-[11px] font-medium opacity-60">{o.hint}</span> : null}
        </button>
      ))}
    </div>
  )
}

/* ------------------------------- range ------------------------------- */

export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
  minLabel,
  maxLabel,
  disabled,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (v: number) => void
  display: string
  minLabel?: string
  maxLabel?: string
  disabled?: boolean
}) {
  return (
    <div className={disabled ? 'opacity-40 pointer-events-none' : ''}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[13px] font-semibold text-[var(--sub)]">{label}</span>
        <span className="text-[15px] font-bold tabular">{display}</span>
      </div>
      <input
        type="range"
        className="rng mt-1.5"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {(minLabel || maxLabel) && (
        <div className="flex justify-between text-[11px] text-[var(--sub-2)] -mt-1">
          <span>{minLabel}</span>
          <span>{maxLabel}</span>
        </div>
      )}
    </div>
  )
}

/* ------------------------------- bits ------------------------------- */

export function Tag({ children, tone = 'default' }: { children: React.ReactNode; tone?: 'default' | 'accent' | 'brass' }) {
  const cls =
    tone === 'accent'
      ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-transparent'
      : tone === 'brass'
        ? 'bg-[var(--brass-soft)] text-[var(--brass)] border-transparent'
        : 'text-[var(--sub)] border-[var(--line)]'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-[3px] text-[11.5px] font-semibold ${cls}`}>
      {children}
    </span>
  )
}

export function Stat({ label, value, unit, hint }: { label: string; value: string | number; unit?: string; hint?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11.5px] font-semibold text-[var(--sub-2)]">{label}</div>
      <div className="mt-0.5 flex items-baseline gap-1">
        <span className="text-[19px] font-bold tabular leading-none">{value}</span>
        {unit && <span className="text-[11.5px] font-semibold text-[var(--sub)]">{unit}</span>}
      </div>
      {hint && <div className="mt-1 text-[11px] text-[var(--sub-2)] leading-tight">{hint}</div>}
    </div>
  )
}

export function Meter({ value, max = 100, label }: { value: number; max?: number; label?: string }) {
  const p = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div>
      {label && <div className="mb-1.5 flex justify-between text-[11.5px] font-semibold text-[var(--sub)]"><span>{label}</span><span className="tabular">{Math.round(p)}%</span></div>}
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)] border border-[var(--line)]">
        <div className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-300" style={{ width: `${p}%` }} />
      </div>
    </div>
  )
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="eyebrow">{children}</div>
}

export function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-3 text-[12.5px] leading-relaxed text-[var(--sub)]">
      <Icon name="info" size={15} className="mt-[1px] shrink-0 opacity-70" />
      <div>{children}</div>
    </div>
  )
}
