import { useEffect, useMemo, useRef, useState } from 'react'
import { lensReport, thicknessAt, type Design, type LensSpec } from '../lib/lens3d'
import type { LensScene, Screen, ViewName } from '../lib/lensScene'

/**
 * 두께 시뮬레이터 — 창문 격자 스튜디오 배경 위에 좌·우 렌즈를 세우고
 * 굴절률·설계·도수로 계산한 실제 곡률의 3D 유리 렌즈로 두께를 보여 줍니다.
 *
 * 정면 / 입체(회전) / 단면 비교 세 가지 보기, 드래그로 두 렌즈를 함께 회전,
 * 더블탭으로 기준 각도 복귀. WebGL 을 못 쓰면 정적 그림으로 대신합니다.
 */

type View = ViewName

const INDICES = [1.5, 1.6, 1.67, 1.74]
const DESIGNS: { key: Design; label: string }[] = [
  { key: 'spherical', label: '구면' },
  { key: 'aspheric', label: '비구면' },
  { key: 'double', label: '양면' },
]

const DESIGN_LABEL: Record<Design, string> = { spherical: '구면', aspheric: '비구면', double: '양면비구면' }

/** 가장 강한(가장 마이너스인) 경선의 도수 */
const eqPower = (sph: number, cyl: number) => (sph >= 0 ? sph : sph + cyl)

/** 도수에 맞춰 권하는 굴절률 */
function recommend(power: number): number {
  const p = Math.abs(power)
  if (p >= 8) return 1.74
  if (p >= 5) return 1.67
  if (p >= 2.5) return 1.6
  return 1.5
}

const signed = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(2)}`

function Slider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
  ticks,
}: {
  label: string
  value: number
  display: string
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  ticks?: [string, string]
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="sim-label">{label}</span>
        <span className="mono text-[12px] font-extrabold text-white">{display}</span>
      </div>
      <input
        type="range"
        className="sim-rng"
        style={{ ['--fill' as string]: `${pct}%` }}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      />
      {ticks && (
        <div className="-mt-1 flex justify-between text-[9px] font-bold text-white/35">
          <span>{ticks[0]}</span>
          <span>{ticks[1]}</span>
        </div>
      )}
    </div>
  )
}

/* ------------------------- WebGL 을 못 쓸 때의 그림 ------------------------- */

function FrontLens({ cx, cy, r, thick, index }: { cx: number; cy: number; r: number; thick: number; index: number }) {
  const edge = 1 + thick * 0.22
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + edge} fill="rgba(10,16,24,0.45)" />
      <circle cx={cx} cy={cy} r={r} fill="url(#lensGlass)" stroke="rgba(120,178,240,0.9)" strokeWidth={2.2} />
      {[0.82, 0.62, 0.42].map((k, i) => (
        <circle key={k} cx={cx} cy={cy} r={r * k} fill="none" stroke={`rgba(120,178,240,${0.34 - i * 0.08})`} strokeWidth={1.2} />
      ))}
      <text x={cx} y={cy + r + 26} textAnchor="middle" fill="rgba(255,255,255,0.92)" fontSize={13} fontWeight={800}>
        {index.toFixed(2)} · {thick.toFixed(1)}mm
      </text>
    </g>
  )
}

function SectionLens({
  cx,
  cy,
  spec,
  badge,
}: {
  cx: number
  cy: number
  spec: LensSpec
  badge: string
}) {
  const N = 40
  const half = 188
  const scale = ((2 * half) / 70) * 1.9
  const pts: { x: number; y: number; t: number }[] = []
  for (let i = 0; i <= N; i++) {
    const x = -half + (2 * half * i) / N
    const t = thicknessAt(spec, 0, (x / half) * 35)
    pts.push({ x: cx + x, y: cy, t })
  }
  const top = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${(p.y - p.t * scale * 0.5).toFixed(1)}`).join(' ')
  const bot = [...pts].reverse().map((p) => `L${p.x.toFixed(1)},${(p.y + p.t * scale * 0.5).toFixed(1)}`).join(' ')
  return (
    <g>
      <path d={`${top} ${bot} Z`} fill="url(#lensGlass)" stroke="rgba(186,214,244,0.7)" strokeWidth={1.4} />
      <rect x={cx - 52} y={14} width={104} height={24} rx={12} fill="rgba(255,255,255,0.92)" />
      <text x={cx} y={30} textAnchor="middle" fill="#14161a" fontSize={11.5} fontWeight={800}>
        {badge}
      </text>
    </g>
  )
}

/* -------------------------------- 컴포넌트 -------------------------------- */

export function ThicknessSim() {
  const [view, setView] = useState<View>('front')
  const [idxL, setIdxL] = useState(1.5)
  const [idxR, setIdxR] = useState(1.67)
  const [designL, setDesignL] = useState<Design>('spherical')
  const [designR, setDesignR] = useState<Design>('spherical')
  const [sph, setSph] = useState(-5.5)
  const [cyl, setCyl] = useState(0)
  const [axis, setAxis] = useState(0)
  const [fallback, setFallback] = useState(false)
  const [ready, setReady] = useState(false)

  const stageRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const engineRef = useRef<LensScene | null>(null)
  const tagL = useRef<HTMLDivElement | null>(null)
  const tagR = useRef<HTMLDivElement | null>(null)
  const badgeL = useRef<HTMLDivElement | null>(null)
  const badgeR = useRef<HTMLDivElement | null>(null)

  const specL = useMemo<LensSpec>(() => ({ design: designL, sph, cyl, axis, n: idxL }), [designL, sph, cyl, axis, idxL])
  const specR = useMemo<LensSpec>(() => ({ design: designR, sph, cyl, axis, n: idxR }), [designR, sph, cyl, axis, idxR])

  const repL = useMemo(() => lensReport(specL), [specL])
  const repR = useMemo(() => lensReport(specR), [specR])
  const diff = repL.mm > 0 ? Math.round(((repL.mm - repR.mm) / repL.mm) * 100) : 0
  const badgeRText = diff > 0 ? `약 ${diff}% 얇음` : diff < 0 ? `약 ${-diff}% 두꺼움` : '같음'

  const power = eqPower(sph, cyl)
  const rec = recommend(power)

  /* --------------------------------- 3D 무대 -------------------------------- */
  useEffect(() => {
    let alive = true
    const canvas = canvasRef.current
    const host = stageRef.current
    if (!canvas || !host) return
    import('../lib/lensScene')
      .then(({ LensScene }) => {
        if (!alive) return
        try {
          const engine = new LensScene(canvas, host)
          engine.onFail = () => setFallback(true)
          engine.onRestore = () => setFallback(false)
          engine.onLabels = (l: Screen, r: Screen) => {
            for (const [el, s] of [
              [tagL.current, l],
              [tagR.current, r],
              [badgeL.current, l],
              [badgeR.current, r],
            ] as [HTMLDivElement | null, Screen][]) {
              if (!el || !s) continue
              el.style.left = `${s.x.toFixed(2)}%`
              el.style.top = `${s.y.toFixed(2)}%`
              el.style.opacity = s.show ? '1' : '0'
            }
          }
          engineRef.current = engine
          if (new URLSearchParams(window.location.search).has('lensdebug')) {
            ;(window as unknown as { __lens3d?: LensScene }).__lens3d = engine
          }
          setReady(true)
        } catch {
          setFallback(true)
        }
      })
      .catch(() => {
        if (alive) setFallback(true)
      })
    return () => {
      alive = false
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    engineRef.current?.setState({ specL, specR, view })
  }, [specL, specR, view, ready])

  /* --------------------------------- 드래그 --------------------------------- */
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const lastTap = useRef(0)

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation()
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const now = performance.now()
    if (now - lastTap.current < 320) {
      engineRef.current?.resetAngle()
      lastTap.current = 0
    } else {
      lastTap.current = now
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    e.stopPropagation()
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (dx || dy) {
      engineRef.current?.rotate(dx, dy)
      d.x = e.clientX
      d.y = e.clientY
    }
  }

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return
    drag.current = null
    e.currentTarget.releasePointerCapture?.(e.pointerId)
  }

  const pickView = (v: View) => {
    setView(v)
    engineRef.current?.setView(v)
  }

  const reset = () => {
    setView('front')
    setSph(-5.5)
    setCyl(0)
    setAxis(0)
    setIdxL(1.5)
    setIdxR(1.67)
    setDesignL('spherical')
    setDesignR('spherical')
    engineRef.current?.setView('front')
  }

  return (
    <div className="sim-shell-dep relative overflow-hidden rounded-[18px]" data-swipe-ignore>
      {/* 상단 */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 pt-2.5">
        <span className="text-[9.5px] font-extrabold tracking-[0.16em] text-white/40">LENS THICKNESS SIMULATOR</span>
        <span className="ml-auto rounded-full bg-white/[0.07] px-2 py-0.5 text-[9.5px] font-extrabold text-white/45">
          {signed(sph)} / {signed(cyl)} / {axis}°
        </span>
      </div>

      {/* 렌즈 무대 */}
      <div className="mt-2 px-2">
      <div
        ref={stageRef}
        className="relative select-none overflow-hidden rounded-[12px] bg-[#10161d]"
        style={{ width: '100%', aspectRatio: '1000 / 330', minHeight: 196, maxHeight: 340, touchAction: 'none' }}
        data-view={view}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        aria-label="3D 렌즈 두께 비교 — 드래그해서 회전"
      >
        <canvas ref={canvasRef} className="block h-full w-full cursor-grab active:cursor-grabbing" />

        {/* 3D 준비 중 (three 청크는 이 탭을 열 때만 받습니다) */}
        {!ready && !fallback && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <div className="dep-window" />
            <div className="dep-grid" />
            <span className="relative rounded-full bg-black/55 px-3 py-1 text-[11px] font-extrabold text-white/70 backdrop-blur">
              3D 렌즈 준비 중…
            </span>
          </div>
        )}

        {fallback && (
          <>
            <div className="dep-window" />
            <div className="dep-grid" />
            <svg viewBox="0 0 1000 330" className="absolute inset-0 block h-full w-full" role="img" aria-label="렌즈 두께 비교">
              <defs>
                <linearGradient id="lensGlass" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="rgba(196,224,255,0.42)" />
                  <stop offset="45%" stopColor="rgba(126,178,238,0.24)" />
                  <stop offset="100%" stopColor="rgba(52,96,150,0.38)" />
                </linearGradient>
              </defs>
              {view === 'section' ? (
                <>
                  <SectionLens cx={262} cy={172} spec={specL} badge="기준" />
                  <SectionLens cx={738} cy={172} spec={specR} badge={badgeRText} />
                </>
              ) : (
                <>
                  <FrontLens cx={300} cy={150} r={104} thick={repL.mm} index={idxL} />
                  <FrontLens cx={700} cy={150} r={104} thick={repR.mm} index={idxR} />
                </>
              )}
            </svg>
          </>
        )}

        {/* 렌즈별 라벨 — 3D 화면 좌표에 맞춰 따라갑니다 */}
        <div ref={tagL} className="sim-lens-tag" data-kind="side" style={{ opacity: 0 }}>
          {idxL.toFixed(2)} · {repL.mm.toFixed(1)}mm
        </div>
        <div ref={tagR} className="sim-lens-tag" data-kind="side" style={{ opacity: 0 }}>
          {idxR.toFixed(2)} · {repR.mm.toFixed(1)}mm
        </div>
        <div ref={badgeL} className="sim-lens-tag" data-kind="cut" data-tone="base" style={{ opacity: 0 }}>
          기준
        </div>
        <div ref={badgeR} className="sim-lens-tag" data-kind="cut" data-tone="blue" style={{ opacity: 0 }}>
          {badgeRText}
        </div>

        {/* 안내 */}
        <div className="pointer-events-none absolute left-1.5 top-1.5 flex flex-col items-start gap-1">
          <span className="rounded-full bg-black/40 px-1.5 py-[2px] text-[8.5px] font-extrabold tracking-tight text-white/60 backdrop-blur-sm">
            드래그 : 양쪽 동시 회전
          </span>
          <span className="rounded-full bg-black/35 px-1.5 py-[2px] text-[8.5px] font-extrabold tracking-tight text-white/35 backdrop-blur-sm">
            더블탭 : 정면 복귀
          </span>
        </div>

        {/* 중앙 추천 배지 */}
        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2">
          <span className="sim-badge !h-[27px] !bg-[#1f6feb]/90 !px-3">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-white text-[8px] font-black text-[#1f6feb]">
              i
            </span>
            추천 인덱스 {rec.toFixed(2)}
            <span className="text-white/60">(등가구면 {signed(power)}D)</span>
          </span>
        </div>
      </div>
      </div>

      {/* 좌우 굴절률 · 설계 */}
      <div className="mt-2 grid gap-1.5 px-2 sm:grid-cols-2">
        {[
          { side: '왼쪽 렌즈', idx: idxL, setIdx: setIdxL, design: designL, setDesign: setDesignL },
          { side: '오른쪽 렌즈', idx: idxR, setIdx: setIdxR, design: designR, setDesign: setDesignR },
        ].map((s) => (
          <div key={s.side} className="rounded-[10px] bg-white/[0.05] px-2 py-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-[52px] shrink-0 text-[9.5px] font-extrabold tracking-[0.03em] text-white/45">{s.side}</span>
              <div className="flex flex-1 gap-1">
                {INDICES.map((i) => (
                  <button
                    key={i}
                    className="sim-index sim-chip focus-ring"
                    data-on={s.idx === i}
                    data-rec={i === rec}
                    onClick={() => s.setIdx(i)}
                  >
                    <span className="dot" />
                    {i.toFixed(2)}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="w-[52px] shrink-0 text-[9.5px] font-extrabold tracking-[0.03em] text-white/30">설계</span>
              <div className="flex flex-1 gap-1">
                {DESIGNS.map((d) => (
                  <button
                    key={d.key}
                    className="sim-index sim-chip focus-ring !h-[24px] !text-[10.5px]"
                    data-on={s.design === d.key}
                    onClick={() => s.setDesign(d.key)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 하단 컨트롤 */}
      <div className="mt-1.5 flex flex-wrap items-end gap-x-4 gap-y-2 rounded-b-[18px] bg-[#0c1016]/80 px-3 py-2.5">
        <div className="w-[128px] shrink-0">
          <Slider label="SPH" value={sph} display={signed(sph)} min={-10} max={6} step={0.25} onChange={setSph} ticks={['-10.00', '+6.00']} />
        </div>
        <div className="w-[118px] shrink-0">
          <Slider label="CYL" value={cyl} display={signed(cyl)} min={-4} max={0} step={0.25} onChange={setCyl} ticks={['-4.00', '0.00']} />
        </div>
        <div className="w-[112px] shrink-0">
          <Slider label="Axis" value={axis} display={`${axis}°`} min={0} max={180} step={5} onChange={setAxis} ticks={['0°', '180°']} />
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button className="sim-btn focus-ring" data-on={view === 'front'} onClick={() => pickView('front')}>
            정면
          </button>
          <button className="sim-btn focus-ring" data-on={view === 'tilt'} onClick={() => pickView('tilt')}>
            입체(회전)
          </button>
          <button className="sim-btn focus-ring" data-on={view === 'section'} onClick={() => pickView('section')}>
            단면 비교
          </button>
          <button className="sim-btn focus-ring" onClick={reset}>
            복귀
          </button>
        </div>
      </div>

      <div className="px-3 pb-2 pt-1 text-[10px] leading-snug text-white/35">
        {DESIGN_LABEL[designL]} {idxL.toFixed(2)} · {repL.kind === 'center' ? '중심' : '가장자리'} {repL.mm.toFixed(1)}mm ↔{' '}
        {DESIGN_LABEL[designR]} {idxR.toFixed(2)} · {repR.kind === 'center' ? '중심' : '가장자리'} {repR.mm.toFixed(1)}mm — 같은
        도수·지름(70mm) 기준 근사값입니다.
      </div>
    </div>
  )
}
