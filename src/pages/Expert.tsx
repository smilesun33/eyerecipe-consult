import { useEffect, useMemo, useRef, useState } from 'react'
import { ConsultationChrome } from '../components/shell'
import { Heatmap, HeatLegend } from '../components/vision'
import { GRADES, gradeBy, lineByName, priceAt, wonFull, type GradeKey } from '../data/matrix'
import { FOCUS_LABEL, hashParams, presetFor, type LinePreset } from '../data/linePresets'
import { distortLabel, opticsOf, sharpPercent, type ViewOptics } from '../lib/optics'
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

/** 품목을 눌러 들어왔을 때의 초기 상태 — 주소(`#/expert?index=&grade=&line=`)에서 읽습니다. */
type Init = {
  scene: SceneKey
  index: number
  grade: GradeKey
  sph: number
  cyl: number
  axis: number
  add: number
  lineName: string | null
  preset: LinePreset | null
}

function readInit(hash: string, rxR: { sph?: number | null; cyl?: number | null; axis?: number | null; add?: number | null }): Init {
  const p = hashParams(hash)
  const lineName = p.get('line')
  const preset = presetFor(lineName)

  const wantIndex = Number(p.get('index') ?? preset?.index ?? NaN)
  const index = INDEX_CHIPS.reduce(
    (a, b) => (Number.isFinite(wantIndex) && Math.abs(b - wantIndex) < Math.abs(a - wantIndex) ? b : a),
    1.6,
  )
  const gradeParam = p.get('grade') as GradeKey | null
  const grade: GradeKey = GRADES.some((g) => g.key === gradeParam) ? (gradeParam as GradeKey) : preset?.grade ?? 'custom'

  const sphParam = Number(p.get('sph') ?? preset?.sph ?? rxR.sph ?? -1.25)
  const addParam = Number(p.get('add') ?? preset?.add ?? rxR.add ?? 0)

  return {
    scene: (p.get('scene') as SceneKey) === 'grid' ? 'grid' : 'city',
    index,
    grade,
    sph: Math.max(-10, Math.min(4, Number.isFinite(sphParam) ? sphParam : -1.25)),
    cyl: Math.max(-6, Math.min(0, Number(rxR.cyl ?? 0))),
    axis: Number(rxR.axis ?? 180),
    add: Math.max(0, Math.min(4, Number.isFinite(addParam) ? addParam : 0)),
    lineName,
    preset,
  }
}

export default function Expert({ go }: { go: (p: string) => void }) {
  const { rx } = useConsult()
  // 최초 한 번만 주소에서 초기값을 읽습니다(이후에는 hashchange 처리).
  const init = useMemo(() => readInit(window.location.hash, rx.cur.r), [])

  const [scene, setScene] = useState<SceneKey>(init.scene)
  const [index, setIndex] = useState(init.index)
  const [grade, setGrade] = useState<GradeKey>(init.grade)
  const [sph, setSph] = useState(init.sph)
  const [cyl, setCyl] = useState(init.cyl)
  const [axis, setAxis] = useState(init.axis)
  const [add, setAdd] = useState(init.add)
  const [lineName, setLineName] = useState<string | null>(init.lineName)
  const [lensOn, setLensOn] = useState(true)
  const [distort, setDistort] = useState(false)

  /** 품목이 바뀐 채로 같은 화면에 머무를 때(주소만 바뀔 때) 초기값을 다시 적용합니다. */
  useEffect(() => {
    const apply = () => {
      const next = readInit(window.location.hash, rx.cur.r)
      setScene(next.scene)
      setIndex(next.index)
      setGrade(next.grade)
      setSph(next.sph)
      setCyl(next.cyl)
      setAxis(next.axis)
      setAdd(next.add)
      setLineName(next.lineName)
    }
    window.addEventListener('hashchange', apply)
    return () => window.removeEventListener('hashchange', apply)
  }, [rx.cur.r])

  const preset = presetFor(lineName)
  /** 이 품목·이 굴절률의 매장가 — 같은 카테고리에서 다른 품목을 눌렀을 때도 화면이 구분됩니다. */
  const lineInfo = useMemo(() => lineByName(lineName), [lineName])
  const price = priceAt(lineInfo, index)

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const cityImg = useImage(asset('images/skyline.jpg'))
  const fishImg = useImage(asset('images/polar-fish.jpg'))

  // 화면에 그리는 값과 배지에 적는 값이 어긋나지 않도록 한 함수에서 계산합니다.
  const optics = useMemo(() => opticsOf(index, grade, sph, cyl), [index, grade, sph, cyl])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const img = scene === 'fish' ? fishImg : cityImg

    let raf = 0
    const paint = () => {
      const W = wrap.clientWidth
      const H = wrap.clientHeight
      if (W < 10 || H < 10) return
      const dpr = Math.min(1.75, window.devicePixelRatio || 1)
      const DW = Math.round(W * dpr)
      const DH = Math.round(H * dpr)
      if (canvas.width !== DW) canvas.width = DW
      if (canvas.height !== DH) canvas.height = DH
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)

      const o = opticsOf(index, grade, sph, cyl)
      const cx = W * 0.5
      const cy = H * 0.5
      const R = Math.min(W, H) * 0.36
      const sharpR = Math.max(8, R * o.sharp)

      if (scene === 'grid') {
        paintGrid(ctx, W, H, DW, DH, dpr, cx, cy, R, sharpR, o, sph, cyl, add, lensOn)
      } else {
        paintPhoto(ctx, W, H, DW, DH, dpr, cx, cy, R, sharpR, img, o, sph, cyl, lensOn)
      }

      if (lensOn) drawRim(ctx, cx, cy, R, o, scene === 'grid' ? 'dark' : 'light')
    }

    const schedule = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(paint)
    }
    schedule()
    const ro = new ResizeObserver(schedule)
    ro.observe(wrap)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [scene, index, grade, sph, cyl, axis, add, lensOn, distort, cityImg, fishImg])

  const indexChips = (
    <div className="flex min-w-0 items-center gap-1 overflow-x-auto">
      <span className="shrink-0 pr-1 text-[10.5px] font-bold text-[var(--sub-2)]">굴절률</span>
      {INDEX_CHIPS.map((i) => (
        <button
          key={i}
          onClick={() => setIndex(i)}
          className="focus-ring shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold"
          style={{ background: index === i ? '#0072ef' : '#f1f4f8', color: index === i ? '#fff' : '#4c5b73' }}
          aria-pressed={index === i}
        >
          {i.toFixed(2)}
        </button>
      ))}
      <span className="ml-auto hidden shrink-0 rounded-full bg-[#eef4fe] px-2.5 py-1 text-[10.5px] font-bold text-[var(--brand)] sm:inline">
        {index >= 1.67 ? '고굴절 · 얇음' : index >= 1.6 ? '중굴절' : '저굴절 · 두꺼움'}
      </span>
    </div>
  )

  return (
    <div className="min-h-[100svh] bg-[#0b1220]">
      <ConsultationChrome rx={rx} go={go} sub={indexChips}>
        <button onClick={() => go('#/matrix?cat=single-general')} className="focus-ring inline-flex items-center gap-1 rounded-full bg-[#121c2c] px-3 py-1.5 text-[11.5px] font-bold text-white">
          <Icon name="left" size={13} /> 처음으로
        </button>
        <div className="ml-auto flex items-center gap-2">
          <span className="rounded-full bg-[#0072ef] px-3 py-1.5 text-[11px] font-bold text-white">단초점 렌즈</span>
        </div>
      </ConsultationChrome>

      {/* 이 화면이 어느 품목으로 열렸는지 + 그 품목의 강조 한 줄 */}
      {preset && (
        <div className="border-b border-white/10 bg-[#0d1726]">
          <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5 sm:px-6">
            <span className="shrink-0 rounded-full bg-[#0072ef] px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
              {lineName ?? preset.cat}
            </span>
            {lineInfo && (
              <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80">{lineInfo.brandName}</span>
            )}
            <span className="mono shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/80">
              {gradeBy(grade).label} · {index.toFixed(2)}{add > 0 ? ` · ADD +${add.toFixed(2)}` : ''}
            </span>
            {price != null && (
              <span className="mono shrink-0 rounded-full bg-[#f0a12a]/25 px-2 py-0.5 text-[10px] font-extrabold text-[#ffd596]">{wonFull(price)}</span>
            )}
            {preset.focus && (
              <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/70">{FOCUS_LABEL[preset.focus]}</span>
            )}
            <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-white/65" title={preset.note}>
              {preset.note}
            </span>
          </div>
        </div>
      )}

      <div className="relative">
        <div ref={wrapRef} className="relative h-[52svh] min-h-[280px] w-full overflow-hidden bg-[#101a2b] sm:h-[58svh]">
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
          {distort && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className={scene === 'grid' ? 'opacity-75 mix-blend-multiply' : 'opacity-80 mix-blend-screen'}>
                <Heatmap grade={grade} sph={sph} index={index} cyl={cyl} size={Math.min(320, 260)} />
              </div>
            </div>
          )}
          {/* 장면 */}
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            {SCENES.map((s) => (
              <button
                key={s.key}
                onClick={() => setScene(s.key)}
                className="focus-ring flex h-10 w-10 items-center justify-center rounded-full text-white shadow-lg"
                style={{ background: scene === s.key ? '#f0a12a' : 'rgba(15,26,43,.62)', backdropFilter: 'blur(6px)' }}
                title={s.label}
                aria-label={s.label}
              >
                <Icon name={s.icon} size={18} />
              </button>
            ))}
          </div>
          {/* 설계 등급 */}
          <div className="absolute right-3 top-3 flex flex-col gap-1.5">
            {GRADES.map((g) => (
              <button
                key={g.key}
                onClick={() => setGrade(g.key)}
                className="focus-ring rounded-full px-3 py-1.5 text-[11px] font-bold"
                style={{ background: grade === g.key ? 'rgba(255,255,255,.92)' : 'rgba(15,26,43,.55)', color: grade === g.key ? '#0f1e33' : 'rgba(255,255,255,.75)' }}
                aria-pressed={grade === g.key}
              >
                {g.label}
              </button>
            ))}
          </div>

          {/* 상태 배지 — 상담사가 그대로 짚어 설명하는 요약 */}
          <div
            className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-[14px] px-3 py-2 text-white shadow-[0_10px_26px_-14px_rgba(0,0,0,.9)]"
            style={{ background: 'rgba(11,18,32,.86)' }}
          >
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-extrabold">{lensOn ? `${index.toFixed(2)} / ${gradeBy(grade).label}` : '렌즈 없음'}</span>
              {lensOn && (
                <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/85">
                  S {fmtPower(sph)} · C {fmtPower(cyl)}
                </span>
              )}
            </div>
            {lensOn && (
              <>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-semibold text-white/65">
                  <span>
                    선명 시야 <b className="mono text-[11.5px] font-extrabold text-white">{sharpPercent(optics.sharp)}%</b>
                  </span>
                  <span>
                    가장자리 두께 <b className="mono text-[11.5px] font-extrabold text-white">{optics.edgeMm.toFixed(1)}mm</b>
                  </span>
                  <span>
                    주변 왜곡 <b className="text-[11.5px] font-extrabold text-white">{distortLabel(optics.distort)}</b>
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <span className="h-[4px] w-[132px] overflow-hidden rounded-full bg-white/20">
                    <span
                      className="block h-full rounded-full bg-gradient-to-r from-[#7fd4ff] to-white transition-[width] duration-300"
                      style={{ width: `${sharpPercent(optics.sharp)}%` }}
                    />
                  </span>
                  <span className="text-[9.5px] font-semibold text-white/45">설계 등급 · 굴절률 반영</span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* 컨트롤 */}
        <div className="border-t border-white/10 bg-[#0f1a2b] px-3 pb-5 pt-3 sm:px-6">
          <div className="mx-auto max-w-[1100px]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setLensOn(true)}
                className="focus-ring rounded-full px-3.5 py-1.5 text-[11.5px] font-extrabold text-white"
                style={{ background: lensOn ? '#22a06b' : 'rgba(34,160,107,.45)' }}
              >
                렌즈 추가
              </button>
              <button
                onClick={() => setLensOn(false)}
                className="focus-ring rounded-full px-3.5 py-1.5 text-[11.5px] font-extrabold text-white"
                style={{ background: !lensOn ? '#d9483b' : 'rgba(217,72,59,.45)' }}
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
              {preset && (
                <button
                  onClick={() => {
                    const next = readInit(window.location.hash, rx.cur.r)
                    setIndex(next.index)
                    setGrade(next.grade)
                    setSph(next.sph)
                    setAdd(next.add)
                    setScene(next.scene)
                  }}
                  className="focus-ring rounded-full border border-white/25 px-3 py-1.5 text-[11px] font-bold text-white/80"
                  title="이 품목의 초기 상태로 되돌립니다"
                >
                  <Icon name="refresh" size={12} /> 초기값
                </button>
              )}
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

/* ------------------------------ 공통: 마스크 ------------------------------ */

/** 선명한 중심 원 → 가장자리로 갈수록 흐림이 진해지는 환형 마스크 */
function ringMask(DW: number, DH: number, cx: number, cy: number, radius: number, stops: [number, number][]) {
  const c = document.createElement('canvas')
  c.width = DW
  c.height = DH
  const m = c.getContext('2d')!
  const g = m.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, radius))
  for (const [t, a] of stops) g.addColorStop(Math.max(0, Math.min(1, t)), `rgba(255,255,255,${a})`)
  m.fillStyle = g
  m.fillRect(0, 0, DW, DH)
  return c
}

/** 사진 한 장을 흐리게 + 마스크 모양으로 잘라 낸 레이어 */
function blurCut(base: HTMLCanvasElement, mask: HTMLCanvasElement, px: number) {
  const c = document.createElement('canvas')
  c.width = base.width
  c.height = base.height
  const g = c.getContext('2d')!
  g.filter = `blur(${px}px)`
  g.drawImage(base, 0, 0)
  g.filter = 'none'
  g.globalCompositeOperation = 'destination-in'
  g.drawImage(mask, 0, 0)
  return c
}

/* ------------------------------ 사진 장면 ------------------------------ */

function paintPhoto(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  DW: number,
  DH: number,
  dpr: number,
  cx: number,
  cy: number,
  R: number,
  sharpR: number,
  drawable: HTMLImageElement | null,
  o: ViewOptics,
  sph: number,
  cyl: number,
  lensOn: boolean,
) {
  // 맨눈(렌즈 밖)은 교정되지 않은 도수만큼 흐립니다.
  const k = Math.min(1.2, Math.abs(sph) / 7) + Math.abs(cyl) * 0.05
  const nakedBlur = 1.2 + k * 7.5

  if (drawable && drawable.complete && drawable.naturalWidth > 0) {
    const base = document.createElement('canvas')
    base.width = DW
    base.height = DH
    const bctx = base.getContext('2d')!
    const scale = Math.max(DW / drawable.naturalWidth, DH / drawable.naturalHeight)
    const w = drawable.naturalWidth * scale
    const h = drawable.naturalHeight * scale
    bctx.drawImage(drawable, (DW - w) / 2, (DH - h) / 2, w, h)

    // 바깥 — 그대로 흐리게
    const allBlur = document.createElement('canvas')
    allBlur.width = DW
    allBlur.height = DH
    const ab = allBlur.getContext('2d')!
    ab.filter = `blur(${nakedBlur * dpr}px)`
    ab.drawImage(base, 0, 0)
    ab.filter = 'none'
    ctx.drawImage(allBlur, 0, 0, W, H)

    if (lensOn) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, R, 0, Math.PI * 2)
      ctx.clip()

      const s0 = Math.max(0.2, Math.min(0.93, o.sharp))
      // 중심 선명 원 — 그 바깥은 번진 상으로 "바꿔" 그립니다(겹쳐 그리면 이중상이 보임).
      const sharpMask = ringMask(DW, DH, cx * dpr, cy * dpr, R * dpr, [
        [0, 1],
        [s0, 1],
        [Math.min(1, s0 + 0.045), 0.5],
        [Math.min(1, s0 + 0.1), 0.08],
        [1, 0],
      ])
      const rimMask = ringMask(DW, DH, cx * dpr, cy * dpr, R * dpr, [
        [0, 0],
        [0.78, 0],
        [0.9, 0.55],
        [1, 1],
      ])

      // 1) 주변부 — 렌즈 때문에 번지고, 상이 가장자리로 조금 밀리는(핀쿠션) 상
      const midBlur = 2.2 + o.distort * 2.1
      const blurredAll = document.createElement('canvas')
      blurredAll.width = DW
      blurredAll.height = DH
      const bl = blurredAll.getContext('2d')!
      bl.filter = `blur(${midBlur * dpr}px)`
      bl.drawImage(base, 0, 0)
      bl.filter = 'none'

      ctx.save()
      const ws = 1 + o.warp
      ctx.translate(cx, cy)
      ctx.scale(ws, ws)
      ctx.translate(-cx, -cy)
      ctx.drawImage(blurredAll, 0, 0, W, H)
      ctx.restore()

      // 2) 중심 선명 원 — 경계는 부드럽게 녹입니다.
      const sharpLayer = document.createElement('canvas')
      sharpLayer.width = DW
      sharpLayer.height = DH
      const sc = sharpLayer.getContext('2d')!
      sc.drawImage(base, 0, 0)
      sc.globalCompositeOperation = 'destination-in'
      sc.drawImage(sharpMask, 0, 0)
      ctx.drawImage(sharpLayer, 0, 0, W, H)

      // 3) 가장자리 — 한 단계 더 번지는 띠 (렌즈 테두리 두께가 두꺼울수록 넓게)
      const rimBlur = midBlur + 2.5 + o.bevel * 5
      ctx.drawImage(blurCut(base, rimMask, rimBlur * dpr), 0, 0, W, H)

      // 4) 유리 느낌 — 굴절률이 높을수록 맑고 푸르게
      const sheen = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R)
      sheen.addColorStop(0, `rgba(255,255,255,${0.1 - o.bevel * 0.03})`)
      sheen.addColorStop(0.45, 'rgba(255,255,255,0)')
      sheen.addColorStop(1, `rgba(120,160,220,${0.09 - o.bevel * 0.03})`)
      ctx.fillStyle = sheen
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
      ctx.restore()

      ctx.beginPath()
      ctx.setLineDash([3, 6])
      ctx.arc(cx, cy, sharpR, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(255,255,255,.26)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.setLineDash([])
    }
  }
}

/* ------------------------------ 모눈 장면 ------------------------------ */

function drawGridLines(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  warp: (x: number, y: number) => [number, number],
  style: { alpha: number; width: number; color: string; blur?: number; dx?: number; dy?: number },
  gap = 34,
) {
  ctx.save()
  ctx.globalAlpha = style.alpha
  ctx.strokeStyle = style.color
  ctx.lineWidth = style.width
  if (style.blur) ctx.filter = `blur(${style.blur}px)`
  const dx = style.dx ?? 0
  const dy = style.dy ?? 0
  for (let x = gap / 2; x < W; x += gap) {
    ctx.beginPath()
    for (let y = 0; y <= H; y += 6) {
      const [px, py] = warp(x, y)
      if (y === 0) ctx.moveTo(px + dx, py + dy)
      else ctx.lineTo(px + dx, py + dy)
    }
    ctx.stroke()
  }
  for (let y = gap / 2; y < H; y += gap) {
    ctx.beginPath()
    for (let x = 0; x <= W; x += 6) {
      const [px, py] = warp(x, y)
      if (x === 0) ctx.moveTo(px + dx, py + dy)
      else ctx.lineTo(px + dx, py + dy)
    }
    ctx.stroke()
  }
  ctx.restore()
}

function paintGrid(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  DW: number,
  DH: number,
  dpr: number,
  cx: number,
  cy: number,
  R: number,
  sharpR: number,
  o: ViewOptics,
  sph: number,
  cyl: number,
  add: number,
  lensOn: boolean,
) {
  ctx.fillStyle = '#f7f9fc'
  ctx.fillRect(0, 0, W, H)

  const k = Math.min(1.2, Math.abs(sph) / 7) + Math.abs(cyl) * 0.05
  const strength = 0.1 + k * 0.16

  // 바깥 — 맨눈의 배럴 왜곡 (렌즈 안쪽과 대비되도록 조금 흐리게)
  drawGridLines(
    ctx,
    W,
    H,
    (x, y) => {
      const norm = Math.max(1, Math.min(W, H) / 2)
      const nx = (x - cx) / norm
      const ny = (y - cy) / norm
      const r2 = Math.min(1.5, nx * nx + ny * ny)
      const s = 1 - strength * r2 * 0.42
      return [cx + (x - cx) * s, cy + (y - cy) * s]
    },
    { alpha: 0.8, width: 1.1, color: '#a4b8cd', blur: 0.4 + k * 1.4 },
  )

  if (!lensOn) return

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2)

  // 설계 등급·굴절률이 만드는 휘어짐 — 구면일수록 강한 핀쿠션
  const amp = 0.02 + o.distort * 0.1
  const insideWarp = (a: number) => (x: number, y: number): [number, number] => {
    const dx = (x - cx) / R
    const dy = (y - cy) / R
    const r2 = dx * dx + dy * dy
    const near = add * 0.03 * Math.max(0, (y - cy) / R)
    const s = 1 + a * r2 - near
    return [cx + (x - cx) * s, cy + (y - cy) * s]
  }

  // 주변부 — 휘어짐 + 흐림 + 색수차(적/청 분리)
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.arc(cx, cy, sharpR, 0, Math.PI * 2, true)
  ctx.clip()
  drawGridLines(ctx, W, H, insideWarp(amp), { alpha: 0.8, width: 1.1, color: '#5b728e', blur: Math.min(7, o.blur * 0.45) })
  drawGridLines(ctx, W, H, insideWarp(amp), { alpha: 0.14, width: 1.2, color: '#e05252', dx: o.ghost, dy: o.ghost * 0.3 })
  drawGridLines(ctx, W, H, insideWarp(amp), { alpha: 0.14, width: 1.2, color: '#3b78e0', dx: -o.ghost, dy: -o.ghost * 0.3 })
  ctx.restore()

  // 중심 — 선명 시야 안쪽은 거의 곧게
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, sharpR, 0, Math.PI * 2)
  ctx.clip()
  drawGridLines(ctx, W, H, insideWarp(amp * 0.22), { alpha: 0.95, width: 1.05, color: '#3a5470' })
  ctx.restore()

  // 선명 시야 경계
  ctx.beginPath()
  ctx.setLineDash([4, 5])
  ctx.arc(cx, cy, sharpR, 0, Math.PI * 2)
  ctx.strokeStyle = 'rgba(0,114,239,.35)'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.setLineDash([])
  ctx.restore()
}

/* --------------------------- 렌즈 테두리(두께) --------------------------- */

function drawRim(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  o: ViewOptics,
  tone: 'light' | 'dark',
) {
  const rgb = tone === 'dark' ? '92,120,155' : '255,255,255'
  // 밝은 사진 위에서는 흰 테두리가, 흰 모눈 위에서는 회청색 테두리가 보기 좋습니다.
  const tone_ = tone === 'dark' ? 0.62 : 1
  const rim = Math.max(2.5, R * (0.018 + o.bevel * 0.048))

  // 가장자리 두께 띠 — 1.50은 두껍고 뿌옇게, 1.74는 얇고 또렷하게
  const g = ctx.createRadialGradient(cx, cy, Math.max(0, R - rim * 2.6), cx, cy, R)
  g.addColorStop(0, `rgba(${rgb},0)`)
  g.addColorStop(0.55, `rgba(${rgb},${(0.06 + o.bevel * 0.12) * tone_})`)
  g.addColorStop(1, `rgba(${rgb},${(0.16 + o.bevel * 0.3) * tone_})`)
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.clip()
  ctx.fillStyle = g
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2)
  ctx.restore()

  // 안쪽 베벨선
  ctx.beginPath()
  ctx.arc(cx, cy, R - rim * 0.85, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(${rgb},${(0.15 + o.bevel * 0.3) * tone_})`
  ctx.lineWidth = 1 + o.bevel * 1.4
  ctx.stroke()

  // 바깥 테두리
  ctx.beginPath()
  ctx.arc(cx, cy, R, 0, Math.PI * 2)
  ctx.strokeStyle = tone === 'dark' ? 'rgba(90,120,160,.4)' : 'rgba(255,255,255,.6)'
  ctx.lineWidth = 1.5
  ctx.stroke()

  // 반사광 — 두꺼운 렌즈일수록 넓고 밝게
  ctx.beginPath()
  ctx.arc(cx, cy, R - rim * 0.55, Math.PI * 1.02, Math.PI * 1.52)
  ctx.strokeStyle = `rgba(${rgb},${(0.45 + o.bevel * 0.2) * tone_})`
  ctx.lineWidth = 1.2 + o.bevel * 2.6
  ctx.lineCap = 'round'
  ctx.stroke()

  // 중심 조준점
  ctx.beginPath()
  ctx.arc(cx, cy, R * 0.02, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(${rgb},.28)`
  ctx.lineWidth = 1
  ctx.stroke()
}
