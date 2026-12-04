import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, fitCover, lensBase, makeCanvas, tint } from '../lib/imaging'
import { Slider } from '../ui'
import { asset } from '../lib/asset'

/**
 * 변색렌즈 가이드 — 니콘 트랜지션스® GEN S™
 *
 * 인물 사진 대신 브랜드 톤(피치 → 코랄 → 라일락 → 스카이)의 안경 제품 컷을 쓰고,
 * 같은 컷에서 렌즈 영역만 자외선 농도·컬러에 따라 물들입니다.
 * 25초 / 2분 / 8컬러 / 14% 는 니콘 렌즈웨어·Transitions Optical 공식 자료 기준입니다.
 */

type Color = 'gray' | 'brown' | 'graphite' | 'amber' | 'emerald' | 'sapphire' | 'amethyst' | 'ruby'
type Tab = 'glasses' | 'scene'

/** GEN S 공식 8컬러. 값은 렌즈를 통과한 빛의 채널별 감쇠(곱)입니다. */
const COLORS: { key: Color; label: string; dot: string; mul: [number, number, number]; scene: [number, number, number]; isNew?: boolean }[] = [
  { key: 'gray', label: '그레이', dot: '#4b5157', mul: [0.26, 0.27, 0.29], scene: [0.46, 0.47, 0.5] },
  { key: 'brown', label: '브라운', dot: '#7a5636', mul: [0.33, 0.22, 0.13], scene: [0.52, 0.4, 0.26] },
  { key: 'graphite', label: '그라파이트 그린', dot: '#3f4f47', mul: [0.22, 0.27, 0.23], scene: [0.4, 0.5, 0.44] },
  { key: 'amber', label: '앰버', dot: '#a9761e', mul: [0.4, 0.26, 0.08], scene: [0.58, 0.44, 0.2] },
  { key: 'emerald', label: '에메랄드', dot: '#1f6b50', mul: [0.1, 0.3, 0.22], scene: [0.28, 0.56, 0.44] },
  { key: 'sapphire', label: '사파이어', dot: '#26478f', mul: [0.12, 0.2, 0.4], scene: [0.3, 0.42, 0.68] },
  { key: 'amethyst', label: '아메시스트', dot: '#5b3a6e', mul: [0.26, 0.14, 0.33], scene: [0.48, 0.34, 0.62] },
  { key: 'ruby', label: '루비', dot: '#8c1f3a', mul: [0.34, 0.1, 0.18], scene: [0.56, 0.28, 0.36], isNew: true },
]

const BY_KEY = Object.fromEntries(COLORS.map((c) => [c.key, c])) as Record<Color, (typeof COLORS)[number]>

/** gen-s-frame.jpg 안의 두 렌즈 안쪽 (이미지 기준 비율) */
const LENS_BOXES = [
  { x0: 0.1592, x1: 0.4505, y0: 0.3623, y1: 0.6943 },
  { x0: 0.5521, x1: 0.8477, y0: 0.3623, y1: 0.6943 },
]

const PRESETS = [
  { uv: 0, label: '실내 · 투명', hint: 'UV 0%', icon: '🏠' },
  { uv: 35, label: '흐린 날', hint: 'UV 35%', icon: '☁️' },
  { uv: 85, label: '화창한 날', hint: 'UV 85%', icon: '☀️' },
]

const CAT_OF = (uv: number) => (uv === 0 ? 0 : uv < 20 ? 1 : uv < 60 ? 2 : 3)
const TRANS_OF: Record<number, string> = { 0: '약 90%', 1: '약 60%', 2: '약 30%', 3: '약 14%' }

/** 자외선 → 착색 강도. CAT3(14%)까지 회차가 고르게 오도록 완만한 곡선을 씁니다. */
const strengthOf = (uv: number) => Math.pow(Math.max(0, Math.min(1, uv / 85)), 0.75)

export default function PhotoGuide({ go }: { go: (p: string) => void }) {
  const [uv, setUv] = useState(85)
  const [color, setColor] = useState<Color>('gray')
  const [tab, setTab] = useState<Tab>('glasses')

  const cat = CAT_OF(uv)
  const strength = strengthOf(uv)
  const c = BY_KEY[color]
  const darkness = strength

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
      return { x: dx + b.x0 * dw - w * 0.003, y: dy + b.y0 * dh - h * 0.003, w: w * 1.006, h: h * 1.006, r: Math.min(w, h) * 0.4 }
    })
    const path = (ctx2: CanvasRenderingContext2D, b: { x: number; y: number; w: number; h: number; r: number }) => {
      ctx2.beginPath()
      if (typeof ctx2.roundRect === 'function') ctx2.roundRect(b.x, b.y, b.w, b.h, b.r)
      else ctx2.rect(b.x, b.y, b.w, b.h)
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
    layer.ctx.strokeStyle = 'rgba(16,19,26,0.34)'
    layer.ctx.lineWidth = Math.max(1.6, W * 0.004)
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

  const scene = tab === 'glasses' ? (
    <div className="grid gap-2 sm:grid-cols-2">
      {[
        {
          node: <SceneCanvas src={asset('images/gen-s-frame.jpg')} render={glassesRender(c.mul, 0)} version="clear" />,
          label: '실내 · UV 0%',
          sub: '투명',
          tone: 'clear' as const,
        },
        {
          node: <SceneCanvas src={asset('images/gen-s-frame.jpg')} render={glassesRender(c.mul, strength)} version={`${uv}-${color}`} />,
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
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:col-span-2">
        <span className="rounded-full bg-[#f0f2f6] px-2.5 py-1 text-[10.5px] font-extrabold tracking-[0.02em] text-[var(--sub)]">NIKON LENSWEAR</span>
        <span className="text-[11.5px] leading-relaxed text-[var(--sub-2)]">
          같은 안경·같은 조명에서 렌즈만 자외선에 반응합니다. 온도가 낮을수록 짙게, 높을수록 옅게 변합니다.
        </span>
      </div>
    </div>
  ) : (
    <SplitStage
      before={<SceneCanvas src={asset('images/sunny-street.jpg')} render={sceneRender([1, 1, 1])} version="clear" />}
      after={<SceneCanvas src={asset('images/sunny-street.jpg')} render={sceneRender(c.scene)} version={`${uv}-${color}`} />}
      beforeLabel="맨눈"
      afterLabel={afterLabel}
      footnote="같은 장면을 변색 렌즈로 봤을 때의 밝기·대비·색 변화입니다. 차 안에서는 유리 때문에 착색이 약합니다."
    />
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
          컬러 <span className="text-[10.5px] font-semibold text-[var(--sub-2)]">GEN S 8가지</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {COLORS.map((cc) => (
            <button
              key={cc.key}
              onClick={() => setColor(cc.key)}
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
      </div>

      <div>
        <div className="mb-1.5 text-[12px] font-bold text-[var(--sub)]">오늘 자외선은?</div>
        <div className="grid grid-cols-3 gap-2">
          {PRESETS.map((p) => {
            const on = uv === p.uv
            return (
              <button
                key={p.uv}
                onClick={() => setUv(p.uv)}
                data-on={on}
                className={`focus-ring flex flex-col items-center justify-center gap-0.5 rounded-[12px] border px-2 py-3 transition-colors ${
                  on ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-ink)]' : 'border-[var(--line-2)] bg-white text-[var(--sub)] hover:text-[var(--ink)]'
                }`}
              >
                <span className="text-[16px] leading-none">{p.icon}</span>
                <span className="mt-1 text-[12.5px] font-extrabold">{p.label}</span>
                <span className="mono text-[10.5px] font-semibold">{p.hint}</span>
              </button>
            )
          })}
        </div>
      </div>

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
          title: '25초면 선글라스, 2분이면 투명',
          body: '자외선을 받으면 25초 만에 CAT 3(선글라스 수준)까지 짙어지고, 실내로 들어오면 2분 이내에 투명으로 돌아옵니다. 온도가 낮을수록 짙게, 높을수록 옅게 변합니다.',
          tone: 'brand',
        },
        {
          title: '8가지 컬러',
          body: '그레이·브라운·그라파이트 그린·앰버·에메랄드·사파이어·아메시스트, 그리고 새로 추가된 루비까지 8색. 진한 상태에서도 색이 탁해지지 않습니다.',
        },
        {
          title: '빛 차단까지',
          body: 'UVA·UVB를 100% 막고, 바이올렛 블루라이트를 실내에서 최대 32%, 야외에서 최대 85% 걸러냅니다.',
        },
        {
          title: '차 안에서는',
          body: '자동차 유리가 자외선을 막아 착색이 약합니다. 운전이 많으면 변색만 기대하지 말고 편광 선글라스를 함께 권하세요.',
          tone: 'gold',
        },
      ]}
      footnote="사양: 니콘 렌즈웨어·Transitions Optical 공식 자료(2025). 25초·2분·14%는 그레이 폴리카보네이트/CR39 기준이며 온도·도수·재질에 따라 달라집니다. 니콘 NL·내추럴·프레지오·시맥스 등에 적용됩니다."
      priceHref="#/prices?kind=function"
      priceLabel="변색 렌즈 가격"
    />
  )
}
