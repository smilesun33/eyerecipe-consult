import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { distort, fitCover, lensBase, makeCanvas } from '../lib/imaging'
import { edgeThickness, eyeShrink, fieldOfView, sagAt, surfaces, thicknessAt } from '../lib/optics'
import { EYE_LENS, type Poly } from '../data/lensShapes'
import { Slider, Seg, Icon } from '../ui'
import { asset } from '../lib/asset'

type Design = 'spherical' | 'aspheric' | 'double'
type Tab = 'edge' | 'grid' | 'eye' | 'thick' | 'triple'

const DESIGN_LABEL: Record<Design, string> = { spherical: '구면', aspheric: '비구면', double: '양면비구면' }

/** 주변부·격자 휨 정도 (앞면 곡률만 다듬는 비구면, 앞뒤를 다듬는 양면비구면 순으로 줄어듭니다) */
const K_EDGE: Record<Design, number> = { spherical: 0.40, aspheric: 0.22, double: 0.085 }
/** 안경 안에서 눈·얼굴이 작아 보이는 정도 — 양면비구면은 가장자리까지 거의 그대로입니다. */
const K_EYE: Record<Design, number> = { spherical: 0.22, aspheric: 0.11, double: 0.028 }

/** 도시 사진 위에 얹는 안경 렌즈 두 개 (사진 기준 정규화 좌표) */
const WIN_L = { cx: 0.292, cy: 0.5, rx: 0.183, ry: 0.244 }
const WIN_R = { cx: 0.708, cy: 0.5, rx: 0.183, ry: 0.244 }

type Ell = { cx: number; cy: number; rx: number; ry: number }
type Pt = [number, number]

const scalePoly = (poly: Poly, dw: number, dh: number, dx: number, dy: number): Pt[] =>
  poly.map(([x, y]) => [dx + x * dw, dy + y * dh])

const polyPath = (ctx: CanvasRenderingContext2D, pts: Pt[]) => {
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath()
}

const ellPath = (ctx: CanvasRenderingContext2D, e: Ell, W: number, H: number) => {
  ctx.beginPath()
  ctx.ellipse(e.cx * W, e.cy * H, e.rx * W, e.ry * H, 0, 0, Math.PI * 2)
}

/** 원본 테(림)만 남긴 캔버스 — 왜곡한 뒤 테를 원본 픽셀로 되돌려 놓습니다. */
const rimFrom = (base: HTMLCanvasElement, ptsList: Pt[][], width: number) => {
  const { c, ctx } = makeCanvas(base.width, base.height)
  ctx.drawImage(base, 0, 0)
  const ring = makeCanvas(base.width, base.height)
  ring.ctx.save()
  ring.ctx.strokeStyle = '#fff'
  ring.ctx.lineJoin = 'round'
  ring.ctx.lineWidth = width
  for (const pts of ptsList) {
    polyPath(ring.ctx, pts)
    ring.ctx.stroke()
  }
  ring.ctx.restore()
  ctx.globalCompositeOperation = 'destination-in'
  ctx.drawImage(ring.c, 0, 0)
  return c
}

export default function SurfaceGuide({ go }: { go: (p: string) => void }) {
  const [tab, setTab] = useState<Tab>('edge')
  const [design, setDesign] = useState<Design>('double')
  const [power, setPower] = useState(-6)
  const [index, setIndex] = useState(1.6)

  const version = `${tab}-${design}-${power}-${index}`

  /* ------------------------------ 눈 크기 · 얼굴선 ------------------------------ */
  /* 구면은 눈과 볼이 렌즈 안쪽으로 압축되어 테 안쪽에서 얼굴선이 계단처럼 꺾이고,
     양면비구면은 가장자리까지 배율이 거의 같아 눈 크기와 얼굴선이 그대로 이어집니다. */
  const eyeRender = (d: Design) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    ctx.drawImage(base, 0, 0)

    const { dx, dy, dw, dh } = fitCover(img.naturalWidth, img.naturalHeight, W, H)
    const lens = scalePoly(EYE_LENS[0], dw, dh, dx, dy)
    const xs = lens.map((q) => q[0])
    const ys = lens.map((q) => q[1])
    const b = { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
    const cx = (b.x0 + b.x1) / 2
    const cy = (b.y0 + b.y1) / 2
    const R = Math.min(b.x1 - b.x0, b.y1 - b.y0) / 2
    const k = K_EYE[d] * (Math.abs(power) / 6)

    if (k > 0.004) {
      // 테에서는 배율이 1, 가운데로 갈수록 압축 — 눈과 눈꺼풀·눈썹이 안쪽으로 몰립니다.
      const warped = distort(base, W, H, (u, v) => {
        const px = u * W
        const py = v * H
        const ddx = px - cx
        const ddy = py - cy
        const r = Math.hypot(ddx, ddy) / R
        if (r >= 1) return [u, v]
        const f = 1 + k * (1 - Math.pow(r, 1.6))
        return [(cx + ddx * f) / W, (cy + ddy * f) / H]
      })
      ctx.save()
      polyPath(ctx, lens)
      ctx.clip()
      ctx.drawImage(warped, 0, 0)
      ctx.restore()
    }

    // 렌즈 유리 느낌의 얇은 반사광
    ctx.save()
    polyPath(ctx, lens)
    ctx.clip()
    const g = ctx.createLinearGradient(b.x0, b.y0, b.x1, b.y1)
    g.addColorStop(0, 'rgba(255,255,255,0.08)')
    g.addColorStop(0.42, 'rgba(255,255,255,0.015)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0)
    ctx.restore()
  }

  /* ------------------------------ 주변부 왜곡 (도시) ------------------------------ */
  /* 렌즈 안쪽에서만 바깥으로 갈수록 크게 확대해 샘플링합니다 — 도시의 수직선이 테 쪽으로 갈수록 휩니다. */
  const edgeRender = (d: Design, solo = false) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    ctx.drawImage(base, 0, 0)

    const k = K_EDGE[d] * (Math.abs(power) / 6)
    // 3단 비교에서는 한 패널에 렌즈 하나를 크게 놓아 휨이 잘 보이게 합니다.
    const wins = solo ? [{ cx: 0.5, cy: 0.5, rx: 0.29, ry: 0.39 }] : [WIN_L, WIN_R]
    const warped = distort(base, W, H, (u, v) => {
      for (const e of wins) {
        const dx2 = (u - e.cx) / e.rx
        const dy2 = (v - e.cy) / e.ry
        const r = Math.hypot(dx2, dy2)
        if (r >= 1) continue
        const f = 1 + k * Math.pow(r, 2.4)
        return [e.cx + dx2 * f * e.rx, e.cy + dy2 * f * e.ry]
      }
      return [u, v]
    })

    // 렌즈 밖은 살짝 가라앉혀 렌즈 안쪽 비교가 눈에 들어오게
    ctx.save()
    ctx.fillStyle = 'rgba(8,11,16,0.42)'
    ctx.beginPath()
    ctx.rect(0, 0, W, H)
    for (const e of wins) {
      ctx.moveTo(e.cx * W + e.rx * W, e.cy * H)
      ctx.ellipse(e.cx * W, e.cy * H, e.rx * W, e.ry * H, 0, 0, Math.PI * 2, true)
    }
    ctx.fill('evenodd')
    ctx.restore()

    ctx.save()
    for (const e of wins) {
      ellPath(ctx, e, W, H)
      ctx.clip()
      ctx.drawImage(warped, 0, 0)
    }
    ctx.restore()

    // 테
    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'
    ctx.lineWidth = Math.max(1.6, W * 0.0032)
    for (const e of wins) {
      ellPath(ctx, e, W, H)
      ctx.stroke()
    }
    if (!solo) {
      ctx.beginPath()
      ctx.moveTo((WIN_L.cx + WIN_L.rx) * W, WIN_L.cy * H)
      ctx.lineTo((WIN_R.cx - WIN_R.rx) * W, WIN_R.cy * H)
      ctx.stroke()
    }
    ctx.restore()

    ctx.save()
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'
    ctx.lineWidth = Math.max(2.4, W * 0.006)
    for (const e of wins) {
      ellPath(ctx, e, W, H)
      ctx.stroke()
    }
    ctx.restore()
  }

  /* --------------------------------- 격자 왜곡 --------------------------------- */
  const gridRender = (d: Design) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    ctx.drawImage(base, 0, 0)

    const cx = W / 2
    const cy = H / 2
    const R = Math.min(W, H) * 0.45
    const k = d === 'spherical' ? 0.44 : d === 'aspheric' ? 0.2 : 0.05
    const kk = k * (Math.abs(power) / 6)

    const warped = distort(base, W, H, (u, v) => {
      const px = u * W
      const py = v * H
      const ddx = px - cx
      const ddy = py - cy
      const r = Math.hypot(ddx, ddy) / R
      if (r >= 1) return [u, v]
      const f = 1 + kk * Math.pow(r, 2.2)
      return [(cx + ddx * f) / W, (cy + ddy * f) / H]
    })

    // 렌즈 밖은 어둡게
    ctx.save()
    ctx.fillStyle = 'rgba(8,11,16,0.5)'
    ctx.beginPath()
    ctx.rect(0, 0, W, H)
    ctx.moveTo(cx + R, cy)
    ctx.ellipse(cx, cy, R, R, 0, 0, Math.PI * 2, true)
    ctx.fill('evenodd')
    ctx.restore()

    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(warped, 0, 0)

    // 격자 — 같은 왜곡으로 함께 휩니다.
    const warpPt = (x: number, y: number): Pt => {
      const ddx = x - cx
      const ddy = y - cy
      const r = Math.hypot(ddx, ddy) / R
      if (r >= 1) return [x, y]
      const f = 1 + kk * Math.pow(r, 2.2)
      return [cx + ddx * f, cy + ddy * f]
    }
    const step = W * 0.078
    ctx.strokeStyle = 'rgba(255,255,255,0.72)'
    ctx.lineWidth = Math.max(1, W * 0.0017)
    for (let x = cx - R; x <= cx + R + 0.5; x += step) {
      ctx.beginPath()
      for (let y = cy - R; y <= cy + R; y += R / 30) {
        const [px, py] = warpPt(x, y)
        if (y <= cy - R + 0.01) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
    }
    for (let y = cy - R; y <= cy + R + 0.5; y += step) {
      ctx.beginPath()
      for (let x = cx - R; x <= cx + R; x += R / 30) {
        const [px, py] = warpPt(x, y)
        if (x <= cx - R + 0.01) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.stroke()
    }
    ctx.restore()

    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'
    ctx.lineWidth = Math.max(2, W * 0.004)
    ctx.stroke()
  }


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
                <SceneCanvas src={asset('images/skyline.jpg')} render={edgeRender(d, true)} version={`tri-${d}-${power}`} />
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
            before={<SceneCanvas src={asset('images/corridor.jpg')} render={gridRender('spherical')} version="grid-s" />}
            after={<SceneCanvas src={asset('images/corridor.jpg')} render={gridRender(design)} version={`grid-${version}`} />}
            beforeLabel="구면렌즈"
            afterLabel={DESIGN_LABEL[design]}
            footnote="같은 격자를 렌즈로 봤을 때 — 구면은 가장자리 격자가 안쪽으로 휘고, 양면비구면은 끝까지 곧게 남습니다."
          />
        ) : tab === 'edge' ? (
          <SplitStage
            before={<SceneCanvas src={asset('images/skyline.jpg')} render={edgeRender('spherical')} version={`edge-b-${power}`} />}
            after={<SceneCanvas src={asset('images/skyline.jpg')} render={edgeRender(design)} version={`edge-a-${version}`} />}
            beforeLabel="구면"
            afterLabel={DESIGN_LABEL[design]}
            footnote="건물 라인이 렌즈 가장자리로 갈수록 휘고 흐려지는 정도를 비교합니다(과장된 시뮬레이션)."
          />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { d: 'spherical' as Design, tag: '구면' },
              { d: design, tag: DESIGN_LABEL[design] },
            ].map((p, i) => (
              <div key={p.tag} className="relative overflow-hidden rounded-[16px] bg-[var(--media)]" style={{ aspectRatio: '4 / 3' }}>
                <SceneCanvas src={asset('images/eye-model.jpg')} render={eyeRender(p.d)} version={`eye-${p.d}-${power}-`} />
                <span className="media-tag" style={{ left: 12 }}>
                  {p.tag}
                </span>
                <span
                  className="absolute bottom-3 left-3 rounded-full px-3 py-1 text-[11px] font-extrabold"
                  style={{
                    background: i === 0 ? 'rgba(10,13,18,.55)' : 'rgba(255,255,255,.94)',
                    color: i === 0 ? '#fff' : '#14161a',
                  }}
                >
                  눈 축소 {eyeShrink(p.d, power, index)}%
                </span>
              </div>
            ))}
            <p className="text-[11px] leading-relaxed text-[var(--sub-2)] sm:col-span-2">
              같은 도수·같은 사진입니다. 구면은 눈과 볼이 렌즈 안쪽으로 눌려 눈이 작아 보이고 테 안쪽에서 얼굴선이 꺾이며, {DESIGN_LABEL[design]}은 눈 크기와 얼굴선이 그대로
              이어집니다 — 구면 {eyeShrink('spherical', power, index)}% · {DESIGN_LABEL[design]} {eyeShrink(design, power, index)}% (시뮬레이션).
            </p>
          </div>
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
