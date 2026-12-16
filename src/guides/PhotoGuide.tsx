import { useState } from 'react'
import type { CSSProperties } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, fitCover, lensBase, makeCanvas, tint } from '../lib/imaging'
import { PHOTO_LENSES, type Poly } from '../data/lensShapes'
import { Icon, Slider } from '../ui'
import { asset } from '../lib/asset'
import { useLineRoute, numParam } from '../lib/useLineRoute'

/**
 * 변색렌즈 가이드 — 니콘 트랜지션스® GEN S™
 *
 * 아이웨어 캠페인 톤의 모델 컷(따뜻한 실내 ↔ 초원 배경 · 블랙 아세테이트 웰링턴 뿔테 · 투명 렌즈)을 쓰고,
 * 같은 컷에서 두 렌즈 영역만 자외선 농도·컬러에 따라 물들입니다. 실내·야외 컷은 같은 인물·같은 앉은
 * 자리로 1px 이내로 맞춰 두어 전환할 때 얼굴이 흔들리지 않습니다.
 *
 * GEN SPEED™(2분 이내 탈색) · GEN STYLE™(루비 추가, 8가지 컬러) · GEN SMART™(탈색 시 40% 더 빠른 시야 회복)와
 * 기본 3색·스타일 5색, 투명→옅음→중간→진함 4단계 농도는 니콘 트랜지션스 공식 팔레트 이미지 기준입니다.
 * 25초 착색 / 2분 탈색 / 14% 는 트랜지션스 오피셜 자료(그레이 폴리카보네이트·CR39, 23℃) 기준입니다.
 */

type Color = 'gray' | 'brown' | 'green' | 'amber' | 'purple' | 'emerald' | 'sapphire' | 'ruby'
type Tab = 'glasses' | 'scene' | 'palette' | 'compare'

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
  { key: 'gray', label: '그레이', en: 'GREY', group: 'basic', dot: '#4b5157', mul: [0.37, 0.38, 0.40], scene: [0.46, 0.47, 0.5] },
  { key: 'brown', label: '브라운', en: 'BROWN', group: 'basic', dot: '#6f4a2b', mul: [0.44, 0.31, 0.21], scene: [0.52, 0.4, 0.26] },
  { key: 'green', label: '그린', en: 'GRAPHITE GREEN', group: 'basic', dot: '#46603f', mul: [0.34, 0.40, 0.32], scene: [0.42, 0.52, 0.4] },
  { key: 'amber', label: '앰버', en: 'AMBER', group: 'style', dot: '#a9761e', mul: [0.50, 0.35, 0.16], scene: [0.58, 0.44, 0.2] },
  { key: 'purple', label: '퍼플', en: 'AMETHYST', group: 'style', dot: '#6b4478', mul: [0.40, 0.24, 0.45], scene: [0.5, 0.34, 0.62] },
  { key: 'emerald', label: '에메랄드', en: 'EMERALD', group: 'style', dot: '#245c47', mul: [0.22, 0.41, 0.32], scene: [0.28, 0.56, 0.44] },
  { key: 'sapphire', label: '사파이어', en: 'SAPPHIRE', group: 'style', dot: '#2a4a86', mul: [0.24, 0.33, 0.52], scene: [0.3, 0.42, 0.68] },
  { key: 'ruby', label: '루비', en: 'RUBY', group: 'style', dot: '#8b2b47', mul: [0.46, 0.20, 0.29], scene: [0.56, 0.28, 0.36], isNew: true },
]

const BY_KEY = Object.fromEntries(COLORS.map((c) => [c.key, c])) as Record<Color, ColorDef>
const BASIC = COLORS.filter((c) => c.group === 'basic')
const STYLE = COLORS.filter((c) => c.group === 'style')

/** 정규화 윤곽 → 캔버스 좌표 (fitCover 변환 적용). */
const polyOnCanvas = (poly: Poly, dw: number, dh: number, dx: number, dy: number): [number, number][] =>
  poly.map(([x, y]) => [dx + x * dw, dy + y * dh])

/** 윤곽선을 경로로 잡습니다. */
const tracePoly = (c: CanvasRenderingContext2D, pts: [number, number][]) => {
  c.beginPath()
  c.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1])
  c.closePath()
}

const STEPS = [
  { uv: 0, label: '투명', cat: 0 },
  { uv: 25, label: '옅음', cat: 1 },
  { uv: 55, label: '중간', cat: 2 },
  { uv: 85, label: '진함', cat: 3 },
]

const PRESETS = [
  { uv: 0, label: '실내 · 투명', hint: '투과율 약 90%', icon: '🏠' },
  { uv: 55, label: '흐린 날', hint: '연출 · 공식 수치 없음', icon: '☁️' },
  { uv: 85, label: '한낮', hint: '투과율 14% 미만', icon: '☀️' },
]

const CAT_OF = (uv: number) => (uv === 0 ? 0 : uv < 40 ? 1 : uv < 70 ? 2 : 3)
const TRANS_OF: Record<number, string> = { 0: '약 90%', 1: '약 60%', 2: '약 30%', 3: '14% 미만' }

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

/** GEN S의 세 가지 기술 — 트랜지션스 공식 인포그래픽의 문구·수치·컬러를 그대로 씁니다. */
const TECH: {
  tag: string
  color: string
  sub: string
  pre?: string
  big: string
  unit: string
  lines: string[]
}[] = [
  {
    tag: 'GEN SPEED™',
    color: '#2f8f5f',
    sub: '빛에 즉각 반응하는 초고속 기술',
    pre: '<',
    big: '2',
    unit: 'MINUTES',
    lines: ['2분 이내에 탈색', 'Gen 8 대비 최대 2배 더 빠른 탈색', '25초 만에 선글라스처럼 어둡게 변색', '가장 빠르게 어두워지는 변색렌즈'],
  },
  {
    tag: 'GEN STYLE™',
    color: '#2b7fa8',
    sub: '화려하고 다채로운 색감',
    big: '8',
    unit: 'COLORS',
    lines: ['8가지 생생한 색상', '새롭게 추가된 루비 색상', '변색 과정에서 일관된 색상 톤 유지', '다양한 테와의 무궁무진한 조합'],
  },
  {
    tag: 'GEN SMART™',
    color: '#df8a3d',
    sub: '일상에서 경험하는 HD 시야',
    pre: 'UP TO',
    big: '40',
    unit: '%',
    lines: ['39% 더 빠르게 강렬한 빛에서 시야 회복', '탈색 과정에서 40% 더 빠르게 시야 회복', '탈색 과정에서 39.5% 더 개선된 대비 민감도'],
  },
]

/** 브로슈어의 '적용 가능 제품' 안내 */
const PRODUCTS = [
  { brand: '바리락스', list: ['바리락스 X 시리즈'] },
  { brand: '니콘', list: ['씨맥스 얼티밋', '씨맥스 마스터', '씨맥스 INF', 'NL 뷰핏', 'NL3 SP', 'NL SP'] },
]

/** 대각선 분할선이 기우는 폭(가로 %). */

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

/** 트랜지션스 단초점 가격표 — 변색 단초점(RX) 표. null은 '–'(취급 없음). */
type PriceCellData = { v: string; cap?: string } | null
const SINGLE_RX_ROWS: { name: string; rows: { coat: string; cells: PriceCellData[] }[] }[] = [
  {
    name: 'GEN S',
    rows: [
      { coat: 'ECC', cells: [null, null, { v: '40', cap: '기본+스타일' }, { v: '30', cap: '기본+스타일' }] },
      {
        coat: 'SEE+UV',
        cells: [
          { v: '95*', cap: '그레이·브라운' },
          { v: '75*', cap: '그레이·브라운' },
          { v: '43*' },
          { v: '33*' },
        ],
      },
    ],
  },
  {
    name: 'XTRACTIVE',
    rows: [
      { coat: 'Crizal Rock', cells: [null, null, { v: '43*' }, { v: '33*' }] },
      { coat: '스타일미러', cells: [null, null, { v: '46*', cap: 'Crizal Rock' }, null] },
    ],
  },
  {
    name: 'XTRACTIVE POLARIZED',
    rows: [{ coat: 'Crizal Rock', cells: [null, null, { v: '48*' }, { v: '38*' }] }],
  },
]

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
  const { params, preset } = useLineRoute()
  const [uv, setUv] = useState(() => Math.max(0, Math.min(85, numParam(params, 'uv', 85))))
  const [color, setColor] = useState<Color>(() => {
    const c = params.get('color')
    return c && (COLORS as { key: string }[]).some((x) => x.key === c) ? (c as Color) : 'gray'
  })
  const [tab, setTab] = useState<Tab>(() => {
    const t = params.get('tab')
    return t === 'palette' || t === 'scene' || t === 'compare' ? (t as Tab) : 'glasses'
  })
  /** '보이는 풍경' 탭 — 풍경 / 인물 실사 */
  const [viewKind, setViewKind] = useState<'street' | 'person'>('street')
  const cat = CAT_OF(uv)
  const strength = strengthOf(uv)
  const c = BY_KEY[color]
  const darkness = strength

  const pick = (key: Color, step?: number) => {
    setColor(key)
    if (step !== undefined) setUv(STEPS[step].uv)
  }

  /* ------------------ 같은 안경, 실내 ↔ 야외 (배경과 렌즈가 함께 바뀝니다) ------------------ */
  const photoRender = (mul: [number, number, number], amount: number) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    ctx.drawImage(base, 0, 0)
    if (amount <= 0.02) return

    const { dx, dy, dw, dh } = fitCover(img.naturalWidth, img.naturalHeight, W, H)
    const lenses = PHOTO_LENSES.map((poly) => polyOnCanvas(poly, dw, dh, dx, dy))

    // 렌즈를 통과한 빛처럼 채널을 곱해 어둡게 — 눈매와 하이라이트는 그대로 남습니다.
    const stained = tint(base, mul)
    const layer = makeCanvas(W, H)
    layer.ctx.drawImage(stained, 0, 0)

    // 어두워진 유리에도 남는 반사광
    layer.ctx.save()
    layer.ctx.globalCompositeOperation = 'screen'
    for (const b of lenses) {
      const xs = b.map((q) => q[0])
      const ys = b.map((q) => q[1])
      const x0 = Math.min(...xs)
      const y0 = Math.min(...ys)
      const w = Math.max(...xs) - x0
      const h = Math.max(...ys) - y0
      const g = layer.ctx.createLinearGradient(x0, y0, x0 + w * 0.55, y0 + h)
      g.addColorStop(0, 'rgba(255,255,255,0.15)')
      g.addColorStop(0.45, 'rgba(255,255,255,0.035)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      layer.ctx.fillStyle = g
      tracePoly(layer.ctx, b)
      layer.ctx.fill()
    }
    layer.ctx.restore()

    // 실제 변색렌즈처럼 눈매가 은은히 비치도록 원본을 아주 얇게 얹습니다.
    layer.ctx.save()
    layer.ctx.globalCompositeOperation = 'source-over'
    layer.ctx.globalAlpha = 0.12 + 0.07 * (1 - amount)
    layer.ctx.drawImage(base, 0, 0)
    layer.ctx.restore()

    // 렌즈 안쪽 모양대로 마스크 — 착색은 테 안쪽까지만 칠합니다.
    const mask = makeCanvas(W, H)
    mask.ctx.save()
    mask.ctx.filter = `blur(${Math.max(0.7, W * 0.0013)}px)`
    mask.ctx.fillStyle = '#fff'
    for (const b of lenses) {
      tracePoly(mask.ctx, b)
      mask.ctx.fill()
    }
    mask.ctx.restore()
    layer.ctx.globalCompositeOperation = 'destination-in'
    layer.ctx.drawImage(mask.c, 0, 0)

    // 테(림) 안쪽 경계에서 1px만 부드럽게 잇습니다 — 틈도 넘침도 없습니다.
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

        <div className="mt-4 flex items-center gap-2">
          <span className="rounded-full bg-[#eef1f5] px-2.5 py-1 text-[10.5px] font-extrabold text-[var(--sub)]">용도별 추천</span>
          <span className="h-px flex-1 bg-[var(--line)]" />
          <span className="text-[10px] font-semibold text-[var(--sub-2)]">고객 상황에 맞춰 고르기</span>
        </div>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ['GEN S 앰버', '골프 — 잔디와 볼을 구분하기 좋은 색', '#8a5a22'],
            ['XTRACTIVE 브라운', '눈 보호 — 라식·라섹·백내장 수술 후', '#5a3a22'],
            ['XTRACTIVE POLARIZED 그레이', '편광 — 낚시·수면 반사 제거', '#3b3f45'],
            ['GEN S 그린', '야외 스포츠 — 눈부심과 피로 완화', '#245c47'],
            ['GEN S 사파이어', '스타일 — 차분한 블루 톤', '#2a4a86'],
            ['GEN S 루비', '빛에 민감·광과민성 — 은은한 로즈 톤', '#8b2b47'],
          ].map(([k, v, c]) => (
            <div key={k} className="flex items-start gap-2 rounded-[10px] bg-[var(--card-2)] px-2.5 py-2">
              <span className="mt-[2px] h-4 w-4 shrink-0 rounded-full" style={{ background: c as string }} />
              <div className="min-w-0">
                <div className="text-[10.5px] font-extrabold text-[var(--ink-2)]">{k}</div>
                <div className="text-[10.5px] leading-snug text-[var(--sub)]">{v}</div>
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
            바리락스 착색 컬러 차트 <span className="ml-1 font-semibold">(매장 착색 주문용 · 눌러서 펼치기)</span>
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
              <b className="text-[var(--ink)]">{c.label}</b> · {STEPS[cat].label} · 투과율 {TRANS_OF[cat]}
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
    <div className="mt-2 overflow-hidden rounded-[14px] border border-[var(--line)] bg-white">
      <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[var(--line)] px-3.5 py-2.5">
        <div>
          <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">TRANSITIONS GEN S · GENIUS</div>
          <div className="mt-0.5 text-[14px] font-extrabold tracking-tight">세 가지 기술로 완성한 변색렌즈</div>
        </div>
        <span className="text-[10px] font-semibold text-[var(--sub-2)]">공식 인포그래픽 기준</span>
      </div>

      <div className="grid gap-px bg-[var(--line)] sm:grid-cols-3">
        {TECH.map((t) => (
          <div key={t.tag} className="bg-white px-3.5 py-3">
            <div className="flex items-center gap-1.5">
              <span
                className="grid h-4 w-4 shrink-0 place-items-center rounded-full"
                style={{ background: rgba(t.color, 0.13), color: t.color }}
              >
                <Icon name="check" size={9} strokeWidth={3.4} />
              </span>
              <span className="text-[11px] font-extrabold tracking-[0.01em]" style={{ color: t.color }}>
                {t.tag}
              </span>
            </div>
            <div className="mt-0.5 text-[10.5px] font-bold text-[var(--sub-2)]">{t.sub}</div>

            <div className="mt-2 flex items-end gap-2">
              <div>
                {t.pre && (
                  <div className="text-[9.5px] font-extrabold leading-none tracking-[0.06em]" style={{ color: t.color, opacity: 0.8 }}>
                    {t.pre}
                  </div>
                )}
                <div className="mono text-[32px] font-black leading-[0.95] tracking-[-0.03em]" style={{ color: t.color }}>
                  {t.big}
                </div>
              </div>
              <div className="pb-[3px] text-[9.5px] font-extrabold tracking-[0.1em]" style={{ color: t.color, opacity: 0.8 }}>
                {t.unit}
              </div>
            </div>

            <ul className="mt-2 grid gap-[3px]">
              {t.lines.map((l) => (
                <li key={l} className="flex items-start gap-1.5 text-[10.5px] font-semibold leading-[1.45] text-[var(--sub)]">
                  <span className="mt-[5px] h-[3px] w-[3px] shrink-0 rounded-full" style={{ background: t.color }} />
                  <span className="min-w-0">{l}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

    </div>
  )

  const outdoor = uv > 0

  const glassesView = (
    <div>
      <div
        className="media-stage relative select-none"
        style={{ aspectRatio: '4 / 3', boxShadow: '0 18px 50px -30px rgba(10,13,18,.55)' }}
      >
        {/* 실내 — 렌즈는 투명 */}
        <div className="media-layer">
          <SceneCanvas src={asset('images/photochromic-indoor.jpg')} render={photoRender(c.mul, 0)} version={`in-${color}`} />
        </div>
        {/* 야외 — 배경과 렌즈 농도가 0.9초에 걸쳐 함께 바뀝니다 */}
        <div className="media-layer" style={{ opacity: outdoor ? 1 : 0, transition: 'opacity .9s cubic-bezier(.4,0,.2,1)' }}>
          <SceneCanvas src={asset('images/photochromic-outdoor.jpg')} render={photoRender(c.mul, strength)} version={`out-${color}-${uv}`} />
        </div>

        <span className="media-tag" style={{ left: 12 }}>
          {outdoor ? '야외' : '실내 · 투명'}
          <span className="hidden sm:inline">{outdoor ? ` · ${c.label} · CAT ${cat}` : ''}</span>
        </span>
        <span className="media-tag" style={{ right: 12, opacity: 0.88 }}>
          NIKON TRANSITIONS GEN S
        </span>

        {/* 하단 — 컬러 · 실내/야외 */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] flex flex-col items-stretch gap-1.5 bg-gradient-to-t from-black/45 via-black/10 to-transparent p-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-2 sm:p-3.5">
          <div className="pointer-events-auto flex items-center justify-between gap-0.5 self-start rounded-full bg-white/92 px-2 py-1.5 shadow-lg backdrop-blur sm:justify-start">
            {COLORS.map((cc) => (
              <button
                key={cc.key}
                onClick={() => setColor(cc.key)}
                aria-pressed={color === cc.key}
                aria-label={`${cc.label} 렌즈`}
                className="focus-ring grid h-[26px] w-[26px] place-items-center rounded-full"
                style={{ boxShadow: color === cc.key ? '0 0 0 2px #fff, 0 0 0 4px var(--brand)' : 'none' }}
              >
                <span className="h-[17px] w-[17px] rounded-full border border-black/10" style={{ background: cc.dot }} />
              </button>
            ))}
          </div>
          <div className="pointer-events-auto flex items-center gap-1 self-end rounded-full bg-white/92 p-1 shadow-lg backdrop-blur">
            {[
              { on: !outdoor, label: '실내', icon: 'home', uv: 0 },
              { on: outdoor, label: '야외', icon: 'sun', uv: 85 },
            ].map((st) => (
              <button
                key={st.label}
                onClick={() => setUv(st.uv)}
                aria-pressed={st.on}
                className={`focus-ring flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[12.5px] font-extrabold transition-colors sm:px-3.5 ${
                  st.on ? 'bg-[var(--ink)] text-white' : 'text-[var(--ink-2)] hover:text-[var(--ink)]'
                }`}
              >
                <Icon name={st.icon} size={15} strokeWidth={2} />
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[10.5px] leading-relaxed text-[var(--sub-2)]">
        위 사진은 소비자의 이해를 돕기 위한 이미지입니다. 변색 농도는 날씨 및 환경에 따라 차이가 있을 수 있습니다.
      </p>
    </div>
  )

  const sceneView = (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        <span className="text-[10.5px] font-extrabold tracking-[0.08em] text-[var(--sub-2)]">보기</span>
        {([
          { key: 'street' as const, label: '풍경' },
          { key: 'person' as const, label: '인물 실사' },
        ]).map((s) => (
          <button
            key={s.key}
            onClick={() => setViewKind(s.key)}
            aria-pressed={viewKind === s.key}
            className="focus-ring rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors"
            style={{
              borderColor: viewKind === s.key ? 'var(--brand)' : 'var(--line-2)',
              background: viewKind === s.key ? 'var(--brand-soft)' : '#fff',
              color: viewKind === s.key ? 'var(--brand-ink)' : 'var(--sub)',
            }}
          >
            {s.label}
          </button>
        ))}
        <span className="ml-auto text-[10px] font-semibold text-[var(--sub-2)]">실외에서 짙어졌을 때의 모습</span>
      </div>

      {viewKind === 'person' ? (
        <div
          className="media-stage relative select-none"
          style={{ aspectRatio: '16 / 8.8', boxShadow: '0 18px 50px -30px rgba(10,13,18,.55)' }}
        >
          <img
            src={asset('images/sim-photo-outdoor.jpg')}
            alt="실외에서 진하게 변색된 안경을 쓴 사람"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <span className="media-tag" style={{ left: 12 }}>
            실외 · 진하게 변색된 상태
          </span>
          <span className="media-tag" style={{ right: 12, opacity: 0.88 }}>
            {c.label} · CAT {cat} · 투과율 {TRANS_OF[cat]}
          </span>
        </div>
      ) : (
        <SplitStage
          aspect={16 / 9}
          before={<SceneCanvas src={asset('images/sunny-street.jpg')} render={sceneRender([1, 1, 1])} version="clear" />}
          after={<SceneCanvas src={asset('images/sunny-street.jpg')} render={sceneRender(c.scene)} version={`${uv}-${color}`} />}
          beforeLabel="맨눈"
          afterLabel={afterLabel}
          footnote="같은 자리에서 같은 장면을 본 비교입니다. 변색 렌즈 쪽은 눈부심이 줄고 색이 한 톤 차분해집니다. 사진은 이해를 돕기 위한 시뮬레이션이고, 실제 농도는 자외선 세기·기온·렌즈 재질에 따라 달라집니다. 차 안에서는 유리 때문에 착색이 약합니다."
        />
      )}
    </div>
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
            label="햇빛 세기 (연출)"
            display={`UV ${uv}%`}
            min={0}
            max={85}
            value={uv}
            onChange={setUv}
            minLabel="실내 0%"
            maxLabel="맑은 한낮 85%"
            brandTrack
          />
          <p className="mt-1 text-[10px] leading-relaxed text-[var(--sub-2)]">
            슬라이더는 장면 햇빛의 세기를 바꿉니다. 렌즈 투과율은 오른쪽 공식 값(실내 약 90% → 한낮 14% 미만)으로 읽으세요.
          </p>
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
      footnote="사양: 니콘 렌즈웨어·Transitions Optical 공식 자료(2025~2026). GEN S는 UVA·UVB를 100% 막고 바이올렛 블루라이트를 실내 최대 32%, 야외 최대 85% 걸러냅니다. 23℃에서 25초 안에 카테고리3(투과율 18%)에 도달하고, 활성화 투과율은 14% 미만까지 내려가며, 실내 복귀는 투과율 70%까지 2분 미만입니다. 투과율은 그레이 폴리카보네이트/CR39 기준이며 온도·도수·재질·컬러에 따라 달라집니다. 흐린 날의 변색 농도는 공식 수치가 없어 화면에서 상대 연출로만 보여 드립니다."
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
              <span className="text-[10.5px] font-semibold text-[var(--sub-2)]">단위 만원 · VAT 포함</span>
            </div>

            {/* ① 프리미엄 변색 단초점 (RX) */}
            <div className="mt-3">
              <div className="flex items-center gap-1.5">
                <span className="h-3.5 w-1 rounded-full" style={{ background: 'linear-gradient(180deg,#4b6ea8,#2f4a7a)' }} />
                <span className="text-[11.5px] font-extrabold text-[var(--ink)]">프리미엄 변색 단초점 (RX)</span>
              </div>
              <div className="mt-1.5 overflow-x-auto rounded-[10px] border border-[var(--line)]">
                <table className="w-full border-collapse text-[10.5px]" style={{ minWidth: 480 }}>
                  <thead>
                    <tr className="bg-[#f3f6fa] text-[var(--sub)]">
                      <th className="whitespace-nowrap border-b border-[var(--line)] px-2 py-1.5 text-left font-extrabold" style={{ width: 96 }}>제품 · 코팅</th>
                      <th colSpan={3} className="border-b border-l border-[var(--line)] px-2 py-1.5 text-center font-extrabold text-[var(--ink-2)]">씨맥스 INF</th>
                      <th colSpan={3} className="border-b border-l border-[var(--line)] px-2 py-1.5 text-center font-extrabold text-[var(--ink-2)]">라이트 뷰핏</th>
                    </tr>
                    <tr className="bg-[#f8fafc] text-[var(--sub-2)]">
                      <th className="border-b border-[var(--line)] px-2 py-1 text-left text-[9.5px] font-bold">굴절률</th>
                      {['1.67', '1.60', '1.50', '1.67', '1.60', '1.50'].map((v, i) => (
                        <th key={i} className={`border-b border-[var(--line)] px-1.5 py-1 text-right text-[9.5px] font-bold ${i === 0 || i === 3 ? 'border-l' : ''}`}>{v}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      { name: 'GEN S', cells: ['77', '67', '57', '62', '52', '42'], cap: '기본+스타일컬러' },
                      { name: 'XTRACTIVE', cells: ['–', '–', '–', '65*', '55*', '45*'], cap: '기본+스타일미러' },
                      { name: 'XTRACTIVE POLARIZED', cells: ['–', '–', '–', '70*', '60*', '50*'] },
                    ].map((r, ri) => (
                      <tr key={r.name} className={ri % 2 ? 'bg-[#fbfcfd]' : ''}>
                        <th scope="row" className="whitespace-nowrap border-b border-[var(--line)] px-2 py-1.5 text-left align-middle text-[10px] font-extrabold text-[var(--ink-2)]">{r.name}</th>
                        {r.cells.map((v, i) => (
                          <td key={i} className={`border-b border-[var(--line)] px-1.5 py-1.5 text-right align-middle ${i === 0 || i === 3 ? 'border-l' : ''} ${v === '–' ? 'text-[var(--sub-2)]' : 'mono font-extrabold text-[var(--ink)]'}`}>
                            {v === '–' ? '–' : v.endsWith('*') ? `${v.slice(0, -1)}만*` : `${v}만`}
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr className="bg-[#f8fafc]">
                      <th scope="row" className="px-2 py-1.5 text-left text-[9.5px] font-extrabold text-[var(--sub)]">마킹</th>
                      {['π4', 'π3', 'π1', '∪4', '∪3', '∪1'].map((v, i) => (
                        <td key={i} className={`px-1.5 py-1.5 text-right text-[10px] font-bold text-[var(--sub)] ${i === 0 || i === 3 ? 'border-l border-[var(--line)]' : ''}`}>{v}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ② 변색 단초점 (RX) */}
            <div className="mt-3.5">
              <div className="flex items-center gap-1.5">
                <span className="h-3.5 w-1 rounded-full" style={{ background: 'linear-gradient(180deg,#6f8fbf,#43608c)' }} />
                <span className="text-[11.5px] font-extrabold text-[var(--ink)]">변색 단초점 (RX)</span>
              </div>
              <div className="mt-1.5 overflow-x-auto rounded-[10px] border border-[var(--line)]">
                <table className="w-full border-collapse text-[10.5px]" style={{ minWidth: 560 }}>
                  <thead>
                    <tr className="bg-[#f3f6fa] text-[var(--sub)]">
                      <th className="whitespace-nowrap border-b border-[var(--line)] px-2 py-1.5 text-left font-extrabold" style={{ width: 92 }}>제품</th>
                      <th className="whitespace-nowrap border-b border-l border-[var(--line)] px-2 py-1.5 text-left font-extrabold" style={{ width: 104 }}>코팅</th>
                      {['1.74 비구면', '1.67 비구면', '1.60 구면', '1.50 구면'].map((v, i) => (
                        <th key={v} className={`whitespace-nowrap border-b border-[var(--line)] px-1.5 py-1.5 text-right font-extrabold ${i === 0 ? 'border-l' : ''}`}>{v}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {SINGLE_RX_ROWS.map((g, gi) =>
                      g.rows.map((r, ri) => (
                        <tr key={`${g.name}-${r.coat}`} className={gi % 2 ? 'bg-[#fbfcfd]' : ''}>
                          {ri === 0 && (
                            <th
                              scope="row"
                              rowSpan={g.rows.length}
                              className="whitespace-nowrap border-b border-[var(--line)] px-2 py-1.5 text-left align-middle text-[9.5px] font-extrabold leading-tight text-[var(--ink-2)]"
                            >
                              {g.name}
                            </th>
                          )}
                          <td className="whitespace-nowrap border-b border-l border-[var(--line)] px-2 py-1.5 text-left align-middle text-[9.5px] font-bold text-[var(--sub)]">
                            {r.coat}
                          </td>
                          {r.cells.map((c, i) => (
                            <td
                              key={i}
                              className={`border-b border-[var(--line)] px-1.5 py-1 text-right align-middle ${i === 0 ? 'border-l' : ''}`}
                            >
                              {c ? (
                                <>
                                  <span className="mono block text-[11px] font-extrabold text-[var(--ink)]">
                                    {c.v.endsWith('*') ? `${c.v.slice(0, -1)}만*` : `${c.v}만`}
                                  </span>
                                  {c.cap && <span className="block text-[8px] font-semibold text-[var(--sub-2)]">{c.cap}</span>}
                                </>
                              ) : (
                                <span className="text-[var(--sub-2)]">–</span>
                              )}
                            </td>
                          ))}
                        </tr>
                      )),
                    )}
                    <tr className="bg-[#f8fafc]">
                      <th scope="row" className="px-2 py-1.5 text-left text-[9.5px] font-extrabold text-[var(--sub)]">마킹</th>
                      <td className="border-l border-[var(--line)] px-2 py-1.5" />
                      {['N5', 'N4', '∪3', 'N1·N2'].map((v, i) => (
                        <td key={i} className={`px-1.5 py-1.5 text-right text-[10px] font-bold text-[var(--sub)] ${i === 0 ? 'border-l border-[var(--line)]' : ''}`}>{v}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ③ 변색 단초점 (여벌) */}
            <div className="mt-3.5">
              <div className="flex items-center gap-1.5">
                <span className="h-3.5 w-1 rounded-full" style={{ background: 'linear-gradient(180deg,#9aa8bb,#7a8798)' }} />
                <span className="text-[11.5px] font-extrabold text-[var(--ink)]">변색 단초점 (여벌)</span>
              </div>
              <div className="mt-1.5 overflow-x-auto rounded-[10px] border border-[var(--line)]">
                <table className="w-full border-collapse text-[10.5px]" style={{ minWidth: 420 }}>
                  <thead>
                    <tr className="bg-[#f3f6fa] text-[var(--sub)]">
                      <th className="whitespace-nowrap border-b border-[var(--line)] px-2 py-1.5 text-left font-extrabold" style={{ width: 90 }}>제품 · 코팅</th>
                      <th colSpan={2} className="border-b border-l border-[var(--line)] px-2 py-1.5 text-center font-extrabold text-[var(--ink-2)]">GEN S ECC</th>
                      <th colSpan={2} className="border-b border-l border-[var(--line)] px-2 py-1.5 text-center font-extrabold text-[var(--ink-2)]">클래식 ECCUV</th>
                    </tr>
                    <tr className="bg-[#f8fafc] text-[var(--sub-2)]">
                      <th className="border-b border-[var(--line)] px-2 py-1 text-left text-[9.5px] font-bold">굴절률</th>
                      {['1.60 비구면', '1.56 비구면', '1.60 비구면', '1.56 비구면'].map((v, i) => (
                        <th key={i} className={`border-b border-[var(--line)] px-1.5 py-1 text-right text-[9.5px] font-bold ${i === 0 || i === 2 ? 'border-l' : ''}`}>{v}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className="border-b border-[var(--line)] px-2 py-1.5 text-left text-[10px] font-extrabold text-[var(--ink-2)]">여벌 가격</th>
                      {[
                        ['35', '그레이·브라운'],
                        ['25', '그레이'],
                        ['22', '그레이·브라운'],
                        ['15', '그레이·브라운'],
                      ].map(([v, cap], i) => (
                        <td key={i} className={`border-b border-[var(--line)] px-1.5 py-1 text-right ${i === 0 || i === 2 ? 'border-l' : ''}`}>
                          <span className="mono block text-[11px] font-extrabold text-[var(--ink)]">{v}만</span>
                          <span className="block text-[8px] font-semibold text-[var(--sub-2)]">{cap}</span>
                        </td>
                      ))}
                    </tr>
                    <tr className="bg-[#f8fafc]">
                      <th scope="row" className="px-2 py-1.5 text-left text-[9.5px] font-extrabold text-[var(--sub)]">마킹</th>
                      {['N3', 'N2', 'N3C', 'N2C'].map((v, i) => (
                        <td key={i} className={`px-1.5 py-1.5 text-right text-[10px] font-bold text-[var(--sub)] ${i === 0 || i === 2 ? 'border-l border-[var(--line)]' : ''}`}>{v}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 국산·아사히 참고 단가 — 니콘과 바로 비교 설명 */}
            <div className="mt-3 rounded-[10px] border border-[var(--line)] bg-[var(--card-2)] p-2.5">
              <div className="text-[10px] font-extrabold tracking-[0.06em] text-[var(--sub-2)]">국산 · 아사히 기본 변색 참고 단가</div>
              <div className="mt-1.5 grid gap-1 text-[10px] font-semibold text-[var(--sub)] sm:grid-cols-2">
                <div className="flex items-baseline justify-between gap-2 rounded-[7px] bg-white px-2 py-1">
                  <span className="font-extrabold text-[var(--ink-2)]">국산 ARION</span>
                  <span className="mono text-[10px]">1.56 8~12만 · 1.60 15~20만 · 1.67 25만</span>
                </div>
                <div className="flex items-baseline justify-between gap-2 rounded-[7px] bg-white px-2 py-1">
                  <span className="font-extrabold text-[var(--ink-2)]">아사히 ASAHI-LITE</span>
                  <span className="mono text-[10px]">1.56 10만 · 1.60 25만 · 1.67 30만 · 1.74 50만</span>
                </div>
              </div>
              <div className="mt-1 text-[9px] leading-relaxed text-[var(--sub-2)]">
                위 표는 니콘 트랜지션스 기준입니다. 국산·아사히는 예산에 맞춘 대안으로, 선실크 1.60 비구면 선글라스(GRAY 85)는 10만입니다.
              </div>
            </div>
            <ul className="mt-2.5 grid gap-0.5 text-[9.5px] leading-relaxed text-[var(--sub-2)]">
              <li>* 태국 주문: 기본 납기 8~9일 · 스타일미러 13~14일</li>
              <li>※ GEN S 스타일컬러는 씨맥스 INF는 SEE+UV, 라이트 뷰핏은 Crizal Rock 코팅으로 제공</li>
              <li>※ XTRACTIVE 스타일미러는 지정 컬러만: 블루·포레스트그린(그레이 변색), 바이올렛·골드핑크·실버·브론즈(브라운 변색)</li>
              <li>매장 판매 단가 기준(VAT 포함). 도수·코팅·옵션에 따라 달라지며, 정확한 금액은 단가표에서 확인하세요.</li>
            </ul>
          </div>
        </>
      }
      priceHref="#/prices?kind=function"
      priceLabel="변색 렌즈 가격"
    />
  )
}
