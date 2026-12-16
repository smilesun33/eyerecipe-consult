import React, { useEffect, useRef, useState } from 'react'
import { useImage } from '../lib/hooks'
import { gradeBy, type GradeKey } from '../data/matrix'
import { indexQuality, powerFactor } from '../lib/optics'

/* ------------------------------ 왜곡 히트맵 ------------------------------ */

const STOPS: [number, [number, number, number]][] = [
  [0, [26, 70, 214]],
  [0.32, [20, 172, 120]],
  [0.52, [128, 210, 60]],
  [0.68, [232, 208, 58]],
  [0.84, [236, 138, 44]],
  [1, [222, 62, 44]],
]

function heat(v: number): [number, number, number] {
  const t = Math.max(0, Math.min(1, v))
  for (let i = 1; i < STOPS.length; i++) {
    if (t <= STOPS[i][0]) {
      const [a, ca] = STOPS[i - 1]
      const [b, cb] = STOPS[i]
      const k = (t - a) / (b - a)
      return [ca[0] + (cb[0] - ca[0]) * k, ca[1] + (cb[1] - ca[1]) * k, ca[2] + (cb[2] - ca[2]) * k]
    }
  }
  return STOPS[STOPS.length - 1][1]
}

/**
 * 렌즈 가장자리 왜곡 분포 — 중심(파랑)은 깨끗하고 가장자리로 갈수록
 * 초록→노랑→빨강으로 흐려지는 원형 히트맵. 설계 등급과 도수로 강도를 정합니다.
 */
export function Heatmap({
  grade,
  sph = -1.25,
  index = 1.6,
  cyl = 0,
  size = 176,
  label,
  className = '',
}: {
  grade: GradeKey
  sph?: number
  /** 굴절률 — 낮을수록 가장자리 왜곡이 커집니다. */
  index?: number
  /** 난시 — 가장자리 뭉개짐을 키웁니다. */
  cyl?: number
  size?: number
  label?: string
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const N = size * 2
    c.width = N
    c.height = N
    const ctx = c.getContext('2d')
    if (!ctx) return
    const img = ctx.createImageData(N, N)
    const d = img.data
    const g = gradeBy(grade)
    const power = 1 + Math.min(1.1, powerFactor(sph, cyl))
    const contrast = Math.min(1.9, g.distort * indexQuality(index) * power)
    const half = N / 2
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = (x - half) / half
        const dy = (y - half) / half
        const r = Math.sqrt(dx * dx + dy * dy)
        const i = (y * N + x) * 4
        if (r > 1.001) {
          d[i + 3] = 0
          continue
        }
        const v = contrast * Math.pow(r, 2.1) * 0.7
        const [rr, gg, bb] = heat(v)
        d[i] = rr
        d[i + 1] = gg
        d[i + 2] = bb
        // 가장자리는 살짝 부드럽게 (안티에일리어싱)
        d[i + 3] = r > 0.985 ? Math.round(255 * (1 - (r - 0.985) / 0.03)) : 255
      }
    }
    ctx.putImageData(img, 0, 0)
  }, [grade, sph, size, index, cyl])

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <canvas ref={ref} style={{ width: size, height: size, display: 'block' }} aria-hidden="true" />
      {label && <div className="mt-1 text-[10.5px] font-semibold text-[var(--sub-2)]">{label}</div>}
    </div>
  )
}

export function HeatLegend() {
  return (
    <div className="flex items-center gap-2 text-[10.5px] font-semibold text-[var(--sub-2)]">
      <span>깨끗함</span>
      <span
        className="h-[6px] w-[92px] rounded-full"
        style={{ background: 'linear-gradient(90deg,#1a46d6,#14ac78,#80d23c,#e8d03a,#ec8a2c,#de3e2c)' }}
      />
      <span>많이 흐림</span>
    </div>
  )
}

/* ------------------------- 누진 시야 원 (사진 + 블러) ------------------------- */

function progressiveAlpha(x: number, y: number, add: number, grade: number): number {
  // 0 = 선명, 1 = 많이 흐림.
  const corridor = 0.07 + 0.08 * Math.min(1, Math.max(0, (y - 0.18) / 0.62))
  const dx = Math.abs(x - 0.5)
  // 통로 아래(근거리)는 다시 넓게 열립니다.
  const near = Math.max(0, (y - 0.7) / 0.3)
  const width = corridor + near * 0.22
  const side = Math.max(0, dx - width) / Math.max(0.001, 0.5 - width)
  // 위쪽 원거리 존은 가운데가 넓게 선명하고 가장자리만 번집니다.
  const far = y < 0.26 ? Math.max(0, (0.26 - y) / 0.26) * Math.pow(dx / 0.5, 1.4) * 0.85 : 0
  // 통로 바깥·아래쪽은 확실히 번지게
  const below = y > 0.9 ? ((y - 0.9) / 0.1) * 0.55 : 0
  const base = Math.max(Math.pow(side, 0.7) * 1.05, far, below)
  return Math.min(1, base * (0.5 + add * 0.18 + grade * 0.35))
}

/**
 * 누진렌즈로 세상을 봤을 때의 시야 — 가운데 통로만 선명하고 주변부가 번지는 원.
 * ADD가 커지면 통로는 밝아지고 주변 번짐이 넓어집니다.
 */
export function FovCircle({
  src,
  add,
  grade = 0,
  size = 200,
  label,
  tint,
  className = '',
}: {
  src: string
  add: number
  grade?: number
  size?: number
  label?: string
  tint?: string
  className?: string
}) {
  const img = useImage(src)
  const ref = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const c = ref.current
    if (!c || !img) return
    const N = 260
    c.width = N
    c.height = N
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, N, N)

    // 사진을 원 안에 꽉 차게 그립니다.
    const base = document.createElement('canvas')
    base.width = N
    base.height = N
    const bctx = base.getContext('2d')!
    const scale = Math.max(N / img.width, N / img.height)
    const w = img.width * scale
    const h = img.height * scale
    bctx.drawImage(img, (N - w) / 2, (N - h) / 2, w, h)

    const blurred = document.createElement('canvas')
    blurred.width = N
    blurred.height = N
    const lctx = blurred.getContext('2d')!
    lctx.filter = `blur(${6 + add * 2.2 + grade * 6}px)`
    lctx.drawImage(base, 0, 0)
    lctx.filter = 'none'

    // 알파 마스크를 픽셀 단위로 만들어 흐린 사진을 얹습니다.
    const mask = lctx.createImageData(N, N)
    const md = mask.data
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const a = progressiveAlpha(x / N, y / N, add, grade)
        const i = (y * N + x) * 4
        md[i] = md[i + 1] = md[i + 2] = 0
        md[i + 3] = Math.round(255 * a)
      }
    }
    const maskCanvas = document.createElement('canvas')
    maskCanvas.width = N
    maskCanvas.height = N
    const mctx = maskCanvas.getContext('2d')!
    mctx.putImageData(mask, 0, 0)

    // 흐린 사진을 마스크 모양으로 잘라 냅니다.
    const cut = document.createElement('canvas')
    cut.width = N
    cut.height = N
    const cctx = cut.getContext('2d')!
    cctx.drawImage(blurred, 0, 0)
    cctx.globalCompositeOperation = 'destination-in'
    cctx.drawImage(maskCanvas, 0, 0)
    cctx.globalCompositeOperation = 'source-over'

    ctx.save()
    ctx.beginPath()
    ctx.arc(N / 2, N / 2, N / 2 - 1, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(base, 0, 0)
    ctx.drawImage(cut, 0, 0)
    if (tint) {
      ctx.globalAlpha = 0.34
      ctx.fillStyle = tint
      ctx.fillRect(0, 0, N, N)
      ctx.globalAlpha = 1
    }
    // 유리 느낌의 테두리
    ctx.lineWidth = 3
    ctx.strokeStyle = 'rgba(255,255,255,.65)'
    ctx.stroke()
    ctx.restore()
    setReady(true)
  }, [img, add, grade, tint])

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <div className="relative rounded-full" style={{ width: size, height: size, background: '#eef1f5' }}>
        <canvas ref={ref} style={{ width: size, height: size, display: 'block', borderRadius: '50%' }} aria-hidden="true" />
        {!ready && <span className="absolute inset-0 grid place-items-center text-[11px] text-[var(--sub-2)]">불러오는 중</span>}
      </div>
      {label && <div className="mt-1.5 text-center text-[10.5px] font-semibold leading-tight text-[var(--sub-2)]">{label}</div>}
    </div>
  )
}

/* ------------------------------ 실물 렌즈 도해 ------------------------------ */

/** 가격표 맨 아래에 놓는 렌즈 그림 — 마킹(레이저 각인)을 함께 보여 줍니다. */
export function LensGlyph({
  marking,
  label,
  tone = '#dfe3e8',
  size = 132,
}: {
  marking?: string
  label?: string
  tone?: string
  size?: number
}) {
  const gid = `lg-${(label || 'lens').replace(/[^a-zA-Z0-9_-]/g, '')}`
  return (
    <svg width={size} height={size * 0.72} viewBox="0 0 132 95" aria-hidden="true">
      <defs>
        <radialGradient id={gid} cx="42%" cy="34%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="58%" stopColor={tone} />
          <stop offset="100%" stopColor="#c9ced6" />
        </radialGradient>
      </defs>
      <ellipse cx="66" cy="48" rx="56" ry="40" fill={`url(#${gid})`} stroke="#b9bfc7" strokeWidth="1.4" />
      <ellipse cx="66" cy="48" rx="56" ry="40" fill="none" stroke="rgba(255,255,255,.8)" strokeWidth="3" />
      <path d="M18 30c10-8 26-12 44-12" stroke="rgba(255,255,255,.85)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      {marking ? (
        <text x="66" y="52" textAnchor="middle" fontSize="11" fontWeight="700" fill="#8b929b" letterSpacing="0.5">
          {marking}
        </text>
      ) : (
        <text x="66" y="52" textAnchor="middle" fontSize="9.5" fill="#a4abb4">
          마킹 확인
        </text>
      )}
    </svg>
  )
}

/* ------------------------------ 교정 전/후 ------------------------------ */

/** 야간·주간 장면을 좌우로 밀어 교정 전/후를 비교하는 파노라마. */
export function ScopeBars({ value }: { value: number }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e7eaee]">
      <div className="h-full rounded-full bg-[var(--brand)] transition-[width] duration-500" style={{ width: `${Math.max(3, Math.min(100, value))}%` }} />
    </div>
  )
}
