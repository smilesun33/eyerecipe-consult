import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, distort, lensBase, lensMinify, lensSheen, peripheralSoften, type LensRegion } from '../lib/imaging'
import { edgeThickness, eyeShrink, fieldOfView, minifyStrength, sagAt, surfaces, thicknessAt } from '../lib/optics'
import { Slider, Seg } from '../ui'
import { asset } from '../lib/asset'

type Design = 'spherical' | 'aspheric' | 'double'
type Tab = 'edge' | 'eye' | 'thick'

const DESIGN_LABEL: Record<Design, string> = { spherical: '구면', aspheric: '비구면', double: '양면비구면' }
const K: Record<Design, number> = { spherical: 0.34, aspheric: 0.19, double: 0.09 }
const FACE_REGIONS: LensRegion[] = [
  { cx: 0.3275, cy: 0.5147, rx: 0.0751, ry: 0.1201 },
  { cx: 0.6267, cy: 0.504, rx: 0.0793, ry: 0.1269 },
]

export default function SurfaceGuide({ go }: { go: (p: string) => void }) {
  const [tab, setTab] = useState<Tab>('edge')
  const [design, setDesign] = useState<Design>('double')
  const [power, setPower] = useState(-6)
  const [index, setIndex] = useState(1.6)

  const version = `${tab}-${design}-${power}-${index}`

  /* ------------------------------ edge distortion ------------------------------ */
  const edgeRender = (d: Design) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    const lit = applyLens(base, { contrast: 1.02, saturate: 1.02, bloomStrength: 0.18, bloomThreshold: 0.86 })
    const k = K[d] * (Math.abs(power) / 6)
    const warped = distort(lit, W, H, (u, v) => {
      const dx = u - 0.5
      const dy = v - 0.5
      const r2 = dx * dx + dy * dy
      const f = 1 + k * r2 * 3.2
      return [0.5 + dx * f, 0.5 + dy * f]
    })
    ctx.drawImage(warped, 0, 0)
    const soft = peripheralSoften(warped, Math.max(0.6, W * 0.016 * (K[d] / K.spherical)), 0.58)
    ctx.globalAlpha = 0.9
    ctx.drawImage(soft, 0, 0)
    ctx.globalAlpha = 1

    // corner brackets point at the lens periphery being compared
    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,.5)'
    ctx.lineWidth = 1.4
    const b = Math.round(W * 0.03)
    const m = Math.round(W * 0.018)
    const corners = [
      [m, m, 1, 1],
      [W - m, m, -1, 1],
      [m, H - m, 1, -1],
      [W - m, H - m, -1, -1],
    ]
    for (const [x, y, sx, sy] of corners) {
      ctx.beginPath()
      ctx.moveTo(x + b * sx, y)
      ctx.lineTo(x, y)
      ctx.lineTo(x, y + b * sy)
      ctx.stroke()
    }
    ctx.restore()
  }

  /* --------------------------------- eye size --------------------------------- */
  const eyeRender = (d: Design) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    const k = minifyStrength(d, power, index) * 1.35
    const warped = lensMinify(base, FACE_REGIONS, k)
    ctx.drawImage(warped, 0, 0)
    for (const r of FACE_REGIONS) lensSheen(ctx, W, H, r, 0.07)
  }

  const eyeBefore = <SceneCanvas src={asset('images/myopsee-model.jpg')} render={eyeRender('spherical')} version={`eye-b-${power}-${index}`} />
  const eyeAfter = <SceneCanvas src={asset('images/myopsee-model.jpg')} render={eyeRender(design)} version={`eye-a-${version}`} />

  /* -------------------------------- thickness -------------------------------- */
  const edge = edgeThickness(design, power, index)
  const edgeSphere = edgeThickness('spherical', power, index)

  const controls = (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Seg
          value={tab}
          onChange={setTab}
          label="비교 항목"
          options={[
            { value: 'edge', label: '주변부 왜곡' },
            { value: 'eye', label: '눈 크기' },
            { value: 'thick', label: '두께' },
          ]}
        />
        <Seg
          value={design}
          onChange={setDesign}
          label="설계"
          options={[
            { value: 'spherical', label: '구면' },
            { value: 'aspheric', label: '비구면' },
            { value: 'double', label: '양면비구면' },
          ]}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Slider label="도수 (근시)" display={`${power.toFixed(2)}D`} min={-8} max={-2} step={0.25} value={power} onChange={setPower} minLabel="-2.00" maxLabel="-8.00" brandTrack />
        <Slider label="굴절률" display={index.toFixed(2)} min={1.5} max={1.74} step={0.01} value={index} onChange={setIndex} minLabel="1.50" maxLabel="1.74" brandTrack />
      </div>
    </div>
  )

  return (
    <GuideShell
      id="surface"
      go={go}
      scene={
        tab === 'thick' ? (
          <div className="rounded-[16px] bg-[#0f1319] p-4 md:p-6">
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-white/60">
              <span>렌즈 단면 (가로 68mm 기준)</span>
              <span>도수 {power.toFixed(2)}D · {index.toFixed(2)}</span>
            </div>
            <svg viewBox="0 0 640 300" className="w-full" role="img" aria-label="렌즈 단면 두께 비교">
              <defs>
                <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.85" />
                  <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.35" />
                </linearGradient>
                <linearGradient id="glass2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0.3" />
                </linearGradient>
              </defs>
              <Section
                cx={170}
                cy={130}
                design="spherical"
                power={power}
                index={index}
                fill="url(#glass)"
                label="구면"
                tone="#94a3b8"
                edgeMm={edgeSphere}
              />
              <Section
                cx={470}
                cy={130}
                design={design}
                power={power}
                index={index}
                fill="url(#glass2)"
                label={DESIGN_LABEL[design]}
                tone="#7dd3fc"
                edgeMm={edge}
              />
              <line x1="20" y1="265" x2="620" y2="265" stroke="rgba(255,255,255,.14)" />
              <text x="20" y="286" fill="rgba(255,255,255,.55)" fontSize="11.5" fontWeight="700">
                가장자리 두께 — 구면 {edgeSphere.toFixed(1)}mm · {DESIGN_LABEL[design]} {edge.toFixed(1)}mm
              </text>
            </svg>
          </div>
        ) : tab === 'edge' ? (
          <SplitStage
            before={<SceneCanvas src={asset('images/lines.jpg')} render={edgeRender('spherical')} version={`edge-b-${power}`} />}
            after={<SceneCanvas src={asset('images/lines.jpg')} render={edgeRender(design)} version={`edge-a-${version}`} />}
            beforeLabel="구면"
            afterLabel={DESIGN_LABEL[design]}
            footnote="건물 라인이 렌즈 가장자리로 갈수록 휘고 흐려지는 정도를 비교합니다(과장된 시뮬레이션)."
          />
        ) : (
          <SplitStage
            before={eyeBefore}
            after={eyeAfter}
            beforeLabel="구면"
            afterLabel={DESIGN_LABEL[design]}
            aspect={16 / 10}
            footnote={`같은 도수에서 눈과 볼이 렌즈 안쪽으로 눌려 보이는 정도 — 구면 ${eyeShrink('spherical', power, index)}% · ${DESIGN_LABEL[design]} ${eyeShrink(design, power, index)}% (시뮬레이션).`}
          />
        )
      }
      controls={controls}
      facts={[
        { label: '가장자리 두께', value: `${edge.toFixed(1)}mm` },
        { label: '눈 축소', value: `${eyeShrink(design, power, index)}%` },
        { label: '편한 시야', value: `${fieldOfView(design, power)}%` },
      ]}
      notes={[
        {
          title: '구면 → 비구면 → 양면비구면(마이옵시)',
          body: '앞면을 다듬으면 가장자리 왜곡과 두께가 줄고, 뒷면까지 다듬은 니콘 마이옵시는 눈이 작아 보이는 정도까지 줄입니다. 같은 도수에서도 결과가 다릅니다.',
          tone: 'brand',
        },
        {
          title: '숫자로 보면',
          body: `-6.00D 기준 가장자리 두께가 구면 약 ${edgeSphere.toFixed(1)}mm에서 ${DESIGN_LABEL[design]} ${edge.toFixed(1)}mm로 줄어듭니다. 니콘 마이옵시는 같은 도수의 구면 렌즈보다 가장자리가 최대 16% 얇고 11% 가볍습니다(1.60·-5.00D·70mm 기준).`,
        },
        {
          title: '상담 팁',
          body: '도수가 -4.00을 넘거나 눈이 작아 보이는 게 신경 쓰이면 양면비구면(마이옵시), 예산이 빠듯하면 비구면부터 권합니다.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?kind=single"
      priceLabel="단초점 설계별 가격"
    />
  )
}

/* ----------------------------------- SVG ----------------------------------- */

function Section({
  cx,
  cy,
  design,
  power,
  index,
  fill,
  label,
  tone,
  edgeMm,
}: {
  cx: number
  cy: number
  design: Design
  power: number
  index: number
  fill: string
  label: string
  tone: string
  edgeMm: number
}) {
  const xs = 3.1
  const ys = 7.4
  const half = 34
  const { front } = surfaces(design, power)
  const pts: [number, number][] = []
  const back: [number, number][] = []
  for (let x = -half; x <= half; x += 2) {
    const sF = sagAt(front, index, Math.abs(x))
    const t = thicknessAt(design, power, index, Math.abs(x))
    pts.push([cx + x * xs, cy - sF * ys])
    back.push([cx + x * xs, cy - sF * ys + t * ys])
  }
  const top = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const bot = back
    .slice()
    .reverse()
    .map((p) => `L${p[0].toFixed(1)} ${p[1].toFixed(1)}`)
    .join(' ')

  const edgeY = back[back.length - 1][1]

  return (
    <g>
      <path d={`${top} ${bot} Z`} fill={fill} stroke="rgba(255,255,255,.35)" strokeWidth="1" />
      <line x1={cx - half * xs} y1={cy} x2={cx + half * xs} y2={cy} stroke="rgba(255,255,255,.18)" strokeDasharray="4 5" />
      <line x1={cx + half * xs + 6} y1={cy} x2={cx + half * xs + 6} y2={edgeY} stroke={tone} strokeWidth="1.4" />
      <text x={cx + half * xs + 11} y={(cy + edgeY) / 2 + 4} fill={tone} fontSize="11.5" fontWeight="800">
        {edgeMm.toFixed(1)}mm
      </text>
      <text x={cx} y={cy + 92} textAnchor="middle" fill="rgba(255,255,255,.9)" fontSize="13" fontWeight="800">
        {label}
      </text>
      <text x={cx} y={cy + 110} textAnchor="middle" fill="rgba(255,255,255,.45)" fontSize="11">
        가장자리 기준
      </text>
    </g>
  )
}
