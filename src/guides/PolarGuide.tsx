import { useState } from 'react'
import { DragLensStage, SceneCanvas } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, type ScenePreset } from '../lib/imaging'
import { Slider } from '../ui'
import { asset } from '../lib/asset'

/**
 * 편광렌즈 가이드 — 수면·설면·노면의 난반사(반사광)를 얼마나 걷어내는지 보여 줍니다.
 * 배경 전체는 반사광에 뿌옇게 뜬 상태로 두고, 손가락으로 끄는 렌즈 창 안쪽만
 * 편광을 통과한 것처럼 난반사가 사라지고 물속이 깊게 보입니다.
 */
const IMG = 'images/polar-water.jpg'

export default function PolarGuide({ go }: { go: (p: string) => void }) {
  const [power, setPower] = useState(80)
  const k = power / 100

  /* 맨눈 · 반사광에 뿌옇게 뜬 상태 */
  const before: ScenePreset = {
    contrast: 0.94,
    saturate: 0.86,
    brightness: 1.04,
    veiling: 0.36,
    bloomStrength: 1.35,
    bloomThreshold: 0.48,
    bloomRadius: 30,
    soften: { amount: 0.22, radius: 2.4 },
  }

  /* 편광렌즈 — 표면 반사가 걷히고 물속 대비가 살아납니다 */
  const after: ScenePreset = {
    contrast: 1.06 + k * 0.2,
    saturate: 1.04 + k * 0.16,
    brightness: 0.98,
    veiling: 0.36 - k * 0.35,
    bloomStrength: 1.35 - k * 1.3,
    bloomThreshold: 0.72,
    sharpen: { amount: 0.25 + k * 0.45 },
    gamma: 0.98,
    tintMul: [1 - k * 0.02, 1, 1 + k * 0.01],
  }

  const render = (p: ScenePreset) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    ctx.drawImage(applyLens(lensBase(img, W, H), p), 0, 0)
  }

  return (
    <GuideShell
      id="polar"
      go={go}
      scene={
        <DragLensStage
          before={<SceneCanvas src={asset(IMG)} render={render(before)} version={`pb-${power}`} />}
          after={<SceneCanvas src={asset(IMG)} render={render(after)} version={`pa-${power}`} />}
          beforeLabel="맨눈 · 수면 반사"
          afterLabel="편광렌즈"
          hint="렌즈 창을 끌어 수면 위로 옮겨 보세요"
          footprint="수면 난반사 제거 · 물속 대비"
        />
      }
      controls={
        <Slider
          label="편광 효과"
          display={`${power}%`}
          min={0}
          max={100}
          value={power}
          onChange={setPower}
          minLabel="약하게"
          maxLabel="강하게"
          brandTrack
        />
      }
      facts={[
        { label: '반사 제거', value: '수면·노면' },
        { label: '대비', value: '+30%' },
        { label: '권장', value: '낚시·골프·스키' },
      ]}
      notes={[
        {
          title: '편광이 걷어내는 것',
          body: '물·눈·아스팔트·차 유리에 가로로 눕는 반사광만 골라 막습니다. 그 빛을 걷으면 물속·노면·설면의 무늬와 경계가 되살아납니다.',
          tone: 'brand',
        },
        {
          title: '이런 분께',
          body: '낚시(입질 보기), 골프(페어웨이 그린 읽기), 스키·스노보드(설면 눈부심), 낚시·등산·운전이 많은 분. 밝은 날 야외에서 차이가 가장 큽니다.',
        },
        {
          title: '주의',
          body: '액정 화면(스마트폰·내비·계기판)은 각도에 따라 어두워지거나 무지갯빛이 돌 수 있습니다. 편광 축이 화면과 어긋나면 특히 심합니다.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?kind=function"
      priceLabel="편광 렌즈 가격"
    />
  )
}
