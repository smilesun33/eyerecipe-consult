import React from 'react'
import { useSplit } from '../lib/hooks'
import { Icon } from './ui'

export function SplitStage({
  aspect = 16 / 9,
  before,
  after,
  beforeLabel,
  afterLabel,
  className = '',
  footnote,
  focusHint,
}: {
  aspect?: number
  before: React.ReactNode
  after: React.ReactNode
  beforeLabel: string
  afterLabel: string
  className?: string
  footnote?: React.ReactNode
  focusHint?: string
}) {
  const { pos, setPos, ref, handlers } = useSplit(50)
  const [touched, setTouched] = React.useState(false)

  return (
    <div className={className}>
      <div
        ref={ref}
        className="media-stage w-full focus-ring"
        style={{
          aspectRatio: String(aspect),
          width: '100%',
          maxWidth: `min(100%, calc(min(54vh, 700px) * ${aspect}))`,
          marginInline: 'auto',
        }}
        role="slider"
        tabIndex={0}
        aria-label={`${beforeLabel}와 ${afterLabel} 비교. 좌우로 밀어 비교하세요.`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            setPos((p) => Math.max(3, p - 4))
            setTouched(true)
          }
          if (e.key === 'ArrowRight') {
            setPos((p) => Math.min(97, p + 4))
            setTouched(true)
          }
        }}
        {...handlers}
        onPointerDown={(e) => {
          setTouched(true)
          handlers.onPointerDown(e)
        }}
      >
        <div className="media-layer">{before}</div>
        <div className="media-layer" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
          {after}
        </div>

        <span className="media-tag left-3" style={{ left: 12 }}>
          {beforeLabel}
        </span>
        <span className="media-tag" style={{ right: 12 }}>
          {afterLabel}
        </span>

        <div className="media-handle" style={{ left: `calc(${pos}% - 1px)` }}>
          <div className="media-knob">
            <Icon name="drag" size={20} strokeWidth={1.8} />
          </div>
        </div>

        {!touched && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3.5 py-1.5 text-[11.5px] font-semibold text-white/90 backdrop-blur-md">
            <span className="hidden sm:inline">{focusHint ?? '좌우로 밀어 비교하세요'}</span>
            <span className="sm:hidden">좌우로 밀어 비교</span>
          </div>
        )}
      </div>
      {footnote && <div className="mt-2.5 text-center text-[11.5px] leading-relaxed text-[var(--sub-2)]">{footnote}</div>}
    </div>
  )
}
