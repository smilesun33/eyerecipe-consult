import { useEffect, useRef, useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, makeCanvas, tint, type ScenePreset } from '../lib/imaging'
import { Slider, Seg } from '../ui'
import { asset } from '../lib/asset'
import { BASIC_GROUPS } from '../data/lenses'

/**
 * 가디언렌즈 — 야간운전 전용(가디안상사).
 *
 * 드라이브렌즈(주·야간 겸용 대비감도)와 구분해, 야간운전에서 문제가 되는 세 장면을
 * 하나씩 보여 줍니다: ① 마주 오는 LED 전조등 ② 젖은 노면·터널 출구 ③ 계기판·내비.
 * 렌즈 효과는 염료 흡수(짧은 파장 흡수 → 눈부심·번짐 감소, 색감은 노랗게)로만 표현하고,
 * 공식 수치가 없는 감소율(%)은 화면에 쓰지 않습니다.
 */

type SceneKey = 'road' | 'rain' | 'dash'
type Tone = 'Y1' | 'Y2' | 'Y3'

/** 염료 농도별 색 — Y2가 대표. 값은 연출용 채널 배율입니다(공식 투과율 아님). */
const TONE_MUL: Record<Tone, [number, number, number]> = {
  Y1: [1.0, 0.985, 0.86],
  Y2: [1.0, 0.96, 0.7],
  Y3: [1.0, 0.92, 0.56],
}

const TONE_LABEL: Record<Tone, string> = {
  Y1: 'Y1 연한 노랑',
  Y2: 'Y2 노랑 오렌지',
  Y3: 'Y3 진한 오렌지',
}

/** 계기판·내비 장면 — 사진 대신 코드로 그립니다(야간 차내). */
function drawDashBase(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#0b1420')
  bg.addColorStop(0.55, '#101b28')
  bg.addColorStop(1, '#17242f')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // 앞유리 너머 희미한 가로등
  for (let i = 0; i < 6; i++) {
    const x = W * (0.08 + i * 0.16)
    const y = H * (0.2 + (i % 2) * 0.05)
    const r = Math.min(W, H) * 0.05
    const lg = ctx.createRadialGradient(x, y, 0, x, y, r)
    lg.addColorStop(0, 'rgba(190,214,246,.5)')
    lg.addColorStop(1, 'rgba(190,214,246,0)')
    ctx.fillStyle = lg
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 대시보드 상판
  ctx.fillStyle = '#0d1622'
  ctx.beginPath()
  ctx.moveTo(0, H * 0.34)
  ctx.quadraticCurveTo(W * 0.5, H * 0.27, W, H * 0.34)
  ctx.lineTo(W, H)
  ctx.lineTo(0, H)
  ctx.closePath()
  ctx.fill()

  // 계기판 클러스터 — 가운데에 두어 좌/우(일반·가디언) 모두 같은 숫자로 비교되게 합니다.
  const cx = W * 0.42
  const cy = H * 0.58
  const R = Math.min(W, H) * 0.23
  ctx.fillStyle = '#070d16'
  ctx.beginPath()
  ctx.arc(cx, cy, R * 1.12, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(150,180,220,.35)'
  ctx.lineWidth = Math.max(1, W * 0.002)
  ctx.stroke()

  // 눈금과 숫자
  const a0 = Math.PI * 0.75
  const a1 = Math.PI * 2.25
  ctx.strokeStyle = 'rgba(214,232,255,.75)'
  ctx.lineWidth = Math.max(1.5, W * 0.003)
  for (let i = 0; i <= 8; i++) {
    const a = a0 + ((a1 - a0) * i) / 8
    const r1 = R * (i % 2 === 0 ? 0.78 : 0.86)
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
    ctx.lineTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96)
    ctx.stroke()
  }
  ctx.fillStyle = '#e6f0ff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(R * 0.17)}px system-ui, -apple-system, sans-serif`
  const labels = ['0', '20', '40', '60', '80', '100', '120', '140', '160']
  labels.forEach((t, i) => {
    const a = a0 + ((a1 - a0) * i) / 8
    ctx.fillText(t, cx + Math.cos(a) * R * 0.66, cy + Math.sin(a) * R * 0.66)
  })

  // 바늘 (82km/h)
  const na = a0 + (a1 - a0) * (82 / 160)
  ctx.strokeStyle = '#ff8a5c'
  ctx.lineWidth = Math.max(2, W * 0.005)
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.lineTo(cx + Math.cos(na) * R * 0.8, cy + Math.sin(na) * R * 0.8)
  ctx.stroke()

  // 디지털 속도
  ctx.fillStyle = '#eaf3ff'
  ctx.font = `800 ${Math.round(R * 0.42)}px system-ui, -apple-system, sans-serif`
  ctx.fillText('82', cx, cy + R * 0.42)
  ctx.fillStyle = 'rgba(200,220,245,.8)'
  ctx.font = `600 ${Math.round(R * 0.14)}px system-ui, -apple-system, sans-serif`
  ctx.fillText('km/h', cx, cy + R * 0.72)

  // 내비 화면
  const nx = W * 0.63
  const ny = H * 0.44
  const nw = W * 0.33
  const nh = H * 0.34
  ctx.fillStyle = '#0a1a26'
  ctx.beginPath()
  ctx.roundRect(nx, ny, nw, nh, Math.min(nw, nh) * 0.08)
  ctx.fill()
  ctx.strokeStyle = 'rgba(120,170,230,.35)'
  ctx.lineWidth = Math.max(1, W * 0.002)
  ctx.stroke()

  // 지도 격자·도로
  ctx.strokeStyle = 'rgba(120,160,210,.28)'
  ctx.lineWidth = Math.max(1, W * 0.0015)
  for (let i = 1; i < 5; i++) {
    const y = ny + (nh * i) / 5
    ctx.beginPath()
    ctx.moveTo(nx + nw * 0.04, y)
    ctx.lineTo(nx + nw * 0.96, y)
    ctx.stroke()
  }
  for (let i = 1; i < 5; i++) {
    const x = nx + (nw * i) / 5
    ctx.beginPath()
    ctx.moveTo(x, ny + nh * 0.06)
    ctx.lineTo(x, ny + nh * 0.94)
    ctx.stroke()
  }

  // 주행 경로
  ctx.strokeStyle = '#5aa9ff'
  ctx.lineWidth = Math.max(3, W * 0.007)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(nx + nw * 0.18, ny + nh * 0.86)
  ctx.quadraticCurveTo(nx + nw * 0.42, ny + nh * 0.5, nx + nw * 0.5, ny + nh * 0.42)
  ctx.quadraticCurveTo(nx + nw * 0.58, ny + nh * 0.34, nx + nw * 0.82, ny + nh * 0.2)
  ctx.stroke()

  // 내비 안내 문구
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = '#f2f7ff'
  ctx.font = `800 ${Math.round(nh * 0.14)}px system-ui, -apple-system, sans-serif`
  ctx.fillText('1.2km 앞 좌회전', nx + nw * 0.06, ny + nh * 0.84)
  ctx.fillStyle = 'rgba(196,220,246,.85)'
  ctx.font = `600 ${Math.round(nh * 0.1)}px system-ui, -apple-system, sans-serif`
  ctx.fillText('수원 영통 · 62km/h', nx + nw * 0.06, ny + nh * 0.14)

  // 핸들
  ctx.strokeStyle = '#16212f'
  ctx.lineWidth = Math.max(12, W * 0.03)
  ctx.beginPath()
  ctx.arc(W * 0.5, H * 1.18, Math.min(W, H) * 0.42, Math.PI * 1.12, Math.PI * 1.88)
  ctx.stroke()
}

/** 코드로 그린 장면도 같은 렌즈 파이프라인을 타도록 캔버스를 기반으로 만듭니다. */
function DashStage({
  preset,
  tone,
  version,
}: {
  preset: ScenePreset
  tone: Tone
  version: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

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
    if (!c || size.w < 2 || size.h < 2) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(size.w * dpr)
    c.height = Math.round(size.h * dpr)
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const W = size.w
    const H = size.h
    const { c: base, ctx: bctx } = makeCanvas(W, H)
    drawDashBase(bctx, W, H)
    const out = tint(applyLens(lensBase(base, W, H), preset), TONE_MUL[tone])
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(out, 0, 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h, version])

  return (
    <div ref={wrap} className="absolute inset-0">
      <canvas ref={canvas} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}

export default function GuardianGuide({ go }: { go: (p: string) => void }) {
  const [scene, setScene] = useState<SceneKey>('road')
  const [glare, setGlare] = useState(80)
  const [wet, setWet] = useState<'dry' | 'wet'>('wet')
  const [tone, setTone] = useState<Tone>('Y2')

  const g = glare / 100
  const wetOn = scene === 'rain' ? true : wet === 'wet'

  /** 일반 렌즈(맨눈) — 전조등 번짐과 노면 난반사가 그대로 보입니다. */
  const before: ScenePreset = {
    contrast: 1.0,
    brightness: 1.02,
    bloomThreshold: 0.42 - g * 0.08,
    bloomRadius: 20 + g * 16,
    bloomStrength: 0.85 + g * 1.45,
    veiling: 0.04 + g * 0.22,
    veilingColor: wetOn ? '214,224,238' : '226,232,240',
    lights: [
      { x: 0.258, y: 0.515, r: 0.055, s: 0.5 + g * 0.7, rays: 6 },
      { x: 0.282, y: 0.515, r: 0.035, s: 0.45 + g * 0.6, rays: 4 },
      { x: 0.523, y: 0.4, r: 0.022, s: 0.22 + g * 0.24 },
    ],
    saturate: 0.98,
  }

  /** 가디언 — 염료가 짧은 파장을 흡수해 번짐·눈부심이 줄고, 대비(차선·숫자 경계)가 살아납니다. */
  const after: ScenePreset = {
    contrast: 1.22,
    saturate: 1.08,
    brightness: 1.1,
    bloomThreshold: 0.82,
    bloomRadius: 9,
    bloomStrength: 0.13,
    veiling: 0.012,
    gamma: 1.3,
    warmWash: 0.08,
    sharpen: { amount: 0.52, radius: 1.8 },
    lights: [{ x: 0.258, y: 0.515, r: 0.03, s: 0.2, rays: 2 }],
  }

  /** 계기판 장면은 전조등 세기 대신 계기판 밝기로 번짐을 만듭니다. */
  const dashBefore: ScenePreset = {
    contrast: 0.98,
    brightness: 1.06,
    bloomThreshold: 0.32,
    bloomRadius: 32 + g * 22,
    bloomStrength: 2.4 + g * 1.8,
    veiling: 0.0,
    soften: { amount: 0.1, radius: 1.6 },
    saturate: 0.98,
  }
  const dashAfter: ScenePreset = {
    contrast: 1.18,
    brightness: 1.3,
    bloomThreshold: 0.88,
    bloomRadius: 9,
    bloomStrength: 0.1,
    veiling: 0.006,
    gamma: 1.08,
    warmWash: 0.03,
    sharpen: { amount: 0.62, radius: 1.5 },
    saturate: 1.03,
  }

  const render = (p: ScenePreset) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    const out = tint(applyLens(base, p), TONE_MUL[tone])
    ctx.drawImage(out, 0, 0)
  }

  const guardian = BASIC_GROUPS.find((x) => x.key === 'guardian')
  const prices = guardian ? guardian.prices : { 1.56: 150_000, 1.6: 200_000, 1.67: 300_000 }
  const priceRows = [1.56, 1.6, 1.67].map((i) => ({ index: i, price: prices[i] ?? null }))

  const sceneCfg: Record<SceneKey, { src: string; note: string; badge: string }> = {
    road: {
      src: 'images/drive-night.jpg',
      note: '같은 사진에서 전조등 번짐과 노면 대비만 바꾼 시뮬레이션입니다.',
      badge: '야간운전 전용',
    },
    rain: {
      src: 'images/sim-drive-rain.jpg',
      note: '젖은 노면 난반사와 차선 경계만 바꾼 시뮬레이션입니다.',
      badge: '빗길 · 차선 인지',
    },
    dash: {
      src: '',
      note: '야간 차내 계기판·내비를 코드로 그린 비교 화면입니다(밝기·번짐만 바꿈).',
      badge: '색감은 노랗게',
    },
  }

  return (
    <GuideShell
      id="guardian"
      go={go}
      scene={
        <SplitStage
          before={
            scene === 'dash' ? (
              <DashStage preset={dashBefore} tone="Y1" version={`before-${glare}`} />
            ) : (
              <SceneCanvas src={asset(sceneCfg[scene].src)} render={render(before)} version={`${glare}-${wetOn}-${tone}`} />
            )
          }
          after={
            scene === 'dash' ? (
              <DashStage preset={dashAfter} tone={tone} version={`after-${glare}-${tone}`} />
            ) : (
              <SceneCanvas src={asset(sceneCfg[scene].src)} render={render(after)} version={`after-${tone}`} />
            )
          }
          beforeLabel="일반 렌즈"
          afterLabel="가디언렌즈"
          badge={<span className="rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white/95 backdrop-blur">{sceneCfg[scene].badge}</span>}
          footnote={sceneCfg[scene].note}
        />
      }
      controls={
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <div className="grid gap-4">
            <Seg
              value={scene}
              onChange={setScene}
              label="장면"
              options={[
                { value: 'road', label: '야간 왕복도로' },
                { value: 'rain', label: '빗길·터널 출구' },
                { value: 'dash', label: '계기판·내비' },
              ]}
            />
            <Slider
              label={scene === 'dash' ? '계기판·내비 밝기' : '마주 오는 전조등 세기'}
              display={`${glare}%`}
              min={20}
              max={100}
              value={glare}
              onChange={setGlare}
              minLabel="약함"
              maxLabel="매우 밝음"
              brandTrack
            />
          </div>
          <div className="grid gap-4">
            <Seg
              value={tone}
              onChange={setTone}
              label="염료 농도"
              options={[
                { value: 'Y1', label: 'Y1' },
                { value: 'Y2', label: 'Y2 대표' },
                { value: 'Y3', label: 'Y3' },
              ]}
            />
            {scene !== 'dash' && (
              <Seg
                value={wet}
                onChange={setWet}
                label="노면 상태"
                options={[
                  { value: 'dry', label: '마른 노면' },
                  { value: 'wet', label: '비 온 뒤' },
                ]}
              />
            )}
          </div>
        </div>
      }
      extra={
        <div className="rounded-[16px] border border-[var(--line)] bg-white p-4 md:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-[10.5px] font-bold tracking-[0.08em] text-[var(--sub-2)]">GUARDIAN PRICE</div>
              <div className="mt-0.5 text-[14px] font-extrabold">가디언렌즈 매장 판매가</div>
            </div>
            <span className="text-[11px] font-semibold text-[var(--sub)]">코팅·가공·부가세 포함 · 1.50·1.74는 취급 없음</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {priceRows.map((r) => (
              <div
                key={r.index}
                className="rounded-[12px] border px-3 py-2.5 text-center"
                style={{ borderColor: r.index === 1.6 ? 'var(--brand)' : 'var(--line-2)', background: r.index === 1.6 ? '#eef4fe' : '#fff' }}
              >
                <div className="mono text-[15px] font-extrabold" style={{ color: r.index === 1.6 ? 'var(--brand)' : '#33415c' }}>
                  {r.index.toFixed(2)}
                </div>
                <div className="mono mt-0.5 text-[13px] font-bold text-[#0f1e33]">
                  {r.price != null ? `${r.price.toLocaleString('ko-KR')}원` : '상담'}
                </div>
                <div className="mt-0.5 text-[10px] font-semibold text-[var(--sub-2)]">{TONE_LABEL[tone]} 기준</div>
              </div>
            ))}
          </div>
          <div className="mt-2.5 text-[11.5px] leading-relaxed text-[var(--sub)]">
            가디언은 야간운전 전용입니다. 낮에도 쓸 수 있는 드라이브렌즈(주·야간 겸용)와 다른 렌즈라, 낮 운전이 많으면 드라이브를 함께 비교해 드립니다.
          </div>
        </div>
      }
      facts={[
        { label: '제조·유통', value: '가디안상사' },
        { label: '굴절률', value: '1.56~1.67' },
        { label: '농도', value: 'Y1·Y2·Y3' },
      ]}
      notes={[
        {
          title: '무엇이 달라지나요',
          body: '코팅으로 반사시키는 방식이 아니라, 렌즈에 넣은 특수 염료가 LED 전조등의 짧은 파장(제조사 표기 495nm 영역까지)을 흡수합니다. 그래서 전조등 주변의 커다란 번짐이 작아지고, 차선·간판·계기판 숫자의 경계가 또렷해집니다. 감소율(%)은 공식 수치가 없어 화면은 상대 비교로만 보여 드립니다.',
          tone: 'brand',
        },
        {
          title: '이런 분께',
          body: '밤 운전이 잦은 분, 비 오는 날 차선이 안 보여 불안한 분, 마주 오는 LED 전조등이 유난히 부신 분, 라식·라섹 후 눈부심이 남은 분(보안경 용도).',
        },
        {
          title: '드라이브렌즈와 다릅니다',
          body: '드라이브는 낮·밤·비 모든 상황의 대비감도를 고르게 올리는 렌즈, 가디언은 야간운전에 맞춰 노란 염료를 넣은 전용 렌즈입니다. 낮 운전 비중이 높으면 드라이브를, 밤에만 쓰는 안경이 따로 있으면 가디언을 권합니다.',
          tone: 'gold',
        },
        {
          title: '쓰기 전에 꼭 확인하세요',
          body: '① 야간 전용입니다 — 낮에는 색이 노랗게 보여 색을 보는 일에는 맞지 않습니다. ② 가로등이 거의 없는 시골길·지하주차장에서는 Y2·Y3가 오히려 어둡게 느껴질 수 있어 Y1로 낮춥니다. ③ 빛번짐이 갑자기 심해지거나 시력이 떨어지면 안과 진료를 먼저 받으시도록 안내합니다.',
          tone: 'gold',
        },
      ]}
      footnote="가디언은 가디안상사가 ㈜안경매니져·태성광학과 함께 만든 국산 야간운전 전용렌즈입니다(한국안경신문 2018-10-25). 굴절률 1.56·1.60·1.67, 하이커브 별도 생산, 색상 Y1·Y2·Y3. 495nm 영역까지 차단은 제조사 발표 표기이며, 가시광 투과율(%)·눈부심 감소율(%)은 공식 수치가 없어 화면에 숫자로 쓰지 않습니다. 농도별 색은 연출값입니다."
      priceHref="#/matrix?cat=func-drive"
      priceLabel="가격표에서 가디언 보기"
    />
  )
}
