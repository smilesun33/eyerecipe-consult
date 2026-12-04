import React, { useEffect, useRef, useState } from 'react'
import { useImage, useSplit } from '../lib/hooks'
import { Icon } from '../ui'

/** Canvas that fills its parent and lets the caller paint at CSS pixel size. */
export function SceneCanvas({
  src,
  render,
  version = '',
  className = '',
}: {
  src: string
  render: (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => void
  version?: string
  className?: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const img = useImage(src)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const renderRef = useRef(render)
  renderRef.current = render

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const c = canvas.current
    if (!c || !img || size.w < 2 || size.h < 2) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(size.w * dpr)
    c.height = Math.round(size.h * dpr)
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size.w, size.h)
    try {
      renderRef.current(ctx, size.w, size.h, img)
    } catch (err) {
      // a photo may not be decodable in some browsers — leave the stage empty
      console.error('[scene]', err)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, size.w, size.h, version])

  return (
    <div ref={wrap} className={`absolute inset-0 ${className}`}>
      <canvas ref={canvas} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}

export function SplitStage({
  before,
  after,
  beforeLabel,
  afterLabel,
  aspect = 16 / 9,
  footnote,
  hint = '좌우로 밀어 비교하세요',
  badge,
  className = '',
  maxVh = 52,
}: {
  before: React.ReactNode
  after: React.ReactNode
  beforeLabel: string
  afterLabel: string
  aspect?: number
  footnote?: React.ReactNode
  hint?: string
  badge?: React.ReactNode
  className?: string
  maxVh?: number
}) {
  const { pos, setPos, ref, handlers } = useSplit(52)
  const [touched, setTouched] = useState(false)

  return (
    <div className={className}>
      <div
        ref={ref}
        className="media-stage focus-ring w-full"
        style={{
          aspectRatio: String(aspect),
          maxWidth: `min(100%, calc(${maxVh}svh * ${aspect}))`,
          marginInline: 'auto',
          boxShadow: '0 18px 50px -30px rgba(10,13,18,.55)',
        }}
        role="slider"
        tabIndex={0}
        aria-label={`${beforeLabel}와 ${afterLabel} 비교`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            setPos(Math.max(2, pos - 4))
            setTouched(true)
          }
          if (e.key === 'ArrowRight') {
            setPos(Math.min(98, pos + 4))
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
        <span className="media-tag" style={{ left: 12 }}>
          {beforeLabel}
        </span>
        <span className="media-tag" style={{ right: 12 }}>
          {afterLabel}
        </span>
        {badge && <div className="absolute bottom-3 left-3 z-[3]">{badge}</div>}
        <div className="media-handle" style={{ left: `calc(${pos}% - 1px)` }}>
          <div className="media-knob">
            <Icon name="drag" size={19} strokeWidth={1.9} />
          </div>
        </div>
        {!touched && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-[3] -translate-x-1/2 rounded-full bg-black/55 px-3.5 py-1.5 text-[11.5px] font-bold text-white/95 backdrop-blur">
            {hint}
          </div>
        )}
      </div>
      {footnote && <div className="mt-2.5 text-center text-[11.5px] leading-relaxed text-[var(--sub-2)]">{footnote}</div>}
    </div>
  )
}

/** Full-bleed dark stage for single scenes (no split). */
export function Stage({ children, aspect = 16 / 9, maxVh = 54, className = '' }: { children: React.ReactNode; aspect?: number; maxVh?: number; className?: string }) {
  return (
    <div
      className={`media-stage w-full ${className}`}
      style={{ aspectRatio: String(aspect), maxWidth: `min(100%, calc(${maxVh}svh * ${aspect}))`, marginInline: 'auto', boxShadow: '0 18px 50px -30px rgba(10,13,18,.55)' }}
    >
      {children}
    </div>
  )
}
