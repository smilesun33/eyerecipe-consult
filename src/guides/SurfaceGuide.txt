import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, distort, lensBase, lensMinify, lensSheen, peripheralSoften, type LensRegion } from '../lib/imaging'
import { edgeThickness, eyeShrink, fieldOfView, minifyStrength, sagAt, surfaces, thicknessAt } from '../lib/optics'
import { Slider, Seg, Icon } from '../ui'
import { asset } from '../lib/asset'

type Design = 'spherical' | 'aspheric' | 'double'
type Tab = 'edge' | 'grid' | 'eye' | 'thick' | 'triple'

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

  /* --------------------------------- grid ---------------------------------- */
  const gridRender = (d: Design) => (ctx: CanvasRenderingContext2D, W: number, H: number) => {
    const cx = W / 2
    const cy = H / 2
    const R = Math.min(W, H) * 0.45
    ctx.fillStyle = '#0b0e13'
    ctx.fillRect(0, 0, W, H)
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.clip()
    const bg = ctx.createRadialGradient(cx, cy - R * 0.2, R * 0.1, cx, cy, R)
    bg.addColorStop(0, '#1c2431')
    bg.addColorStop(1, '#0b0e13')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)

    // 구면은 가장자리로 갈수록 격자가 안쪽으로 휘고, 양면비구면은 거의 곧게 유지됩니다.
    const k = d === 'spherical' ? 0.42 : d === 'aspheric' ? 0.12 : 0.04
    const warp = (x: number, y: number): [number, number] => {
      const dx = x - cx
      const dy = y - cy
      const r = Math.hypot(dx, dy) / R
      const f = 1 - k * Math.pow(Math.min(1, r), 3)
      return [cx + dx * f, cy + dy * f]
    }
    const step = W * 0.062
    ctx.strokeStyle = 'rgba(147,197,253,.9)'
    ctx.lineWidth = Math.max(1, W * 0.0016)
    for (let x = cx - R - step; x <= cx + R + step; x += step) {
      ctx.beginPath()
      for (let y = cy - R; y <= cy + R; y += R / 26) {
        const [px, py] = warp(x, y)
        if (y <= cy - R + 0.1) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
    }
    for (let y = cy - R - step; y <= cy + R + step; y += step) {
      ctx.beginPath()
      for (let x = cx - R; x <= cx + R; x += R / 26) {
        const [px, py] = warp(x, y)
        if (x <= cx - R + 0.1) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
    }
    ctx.restore()
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255,255,255,.85)'
    ctx.lineWidth = Math.max(2, W * 0.004)
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,.7)'
    ctx.font = `800 ${Math.round(W * 0.022)}px -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
    ctx.fillText(d === 'spherical' ? '구면 — 가장자리로 갈수록 휨' : `${DESIGN_LABEL[d]} — 끝까지 곧게`, W * 0.03, H * 0.955)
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
            { value: 'grid', label: '격자 왜곡' },
            { value: 'eye', label: '눈 크기' },
            { value: 'thick', label: '두께' },
            { value: 'triple', label: '3단 비교' },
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
        tab === 'triple' ? (
          <div className="grid gap-2 sm:grid-cols-3">
            {(['spherical', 'aspheric', 'double'] as Design[]).map((d, i) => (
              <div key={d} className="relative overflow-hidden rounded-[14px] bg-[var(--media)]" style={{ aspectRatio: '4 / 3' }}>
                <SceneCanvas src={asset('images/lines.jpg')} render={edgeRender(d)} version={`tri-${d}-${power}`} />
                <span className="media-tag" style={{ left: 10 }}>
                  {DESIGN_LABEL[d]}
                </span>
                <span
                  className="absolute bottom-2 left-2 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold"
                  style={{
                    background: i === 2 ? 'rgba(255,255,255,.94)' : 'rgba(10,13,18,.55)',
                    color: i === 2 ? '#14161a' : '#fff',
                  }}
                >
                  왜곡 {['큼', '보통', '적음'][i]}
                </span>
              </div>
            ))}
            <p className="text-[11px] leading-relaxed text-[var(--sub-2)] sm:col-span-3">
              같은 장면·같은 도수에서 앞면만 다듬은 비구면, 앞뒤를 모두 다듬은 양면비구면 순으로 주변부 수직선이 덜 휩니다(시뮬레이션).
            </p>
          </div>
        ) : tab === 'thick' ? (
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
        ) : tab === 'grid' ? (
          <SplitStage
            before={<SceneCanvas src={asset('images/lines.jpg')} render={gridRender('spherical')} version="grid-s" />}
            after={<SceneCanvas src={asset('images/lines.jpg')} render={gridRender(design)} version={`grid-${version}`} />}
            beforeLabel="구면렌즈"
            afterLabel={DESIGN_LABEL[design]}
            footnote="같은 격자를 렌즈로 봤을 때 — 구면은 가장자리 격자가 안쪽으로 휘고, 양면비구면은 끝까지 곧게 남습니다."
          />
        ) : tab === 'edge' ? (
          <SplitStage
            aspect={16 / 9}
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
                aspect={4 / 3}
            footnote={`같은 도수에서 눈과 볼이 렌즈 안쪽으로 눌려 보이는 정도 — 구면 ${eyeShrink('spherical', power, index)}% · ${DESIGN_LABEL[design]} ${eyeShrink(design, power, index)}% (시뮬레이션).`}
          />
        )
      }
      controls={controls}
      extra={
        <div className="grid gap-3">
        <div className="rounded-[16px] border border-[var(--line)] bg-white p-3.5 sm:p-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">DOUBLE ASPHERIC</div>
              <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">더 얇고, 더 가벼운 렌즈</div>
            </div>
            <span className="tag tag-blue">두께 −16% · 무게 −11%</span>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--sub)]">
            전면 비구면·후면 아토릭 설계로 일반 렌즈보다 16% 더 얇고 11% 더 가볍습니다. 고도근시에서 눈이 작아 보이고 얼굴 윤곽이 꺾이는 현상이 줄고, 주변부 수직선 왜곡과 수차가 줄어 장시간 착용에도 피로가 낮습니다.
          </p>
          <div className="mt-2.5 grid gap-1.5">
            {([
              ['일반 구면', 6.8, '#c3cad3'],
              ['일반 비구면', 6.7, '#b9c2cc'],
              ['양면 비구면', 5.7, '#1f4e8c'],
            ] as [string, number, string][]).map(([label, mm, color]) => (
              <div key={label} className="flex items-center gap-2">
                <span className="w-[70px] shrink-0 text-[10.5px] font-extrabold text-[var(--sub)]">{label}</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#eef1f5]">
                  <span className="block h-full rounded-full" style={{ width: `${(mm / 6.8) * 100}%`, background: color }} />
                </span>
                <span className="mono w-[46px] text-right text-[11px] font-extrabold text-[var(--ink)]">{mm.toFixed(1)}mm</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed text-[var(--sub-2)]">
            카탈로그 대표 예시(같은 도수·재질) 가장자리 두께 6.8 → 6.7 → 5.7mm. 실제 두께는 도수·굴절률·렌즈 지름에 따라 달라집니다.
          </p>
        </div>

        {/* 양면비구면 장점 4 */}
        <div className="rounded-[16px] border border-[var(--line)] bg-white p-3.5 sm:p-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">WHY DOUBLE ASPHERIC</div>
              <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">양면을 모두 다듬으면 달라지는 것</div>
            </div>
            <span className="tag tag-gray">앞면 + 뒷면 설계</span>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              {
                t: '최고의 선명도',
                d: '주변부 왜곡이 거의 없어, 실제 사물의 크기가 거의 그대로 보입니다.',
                icon: 'target',
              },
              {
                t: '극강의 얇기',
                d: '같은 굴절률(예: 1.67)이라도 구면은 물론 일반 비구면보다도 훨씬 얇습니다.',
                icon: 'layers',
              },
              {
                t: '미용적 우수성',
                d: '안경을 벗었을 때 얼굴 라인이 꺾여 보이는 현상이 가장 적습니다.',
                icon: 'user',
              },
              {
                t: '빠른 적응',
                d: '두꺼운 렌즈·동공거리 때문에 생기던 어지러움이 현저히 줄어듭니다.',
                icon: 'clock',
              },
            ].map((a) => (
              <div key={a.t} className="rounded-[12px] bg-[#fafbfc] p-3">
                <div className="flex items-center gap-1.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[7px] bg-[var(--brand-soft)] text-[var(--brand-ink)]">
                    <Icon name={a.icon} size={13} />
                  </span>
                  <span className="text-[12.5px] font-extrabold">{a.t}</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--sub)]">{a.d}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 추천 대상 */}
        <div className="rounded-[16px] border border-[#e8d9a8] bg-[#fdf9ec] p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5">
            <Icon name="target" size={14} className="text-[#8a6d1f]" />
            <span className="text-[12.5px] font-extrabold text-[#6b5416]">이런 분께 강력 추천</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {['고도근시', '고도난시', '렌즈가 두꺼워 고민', '눈이 작아 보여 고민', '미용을 중요하게 여김'].map((t) => (
              <span key={t} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#6b5416] ring-1 ring-[#e8d9a8]">
                {t}
              </span>
            ))}
          </div>
        </div>
        </div>
      }
      facts={[
        { label: '가장자리 두께', value: `${edge.toFixed(1)}mm` },
        { label: '눈 축소', value: `${eyeShrink(design, power, index)}%` },
        { label: '편한 시야', value: `${fieldOfView(design, power)}%` },
      ]}
      notes={[
        {
          title: '양면비구면이란',
          body: '렌즈의 양면을 모두 평평하게 깎아내어(전면 비구면 + 후면 아토릭) 두께와 왜곡을 최소화한 설계입니다. 앞면만 다듬는 일반 비구면과 달리, 뒤쪽에서 들어오는 빛까지 함께 잡습니다.',
          tone: 'brand',
        },
        {
          title: '구면 → 비구면 → 양면비구면(마이옵시)',
          body: '앞면을 다듬으면 가장자리 왜곡과 두께가 줄고, 뒷면까지 다듬은 니콘 마이옵시는 눈이 작아 보이는 정도까지 줄입니다. 같은 도수에서도 결과가 다릅니다.',
          tone: 'brand',
        },
        {
          title: '숫자로 보면',
          body: `-6.00D 기준 가장자리 두께가 구면 약 ${edgeSphere.toFixed(1)}mm에서 ${DESIGN_LABEL[design]} ${edge.toFixed(1)}mm로 줄어듭니다. 양면비구면은 일반 렌즈보다 최대 16% 얇고 11% 가볍습니다(카탈로그 6.8→5.7mm 예시).`,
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
