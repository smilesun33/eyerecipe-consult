import { useEffect, useRef } from 'react'

export type PenMode = 'off' | 'pen' | 'highlighter' | 'eraser'

/**
 * 손님 앞에서 화면 위에 바로 밑줄·동그라미를 긋는 펜 메모.
 *
 * - 기본은 꺼짐(off) — 꺼져 있으면 캔버스가 아예 없어 스크롤·터치를 방해하지 않습니다.
 * - 켜면 화면 전체를 덮는 얇은 캔버스가 깔리고, 그 위에서만 손가락·애플펜슬이 선을 긋습니다.
 * - 형광펜은 곱하기(multiply) 합성으로 종이에 칠한 것처럼 보이게 했습니다.
 * - 지우개는 캔버스만 지우고 아래 화면은 건드리지 않습니다.
 */
export function PenCanvas({ mode, color = '#d0342c' }: { mode: PenMode; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const last = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = window.innerWidth
      const h = window.innerHeight
      const ctx = c.getContext('2d')
      if (!ctx) return
      // 크기가 그대로면 그린 내용을 유지합니다.
      if (c.width === Math.round(w * dpr) && c.height === Math.round(h * dpr)) return
      const prev = c.width && c.height ? c.toDataURL() : null
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      c.style.width = `${w}px`
      c.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      if (prev) {
        const img = new Image()
        img.onload = () => ctx.drawImage(img, 0, 0, w, h)
        img.src = prev
      }
    }
    fit()
    window.addEventListener('resize', fit)
    const clear = () => {
      const ctx = c.getContext('2d')
      ctx?.clearRect(0, 0, c.width, c.height)
    }
    window.addEventListener('er:pen-clear', clear)
    return () => {
      window.removeEventListener('resize', fit)
      window.removeEventListener('er:pen-clear', clear)
    }
    // 펜을 켜는 순간 캔버스가 새로 붙으므로, mode가 바뀔 때마다 크기를 다시 잡습니다.
  }, [mode])

  if (mode === 'off') return null

  const pos = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect()
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) }
  }

  const style = () => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return null
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (mode === 'highlighter') {
      ctx.globalCompositeOperation = 'multiply'
      ctx.globalAlpha = 1
      ctx.strokeStyle = 'rgba(255,214,64,0.5)'
      ctx.lineWidth = 20
    } else if (mode === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.globalAlpha = 1
      ctx.strokeStyle = 'rgba(0,0,0,1)'
      ctx.lineWidth = 26
    } else {
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 0.95
      ctx.strokeStyle = color
      ctx.lineWidth = 2.6
    }
    return ctx
  }

  return (
    <div className="dx-pen-layer" data-swipe-ignore aria-hidden="true">
      <canvas
        ref={ref}
        onPointerDown={(e) => {
          const ctx = style()
          if (!ctx) return
          try {
            e.currentTarget.setPointerCapture(e.pointerId)
          } catch {
            /* 일부 브라우저는 합성 포인터에서 캡처를 거부합니다 — 그려지는 데는 지장이 없습니다. */
          }
          drawing.current = true
          last.current = pos(e)
          // 점 하나만 찍어도 보이게
          ctx.beginPath()
          ctx.arc(last.current.x, last.current.y, ctx.lineWidth / 2, 0, Math.PI * 2)
          ctx.fillStyle = ctx.strokeStyle
          ctx.fill()
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return
          const ctx = style()
          const p = pos(e)
          const l = last.current
          if (!ctx || !l) return
          ctx.beginPath()
          ctx.moveTo(l.x, l.y)
          ctx.lineTo(p.x, p.y)
          ctx.stroke()
          last.current = p
        }}
        onPointerUp={() => {
          drawing.current = false
          last.current = null
        }}
        onPointerCancel={() => {
          drawing.current = false
          last.current = null
        }}
      />
    </div>
  )
}

/** 펜 메모 툴바 — 끄기 / 펜 / 형광펜 / 지우기 */
export function PenToolbar({
  mode,
  onChange,
  onClear,
  className = '',
}: {
  mode: PenMode
  onChange: (m: PenMode) => void
  onClear: () => void
  className?: string
}) {
  return (
    <div className={`flex items-center gap-1 ${className}`} data-swipe-ignore>
      <span className="mr-0.5 hidden text-[10.5px] font-extrabold text-[var(--sub-2)] sm:inline">펜 메모</span>
      <button type="button" className="dx-tool focus-ring" data-on={mode === 'off'} onClick={() => onChange('off')} title="펜 메모 끄기">
        끄기
      </button>
      <button type="button" className="dx-tool focus-ring" data-on={mode === 'pen'} onClick={() => onChange('pen')} title="펜">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 19.5l4-1 10-10-3-3-10 10z" />
          <path d="M14.5 5.5l4 4" />
        </svg>
        펜
      </button>
      <button type="button" className="dx-tool focus-ring" data-on={mode === 'highlighter'} onClick={() => onChange('highlighter')} title="형광펜">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 15l6-9 6 9z" />
          <path d="M9 19h7" />
        </svg>
        형광
      </button>
      <button type="button" className="dx-tool focus-ring" data-on={mode === 'eraser'} onClick={() => onChange('eraser')} title="지우개">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 19h11" />
          <path d="M5.5 15.5l7-7 5 5-5 5h-3z" />
        </svg>
        지우기
      </button>
      <button
        type="button"
        className="dx-tool focus-ring"
        onClick={() => {
          window.dispatchEvent(new Event('er:pen-clear'))
          onClear()
        }}
        title="그린 것 모두 지우기"
      >
        모두 지움
      </button>
    </div>
  )
}
