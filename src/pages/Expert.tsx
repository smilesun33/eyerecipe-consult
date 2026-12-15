import { useEffect, useRef, useState } from 'react'
import { ConsultationChrome, HomeLink } from '../components/shell'
import { Heatmap, HeatLegend } from '../components/vision'
import { GRADES, gradeBy, type GradeKey } from '../data/matrix'
import { useConsult, fmtPower } from '../lib/consult'
import { useImage } from '../lib/hooks'
import { Slider, Icon } from '../ui'
import { asset } from '../lib/asset'

type SceneKey = 'city' | 'fish' | 'grid'

const SCENES: { key: SceneKey; label: string; icon: string; src?: string }[] = [
  { key: 'city', label: '도시', icon: 'home', src: 'images/skyline.jpg' },
  { key: 'fish', label: '낚시', icon: 'target', src: 'images/polar-fish.jpg' },
  { key: 'grid', label: '모눈종이', icon: 'grid' },
]

const INDEX_CHIPS = [1.5, 1.56, 1.6, 1.67, 1.74]

export default function Expert({ go }: { go: (p: string) => void }) {
  const { rx } = useConsult()
  const [scene, setScene] = useState<SceneKey>('city')
  const [index, setIndex] = useState(1.6)
  const [grade, setGrade] = useState<GradeKey>('custom')
  const [sph, setSph] = useState(rx.cur.r.sph ?? -1.25)
  const [cyl, setCyl] = useState(rx.cur.r.cyl ?? 0)
  const [axis, setAxis] = useState(rx.cur.r.axis ?? 180)
  const [add, setAdd] = useState(rx.cur.r.add ?? 0)
  const [lensOn, setLensOn] = useState(true)
  const [distort, setDistort] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const cityImg = useImage(asset('images/skyline.jpg'))
  const fishImg = useImage(asset('images/polar-fish.jpg'))

  useEffect(() => {
    const src = SCENES.find((s) => s.key === scene)?.src
    const img = scene === 'fish' ? fishImg : cityImg
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return

    const paint = () => {
      const W = wrap.clientWidth
      const H = wrap.clientHeight
      if (W < 10 || H < 10) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      const k = Math.min(1, Math.abs(sph) / 7) + Math.abs(cyl) * 0.05
      const blurPx = 1.2 + k * 7.5
      const cx = W * 0.5
      const cy = H * 0.5
      const R = Math.min(W, H) * 0.36

      if (scene === 'grid') {
        paintGrid(ctx, W, H, cx, cy, R, k, add, lensOn)
      } else {
        const drawable = img
        if (drawable && drawable.complete && drawable.naturalWidth > 0) {
          const base = document.createElement('canvas')
          base.width = Math.round(W * dpr)
          base.height = Math.round(H * dpr)
          const bctx = base.getContext('2d')!
          const scale = Math.max(base.width / drawable.naturalWidth, base.height / drawable.naturalHeight)
          const w = drawable.naturalWidth * scale
          const h = drawable.naturalHeight * scale
          bctx.drawImage(drawable, (base.width - w) / 2, (base.height - h) / 2, w, h)

          const blurred = document.createElement('canvas')
          blurred.width = base.width
          blurred.height = base.height
          const blctx = blurred.getContext('2d')!
          blctx.filter = `blur(${blurPx * dpr}px)`
          blctx.drawImage(base, 0, 0)
          blctx.filter = 'none'

          ctx.drawImage(blurred, 0, 0, W, H)
          if (lensOn) {
            ctx.save()
            ctx.beginPath()
            ctx.arc(cx, cy, R, 0, Math.PI * 2)
            ctx.clip()
            ctx.drawImage(base, 0, 0, W, H)
            // 렌즈 안쪽 유리 느낌
            const sheen = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R)
            sheen.addColorStop(0, 'rgba(255,255,255,.20)')
            sheen.addColorStop(0.45, 'rgba(255,255,255,0)')
            sheen.addColorStop(1, 'rgba(120,160,220,.14)')
            ctx.fillStyle = sheen
            ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
            ctx.restore()
          }
        }
      }

      // 렌즈 테두리 + 라벨
      if (lensOn) {
        ctx.beginPath()
        ctx.arc(cx, cy, R, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(255,255,255,.55)'
        ctx.lineWidth = 1.5
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(cx, cy, R * 0.02, 0, Math.PI * 2)
        ctx.strokeStyle = 'rgba(255,255,255,.25)'
        ctx.stroke()
      }

      if (distort) {
        const img2 = ctx.getImageData(0, 0, canvas.width, canvas.height)
        // 히트맵 대신 반투명 오버레이는 DOM으로 얹습니다 (해상도·성능).
        void img2
      }
    }

    paint()
    const ro = new ResizeObserver(paint)
    if (wrapRef.current) ro.observe(wrapRef.current)
    return () => ro.disconnect()
  }, [scene, sph, cyl, axis, add, lensOn, distort, cityImg, fishImg])

  return (
    <div className="min-h-[100svh] bg-[#0b1220]">
      <ConsultationChrome rx={rx} go={go}>
        <button onClick={() => go('#/matrix?cat=single-general')} className="focus-ring inline-flex items-center gap-1 rounded-full bg-[#121c2c] px-3 py-1.5 text-[11.5px] font-bold text-white">
          <Icon name="left" size={13} /> 처음으로
        </button>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-1 sm:flex">
            {INDEX_CHIPS.map((i) => (
              <button
                key={i}
                onClick={() => setIndex(i)}
                className="focus-ring rounded-full px-2.5 py-1.5 text-[11px] font-bold"
                style={{ background: index === i ? '#0072ef' : 'rgba(255,255,255,.1)', color: index === i ? '#fff' : 'rgba(255,255,255,.7)' }}
              >
                {i.toFixed(2)}
              </button>
            ))}
          </div>
          <span className="rounded-full bg-[#0072ef] px-3 py-1.5 text-[11px] font-bold text-white">단초점 렌즈</span>
        </div>
      </ConsultationChrome>

      <div className="relative">
        <div ref={wrapRef} className="relative h-[52svh] min-h-[280px] w-full overflow-hidden bg-[#101a2b] sm:h-[58svh]">
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
          {distort && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="opacity-80 mix-blend-screen">
                <Heatmap grade={grade} sph={sph} size={Math.min(320, 260)} />
              </div>
            </div>
          )}
          {/* 장면 · 등급 */}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {SCENES.map((s) => (
              <button
                key={s.key}
                onClick={() => setScene(s.key)}
                className="focus-ring flex h-10 w-10 items-center justify-center rounded-full text-white shadow-lg"
                style={{ background: scene === s.key ? '#f0a12a' : 'rgba(15,26,43,.62)', backdropFilter: 'blur(6px)' }}
                title={s.label}
              >
                <Icon name={s.icon} size={18} />
              </button>
            ))}
          </div>
          <div className="absolute right-3 top-3 flex flex-col gap-1.5">
            {GRADES.map((g) => (
              <button
                key={g.key}
                onClick={() => setGrade(g.key)}
                className="focus-ring rounded-full px-3 py-1.5 text-[11px] font-bold"
                style={{ background: grade === g.key ? 'rgba(255,255,255,.92)' : 'rgba(15,26,43,.55)', color: grade === g.key ? '#0f1e33' : 'rgba(255,255,255,.75)' }}
              >
                {g.label}
              </button>
            ))}
          </div>
          <div className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-bold text-white/90 backdrop-blur">
            {lensOn ? `${index.toFixed(2)} / ${gradeBy(grade).label}` : '렌즈 없음'}
          </div>
        </div>

        {/* 컨트롤 */}
        <div className="border-t border-white/10 bg-[#0f1a2b] px-3 pb-5 pt-3 sm:px-6">
          <div className="mx-auto max-w-[1100px]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setLensOn(true)}
                className="focus-ring rounded-full bg-[#22a06b] px-3.5 py-1.5 text-[11.5px] font-extrabold text-white"
              >
                렌즈 추가
              </button>
              <button
                onClick={() => setLensOn(false)}
                className="focus-ring rounded-full bg-[#d9483b] px-3.5 py-1.5 text-[11.5px] font-extrabold text-white"
              >
                렌즈 제거
              </button>
              <button
                onClick={() => setDistort((v) => !v)}
                className="focus-ring rounded-full px-3.5 py-1.5 text-[11.5px] font-bold"
                style={{ background: distort ? '#0072ef' : 'rgba(255,255,255,.12)', color: '#fff' }}
              >
                왜곡 분석
              </button>
              <div className="ml-auto hidden sm:block">
                <HeatLegend />
              </div>
            </div>

            <div
              className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2"
              style={{ ['--ink' as string]: '#ffffff', ['--sub' as string]: 'rgba(255,255,255,.62)', ['--sub-2' as string]: 'rgba(255,255,255,.4)' }}
            >
              <div className="[&_.rng]:accent-[#0072ef]">
                <Slider label="Sph" value={sph} min={-10} max={4} step={0.25} display={`${sph.toFixed(2)} D`} onChange={setSph} minLabel="−10" maxLabel="+4" />
              </div>
              <Slider label="Cyl" value={cyl} min={-6} max={0} step={0.25} display={`${cyl.toFixed(2)} D`} onChange={setCyl} minLabel="−6" maxLabel="0" />
              <Slider label="Axis" value={axis} min={0} max={180} step={1} display={`${axis}°`} onChange={setAxis} minLabel="0" maxLabel="180" />
              <Slider label="ADD" value={add} min={0} max={4} step={0.25} display={`+${add.toFixed(2)}`} onChange={setAdd} minLabel="0" maxLabel="+4" />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/70">
              <span className="mono">
                {fmtPower(sph)} D / Cyl {fmtPower(cyl)} / Ax {axis}°{add > 0 ? ` / ADD +${add.toFixed(2)}` : ''}
              </span>
              <button onClick={() => go('#/matrix?cat=single-general')} className="focus-ring rounded-full border border-white/25 px-3 py-1 text-[11px] font-bold text-white/85">
                이 도수로 가격표 보기
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* --------------------------------- 격자 장면 -------------------------------- */

function paintGrid(ctx: CanvasRenderingContext2D, W: number, H: number, cx: number, cy: number, R: number, k: number, add: number, lensOn: boolean) {
  ctx.fillStyle = '#f7f9fc'
  ctx.fillRect(0, 0, W, H)

  const drawLines = (alpha: number, warp: (x: number, y: number) => [number, number], lineWidth: number, color: string) => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = color
    ctx.lineWidth = lineWidth
    const gap = 34
    for (let x = gap / 2; x < W; x += gap) {
      ctx.beginPath()
      for (let y = 0; y <= H; y += 6) {
        const [dx, dy] = warp(x, y)
        if (y === 0) ctx.moveTo(dx, dy)
        else ctx.lineTo(dx, dy)
      }
      ctx.stroke()
    }
    for (let y = gap / 2; y < H; y += gap) {
      ctx.beginPath()
      for (let x = 0; x <= W; x += 6) {
        const [dx, dy] = warp(x, y)
        if (x === 0) ctx.moveTo(dx, dy)
        else ctx.lineTo(dx, dy)
      }
      ctx.stroke()
    }
    ctx.restore()
  }

  // 바깥(렌즈 없이 보는 세상) — 강한 배럴 왜곡
  const strength = 0.16 + k * 0.5
  drawLines(1, (x, y) => {
    const nx = (x - cx) / (W / 2)
    const ny = (y - cy) / (H / 2)
    const r2 = nx * nx + ny * ny
    if (lensOn) {
      const d = Math.hypot(x - cx, y - cy)
      if (d < R) return [x, y]
    }
    const s = 1 - strength * r2 * 0.55
    return [cx + (x - cx) * s, cy + (y - cy) * s]
  }, 1.1, '#9fb3cc')

  if (lensOn) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
    // 렌즈 안쪽 — 중심은 그대로, 가장자리는 살짝 핀쿠션 + ADD 근거리 확대
    drawLines(1, (x, y) => {
      const dx = (x - cx) / R
      const dy = (y - cy) / R
      const r2 = dx * dx + dy * dy
      const pincushion = 0.035 + k * 0.09
      const near = add * 0.035 * Math.max(0, (y - cy) / R)
      const s = 1 + pincushion * r2 - near
      return [cx + (x - cx) * s, cy + (y - cy) * s]
    }, 1, '#5f7590')
    ctx.restore()
    ctx.beginPath()
    ctx.arc(cx, cy, R, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(90,120,160,.5)'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }
}
