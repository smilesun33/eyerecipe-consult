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
  const [painted, setPainted] = useState(false)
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
      setPainted(true)
    } catch (err) {
      // a photo may not be decodable in some browsers — leave the stage empty
      console.error('[scene]', err)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, size.w, size.h, version])

  return (
    <div ref={wrap} className={`absolute inset-0 ${className}`}>
      {/* 이미지가 아직 도착하지 않았거나 첫 프레임을 그리기 전에는 검은 사각형 대신
          부드러운 로딩 표시를 보여 줍니다. 느린 회선·첫 방문에서 빈 화면이 보이던 문제. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 grid place-items-center transition-opacity duration-300"
        style={{ opacity: painted ? 0 : 1, pointerEvents: 'none', background: '#e9edf2' }}
      >
        <span className="scene-loading-dot" />
      </div>
      <canvas ref={canvas} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}

export function DragLensStage({
  before,
  after,
  aspect = 4 / 3,
  beforeLabel = '맨눈',
  afterLabel = '렌즈',
  hint = '렌즈 창을 손가락으로 끌어 옮겨 보세요',
  badge,
  footprint,
  className = '',
}: {
  before: React.ReactNode
  after: React.ReactNode
  aspect?: number
  beforeLabel?: string
  afterLabel?: string
  hint?: string
  badge?: React.ReactNode
  footprint?: string
  className?: string
}) {
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  /** 자유롭게 움직일 수 있는 여백 대비 위치 (0~1) */
  const [pos, setPos] = useState({ x: 0.16, y: 0.2 })
  const [touched, setTouched] = useState(false)
  const grab = useRef<{ dx: number; dy: number } | null>(null)

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const winW = size.w * 0.44
  const winH = size.h * 0.5
  const freeX = Math.max(1, size.w - winW)
  const freeY = Math.max(1, size.h - winH)
  const left = pos.x * freeX
  const top = pos.y * freeY

  const move = (clientX: number, clientY: number) => {
    const el = stage.current
    const g = grab.current
    if (!el || !g) return
    const r = el.getBoundingClientRect()
    const nx = (clientX - r.left - g.dx) / Math.max(1, r.width - winW)
    const ny = (clientY - r.top - g.dy) / Math.max(1, r.height - winH)
    setPos({ x: Math.min(1, Math.max(0, nx)), y: Math.min(1, Math.max(0, ny)) })
  }

  return (
    <div className={className}>
      <div
        ref={stage}
        className="media-stage focus-ring w-full select-none"
        style={{
          aspectRatio: String(aspect),
          touchAction: 'none',
          cursor: 'grab',
          boxShadow: '0 18px 50px -30px rgba(10,13,18,.55)',
        }}
        role="slider"
        tabIndex={0}
        aria-label={`${beforeLabel}와 ${afterLabel} 비교 — 렌즈 창 이동`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos.x * 100)}
        onPointerDown={(e) => {
          const el = stage.current
          if (!el) return
          const r = el.getBoundingClientRect()
          const px = e.clientX - r.left
          const py = e.clientY - r.top
          const inside = px > left - 24 && px < left + winW + 24 && py > top - 24 && py < top + winH + 24
          grab.current = { dx: inside ? px - left : winW / 2, dy: inside ? py - top : winH / 2 }
          e.currentTarget.setPointerCapture(e.pointerId)
          setTouched(true)
          move(e.clientX, e.clientY)
        }}
        onPointerMove={(e) => {
          if (grab.current) move(e.clientX, e.clientY)
        }}
        onPointerUp={() => {
          grab.current = null
        }}
        onPointerCancel={() => {
          grab.current = null
        }}
        onKeyDown={(e) => {
          const step = 0.08
          if (e.key === 'ArrowLeft') setPos((p) => ({ ...p, x: Math.max(0, p.x - step) }))
          if (e.key === 'ArrowRight') setPos((p) => ({ ...p, x: Math.min(1, p.x + step) }))
          if (e.key === 'ArrowUp') setPos((p) => ({ ...p, y: Math.max(0, p.y - step) }))
          if (e.key === 'ArrowDown') setPos((p) => ({ ...p, y: Math.min(1, p.y + step) }))
          if (e.key.startsWith('Arrow')) setTouched(true)
        }}
      >
        <div className="media-layer">{before}</div>
        <div
          className="absolute z-[2] overflow-hidden"
          style={{
            left,
            top,
            width: winW,
            height: winH,
            borderRadius: '36% 36% 38% 38% / 32% 32% 36% 36%',
            boxShadow: '0 16px 40px -14px rgba(0,0,0,.7)',
          }}
        >
          <div style={{ position: 'absolute', left: -left, top: -top, width: size.w, height: size.h }}>{after}</div>
          {/* 렌즈 테 — 내용 위에 따로 그려야 흰 테두리가 가려지지 않습니다. */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              borderRadius: '36% 36% 38% 38% / 32% 32% 36% 36%',
              border: '3px solid rgba(255,255,255,.95)',
              boxShadow: 'inset 0 0 16px rgba(255,255,255,.28)',
            }}
          />
        </div>
        <span className="media-tag" style={{ left: 12 }}>
          {beforeLabel}
        </span>
        <span className="media-tag" style={{ right: 12 }}>
          {afterLabel}
        </span>
        {badge && <div className="absolute bottom-3 left-3 z-[3]">{badge}</div>}
        {!touched && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-[3] -translate-x-1/2 rounded-full bg-black/55 px-3.5 py-1.5 text-[11.5px] font-bold text-white/95 backdrop-blur">
            {hint}
          </div>
        )}
        {footprint && (
          <div className="pointer-events-none absolute bottom-3 right-3 z-[3] rounded-full bg-black/45 px-2.5 py-1 text-[10px] font-bold text-white/90 backdrop-blur">
            {footprint}
          </div>
        )}
      </div>
    </div>
  )
}

export function SplitStage({
  before,
  after,
  beforeLabel,
  afterLabel,
  aspect = 4 / 3,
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
export function Stage({ children, aspect = 4 / 3, maxVh = 54, className = '' }: { children: React.ReactNode; aspect?: number; maxVh?: number; className?: string }) {
  return (
    <div
      className={`media-stage w-full ${className}`}
      style={{ aspectRatio: String(aspect), maxWidth: `min(100%, calc(${maxVh}svh * ${aspect}))`, marginInline: 'auto', boxShadow: '0 18px 50px -30px rgba(10,13,18,.55)' }}
    >
      {children}
    </div>
  )
}
