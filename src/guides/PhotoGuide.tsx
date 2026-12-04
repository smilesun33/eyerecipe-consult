import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, tint, makeCanvas } from '../lib/imaging'
import { Slider, Chip } from '../ui'
import { asset } from '../lib/asset'

type Color = 'gray' | 'brown' | 'green'

const COLOR_MUL: Record<Color, [number, number, number]> = {
  gray: [1, 1, 1],
  brown: [1.04, 0.95, 0.84],
  green: [0.92, 1.0, 0.9],
}

export default function PhotoGuide({ go }: { go: (p: string) => void }) {
  const [uv, setUv] = useState(85)
  const [color, setColor] = useState<Color>('gray')

  const darkness = (uv / 85) * 0.8
  const t = 1 - darkness
  const mul = COLOR_MUL[color].map((m) => m * t) as [number, number, number]

  const render = (tone: [number, number, number]) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    const lit = applyLens(base, {
      contrast: 1 + darkness * 0.34,
      saturate: 1 + darkness * 0.08,
      brightness: 1,
      bloomStrength: 0.55 * (1 - darkness),
      bloomThreshold: 0.8,
      bloomRadius: 18,
    })
    if (tone[0] === 1 && tone[1] === 1 && tone[2] === 1) {
      ctx.drawImage(lit, 0, 0)
      return
    }
    const out = makeCanvas(W, H)
    out.ctx.drawImage(tint(lit, tone), 0, 0)
    // keep a little specular life after tinting
    out.ctx.globalCompositeOperation = 'screen'
    out.ctx.globalAlpha = 0.03 * (1 - darkness)
    out.ctx.filter = 'blur(2px)'
    out.ctx.drawImage(lit, 0, 0)
    out.ctx.filter = 'none'
    ctx.drawImage(out.c, 0, 0)
  }

  const cat = uv === 0 ? '0' : uv < 20 ? '1' : uv < 60 ? '2' : '3'

  return (
    <GuideShell
      id="photochromic"
      go={go}
      scene={
        <SplitStage
          before={<SceneCanvas src={asset('images/sunny-street.jpg')} render={render([1, 1, 1])} version="clear" />}
          after={<SceneCanvas src={asset('images/sunny-street.jpg')} render={render(mul)} version={`${uv}-${color}`} />}
          beforeLabel="실내 · UV 0%"
          afterLabel={`야외 · UV ${uv}%`}
          footnote="변색은 자외선 세기와 온도에 따라 농도가 달라집니다. 차 안에서는 유리 때문에 착색이 약합니다."
        />
      }
      controls={
        <div className="grid gap-4">
          <Slider
            label="자외선 강도"
            display={`UV ${uv}%`}
            min={0}
            max={85}
            value={uv}
            onChange={setUv}
            minLabel="실내"
            maxLabel="맑은 한낮"
            brandTrack
          />
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[12px] font-bold text-[var(--sub)]">컬러</span>
            <Chip on={color === 'gray'} onClick={() => setColor('gray')}>
              그레이
            </Chip>
            <Chip on={color === 'brown'} onClick={() => setColor('brown')}>
              브라운
            </Chip>
            <Chip on={color === 'green'} onClick={() => setColor('green')}>
              그린
            </Chip>
            <span className="ml-auto text-[11.5px] text-[var(--sub-2)]">
              착색 농도 카테고리 {cat} · 투과율 약 {Math.round(t * 100)}%
            </span>
          </div>
        </div>
      }
      facts={[
        { label: '착색', value: `CAT ${cat}` },
        { label: '복귀', value: '2분 이내' },
        { label: 'UV 차단', value: '100%' },
      ]}
      notes={[
        {
          title: '실내와 야외를 한 켤레로',
          body: '실내에서는 투명하고, 밖에 나가면 25초 안에 선글라스 농도까지 짙어집니다. 선글라스를 따로 챙기지 않아도 됩니다.',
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
