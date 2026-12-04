import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, type ScenePreset } from '../lib/imaging'
import { Slider, Seg } from '../ui'
import { asset } from '../lib/asset'

export default function NightGuide({ go }: { go: (p: string) => void }) {
  const [glare, setGlare] = useState(80)
  const [wet, setWet] = useState<'dry' | 'wet'>('wet')

  const g = glare / 100
  const before: ScenePreset = {
    contrast: 1.0,
    brightness: 1.02,
    bloomThreshold: 0.42 - g * 0.08,
    bloomRadius: 20 + g * 16,
    bloomStrength: 0.85 + g * 1.45,
    veiling: 0.04 + g * 0.22,
    veilingColor: wet === 'wet' ? '214,224,238' : '226,232,240',
    lights: [
      { x: 0.258, y: 0.515, r: 0.055, s: 0.5 + g * 0.7, rays: 6 },
      { x: 0.282, y: 0.515, r: 0.035, s: 0.45 + g * 0.6, rays: 4 },
      { x: 0.523, y: 0.4, r: 0.022, s: 0.22 + g * 0.24 },
    ],
    saturate: 0.98,
  }

  const after: ScenePreset = {
    contrast: 1.2,
    saturate: 1.07,
    brightness: 1.03,
    bloomThreshold: 0.8,
    bloomRadius: 9,
    bloomStrength: 0.14,
    veiling: 0.012,
    gamma: 1.24,
    sharpen: { amount: 0.5, radius: 1.8 },
    lights: [{ x: 0.258, y: 0.515, r: 0.03, s: 0.22, rays: 2 }],
  }

  const render = (p: ScenePreset) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    const out = applyLens(base, p)
    ctx.drawImage(out, 0, 0)
  }

  return (
    <GuideShell
      id="night"
      go={go}
      scene={
        <SplitStage
          before={<SceneCanvas src={asset('images/drive-night.jpg')} render={render(before)} version={`${glare}-${wet}`} />}
          after={<SceneCanvas src={asset('images/drive-night.jpg')} render={render(after)} version="after" />}
          beforeLabel="일반 렌즈"
          afterLabel="가디언 · 드라이브세이프"
          footnote="같은 사진에서 전조등 번짐과 노면 대비만 바꾼 시뮬레이션입니다."
        />
      }
      controls={
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <Slider
            label="마주 오는 전조등 세기"
            display={`${glare}%`}
            min={20}
            max={100}
            value={glare}
            onChange={setGlare}
            minLabel="약함"
            maxLabel="매우 밝음"
            brandTrack
          />
          <Seg
            value={wet}
            onChange={setWet}
            label="노면 상태"
            options={[
              { value: 'dry', label: '마른 노면' },
              { value: 'wet', label: '비 온 뒤' },
            ]}
          />
        </div>
      }
      facts={[
        { label: '전조등 번짐', value: '-62%' },
        { label: '노면 경계', value: '+38%' },
        { label: '권장', value: '야간·비' },
      ]}
      notes={[
        {
          title: '무엇이 달라지나요',
          body: '렌즈 표면 반사와 눈 안에서 흩어지는 빛을 줄여, 전조등 주변의 커다란 번짐을 작게 만듭니다. 노면의 차선과 표지판 경계가 살아납니다.',
          tone: 'brand',
        },
        {
          title: '권하는 분',
          body: '밤 운전이 잦은 분, 비 오는 날 차선이 안 보여 불안한 분, LED 전조등이 유난히 부신 분.',
        },
        {
          title: '상담 팁',
          body: '운전 비중이 높으면 단초점 드라이브세이프, 노안이 있으면 누진 드라이브세이프나 오피스와 함께 비교해 보세요.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?brand=zeiss&kind=single"
      priceLabel="드라이브세이프 · 가디언 가격"
    />
  )
}
