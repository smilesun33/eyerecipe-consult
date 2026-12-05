import { useState } from 'react'
import { DragLensStage, SceneCanvas } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, type ScenePreset } from '../lib/imaging'
import { Slider, Seg } from '../ui'
import { asset } from '../lib/asset'

type Scene = 'day' | 'night' | 'rain'

const IMG: Record<Scene, string> = {
  day: 'images/drive-day-kr.jpg',
  night: 'images/drive-night.jpg',
  rain: 'images/drive-day-kr.jpg',
}

export default function DriveGuide({ go }: { go: (p: string) => void }) {
  const [scene, setScene] = useState<Scene>('night')
  const [boost, setBoost] = useState(60)

  const k = boost / 100

  const before: ScenePreset =
    scene === 'day'
      ? { contrast: 0.98, saturate: 0.94, veiling: 0.09, bloomStrength: 0.5, bloomThreshold: 0.82, brightness: 1.02 }
      : scene === 'night'
        ? {
            contrast: 0.94,
            saturate: 0.88,
            veiling: 0.3,
            bloomStrength: 1.6,
            bloomThreshold: 0.42,
            bloomRadius: 30,
            brightness: 1.0,
            lights: [
              { x: 0.355, y: 0.555, r: 0.16, s: 1.5, rays: 7 },
              { x: 0.44, y: 0.55, r: 0.14, s: 1.3, rays: 6 },
              { x: 0.5, y: 0.5, r: 0.1, s: 0.7, rays: 4 },
            ],
          }
        : { contrast: 0.9, saturate: 0.62, veiling: 0.3, bloomStrength: 0.7, bloomThreshold: 0.7, soften: { amount: 0.35, radius: 2.2 }, brightness: 0.98 }

  const after: ScenePreset =
    scene === 'day'
      ? {
          contrast: 1.12 + k * 0.34,
          saturate: 1.04 + k * 0.3,
          veiling: 0.06 - k * 0.05,
          sharpen: { amount: 0.3 + k * 0.6, radius: 1.7 },
          gamma: 0.96 + k * 0.02,
          bloomStrength: 0.3,
          bloomThreshold: 0.86,
          tintMul: [1, 1, 1 - k * 0.04],
        }
      : scene === 'night'
        ? {
            contrast: 1.12 + k * 0.42,
            saturate: 1.04 + k * 0.18,
            brightness: 1.0 + k * 0.12,
            veiling: 0.18 - k * 0.16,
            gamma: 1.05 + k * 0.3,
            sharpen: { amount: 0.3 + k * 0.6 },
            bloomStrength: 0.9 - k * 0.5,
            bloomThreshold: 0.55 + k * 0.15,
            lights: [
              { x: 0.355, y: 0.555, r: 0.07, s: 0.35, rays: 3 },
              { x: 0.44, y: 0.55, r: 0.06, s: 0.3, rays: 2 },
            ],
          }
        : {
            contrast: 1.02 + k * 0.44,
            saturate: 0.66 + k * 0.54,
            veiling: 0.26 - k * 0.22,
            gamma: 0.96 + k * 0.22,
            sharpen: { amount: 0.35 + k * 0.5 },
            soften: { amount: 0.24 - k * 0.2, radius: 2 },
            tintMul: [1, 1 + k * 0.02, 1 - k * 0.03],
          }

  const render = (p: ScenePreset) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const out = applyLens(lensBase(img, W, H), p)
    ctx.drawImage(out, 0, 0)
  }

  const copy: Record<Scene, { label: string; note: string }> = {
    day: { label: '낮 · 흐린 날', note: '역광과 먼 안개 속 표지판 경계' },
    night: { label: '밤 · 젖은 노면', note: '가로등 반사와 차선 대비' },
    rain: { label: '비 오는 날', note: '유리 너머 뿌연 노면과 신호등' },
  }

  return (
    <GuideShell
      id="drive"
      go={go}
      scene={
        <DragLensStage
          before={<SceneCanvas src={asset(IMG[scene])} render={render(before)} version={`b-${scene}-${boost}`} />}
          after={<SceneCanvas src={asset(IMG[scene])} render={render(after)} version={`a-${scene}-${boost}`} />}
          beforeLabel="맨눈 · 눈부심"
          afterLabel="드라이브 렌즈"
          hint="렌즈 창을 끌어 차량·차선 위에 올려 보세요"
          footprint={`${copy[scene].label} · ${copy[scene].note}`}
        />
      }
      controls={
        <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-end">
          <Seg
            value={scene}
            onChange={setScene}
            label="장면"
            options={[
              { value: 'day', label: '낮' },
              { value: 'night', label: '밤' },
              { value: 'rain', label: '비' },
            ]}
          />
          <Slider
            label="대비 강조"
            display={`${boost}%`}
            min={0}
            max={100}
            value={boost}
            onChange={setBoost}
            minLabel="자연스럽게"
            maxLabel="강하게"
            brandTrack
          />
        </div>
      }
      facts={[
        { label: '대비감도', value: '+25%' },
        { label: '번짐 제거', value: '중심부' },
        { label: '권장', value: '운전·야외' },
      ]}
      notes={[
        {
          title: '드라이브 렌즈의 원리',
          body: '짧은 파장의 푸른 빛을 걸러 대비를 세우고, 노면에서 흩어지는 빛을 줄여 경계를 또렷하게 만듭니다. 신호등 색은 그대로 구분됩니다.',
          tone: 'brand',
        },
        {
          title: '이런 분께',
          body: '주말마다 장거리 운전, 야간·새벽 배송, 비 오는 날 운전이 많은 분. 렌즈 색이 살짝 노란빛을 띱니다.',
        },
        {
          title: '주의',
          body: '색을 중요하게 보는 업무(디자이너·화가)에는 불리할 수 있습니다. 그때는 무색 계열 대비 렌즈를 권합니다.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?brand=zeiss&kind=single"
      priceLabel="드라이브세이프 가격"
    />
  )
}
