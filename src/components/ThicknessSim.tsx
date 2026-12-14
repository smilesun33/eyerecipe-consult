import { useMemo, useState } from 'react'
import { edgeThickness, thicknessAt, type Design } from '../lib/optics'

/**
 * 두께 시뮬레이터 — 창문 격자 배경 위에 좌·우 렌즈를 놓고
 * 굴절률·설계·도수를 바꿔 가며 두께를 비교합니다.
 *
 * 정면(평면) / 입체(원근) / 단면 비교 세 가지 보기와,
 * 단면에서 '기준' 대비 오른쪽이 몇 % 얇은지 배지로 보여 줍니다.
 */

type View = 'front' | 'tilt' | 'section'

const INDICES = [1.5, 1.6, 1.67, 1.74]
const DESIGNS: { key: Design; label: string }[] = [
  { key: 'spherical', label: '구면' },
  { key: 'aspheric', label: '비구면' },
  { key: 'double', label: '양면' },
]

const DESIGN_LABEL: Record<Design, string> = { spherical: '구면', aspheric: '비구면', double: '양면비구면' }

/** 등가구면 도수 — 난시를 더한 최대 굴절력 */
const eqPower = (sph: number, cyl: number) => Math.min(sph, sph + cyl)

/** 도수에 맞춰 권하는 굴절률 */
function recommend(power: number): number {
  const p = Math.abs(power)
  if (p >= 7) return 1.74
  if (p >= 4.5) return 1.67
  if (p >= 2.5) return 1.6
  return 1.56
}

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

/* ---------------------------------- 도형 ---------------------------------- */

function FrontLens({ cx, cy, r, thick, index }: { cx: number; cy: number; r: number; thick: number; index: number }) {
  const edge = 1 + thick * 0.22
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + edge} fill="rgba(10,16,24,0.45)" />
      <circle cx={cx} cy={cy} r={r} fill="url(#lensGlass)" stroke="rgba(186,214,244,0.5)" strokeWidth={1.4} />
      {[0.82, 0.62, 0.42].map((k, i) => (
        <circle key={k} cx={cx} cy={cy} r={r * k} fill="none" stroke={`rgba(120,178,240,${0.34 - i * 0.08})`} strokeWidth={1.2} />
      ))}
      <circle cx={cx} cy={cy} r={r * 0.1} fill="rgba(190,225,255,0.5)" />
      <text x={cx} y={cy + r + 26} textAnchor="middle" fill="rgba(255,255,255,0.92)" fontSize={13} fontWeight={800}>
        {index.toFixed(2)}
      </text>
      <text x={cx} y={cy + r + 42} textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize={10} fontWeight={700}>
        가장자리 {thick.toFixed(1)}mm
      </text>
    </g>
  )
}

function TiltLens({ cx, cy, r, thick, index }: { cx: number; cy: number; r: number; thick: number; index: number }) {
  const ry = r * 0.29
  const h = Math.max(4, thick * 2.4)
  return (
    <g>
      <ellipse cx={cx} cy={cy + 10} rx={r * 1.01} ry={ry * 1.02} fill="rgba(6,10,16,0.45)" />
      {/* 옆면 — 두께가 두꺼울수록 두껍게 보입니다 */}
      <path
        d={`M${cx - r},${cy} A ${r} ${ry} 0 0 0 ${cx + r},${cy} L${cx + r},${cy + h} A ${r} ${ry} 0 0 1 ${cx - r},${cy + h} Z`}
        fill="url(#lensWall)"
      />
      <ellipse cx={cx} cy={cy + h} rx={r} ry={ry} fill="rgba(58,96,140,0.55)" stroke="rgba(150,190,235,0.35)" strokeWidth={1} />
      <ellipse cx={cx} cy={cy} rx={r} ry={ry} fill="url(#lensGlass)" stroke="rgba(196,222,250,0.62)" strokeWidth={1.6} />
      <ellipse cx={cx} cy={cy} rx={r * 0.62} ry={ry * 0.62} fill="none" stroke="rgba(120,178,240,0.26)" strokeWidth={1.1} />
      <line x1={cx - r * 0.96} y1={cy} x2={cx + r * 0.96} y2={cy} stroke="rgba(226,92,92,0.75)" strokeWidth={1.2} />
      <text x={cx} y={cy + ry + 40} textAnchor="middle" fill="rgba(255,255,255,0.92)" fontSize={13} fontWeight={800}>
        {index.toFixed(2)}
      </text>
      <text x={cx} y={cy + ry + 56} textAnchor="middle" fill="rgba(255,255,255,0.45)" fontSize={10} fontWeight={700}>
        가장자리 {thick.toFixed(1)}mm
      </text>
    </g>
  )
}

function SectionLens({
  cx,
  cy,
  half,
  design,
  power,
  index,
  label,
  badge,
}: {
  cx: number
  cy: number
  half: number
  design: Design
  power: number
  index: number
  label: string
  badge?: string
}) {
  const N = 40
  const edgeT = thicknessAt(design, power, index, 35)
  // 렌즈 지름 68mm를 2*half 픽셀로 — 두께는 실제 비율의 1.6배로 살짝 과장합니다.
  const pxPerMm = ((2 * half) / 68) * 1.35
  const scale = pxPerMm
  const pts: { x: number; yFront: number; yBack: number }[] = []
  for (let i = 0; i <= N; i++) {
    const x = -half + (2 * half * i) / N
    const t = thicknessAt(design, power, index, (x / half) * 35)
    const yc = cy
    pts.push({ x: cx + x, yFront: yc - (t * scale) / 2, yBack: yc + (t * scale) / 2 })
  }
  const front = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.yFront.toFixed(1)}`).join(' ')
  const back = [...pts].reverse().map((p) => `L${p.x.toFixed(1)},${p.yBack.toFixed(1)}`).join(' ')
  return (
    <g>
      <path d={`${front} ${back} Z`} fill="url(#lensGlass)" stroke="rgba(186,214,244,0.65)" strokeWidth={1.4} />
      <path d={front} fill="none" stroke="rgba(214,236,255,0.9)" strokeWidth={1.6} />
      <line x1={cx - half} y1={cy} x2={cx + half} y2={cy} stroke="rgba(226,92,92,0.55)" strokeWidth={1} strokeDasharray="5 4" />
      {badge ? (
        <g>
          <rect x={cx - 52} y={14} width={104} height={24} rx={12} fill="#1f4e8c" />
          <text x={cx} y={30} textAnchor="middle" fill="#ffffff" fontSize={11.5} fontWeight={800}>
            {badge}
          </text>
        </g>
      ) : (
        <g>
          <rect x={cx - 34} y={14} width={68} height={24} rx={12} fill="rgba(255,255,255,0.92)" />
          <text x={cx} y={30} textAnchor="middle" fill="#14161a" fontSize={11.5} fontWeight={800}>
            기준
          </text>
        </g>
      )}
      <text x={cx} y={cy + 78} textAnchor="middle" fill="rgba(255,255,255,0.5)" fontSize={10} fontWeight={700}>
        가장자리 {edgeT.toFixed(1)}mm · {index.toFixed(2)}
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

  const power = eqPower(sph, cyl)
  const rec = recommend(power)

  const tL = useMemo(() => edgeThickness(designL, power, idxL), [designL, power, idxL])
  const tR = useMemo(() => edgeThickness(designR, power, idxR), [designR, power, idxR])
  const diff = tL > 0 ? Math.round(((tL - tR) / tL) * 100) : 0

  const badgeR = diff > 0 ? `약 ${diff}% 얇음` : diff < 0 ? `약 ${-diff}% 두꺼움` : '같음'

  return (
    <div className="sim-shell-dep overflow-hidden rounded-[18px]">
      {/* 상단 */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 pt-2.5">
        <span className="text-[9.5px] font-extrabold tracking-[0.16em] text-white/40">LENS THICKNESS SIMULATOR</span>
        <div className="ml-auto flex items-center gap-1">
          <span className="sim-badge">
            <span className="h-1.5 w-1.5 rounded-full bg-[#7fd6a8]" /> 추천 인덱스 {rec.toFixed(2)}
            <span className="text-white/50">(등가구면 {power.toFixed(2)}D)</span>
          </span>
        </div>
      </div>

      {/* 렌즈 무대 */}
      <div className="relative mx-2 mt-2 overflow-hidden rounded-[12px]">
        <div className="dep-window" />
        <div className="dep-grid" />
        <svg viewBox="0 0 1000 330" className="relative block w-full" role="img" aria-label="렌즈 두께 비교">
          <defs>
            <linearGradient id="lensGlass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgba(196,224,255,0.42)" />
              <stop offset="45%" stopColor="rgba(126,178,238,0.24)" />
              <stop offset="100%" stopColor="rgba(52,96,150,0.38)" />
            </linearGradient>
            <linearGradient id="lensWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(126,178,238,0.5)" />
              <stop offset="100%" stopColor="rgba(38,72,112,0.75)" />
            </linearGradient>
            <linearGradient id="depFloor" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(10,15,21,0)" />
              <stop offset="100%" stopColor="rgba(8,12,18,0.55)" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="1000" height="330" fill="url(#depFloor)" />

          {view === 'front' && (
            <>
              <FrontLens cx={300} cy={150} r={104} thick={tL} index={idxL} />
              <FrontLens cx={700} cy={150} r={104} thick={tR} index={idxR} />
            </>
          )}
          {view === 'tilt' && (
            <>
              <TiltLens cx={300} cy={150} r={128} thick={tL} index={idxL} />
              <TiltLens cx={700} cy={150} r={128} thick={tR} index={idxR} />
            </>
          )}
          {view === 'section' && (
            <>
              <SectionLens cx={262} cy={172} half={188} design={designL} power={power} index={idxL} label="기준" />
              <SectionLens cx={738} cy={172} half={188} design={designR} power={power} index={idxR} label="비교" badge={badgeR} />
            </>
          )}
        </svg>

      </div>

      {/* 좌우 굴절률 · 설계 */}
      <div className="mt-2 grid gap-1.5 px-2 sm:grid-cols-2">
        {[
          { side: '왼쪽 렌즈', idx: idxL, setIdx: setIdxL, design: designL, setDesign: setDesignL, t: tL },
          { side: '오른쪽 렌즈', idx: idxR, setIdx: setIdxR, design: designR, setDesign: setDesignR, t: tR },
        ].map((s) => (
          <div key={s.side} className="rounded-[10px] bg-white/[0.05] px-2 py-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-[52px] shrink-0 text-[9.5px] font-extrabold tracking-[0.03em] text-white/45">{s.side}</span>
              <div className="flex flex-1 gap-1">
                {INDICES.map((i) => (
                  <button key={i} className="sim-index focus-ring flex-1 justify-center" data-on={s.idx === i} onClick={() => s.setIdx(i)}>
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
                  <button key={d.key} className="sim-index focus-ring flex-1 justify-center !h-[24px] !text-[10.5px]" data-on={s.design === d.key} onClick={() => s.setDesign(d.key)}>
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
          <Slider label="SPH" value={sph} display={sph.toFixed(2)} min={-10} max={0} step={0.25} onChange={setSph} ticks={['-10.00', '0.00']} />
        </div>
        <div className="w-[128px] shrink-0">
          <Slider label="CYL" value={cyl} display={cyl === 0 ? '0.00' : cyl.toFixed(2)} min={-4} max={0} step={0.25} onChange={setCyl} ticks={['-4.00', '0.00']} />
        </div>
        <div className="w-[128px] shrink-0">
          <Slider label="Axis" value={axis} display={`${axis}°`} min={0} max={180} step={5} onChange={setAxis} ticks={['0°', '180°']} />
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <button className="sim-btn focus-ring" data-on={view === 'front'} onClick={() => setView('front')}>
            정면
          </button>
          <button className="sim-btn focus-ring" data-on={view === 'tilt'} onClick={() => setView('tilt')}>
            입체
          </button>
          <button className="sim-btn focus-ring" data-on={view === 'section'} onClick={() => setView('section')}>
            단면 비교
          </button>
          <button
            className="sim-btn focus-ring"
            onClick={() => {
              setView('front')
              setSph(-5.5)
              setCyl(0)
              setAxis(0)
              setIdxL(1.5)
              setIdxR(1.67)
              setDesignL('spherical')
              setDesignR('spherical')
            }}
          >
            복귀
          </button>
        </div>
      </div>

      <div className="px-3 pb-2 pt-1 text-[10px] leading-snug text-white/35">
        {DESIGN_LABEL[designL]} {idxL.toFixed(2)} · 가장자리 {tL.toFixed(1)}mm ↔ {DESIGN_LABEL[designR]} {idxR.toFixed(2)} · 가장자리 {tR.toFixed(1)}mm — 같은 도수·지름(70mm) 기준 근사값입니다.
      </div>
    </div>
  )
}
