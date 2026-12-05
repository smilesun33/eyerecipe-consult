import { useState } from 'react'
import { SceneCanvas, Stage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, makeCanvas } from '../lib/imaging'
import { Seg, Slider } from '../ui'
import { asset } from '../lib/asset'

type Grade = 'entry' | 'mid' | 'premium' | 'custom'

/** 등급이 올라갈수록 통로(모래시계)가 넓고 주변부 흐림이 적습니다. */
const GRADE: Record<Grade, { label: string; half: number; blur: number; field: number }> = {
  entry: { label: '기본', half: 0.118, blur: 0.028, field: 52 },
  mid: { label: '고급', half: 0.158, blur: 0.02, field: 68 },
  premium: { label: '최고급', half: 0.2, blur: 0.013, field: 82 },
  custom: { label: '프리미엄', half: 0.238, blur: 0.007, field: 94 },
}

const IMG = 'images/progressive-scene.jpg'

export default function ProgressiveGuide({ go }: { go: (p: string) => void }) {
  const [grade, setGrade] = useState<Grade>('premium')
  const [add, setAdd] = useState(2)

  const render = (gr: Grade) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = applyLens(lensBase(img, W, H), { contrast: 1.06, saturate: 1.04, brightness: 1.02, gamma: 1.18 })
    ctx.drawImage(base, 0, 0)

    const g = GRADE[gr]
    // 가입도가 높을수록 누진대가 좁아지고 주변부 흐림이 강해집니다.
    const addK = (add - 1) / 3
    const cx = W / 2
    const padX = W * 0.035
    const padY = H * 0.05
    const lensW = W - padX * 2
    const lensH = H - padY * 2
    const wt = lensW * g.half * (1 - addK * 0.32) * 1.12
    const wb = lensW * g.half * (1 - addK * 0.22) * 0.86
    const topY = padY + lensH * 0.055
    const botY = padY + lensH * 0.99
    const blurPx = Math.max(1.2, W * g.blur * (1 + addK * 0.85))

    // 통로 밖 주변부 흐림
    const blurLayer = makeCanvas(W, H)
    blurLayer.ctx.filter = `blur(${blurPx}px)`
    blurLayer.ctx.drawImage(base, 0, 0)
    blurLayer.ctx.filter = 'none'
    const mask = makeCanvas(W, H)
    mask.ctx.fillStyle = '#fff'
    mask.ctx.fillRect(0, 0, W, H)
    mask.ctx.globalCompositeOperation = 'destination-out'
    mask.ctx.beginPath()
    mask.ctx.moveTo(cx - wt, topY)
    mask.ctx.bezierCurveTo(cx - wt * 0.55, H * 0.42, cx - wb * 1.25, H * 0.6, cx - wb, botY)
    mask.ctx.lineTo(cx + wb, botY)
    mask.ctx.bezierCurveTo(cx + wb * 1.25, H * 0.6, cx + wt * 0.55, H * 0.42, cx + wt, topY)
    mask.ctx.closePath()
    mask.ctx.fill()
    blurLayer.ctx.globalCompositeOperation = 'destination-in'
    blurLayer.ctx.drawImage(mask.c, 0, 0)
    ctx.save()
    ctx.globalAlpha = 0.88
    ctx.drawImage(blurLayer.c, 0, 0)
    ctx.restore()

    /* 안경알 프레임 */
    const lens = (c2: CanvasRenderingContext2D) => {
      c2.beginPath()
      const r = lensH * 0.3
      c2.moveTo(padX + r, padY)
      c2.lineTo(W - padX - r, padY)
      c2.quadraticCurveTo(W - padX, padY, W - padX, padY + r)
      c2.lineTo(W - padX, H - padY - r)
      c2.quadraticCurveTo(W - padX, H - padY, W - padX - r, H - padY)
      c2.lineTo(padX + r, H - padY)
      c2.quadraticCurveTo(padX, H - padY, padX, H - padY - r)
      c2.lineTo(padX, padY + r)
      c2.quadraticCurveTo(padX, padY, padX + r, padY)
      c2.closePath()
    }
    ctx.save()
    lens(ctx)
    ctx.strokeStyle = 'rgba(255,255,255,.95)'
    ctx.lineWidth = Math.max(2, W * 0.004)
    ctx.stroke()
    ctx.restore()

    /* 점선 모래시계 — 원용 / 누진대 / 근용 */
    ctx.save()
    lens(ctx)
    ctx.clip()
    ctx.setLineDash([5, 5])
    ctx.lineWidth = 1.4
    ctx.strokeStyle = 'rgba(255,255,255,.9)'
    // 원용부 상단 경계
    ctx.beginPath()
    ctx.moveTo(padX + lensW * 0.03, topY + lensH * 0.2)
    ctx.quadraticCurveTo(cx, topY + lensH * 0.29, W - padX - lensW * 0.03, topY + lensH * 0.2)
    ctx.stroke()
    // 원용부 → 누진대 좌우
    ctx.beginPath()
    ctx.moveTo(padX + lensW * 0.03, topY + lensH * 0.2)
    ctx.bezierCurveTo(cx - wt * 0.5, H * 0.47, cx - wb * 1.2, H * 0.62, cx - wb, botY - lensH * 0.12)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(W - padX - lensW * 0.03, topY + lensH * 0.2)
    ctx.bezierCurveTo(cx + wt * 0.5, H * 0.47, cx + wb * 1.2, H * 0.62, cx + wb, botY - lensH * 0.12)
    ctx.stroke()
    // 근용부 하단 경계
    ctx.beginPath()
    ctx.moveTo(cx - wb, botY - lensH * 0.12)
    ctx.quadraticCurveTo(cx, botY - lensH * 0.03, cx + wb, botY - lensH * 0.12)
    ctx.stroke()
    ctx.restore()

    // 통로 폭 라벨
    ctx.save()
    ctx.font = `800 ${Math.round(W * 0.021)}px -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
    ctx.fillStyle = 'rgba(255,255,255,.92)'
    ctx.shadowColor = 'rgba(0,0,0,.45)'
    ctx.shadowBlur = 6
    ctx.fillText(`가입도 +${add.toFixed(2)}`, padX + W * 0.02, padY + H * 0.075)
    ctx.textAlign = 'right'
    ctx.fillText(`시야 ${g.field}%`, W - padX - W * 0.02, padY + H * 0.075)
    ctx.restore()
  }

  const current = GRADE[grade]

  return (
    <GuideShell
      id="progressive"
      go={go}
      scene={
        <>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {(['entry', grade === 'entry' ? 'mid' : grade] as Grade[]).map((gr, i) => (
              <div key={gr + i}>
                <div className="mb-1.5 flex items-center justify-between px-0.5">
                  <span className="text-[11.5px] font-extrabold" style={{ color: i === 0 ? 'var(--sub)' : 'var(--brand)' }}>
                    {i === 0 ? '기본 설계' : `${GRADE[gr].label} 설계`}
                  </span>
                  <span className="mono text-[10.5px] font-bold text-[var(--sub-2)]">시야 폭 {GRADE[gr].field}%</span>
                </div>
                <Stage aspect={16 / 11} maxVh={44}>
                  <SceneCanvas src={asset(IMG)} render={render(gr)} version={`p-${gr}-${add}`} />
                </Stage>
              </div>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-0.5">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--sub)]">
              <span className="h-2 w-2 rounded-full bg-white ring-1 ring-black/20" /> 안경알
            </span>
            <span className="text-[11px] text-[var(--sub-2)]">
              점선 안쪽(원용 → 누진대 → 근용)이 편하게 보이는 통로입니다. 바깥은 흐려집니다.
            </span>
          </div>
        </>
      }
      controls={
        <div className="grid gap-3 md:grid-cols-[auto_1fr] md:items-end">
          <Seg
            value={grade}
            onChange={setGrade}
            label="설계 등급"
            options={[
              { value: 'entry', label: '기본' },
              { value: 'mid', label: '고급' },
              { value: 'premium', label: '최고급' },
              { value: 'custom', label: '프리미엄' },
            ]}
          />
          <Slider
            label="가입도"
            display={`+${add.toFixed(2)}`}
            min={1}
            max={4}
            step={0.25}
            value={add}
            onChange={setAdd}
            minLabel="+1.00"
            maxLabel="+4.00"
            brandTrack
          />
        </div>
      }
      facts={[
        { label: '시야 폭', value: `${current.field}%` },
        { label: '가입도', value: `+${add.toFixed(2)}` },
        { label: '적응', value: grade === 'entry' ? '3~7일' : '1~3일' },
      ]}
      notes={[
        {
          title: '등급이 올라가면',
          body: '원·중·근거리 사이 전환부가 부드러워지고, 곁눈질로 볼 때 흔들리는 면적이 줄어듭니다. 같은 도수라도 체감이 크게 다릅니다.',
          tone: 'brand',
        },
        {
          title: '가입도가 높아지면',
          body: '가까운 거리에 맞춰지는 힘이 커지는 대신 누진대(통로)가 좁아지고 주변부 흐림이 강해집니다. +2.00를 넘으면 등급을 한 단계 올리는 편이 편합니다.',
        },
        {
          title: '처음 쓰는 분',
          body: '기본 설계는 가격 부담이 적지만 시야 폭이 좁아 적응이 오래 걸릴 수 있습니다. 40대 중반 첫 누진이라면 고급 이상을 권합니다.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?kind=progressive"
      priceLabel="누진다초점 가격"
    />
  )
}
