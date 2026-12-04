import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, fitCover, lensBase, tint, makeCanvas } from '../lib/imaging'
import { Slider } from '../ui'
import { asset } from '../lib/asset'

type Color = 'gray' | 'brown' | 'green'
type Tab = 'glasses' | 'scene'

const COLOR_MUL: Record<Color, [number, number, number]> = {
  gray: [0.18, 0.19, 0.2],
  brown: [0.26, 0.17, 0.11],
  green: [0.16, 0.23, 0.17],
}

const COLOR_LABEL: Record<Color, string> = { gray: '그레이', brown: '브라운', green: '그린' }

/** face-glasses-43.jpg 안의 두 렌즈 외곽 (이미지 기준 비율) */
const LENS_BOXES = [
  { x0: 0.305, x1: 0.435, y0: 0.375, y1: 0.558 },
  { x0: 0.588, x1: 0.718, y0: 0.375, y1: 0.558 },
]

const PRESETS = [
  { uv: 0, label: '실내 · 투명', hint: 'UV 0%', icon: '🏠' },
  { uv: 35, label: '흐린 날', hint: 'UV 35%', icon: '☁️' },
  { uv: 85, label: '화창한 날', hint: 'UV 85%', icon: '☀️' },
]

const CAT_OF = (uv: number) => (uv === 0 ? 0 : uv < 20 ? 1 : uv < 60 ? 2 : 3)
const TRANS_OF: Record<number, string> = { 0: '약 90%', 1: '약 60%', 2: '약 30%', 3: '약 14%' }

export default function PhotoGuide({ go }: { go: (p: string) => void }) {
  const [uv, setUv] = useState(85)
  const [color, setColor] = useState<Color>('gray')
  const [tab, setTab] = useState<Tab>('glasses')

  const darkness = (uv / 85) * 0.8
  const t = 1 - darkness
  const tintStrength = Math.pow(uv / 85, 0.55) * 0.9
  const mul = COLOR_MUL[color]
  const cat = CAT_OF(uv)

  /* ------------------------- 안경 렌즈가 물드는 모습 ------------------------- */
  const glassesRender = (tone: [number, number, number], alpha: number) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    ctx.drawImage(base, 0, 0)
    if (alpha <= 0.01) return

    const stained = tint(base, tone)
    const iw = img.naturalWidth
    const ih = img.naturalHeight
    const { dx, dy, dw, dh } = fitCover(iw, ih, W, H)

    for (const b of LENS_BOXES) {
      const x = dx + b.x0 * dw
      const y = dy + b.y0 * dh
      const w = (b.x1 - b.x0) * dw
      const h = (b.y1 - b.y0) * dh
      const r = Math.min(w, h) * 0.44

      const path = () => {
        ctx.beginPath()
        if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r)
        else ctx.rect(x, y, w, h)
      }

      ctx.save()
      path()
      ctx.clip()
      ctx.globalAlpha = alpha
      ctx.drawImage(stained, 0, 0)
      // 렌즈 유리에 비치는 빛 — 착색될수록 약해집니다.
      const g = ctx.createLinearGradient(x, y, x + w, y + h)
      g.addColorStop(0, 'rgba(255,255,255,0.32)')
      g.addColorStop(0.45, 'rgba(255,255,255,0.04)')
      g.addColorStop(1, 'rgba(0,0,0,0.20)')
      ctx.globalAlpha = 0.5 * alpha + 0.06
      ctx.fillStyle = g
      ctx.fillRect(x, y, w, h)
      ctx.restore()

      // 테두리 살짝 어둡게
      ctx.save()
      path()
      ctx.globalAlpha = 0.45 * alpha
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'
      ctx.lineWidth = Math.max(1.4, W * 0.0035)
      ctx.stroke()
      ctx.restore()
    }
  }

  /* ---------------------------- 세상이 보이는 모습 ---------------------------- */
  const sceneRender = (tone: [number, number, number]) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    const lit = applyLens(base, {
      contrast: 1 + darkness * 0.34,
      saturate: 1 + darkness * 0.08,
      brightness: 1,
      bloomStrength: 0.55 * (1 - darkness),
      bloomThreshold: 0.8,
      bloomRadius: 18,
    })
    if (uv === 0) {
      ctx.drawImage(lit, 0, 0)
      return
    }
    const out = makeCanvas(W, H)
    out.ctx.drawImage(
      tint(lit, tone.map((m) => 1 - (1 - m) * Math.min(0.55, tintStrength * 0.62)) as [number, number, number]),
      0,
      0,
    )
    out.ctx.globalCompositeOperation = 'screen'
    out.ctx.globalAlpha = 0.03 * (1 - darkness)
    out.ctx.filter = 'blur(2px)'
    out.ctx.drawImage(lit, 0, 0)
    out.ctx.filter = 'none'
    ctx.drawImage(out.c, 0, 0)
  }

  const afterLabel = uv === 0 ? '실내 · 투명' : `UV ${uv}% · ${COLOR_LABEL[color]}`

  const scene = tab === 'glasses' ? (
    <div className="grid gap-2 sm:grid-cols-2">
      {[
        { node: <SceneCanvas src={asset('images/face-glasses-43.jpg')} render={glassesRender([1, 1, 1], 0)} version="clear" />, label: '실내 · UV 0%', sub: '투명', tone: 'clear' as const },
        { node: <SceneCanvas src={asset('images/face-glasses-43.jpg')} render={glassesRender(mul, tintStrength)} version={`${uv}-${color}`} />, label: uv === 0 ? '실내 · UV 0%' : `UV ${uv}% · ${COLOR_LABEL[color]}`, sub: uv === 0 ? '투명' : `CAT ${cat}`, tone: 'tinted' as const },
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
      <div className="sm:col-span-2 text-[11.5px] leading-relaxed text-[var(--sub-2)]">
        같은 사람·같은 안경에서 렌즈만 자외선 농도에 따라 물듭니다(시뮬레이션). 온도가 낮을수록 짙게, 높을수록 옅게 변합니다.
      </div>
    </div>
  ) : (
    <SplitStage
      before={<SceneCanvas src={asset('images/sunny-street.jpg')} render={sceneRender([1, 1, 1])} version="clear" />}
      after={<SceneCanvas src={asset('images/sunny-street.jpg')} render={sceneRender(mul)} version={`${uv}-${color}`} />}
      beforeLabel="맨눈"
      afterLabel={afterLabel}
      footnote="같은 장면을 변색 렌즈로 봤을 때의 밝기·대비 변화입니다. 차 안에서는 유리 때문에 착색이 약합니다."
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
        <div className="flex flex-wrap items-center gap-1.5">
          {(['gray', 'brown', 'green'] as Color[]).map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              data-on={color === c}
              className="chip focus-ring"
              aria-pressed={color === c}
            >
              <span
                className="h-3.5 w-3.5 rounded-full border border-black/10"
                style={{ background: c === 'gray' ? '#5b6068' : c === 'brown' ? '#7a5637' : '#4f6b4c' }}
              />
              {COLOR_LABEL[c]}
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
          색상 <b className="text-[var(--ink)]">{COLOR_LABEL[color]}</b>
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
          title: '투명 → 옅은 색 → 선글라스',
          body: '실내(UV 0%)에서는 투명하고, 흐린 날(UV 35%)에는 옅게, 화창한 날(UV 85%)에는 선글라스만큼 짙어집니다. 자외선이 사라지면 다시 투명으로 돌아옵니다.',
          tone: 'brand',
        },
        {
          title: '컬러 선택',
          body: '그레이는 색 왜곡이 적고, 브라운은 노면·풍경 대비를 부드럽게 살립니다. 그린은 자연스러운 착색으로 남녀 모두 무난합니다.',
        },
        {
          title: '차 안에서는',
          body: '자동차 유리가 자외선을 막아 착색이 약합니다. 운전이 많으면 변색만 기대하지 말고 편광 선글라스를 함께 권하세요.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?kind=function"
      priceLabel="변색 렌즈 가격"
    />
  )
}
