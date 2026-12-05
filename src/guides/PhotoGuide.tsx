import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, fitCover, lensBase, makeCanvas, tint } from '../lib/imaging'
import { Icon, Slider } from '../ui'
import { asset } from '../lib/asset'

/**
 * 변색렌즈 가이드 — 니콘 트랜지션스® GEN S™
 *
 * 아이웨어 캠페인 톤의 스튜디오 모델 컷(뉴트럴 그레이 배경 · 얇은 샴페인골드 메탈 테 · 큰 투명 렌즈)을 쓰고,
 * 같은 컷에서 두 렌즈 영역만 자외선 농도·컬러에 따라 물들입니다.
 *
 * GEN SPEED™(2분 이내 탈색) · GEN STYLE™(루비 추가, 8가지 컬러) · GEN SMART™(탈색 시 40% 더 빠른 시야 회복)와
 * 기본 3색·스타일 5색, 투명→옅음→중간→진함 4단계 농도는 니콘 트랜지션스 공식 팔레트 이미지 기준입니다.
 * 25초 착색 / 2분 탈색 / 14% 는 트랜지션스 오피셜 자료(그레이 폴리카보네이트·CR39, 23℃) 기준입니다.
 */

type Color = 'gray' | 'brown' | 'green' | 'amber' | 'purple' | 'emerald' | 'sapphire' | 'ruby'
type Tab = 'glasses' | 'scene' | 'palette' | 'compare'
type Compare = 'diagonal' | 'side'

type ColorDef = {
  key: Color
  label: string
  en: string
  group: 'basic' | 'style'
  dot: string
  /** GEN S 공식 컬러. 값은 렌즈를 통과한 빛의 채널별 감쇠(곱)입니다. */
  mul: [number, number, number]
  scene: [number, number, number]
  isNew?: boolean
}

const COLORS: ColorDef[] = [
  { key: 'gray', label: '그레이', en: 'GREY', group: 'basic', dot: '#4b5157', mul: [0.26, 0.27, 0.29], scene: [0.46, 0.47, 0.5] },
  { key: 'brown', label: '브라운', en: 'BROWN', group: 'basic', dot: '#6f4a2b', mul: [0.33, 0.22, 0.13], scene: [0.52, 0.4, 0.26] },
  { key: 'green', label: '그린', en: 'GRAPHITE GREEN', group: 'basic', dot: '#46603f', mul: [0.24, 0.29, 0.22], scene: [0.42, 0.52, 0.4] },
  { key: 'amber', label: '앰버', en: 'AMBER', group: 'style', dot: '#a9761e', mul: [0.4, 0.26, 0.08], scene: [0.58, 0.44, 0.2] },
  { key: 'purple', label: '퍼플', en: 'AMETHYST', group: 'style', dot: '#6b4478', mul: [0.28, 0.15, 0.34], scene: [0.5, 0.34, 0.62] },
  { key: 'emerald', label: '에메랄드', en: 'EMERALD', group: 'style', dot: '#245c47', mul: [0.1, 0.3, 0.22], scene: [0.28, 0.56, 0.44] },
  { key: 'sapphire', label: '사파이어', en: 'SAPPHIRE', group: 'style', dot: '#2a4a86', mul: [0.12, 0.2, 0.4], scene: [0.3, 0.42, 0.68] },
  { key: 'ruby', label: '루비', en: 'RUBY', group: 'style', dot: '#8b2b47', mul: [0.34, 0.1, 0.18], scene: [0.56, 0.28, 0.36], isNew: true },
]

const BY_KEY = Object.fromEntries(COLORS.map((c) => [c.key, c])) as Record<Color, ColorDef>
const BASIC = COLORS.filter((c) => c.group === 'basic')
const STYLE = COLORS.filter((c) => c.group === 'style')

/** gen-s-model.jpg 안의 두 렌즈 안쪽 (이미지 기준 비율) — 금속 테 안쪽에 딱 맞춘 좌표.
 *  rT·rB는 위·아래 모서리 반지름을 렌즈 높이에 대한 비율로 둡니다(아래쪽이 조금 더 둥글다). */
const LENS_BOXES = [
  { x0: 0.2805, x1: 0.4705, y0: 0.3038, y1: 0.5060, rT: 0.23, rB: 0.30 },
  { x0: 0.5442, x1: 0.7295, y0: 0.3105, y1: 0.5120, rT: 0.23, rB: 0.30 },
]

/** 투명 → 옅음 → 중간 → 진함. 단계가 곧 CAT 등급입니다. */
const STEPS = [
  { uv: 0, label: '투명', cat: 0 },
  { uv: 25, label: '옅음', cat: 1 },
  { uv: 55, label: '중간', cat: 2 },
  { uv: 85, label: '진함', cat: 3 },
]

const PRESETS = [
  { uv: 0, label: '실내 · 투명', hint: 'UV 0%', icon: '🏠' },
  { uv: 55, label: '흐린 날', hint: 'UV 55%', icon: '☁️' },
  { uv: 85, label: '화창한 날', hint: 'UV 85%', icon: '☀️' },
]

const CAT_OF = (uv: number) => (uv === 0 ? 0 : uv < 40 ? 1 : uv < 70 ? 2 : 3)
const TRANS_OF: Record<number, string> = { 0: '약 90%', 1: '약 60%', 2: '약 30%', 3: '약 14%' }

/** 자외선 → 착색 강도. CAT3(14%)까지 회차가 고르게 오도록 완만한 곡선을 씁니다. */
const strengthOf = (uv: number) => Math.pow(Math.max(0, Math.min(1, uv / 85)), 0.75)

/** 스와치 색조 — 공식 팔레트처럼 왼쪽 위에 하이라이트가 있는 유리 알갱이로 그립니다. */
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}

function swatchStyle(hex: string, level: number, on = false): CSSProperties {
  const a = [0.1, 0.46, 0.74, 1][level] ?? 1
  const hi = 0.94 - level * 0.2
  return {
    background: `radial-gradient(circle at 33% 26%, rgba(255,255,255,${hi}) 0%, ${rgba(hex, a * 0.42)} 46%, ${rgba(hex, a)} 100%)`,
    border: '1px solid rgba(16,20,28,0.16)',
    boxShadow: on
      ? '0 0 0 1.5px #fff, 0 0 0 3.5px var(--brand), inset 0 -1px 3px rgba(0,0,0,.24)'
      : 'inset 0 -1px 3px rgba(0,0,0,.22), 0 1px 2px rgba(16,20,28,.14)',
  }
}

/** GEN S의 세 가지 기술 — 공식 이미지의 민트·블루·마젠타 톤을 그대로 씁니다. */
const TECH = [
  { tag: 'GEN SPEED™', color: '#0d7a6b', body: '2분 이내 탈색 · 25초면 선글라스처럼 · Gen 8 대비 최대 2배 빠른 탈색' },
  { tag: 'GEN STYLE™', color: '#1b3fa6', body: '루비까지 8가지 생생한 색상 · 변색 과정에서도 일관된 색 톤' },
  { tag: 'GEN SMART™', color: '#b0206a', body: '강렬한 빛에서 39% 빠른 시야 회복 · 탈색 중 40% · 대비 민감도 39.5% 개선' },
]

/** 브로슈어의 '적용 가능 제품' 안내 */
const PRODUCTS = [
  { brand: '바리락스', list: ['바리락스 X 시리즈'] },
  { brand: '니콘', list: ['씨맥스 얼티밋', '씨맥스 마스터', '씨맥스 INF', 'NL 뷰핏', 'NL3 SP', 'NL SP'] },
]

/** 대각선 분할선이 기우는 폭(가로 %). */
const DIAG = 22

/* ------------------- 나에게 맞는 트랜지션스 3종 비교 (브로슈어) ------------------- */

type LensFill = { text: string; o: number }
type CompareProduct = {
  key: string
  name: string
  accent?: boolean
  feature: string
  indoor: LensFill
  outdoor: LensFill
  colors: string
  polar: 'O' | 'X'
  fade: number
}

const COMPARE_PRODUCTS: CompareProduct[] = [
  {
    key: 'gens',
    name: 'Transitions GEN S',
    accent: true,
    feature: '가장 빠른 변색 & 탈색 속도',
    indoor: { text: '완전 투명', o: 0.05 },
    outdoor: { text: '어두운 색상', o: 0.88 },
    colors: '기본컬러 · 스타일컬러',
    polar: 'X',
    fade: 5,
  },
  {
    key: 'xtractive',
    name: 'Transitions XTRACTIVE',
    feature: '가장 어둡게 변색',
    indoor: { text: '투명 & 약간의 변색', o: 0.24 },
    outdoor: { text: '매우 어두운 색상', o: 1 },
    colors: '기본컬러 · 스타일미러',
    polar: 'X',
    fade: 3,
  },
  {
    key: 'polar',
    name: 'XTRACTIVE POLARIZED',
    feature: '반사 차단으로 눈부심 감소와 대비 향상',
    indoor: { text: '투명 & 약간의 변색', o: 0.24 },
    outdoor: { text: '매우 어두운 색상', o: 1 },
    colors: '그레이',
    polar: 'O',
    fade: 2,
  },
]

const COMPARE_ROWS = [
  { key: 'feature', label: '특징' },
  { key: 'indoor', label: '실내 렌즈 색상' },
  { key: 'outdoor', label: '실외 렌즈 색상' },
  { key: 'colors', label: '컬러' },
  { key: 'uv', label: '자외선 차단율' },
  { key: 'polar', label: '편광 기능' },
  { key: 'fade', label: '탈색 속도' },
] as const

/** 스타일 미러 — XTRACTIVE 전용 컬러차트 */
const MIRRORS = [
  {
    base: '그레이 변색',
    items: [
      { label: '블루', c: ['#2f5fc4', '#9dc0f2'] },
      { label: '포레스트 그린', c: ['#2c6349', '#8fc29b'] },
    ],
  },
  {
    base: '브라운 변색',
    items: [
      { label: '바이올렛', c: ['#6b45c4', '#c8a6ec'] },
      { label: '골드핑크', c: ['#c98a3e', '#f2c2cf'] },
      { label: '실버', c: ['#8d97a3', '#e8eef4'] },
      { label: '브론즈', c: ['#8a5426', '#d9a877'] },
    ],
  },
]

export default function PhotoGuide({ go }: { go: (p: string) => void }) {
  const [uv, setUv] = useState(85)
  const [color, setColor] = useState<Color>('gray')
  const [tab, setTab] = useState<Tab>('glasses')
  const [compare, setCompare] = useState<Compare>('diagonal')
  const [split, setSplit] = useState(58)
  const [touched, setTouched] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  /* 대각선 분할선을 좌우로 끌어 투명/착색 비율을 바꿉니다. */
  const moveSplit = (clientX: number) => {
    const el = stage.current
    if (!el) return
    const r = el.getBoundingClientRect()
    if (r.width < 10) return
    const p = ((clientX - r.left) / r.width) * 100
    setSplit(Math.max(18, Math.min(88, p)))
    setTouched(true)
  }

  const cat = CAT_OF(uv)
  const strength = strengthOf(uv)
  const c = BY_KEY[color]
  const darkness = strength

  const pick = (key: Color, step?: number) => {
    setColor(key)
    if (step !== undefined) setUv(STEPS[step].uv)
  }

  /* ------------------------- 같은 안경, 렌즈만 물드는 모습 ------------------------- */
  const glassesRender = (mul: [number, number, number], amount: number) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    ctx.drawImage(base, 0, 0)
    if (amount <= 0.02) return

    const { dx, dy, dw, dh } = fitCover(img.naturalWidth, img.naturalHeight, W, H)
    const boxes = LENS_BOXES.map((b) => {
      const w = (b.x1 - b.x0) * dw
      const h = (b.y1 - b.y0) * dh
      // 테(림) 안쪽에 딱 맞도록 — 조금만 넓혀 테 밑으로 숨깁니다.
      return {
        x: dx + b.x0 * dw - w * 0.004,
        y: dy + b.y0 * dh - h * 0.004,
        w: w * 1.008,
        h: h * 1.008,
        rT: h * b.rT,
        rB: h * b.rB,
      }
    })
    /* 렌즈 모양 그대로 — 위는 조금 편평하고 아래로 갈수록 둥근 사각형 */
    const path = (ctx2: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number; rT: number; rB: number }) => {
      const rt = Math.min(b.w / 2, b.h / 2, b.rT)
      const rb = Math.min(b.w / 2, b.h / 2, b.rB)
      const x1 = b.x + b.w
      const y1 = b.y + b.h
      ctx2.beginPath()
      ctx2.moveTo(b.x + rt, b.y)
      ctx2.lineTo(x1 - rt, b.y)
      ctx2.arcTo(x1, b.y, x1, b.y + rt, rt)
      ctx2.lineTo(x1, y1 - rb)
      ctx2.arcTo(x1, y1, x1 - rb, y1, rb)
      ctx2.lineTo(b.x + rb, y1)
      ctx2.arcTo(b.x, y1, b.x, y1 - rb, rb)
      ctx2.lineTo(b.x, b.y + rt)
      ctx2.arcTo(b.x, b.y, b.x + rt, b.y, rt)
      ctx2.closePath()
    }

    // 렌즈를 통과한 빛처럼 채널을 곱해 어둡게 — 하이라이트는 그대로 남습니다.
    const stained = tint(base, mul)
    const layer = makeCanvas(W, H)
    layer.ctx.drawImage(stained, 0, 0)
    // 어두워진 유리에도 남는 반사광
    layer.ctx.save()
    layer.ctx.globalCompositeOperation = 'screen'
    for (const b of boxes) {
      const g = layer.ctx.createLinearGradient(b.x, b.y, b.x + b.w * 0.4, b.y + b.h)
      g.addColorStop(0, 'rgba(255,255,255,0.17)')
      g.addColorStop(0.42, 'rgba(255,255,255,0.04)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      layer.ctx.fillStyle = g
      path(layer.ctx, b)
      layer.ctx.fill()
    }
    layer.ctx.restore()
    // 테에 닿는 렌즈 가장자리의 얇은 그늘 — 유리가 테 안쪽에 앉은 느낌을 줍니다.
    layer.ctx.save()
    layer.ctx.strokeStyle = 'rgba(16,19,26,0.22)'
    layer.ctx.lineWidth = Math.max(1.2, W * 0.0022)
    for (const b of boxes) {
      path(layer.ctx, b)
      layer.ctx.stroke()
    }
    layer.ctx.restore()

    // 렌즈 안쪽 모양대로 마스크를 만들어 테 아래로 자연스럽게 잠기게 합니다.
    const mask = makeCanvas(W, H)
    mask.ctx.save()
    mask.ctx.filter = `blur(${Math.max(0.5, W * 0.0008)}px)`
    mask.ctx.fillStyle = '#fff'
    for (const b of boxes) {
      path(mask.ctx, b)
      mask.ctx.fill()
    }
    mask.ctx.restore()

    layer.ctx.globalCompositeOperation = 'destination-in'
    layer.ctx.drawImage(mask.c, 0, 0)
    layer.ctx.globalCompositeOperation = 'source-over'

    ctx.save()
    ctx.globalAlpha = amount
    ctx.drawImage(layer.c, 0, 0)
    ctx.restore()
  }

  /* ---------------------------- 세상이 보이는 모습 ---------------------------- */
  const sceneRender = (mul: [number, number, number]) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    const lit = applyLens(base, {
      contrast: 1 + darkness * 0.16,
      saturate: 1 + darkness * 0.06,
      brightness: 1,
      bloomStrength: 0.55 * (1 - darkness * 0.8),
      bloomThreshold: 0.8,
      bloomRadius: 18,
    })
    if (uv === 0) {
      ctx.drawImage(lit, 0, 0)
      return
    }
    const factor = [0, 1, 2].map((i) => 1 - strength * (1 - mul[i])) as [number, number, number]
    ctx.drawImage(tint(lit, factor), 0, 0)
  }

  const afterLabel = uv === 0 ? '실내 · 투명' : `UV ${uv}% · ${c.label}`

  /* ------------------------------- 컬러 팔레트 ------------------------------- */
  const colorCard = (cc: ColorDef, on: boolean) => (
    <div
      key={cc.key}
      className={`flex items-center gap-2.5 rounded-[12px] border p-2 transition-colors sm:block ${
        on ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-[var(--line)] bg-[var(--card-2)]'
      }`}
    >
      <div className="min-w-0 flex-1 px-0.5">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => pick(cc.key)}
            className="focus-ring rounded text-left text-[12px] font-extrabold leading-tight text-[var(--ink)]"
            aria-pressed={on}
          >
            {cc.label}
          </button>
          {cc.isNew && <span className="shrink-0 rounded-full bg-[#ffe9ef] px-1.5 py-[1px] text-[8.5px] font-extrabold text-[#b23b5b]">NEW</span>}
        </div>
        <div className="text-[8px] font-bold tracking-[0.08em] text-[var(--sub-2)] sm:mt-[3px]">{cc.en}</div>
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:mt-1.5 sm:justify-between sm:gap-[3px]">
        {STEPS.map((s, i) => {
          const sel = on && cat === i
          return (
            <button
              key={s.label}
              onClick={() => pick(cc.key, i)}
              aria-label={`${cc.label} ${s.label}`}
              aria-pressed={sel}
              title={`${cc.label} · ${s.label}`}
              className="focus-ring relative h-8 w-8 rounded-full sm:aspect-square sm:h-auto sm:w-auto sm:flex-1"
              style={swatchStyle(cc.dot, i, sel)}
            />
          )
        })}
      </div>
    </div>
  )

  const palette = (
    <div className="overflow-hidden rounded-[16px] border border-[var(--line)] bg-white">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--line)] px-3.5 py-3 sm:px-4">
        <div className="min-w-0">
          <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">TRANSITIONS GEN S</div>
          <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">Gen S의 다채로운 컬러 팔레트</div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-bold text-[var(--sub-2)]">
          <span>투명</span>
          <span className="flex items-center gap-[3px]">
            {STEPS.map((s, i) => (
              <span key={s.label} className="h-3 w-3 rounded-full" style={swatchStyle('#6b7280', i)} />
            ))}
          </span>
          <span>진함</span>
        </div>
      </div>

      <div className="p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#eef1f5] px-2.5 py-1 text-[10.5px] font-extrabold text-[var(--sub)]">기본 컬러</span>
          <span className="h-px flex-1 bg-[var(--line)]" />
          <span className="text-[10px] font-semibold text-[var(--sub-2)]">매일 쓰기 좋은 3색</span>
        </div>
        <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3 sm:gap-2">{BASIC.map((cc) => colorCard(cc, color === cc.key))}</div>

        <div className="mt-4 flex items-center gap-2">
          <span className="rounded-full bg-[#eef1f5] px-2.5 py-1 text-[10.5px] font-extrabold text-[var(--sub)]">스타일 컬러</span>
          <span className="h-px flex-1 bg-[var(--line)]" />
          <span className="text-[10px] font-semibold text-[var(--sub-2)]">루비가 새로 합류한 5색</span>
        </div>
        <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3 sm:gap-2 lg:grid-cols-5">
          {STYLE.map((cc) => colorCard(cc, color === cc.key))}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <span className="rounded-full bg-[#eef1f5] px-2.5 py-1 text-[10.5px] font-extrabold text-[var(--sub)]">스타일 미러</span>
          <span className="h-px flex-1 bg-[var(--line)]" />
          <span className="text-[10px] font-semibold text-[var(--sub-2)]">XTRACTIVE 전용 6색</span>
        </div>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2 sm:gap-2">
          {MIRRORS.map((g) => (
            <div key={g.base} className="rounded-[10px] bg-[var(--card-2)] px-2.5 py-2">
              <div className="text-[9.5px] font-extrabold tracking-[0.04em] text-[var(--sub-2)]">스타일 미러 · {g.base}</div>
              <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1.5">
                {g.items.map((it) => (
                  <div key={it.label} className="flex items-center gap-1.5">
                    <span
                      className="h-[20px] w-[32px] shrink-0 rounded-[6px]"
                      style={{
                        background: `linear-gradient(145deg, ${it.c[0]} 0%, ${it.c[1]} 46%, ${it.c[0]} 100%)`,
                        boxShadow: 'inset 0 1px 3px rgba(255,255,255,.55), 0 1px 2px rgba(16,20,28,.18)',
                      }}
                    />
                    <span className="text-[10.5px] font-bold text-[var(--sub)]">{it.label}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] leading-relaxed text-[var(--sub-2)]">
          <span>* 기존 컬러들도 색감이 개선되었습니다.</span>
          <span className="font-semibold text-[var(--sub)]">알갱이를 탭하면 그 색·농도로 바로 바뀝니다.</span>
        </div>

        <details className="mt-3 rounded-[10px] border border-[var(--line)] p-2.5">
          <summary className="cursor-pointer list-none text-[10.5px] font-extrabold text-[var(--sub-2)]">
            에실로 착색 컬러 차트 <span className="ml-1 font-semibold">(매장 착색 주문용 · 눌러서 펼치기)</span>
          </summary>
          <div className="mt-2 grid gap-2">
            {[
              {
                group: '부드러운 색',
                items: [
                  ['Cherry Pink', 'CPKP', '#d95b86', '10F · 15G · 25G'],
                  ['Sunny Orange', 'SNO', '#e98a3c', ''],
                  ['Shadow Orange', 'SDO', '#c4763a', ''],
                  ['Rose Wine', 'RWN', '#8f3a4e', ''],
                ],
              },
              {
                group: '자연스러운 색',
                items: [
                  ['Camel Brown', 'CMB', '#8f6a45', ''],
                  ['Leaf Green', 'LGN', '#5c7a4a', ''],
                  ['Cocoa Brown', 'CCB', '#5a3c2c', ''],
                ],
              },
              {
                group: '재치있는 색',
                items: [
                  ['Rose Gray', 'RGY', '#a8878c', ''],
                  ['City Blue', 'CBLP', '#4a6b8f', ''],
                  ['Ice Gray', 'IGY', '#8f9aa3', ''],
                ],
              },
              {
                group: '찬란하게 아름다운 색',
                items: [
                  ['Mellow Purple', 'MLP', '#7a5a96', ''],
                  ['Aqua Blue', 'ABL', '#3d8fa3', ''],
                  ['Blue Violet', 'BLV', '#4a4f9e', ''],
                ],
              },
              {
                group: '강렬한 색 (선글라스용)',
                items: [
                  ['Matt Black', 'MBK', '#22242a', '70F · 90F · 70G'],
                  ['Bistre Brown', 'BTBR', '#4a3527', '80F · 80G'],
                  ['Shiny Yellow', 'SYL', '#c9a227', '50F · 50G'],
                  ['Shiny Blue', 'SBL', '#2f5aa8', '10F · 15G · 25G'],
                  ['Shiny Green', 'SGN', '#2f6b4a', '80F · 90F · 80G'],
                  ['Shiny Gray', 'SGY', '#5d636b', '80F · 80G'],
                ],
              },
            ].map((g) => (
              <div key={g.group}>
                <div className="text-[9.5px] font-extrabold text-[var(--sub-2)]">{g.group}</div>
                <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-1.5">
                  {g.items.map(([name, code, hex, opt]) => (
                    <div key={code as string} className="flex items-center gap-1.5">
                      <span
                        className="h-[20px] w-[30px] shrink-0 rounded-[5px]"
                        style={{ background: hex as string, boxShadow: 'inset 0 1px 2px rgba(255,255,255,.35), 0 1px 2px rgba(16,20,28,.16)' }}
                      />
                      <div className="leading-tight">
                        <div className="text-[9.5px] font-extrabold text-[var(--ink-2)]">{name}</div>
                        <div className="text-[8.5px] font-semibold text-[var(--sub-2)]">{code}{opt ? ` · ${opt}` : ''}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-2 rounded-[8px] bg-[var(--card-2)] px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold text-[var(--sub-2)]">주문 가능 농도 (플러스 국내 주문)</div>
            <div className="mt-1 grid gap-[3px] text-[9.5px] leading-[1.5] text-[var(--sub)]">
              <div><b className="text-[var(--ink-2)]">단색 F</b> — CPKP·SNO 10~50% · SDO·RWN 10~70% · CMB·CCB·RGY·IGY 10~90% · BTBR·SGY·SGN·MBK 70~90% · SYL 50%</div>
              <div><b className="text-[var(--ink-2)]">그라데이션 G</b> — 15~90%, 진한 그라데이션(40/10 ~ 90/30) 일부 가능</div>
            </div>
          </div>
          <div className="mt-2 rounded-[8px] border border-[var(--line)] px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold text-[var(--sub-2)]">기능별 착색 추천</div>
            <div className="mt-1 grid gap-[3px] text-[9.5px] leading-[1.5] text-[var(--sub)]">
              {[
                ['IGY 15~30%', '사무실·디지털 작업 — 안정·피로 감소'],
                ['CCB 25~30%', '독서·장시간 근거리 — 눈 피로 감소, 대비·선명도 향상'],
                ['MLP 25%', '눈 수술 후·저조도 — 저조도 시야, 눈부심 억제'],
                ['MBK 75~90%', '광 과민증·수술 직후 — 극단적 빛 차단'],
                ['MGY 15~25%', '사무실·집중 업무(아큐트) — 색감 왜곡 최소화'],
                ['SHR·TOU·MAS·APA·DRCO', '스포츠 — 고도·스키 / 하이킹·등반 / 골프·테니스 / 양궁·사냥 / 주간·야간운전'],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-2">
                  <span className="w-[108px] shrink-0 font-extrabold text-[var(--ink-2)]">{k}</span>
                  <span className="min-w-0 flex-1">{v}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="rounded-[8px] bg-[var(--card-2)] px-2.5 py-2">
              <div className="text-[9.5px] font-extrabold text-[var(--sub-2)]">아큐트 — 국내 주문 15색</div>
              <div className="mt-1 grid gap-[2px] text-[9.5px] leading-[1.5] text-[var(--sub)]">
                <div>CPK·CPP·CBL 5~50%</div>
                <div>GPK·GPP·GBL 10~70%</div>
                <div>WBR·NBR·SBR·GGY·MGY·CGY 10~90%</div>
                <div>DBR·DGY·DGN 70~90%</div>
              </div>
            </div>
            <div className="rounded-[8px] bg-[var(--card-2)] px-2.5 py-2">
              <div className="text-[9.5px] font-extrabold text-[var(--sub-2)]">스포츠 솔루션 5종</div>
              <div className="mt-1 grid gap-[2px] text-[9.5px] leading-[1.5] text-[var(--sub)]">
                <div><b className="text-[var(--ink-2)]">SHR 세르파 95%</b> — 고도 높은 곳·스키</div>
                <div><b className="text-[var(--ink-2)]">TOU 투아렉 88%</b> — 하이킹·등반</div>
                <div><b className="text-[var(--ink-2)]">MAS 마스터 76%</b> — 골프·테니스</div>
                <div><b className="text-[var(--ink-2)]">APA 아파치 63%</b> — 양궁·사냥 등 과녁 종목</div>
                <div><b className="text-[var(--ink-2)]">DRCO 드라이빙 컬러 15%</b> — 주간·야간운전</div>
              </div>
            </div>
          </div>

          <p className="mt-2 text-[9.5px] leading-relaxed text-[var(--sub-2)]">
            F는 단색, G는 그라데이션입니다. 고도근시는 가장자리가 두꺼워 더 진하게 보일 수 있고, 한 조는 같은 재질로 맞추는 것을 권합니다.
          </p>
        </details>

        <div className="mt-3 rounded-[10px] border border-[var(--line)] p-2.5">
          <div className="text-[10.5px] font-extrabold text-[var(--sub-2)]">컬러별 추천 — 상담 멘트</div>
          <div className="mt-1.5 grid gap-1 sm:grid-cols-2">
            {[
              ['#a9761e', 'GEN S 앰버', '골프', '잔디를 더 선명하게 구분'],
              ['#6f4a2b', 'XTRACTIVE 브라운', '눈 보호', '라식·라섹·백내장 수술 후 눈부심 감소'],
              ['#3b4046', 'POLARIZED 그레이', '낚시·물가', '난반사광 차단, 수면 내부 시인성'],
              ['#46603f', 'GEN S 그린', '야외 스포츠', '자연색에 가까워 장시간 야외 활동 눈 피로 감소'],
              ['#2a4a86', 'GEN S 사파이어', '스타일', '스타일 균형을 깨지 않는 세련된 매력'],
              ['#8b2b47', 'GEN S 루비', '빛에 민감', '트렌디한 컬러 + 광반사 완화로 피로 감소'],
            ].map(([dot, name, who, why]) => (
              <div key={name} className="flex items-start gap-1.5 rounded-[8px] bg-[var(--card-2)] px-2 py-1.5">
                <span className="mt-[3px] h-2.5 w-2.5 shrink-0 rounded-full border border-black/10" style={{ background: dot }} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-1.5">
                    <span className="text-[10.5px] font-extrabold text-[var(--ink-2)]">{name}</span>
                    <span className="rounded-full bg-[var(--brand-soft)] px-1.5 text-[9px] font-extrabold text-[var(--brand-ink)]">{who}</span>
                  </div>
                  <div className="text-[10px] leading-snug text-[var(--sub)]">{why}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--line)] bg-[var(--card-2)] px-3 py-2">
          <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[var(--sub)]">
            <span className="h-3.5 w-3.5 shrink-0 rounded-full" style={swatchStyle(c.dot, cat)} />
            <span>
              <b className="text-[var(--ink)]">{c.label}</b> · {STEPS[cat].label} · UV {uv}% · 투과율 {TRANS_OF[cat]}
            </span>
          </div>
          <button
            onClick={() => setTab('glasses')}
            className="focus-ring flex items-center gap-1 rounded-full bg-[var(--ink)] px-3 py-1.5 text-[11px] font-extrabold text-white"
          >
            안경에 적용된 모습 <Icon name="right" size={12} />
          </button>
        </div>
      </div>
    </div>
  )

  /* -------------------------------- 기술 3종 -------------------------------- */
  const techStrip = (
    <div className="mt-2 grid gap-px overflow-hidden rounded-[14px] border border-[var(--line)] bg-[var(--line)] sm:grid-cols-3">
      {TECH.map((t) => (
        <div key={t.tag} className="bg-white px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <span
              className="grid h-[15px] w-[15px] shrink-0 place-items-center rounded-full"
              style={{ background: rgba(t.color, 0.12), color: t.color }}
            >
              <Icon name="check" size={10} strokeWidth={3} />
            </span>
            <span className="text-[11px] font-extrabold tracking-[0.01em]" style={{ color: t.color }}>
              {t.tag}
            </span>
          </div>
          <p className="mt-1 text-[11.5px] leading-[1.5] text-[var(--sub)]">{t.body}</p>
        </div>
      ))}
    </div>
  )

  const glassesView = (
    <div className="grid gap-2">
      {compare === 'diagonal' ? (
        <div
          ref={stage}
          className="media-stage focus-ring w-full select-none"
          style={{ aspectRatio: '4 / 3', cursor: 'ew-resize', touchAction: 'pan-y', boxShadow: '0 18px 50px -30px rgba(10,13,18,.55)' }}
          role="slider"
          tabIndex={0}
          aria-label="렌즈 착색 전후 비교"
          aria-valuemin={18}
          aria-valuemax={88}
          aria-valuenow={Math.round(split)}
          onPointerDown={(e) => {
            dragging.current = true
            e.currentTarget.setPointerCapture(e.pointerId)
            moveSplit(e.clientX)
          }}
          onPointerMove={(e) => {
            if (!dragging.current) return
            moveSplit(e.clientX)
          }}
          onPointerUp={() => {
            dragging.current = false
          }}
          onPointerCancel={() => {
            dragging.current = false
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              setSplit((s) => Math.max(18, s - 4))
              setTouched(true)
            }
            if (e.key === 'ArrowRight') {
              setSplit((s) => Math.min(88, s + 4))
              setTouched(true)
            }
          }}
        >
          {/* 왼쪽(아래) = 투명, 오른쪽(위) = 선택한 컬러·농도 */}
          <div className="media-layer">
            <SceneCanvas src={asset('images/gen-s-model.jpg')} render={glassesRender(BY_KEY[color].mul, 0)} version="clear" />
          </div>
          <div
            className="media-layer"
            style={{ clipPath: `polygon(${split}% 0%, 100% 0%, 100% 100%, ${split - DIAG}% 100%)` }}
          >
            <SceneCanvas src={asset('images/gen-s-model.jpg')} render={glassesRender(c.mul, strength)} version={`${uv}-${color}`} />
          </div>
          <svg className="pointer-events-none absolute inset-0 z-[4] h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <line x1={split} y1={0} x2={split - DIAG} y2={100} stroke="rgba(255,255,255,0.92)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </svg>
          <div
            className="pointer-events-none absolute z-[4] grid h-[38px] w-[38px] place-items-center rounded-full bg-white text-[var(--ink)]"
            style={{ left: `${split - DIAG / 2}%`, top: '50%', transform: 'translate(-50%,-50%)', boxShadow: '0 2px 6px rgba(0,0,0,.25), 0 10px 24px -10px rgba(0,0,0,.6)' }}
          >
            <Icon name="drag" size={19} strokeWidth={1.9} />
          </div>
          <span className="media-tag" style={{ left: 12 }}>
            투명 · UV 0%
          </span>
          <span className="media-tag" style={{ right: 12 }}>
            {uv === 0 ? '같은 렌즈' : `${c.label} · CAT ${cat} · UV ${uv}%`}
          </span>
          {!touched && (
            <span className="pointer-events-none absolute bottom-3 left-1/2 z-[5] -translate-x-1/2 rounded-full bg-black/55 px-3.5 py-1.5 text-[11.5px] font-bold text-white/95 backdrop-blur">
              대각선을 좌우로 밀어 비교하세요
            </span>
          )}
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
      {[
        {
          node: <SceneCanvas src={asset('images/gen-s-model.jpg')} render={glassesRender(c.mul, 0)} version="clear" />,
          label: '실내 · UV 0%',
          sub: '투명',
          tone: 'clear' as const,
        },
        {
          node: <SceneCanvas src={asset('images/gen-s-model.jpg')} render={glassesRender(c.mul, strength)} version={`${uv}-${color}`} />,
          label: uv === 0 ? '실내 · UV 0%' : `UV ${uv}% · ${c.label}`,
          sub: uv === 0 ? '투명' : `CAT ${cat}`,
          tone: 'tinted' as const,
        },
      ].map((p) => (
        <div key={p.label} className="relative overflow-hidden rounded-[16px] bg-[var(--media)]" style={{ aspectRatio: '4 / 3' }}>
          {p.node}
          <span className="media-tag" style={{ left: 12 }}>
            {p.label}
          </span>
          <span
            className="absolute bottom-3 left-3 rounded-full px-3 py-1 text-[11px] font-extrabold"
            style={{ background: p.tone === 'tinted' ? 'rgba(255,255,255,.92)' : 'rgba(10,13,18,.55)', color: p.tone === 'tinted' ? '#14161a' : '#fff' }}
          >
            {p.sub}
          </span>
        </div>
      ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
        <span className="rounded-full bg-[#f0f2f6] px-2.5 py-1 text-[10.5px] font-extrabold tracking-[0.02em] text-[var(--sub)]">NIKON LENSWEAR</span>
        <span className="text-[11.5px] leading-relaxed text-[var(--sub-2)]">
          같은 안경·같은 조명에서 렌즈만 자외선에 반응합니다.
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button onClick={() => setCompare('diagonal')} data-on={compare === 'diagonal'} className="chip focus-ring" aria-pressed={compare === 'diagonal'}>
            <Icon name="drag" size={12} /> 대각선 비교
          </button>
          <button onClick={() => setCompare('side')} data-on={compare === 'side'} className="chip focus-ring" aria-pressed={compare === 'side'}>
            나란히
          </button>
        </div>
      </div>
    </div>
  )

  const sceneView = (
    <SplitStage
      before={<SceneCanvas src={asset('images/sunny-street.jpg')} render={sceneRender([1, 1, 1])} version="clear" />}
      after={<SceneCanvas src={asset('images/sunny-street.jpg')} render={sceneRender(c.scene)} version={`${uv}-${color}`} />}
      beforeLabel="맨눈"
      afterLabel={afterLabel}
      footnote="같은 장면을 변색 렌즈로 봤을 때의 밝기·대비·색 변화입니다. 차 안에서는 유리 때문에 착색이 약합니다."
    />
  )

  /* ------------------------ 트랜지션스 3종 선택 가이드 ------------------------ */
  const lensGlyph = (o: number) => (
    <svg width="44" height="18" viewBox="0 0 44 18" aria-hidden="true" className="shrink-0">
      <rect x="1" y="1.6" width="17" height="14.8" rx="6.6" fill="#23262c" fillOpacity={o} stroke="#3d434b" strokeWidth="1.2" />
      <rect x="26" y="1.6" width="17" height="14.8" rx="6.6" fill="#23262c" fillOpacity={o} stroke="#3d434b" strokeWidth="1.2" />
      <path d="M18 7.2h8" stroke="#3d434b" strokeWidth="1.2" />
    </svg>
  )

  const rate = (n: number) => (
    <span className="inline-flex items-center gap-[3px]" aria-label={`탈색 속도 ${n} / 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="h-[9px] w-[9px] rounded-full" style={{ background: i < n ? 'var(--brand)' : '#dfe3e8' }} />
      ))}
    </span>
  )

  const cellOf = (p: CompareProduct, key: (typeof COMPARE_ROWS)[number]['key'], inline = false) => {
    if (key === 'feature') return <span className="text-[11px] font-bold leading-[1.45] text-[var(--ink-2)]">{p.feature}</span>
    if (key === 'indoor' || key === 'outdoor') {
      const v = key === 'indoor' ? p.indoor : p.outdoor
      return (
        <span className={inline ? 'flex items-center gap-1.5' : 'flex flex-col items-center gap-1'}>
          {lensGlyph(v.o)}
          <span className="text-[10.5px] font-semibold leading-[1.35] text-[var(--sub)]">{v.text}</span>
        </span>
      )
    }
    if (key === 'colors') return <span className="text-[10.5px] font-semibold leading-[1.4] text-[var(--sub)]">{p.colors}</span>
    if (key === 'uv') return <span className="mono text-[11.5px] font-extrabold text-[var(--ink)]">100%</span>
    if (key === 'polar')
      return (
        <span className={`text-[13px] font-extrabold ${p.polar === 'O' ? 'text-[var(--brand)]' : 'text-[var(--sub-2)]'}`}>{p.polar}</span>
      )
    return rate(p.fade)
  }

  const compareView = (
    <div className="overflow-hidden rounded-[16px] border border-[var(--line)] bg-white">
      <div className="border-b border-[var(--line)] px-3.5 py-3 sm:px-4">
        <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">TRANSITIONS LINEUP</div>
        <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">나에게 딱! 맞는 트랜지션스 선택 가이드</div>
      </div>

      {/* 태블릿·데스크톱 — 비교 표 */}
      <div className="hidden sm:block">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#fafbfc]">
              <th className="w-[90px] px-2 py-2.5 text-left text-[10px] font-extrabold tracking-tight text-[var(--sub-2)]">항목</th>
              {COMPARE_PRODUCTS.map((p) => (
                <th key={p.key} className="px-2 py-2.5 text-center align-bottom text-[11px] font-extrabold leading-tight tracking-tight">
                  <span className={p.accent ? 'text-[var(--brand-ink)]' : 'text-[var(--ink)]'}>{p.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {COMPARE_ROWS.map((r) => (
              <tr key={r.key} className="border-t border-[var(--line)]">
                <th scope="row" className="bg-[#fafbfc] px-2 py-2.5 text-left text-[10.5px] font-extrabold leading-[1.3] text-[var(--sub)]">
                  {r.label}
                </th>
                {COMPARE_PRODUCTS.map((p) => (
                  <td key={p.key} className="px-2 py-2.5 text-center align-middle">
                    {cellOf(p, r.key)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 모바일 — 제품별 카드 */}
      <div className="grid gap-2 p-2.5 sm:hidden">
        {COMPARE_PRODUCTS.map((p) => (
          <div
            key={p.key}
            className={`rounded-[12px] border p-2.5 ${p.accent ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-[var(--line)] bg-[var(--card-2)]'}`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-extrabold">{p.name}</span>
            </div>
            <div className="mt-1.5 grid gap-1">
              {COMPARE_ROWS.map((r) => (
                <div key={r.key} className="flex items-start gap-2">
                  <span className="w-[76px] shrink-0 text-[9.5px] font-bold leading-[1.5] text-[var(--sub-2)]">{r.label}</span>
                  <span className="flex-1 text-left text-[10.5px] font-semibold leading-[1.5] text-[var(--sub)]">
                    {cellOf(p, r.key, true)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-[var(--line)] px-3.5 py-2.5 text-[10.5px] leading-relaxed text-[var(--sub-2)] sm:px-4">
        탈색 속도는 5단계 중 상대 속도입니다. 편광(POLARIZED)은 수면·노면의 반사광을 걸러 운전과 물놀이에서 유리합니다.
      </div>
    </div>
  )

  /* ---------------------------- 적용 가능 제품 ---------------------------- */
  const products = (
    <div className="mt-2 rounded-[14px] border border-[var(--line)] bg-white px-3 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="tag tag-gray">적용 가능 제품</span>
        <span className="text-[10.5px] font-semibold text-[var(--sub-2)]">트랜지션스 변색렌즈를 넣을 수 있는 디자인</span>
      </div>
      <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {PRODUCTS.map((p) => (
          <div key={p.brand} className="flex items-start gap-2 rounded-[10px] bg-[var(--card-2)] px-2.5 py-2">
            <span className="w-[42px] shrink-0 pt-[1px] text-[10.5px] font-extrabold text-[var(--sub-2)]">{p.brand}</span>
            <span className="text-[11.5px] font-semibold leading-[1.55] text-[var(--sub)]">{p.list.join(' · ')}</span>
          </div>
        ))}
      </div>
    </div>
  )

  const scene = <div>{tab === 'glasses' ? glassesView : tab === 'scene' ? sceneView : tab === 'palette' ? palette : compareView}</div>

  /* -------------------------------- 컨트롤 -------------------------------- */
  const chipRow = (label: string, list: ColorDef[]) => (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-[34px] shrink-0 text-[10.5px] font-extrabold tracking-tight text-[var(--sub-2)]">{label}</span>
      {list.map((cc) => (
        <button
          key={cc.key}
          onClick={() => pick(cc.key)}
          data-on={color === cc.key}
          className="chip focus-ring"
          aria-pressed={color === cc.key}
        >
          <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10" style={{ background: cc.dot }} />
          {cc.label}
          {cc.isNew && <span className="rounded-full bg-[#ffe9ef] px-1.5 py-0.5 text-[9px] font-extrabold text-[#b23b5b]">NEW</span>}
        </button>
      ))}
    </div>
  )

  const controls = (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="seg" role="tablist" aria-label="보기">
          <button role="tab" aria-selected={tab === 'glasses'} data-on={tab === 'glasses'} className="seg-btn focus-ring" onClick={() => setTab('glasses')}>
            안경 모습
          </button>
          <button role="tab" aria-selected={tab === 'scene'} data-on={tab === 'scene'} className="seg-btn focus-ring" onClick={() => setTab('scene')}>
            보이는 풍경
          </button>
          <button role="tab" aria-selected={tab === 'palette'} data-on={tab === 'palette'} className="seg-btn focus-ring" onClick={() => setTab('palette')}>
            컬러 팔레트
          </button>
          <button role="tab" aria-selected={tab === 'compare'} data-on={tab === 'compare'} className="seg-btn focus-ring" onClick={() => setTab('compare')}>
            제품 비교
          </button>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--sub-2)]">
          <span className="mono rounded-full bg-[#eef4ff] px-2 py-1 text-[10.5px] font-extrabold text-[var(--brand-ink)]">25초</span>
          선글라스만큼
          <span className="mono rounded-full bg-[#eef4ff] px-2 py-1 text-[10.5px] font-extrabold text-[var(--brand-ink)]">2분</span>
          투명 복귀
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center gap-2 text-[12px] font-bold text-[var(--sub)]">
          컬러 <span className="text-[10.5px] font-semibold text-[var(--sub-2)]">GEN S 8가지 · 기본 3 + 스타일 5</span>
        </div>
        <div className="grid gap-1.5">
          {chipRow('기본', BASIC)}
          {chipRow('스타일', STYLE)}
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="text-[12px] font-bold text-[var(--sub)]">농도 4단계</span>
          <span className="text-[10.5px] font-semibold text-[var(--sub-2)]">투명 → 옅음 → 중간 → 진함</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {STEPS.map((s, i) => {
            const on = cat === i
            return (
              <button
                key={s.label}
                onClick={() => setUv(s.uv)}
                aria-pressed={on}
                className={`focus-ring flex flex-col items-center gap-1 rounded-[10px] border px-1 py-2 transition-colors ${
                  on ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-[var(--line-2)] bg-white hover:border-[var(--line-2)]'
                }`}
              >
                <span className="h-[22px] w-[22px] rounded-full" style={swatchStyle(c.dot, i)} />
                <span className={`text-[11.5px] font-extrabold ${on ? 'text-[var(--brand-ink)]' : 'text-[var(--sub)]'}`}>{s.label}</span>
                <span className="mono text-[9.5px] font-semibold text-[var(--sub-2)]">
                  CAT {s.cat} · {TRANS_OF[s.cat]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="rounded-[12px] border border-[var(--line)] bg-[var(--card-2)] p-2.5">
        <div className="mb-1.5 text-[11px] font-bold text-[var(--sub-2)]">오늘 자외선은?</div>
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map((p) => {
            const on = uv === p.uv
            return (
              <button
                key={p.uv}
                onClick={() => setUv(p.uv)}
                data-on={on}
                className={`focus-ring flex flex-col items-center justify-center gap-0.5 rounded-[10px] border px-2 py-2.5 transition-colors ${
                  on ? 'border-[var(--brand)] bg-white text-[var(--brand-ink)]' : 'border-[var(--line-2)] bg-white text-[var(--sub)] hover:text-[var(--ink)]'
                }`}
              >
                <span className="text-[15px] leading-none">{p.icon}</span>
                <span className="mt-1 text-[12px] font-extrabold">{p.label}</span>
                <span className="mono text-[10px] font-semibold">{p.hint}</span>
              </button>
            )
          })}
        </div>
        <div className="mt-3">
          <Slider
            label="자외선 강도 (직접 조절)"
            display={`UV ${uv}%`}
            min={0}
            max={85}
            value={uv}
            onChange={setUv}
            minLabel="실내 0%"
            maxLabel="맑은 한낮 85%"
            brandTrack
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[10px] bg-[#fafbfc] px-3 py-2 text-[11.5px] font-semibold text-[var(--sub)]">
        <span>
          렌즈 착색 <b className="text-[var(--ink)]">CAT {cat}</b>
        </span>
        <span>
          빛 투과율 <b className="text-[var(--ink)]">{TRANS_OF[cat]}</b>
        </span>
        <span>
          색상 <b className="text-[var(--ink)]">{c.label}</b>
        </span>
        <span className="text-[var(--sub-2)]">{uv === 0 ? '실내에서는 투명 그대로' : '야외에서 약 25초면 짙어집니다'}</span>
      </div>
    </div>
  )

  return (
    <GuideShell
      id="photochromic"
      go={go}
      scene={scene}
      controls={controls}
      facts={[
        { label: '착색', value: `CAT ${cat}` },
        { label: '투과율', value: TRANS_OF[cat].replace('약 ', '') },
        { label: 'UV 차단', value: '100%' },
      ]}
      notes={[
        {
          title: 'GEN SPEED™ · 2분이면 투명',
          body: '25초 만에 선글라스처럼 어두워지고, 실내로 들어오면 2분 이내 투명으로 돌아옵니다. Gen 8보다 최대 2배 빠른 탈색입니다. 온도가 낮을수록 짙게, 높을수록 옅게 변합니다.',
          tone: 'brand',
        },
        {
          title: 'GEN STYLE™ · 8가지 컬러',
          body: '기본 컬러는 그레이·브라운·그린, 스타일 컬러는 앰버·퍼플·에메랄드·사파이어, 그리고 새로 추가된 루비까지 8색. 투명부터 진한 상태까지 색이 탁해지지 않고 단계마다 같은 톤을 지킵니다.',
        },
        {
          title: 'GEN SMART™ · 대비감',
          body: '강렬한 빛에서 시야 회복이 39% 빠르고, 탈색 중에는 이전 세대보다 40% 빠릅니다. 대비 민감도도 39.5% 좋아져 눈부심 뒤에 사물이 빨리 또렷해집니다.',
        },
        {
          title: '차 안에서는',
          body: '자동차 유리가 자외선을 막아 착색이 약합니다. 운전이 많으면 변색만 기대하지 말고 편광 선글라스를 함께 권하세요.',
          tone: 'gold',
        },
      ]}
      footnote="사양: 니콘 렌즈웨어·Transitions Optical 공식 자료(2025~2026). GEN S는 UVA·UVB를 100% 막고 바이올렛 블루라이트를 실내 최대 32%, 야외 최대 85% 걸러냅니다. 25초 착색·2분 이내 탈색·투과율은 그레이 폴리카보네이트/CR39, 23℃ 기준이며 온도·도수·재질·컬러에 따라 달라집니다. 니콘 NL·내추럴·프레지오·시맥스 등에 적용됩니다."
      extra={
        <>
          {techStrip}
          {products}
          <div className="mt-2 rounded-[14px] border border-[var(--line)] bg-white p-3.5 sm:p-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">TRANSITIONS SINGLE VISION</div>
                <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">트랜지션스 단초점 가격표</div>
              </div>
              <span className="text-[10.5px] font-semibold text-[var(--sub-2)]">* 태국 주문 8~9일</span>
            </div>
            {[
              {
                title: '프리미엄 변색 (RX)',
                rows: [
                  ['씨맥스 INF GEN S', '1.67 77만 · 1.60 67만 · 1.50 57만'],
                  ['라이트 뷰핏 GEN S', '1.67 62만 · 1.60 52만 · 1.50 42만'],
                  ['라이트 뷰핏 엑스트라액티브', '1.67 65만* · 1.60 55만* · 1.50 45만*'],
                  ['라이트 뷰핏 엑스트라액티브 편광', '1.67 70만* · 1.60 60만* · 1.50 50만*'],
                ],
              },
              {
                title: '변색 단초점 (RX)',
                rows: [
                  ['GEN S ECC', '1.60 구면 40만 · 1.50 구면 30만'],
                  ['GEN S SEE+UV', '1.74 95만* · 1.67 75만* · 1.60 43만 · 1.50 33만'],
                  ['엑스트라액티브 (Crizal Rock)', '1.60 43만* · 1.50 33만* (스타일미러 1.60 46만*)'],
                  ['엑스트라액티브 편광', '1.60 48만* · 1.50 38만*'],
                ],
              },
              {
                title: '변색 단초점 (여벌)',
                rows: [
                  ['GEN S ECC', '1.60 비구면 35만 (그레이/브라운) · 1.56 비구면 25만 (그레이)'],
                  ['트랜지션스 클래식 ECCUV', '1.60 비구면 22만 (그레이/브라운) · 1.56 비구면 15만'],
                ],
              },
            ].map((g) => (
              <div key={g.title} className="mt-2.5">
                <div className="text-[10.5px] font-extrabold text-[var(--sub-2)]">{g.title}</div>
                <div className="mt-1 grid gap-[3px]">
                  {g.rows.map(([name, price]) => (
                    <div key={name} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-[8px] bg-[var(--card-2)] px-2.5 py-1.5">
                      <span className="w-[150px] shrink-0 text-[10.5px] font-extrabold text-[var(--ink-2)]">{name}</span>
                      <span className="text-[10.5px] font-semibold text-[var(--sub)]">{price}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <p className="mt-2 text-[10px] leading-relaxed text-[var(--sub-2)]">
              매장 판매 단가 기준. 도수·코팅·옵션에 따라 달라지며, 정확한 금액은 단가표에서 확인하세요.
            </p>
          </div>
        </>
      }
      priceHref="#/prices?kind=function"
      priceLabel="변색 렌즈 가격"
    />
  )
}
