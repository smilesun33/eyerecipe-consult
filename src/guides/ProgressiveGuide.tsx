import { useState } from 'react'
import { SceneCanvas, Stage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, makeCanvas } from '../lib/imaging'
import { Seg } from '../ui'
import { asset } from '../lib/asset'

type Grade = 'entry' | 'mid' | 'premium' | 'custom'

const GRADE: Record<Grade, { label: string; half: number; blur: number; field: number }> = {
  entry: { label: '입문', half: 0.135, blur: 0.024, field: 55 },
  mid: { label: '중급', half: 0.185, blur: 0.017, field: 70 },
  premium: { label: '프리미엄', half: 0.235, blur: 0.011, field: 85 },
  custom: { label: '개인맞춤', half: 0.29, blur: 0.006, field: 96 },
}

export default function ProgressiveGuide({ go }: { go: (p: string) => void }) {
  const [grade, setGrade] = useState<Grade>('premium')

  const render = (gr: Grade) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = applyLens(lensBase(img, W, H), { contrast: 1.06, saturate: 1.04, brightness: 1.02, gamma: 1.22 })
    ctx.drawImage(base, 0, 0)

    const g = GRADE[gr]
    const cx = W / 2
    const topY = H * 0.03
    const botY = H * 1.01
    const wt = W * g.half * 1.08
    const wb = W * g.half * 0.86

    // blurred periphery, kept clear through the corridor
    const blurLayer = makeCanvas(W, H)
    blurLayer.ctx.filter = `blur(${Math.max(1.2, W * g.blur)}px)`
    blurLayer.ctx.drawImage(base, 0, 0)
    blurLayer.ctx.filter = 'none'

    const mask = makeCanvas(W, H)
    mask.ctx.fillStyle = '#fff'
    mask.ctx.fillRect(0, 0, W, H)
    mask.ctx.globalCompositeOperation = 'destination-out'
    mask.ctx.beginPath()
    mask.ctx.moveTo(cx - wt, topY)
    mask.ctx.quadraticCurveTo(cx - wb * 1.02, H * 0.58, cx - wb, botY)
    mask.ctx.lineTo(cx + wb, botY)
    mask.ctx.quadraticCurveTo(cx + wb * 1.02, H * 0.58, cx + wt, topY)
    mask.ctx.closePath()
    mask.ctx.fill()
    blurLayer.ctx.globalCompositeOperation = 'destination-in'
    blurLayer.ctx.drawImage(mask.c, 0, 0)

    ctx.globalAlpha = 0.86
    ctx.drawImage(blurLayer.c, 0, 0)
    ctx.globalAlpha = 1

    // corridor + zone guides
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(cx - wt, topY)
    ctx.quadraticCurveTo(cx - wb * 1.02, H * 0.58, cx - wb, botY)
    ctx.moveTo(cx + wb, botY)
    ctx.quadraticCurveTo(cx + wb * 1.02, H * 0.58, cx + wt, topY)
    ctx.strokeStyle = 'rgba(255,255,255,.55)'
    ctx.setLineDash([5, 6])
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.restore()

    const zones: { y: number; label: string; color: string }[] = [
      { y: H * 0.2, label: '원거리', color: 'rgba(96,165,250,.16)' },
      { y: H * 0.55, label: '중간거리', color: 'rgba(250,204,21,.14)' },
      { y: H * 0.86, label: '근거리', color: 'rgba(52,211,153,.14)' },
    ]
    for (const z of zones) {
      const bandH = H * 0.12
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(cx - wt, topY)
      ctx.quadraticCurveTo(cx - wb * 1.02, H * 0.58, cx - wb, botY)
      ctx.lineTo(cx + wb, botY)
      ctx.quadraticCurveTo(cx + wb * 1.02, H * 0.58, cx + wt, topY)
      ctx.closePath()
      ctx.clip()
      ctx.fillStyle = z.color
      ctx.fillRect(cx - W * 0.4, z.y - bandH / 2, W * 0.8, bandH)
      ctx.restore()

    }

    // head/eye icon hint at the top
    ctx.save()
    ctx.font = `700 ${Math.round(W * 0.0145)}px -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
    ctx.fillStyle = 'rgba(255,255,255,.75)'
    ctx.fillText('시선 방향', cx - W * 0.055, H * 0.075)
    ctx.restore()
  }

  const current = GRADE[grade]

  return (
    <GuideShell
      id="progressive"
      go={go}
      scene={
        <>
        <div className={`grid gap-2.5 ${grade === 'entry' ? '' : 'sm:grid-cols-2'}`}>
          {(grade === 'entry' ? (['entry'] as Grade[]) : (['entry', grade] as Grade[])).map((gr, i) => (
            <div key={gr + i}>
              <div className="mb-1.5 flex items-center justify-between px-0.5">
                <span className="text-[11.5px] font-extrabold" style={{ color: i === 0 ? 'var(--sub)' : 'var(--brand)' }}>
                  {i === 0 ? '입문 설계' : `${GRADE[gr].label} 설계`}
                </span>
                <span className="mono text-[10.5px] font-bold text-[var(--sub-2)]">시야 폭 {GRADE[gr].field}%</span>
              </div>
              <Stage aspect={16 / 11} maxVh={46}>
                <SceneCanvas src={asset('images/office-night.jpg')} render={render(gr)} version={`p-${gr}`} />
              </Stage>
            </div>
          ))}
        </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-0.5">
            {[
              ['원거리', 'rgba(96,165,250,.9)'],
              ['중간거리', 'rgba(250,204,21,.9)'],
              ['근거리', 'rgba(52,211,153,.9)'],
            ].map(([label, color]) => (
              <span key={label} className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--sub)]">
                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                {label}
              </span>
            ))}
            <span className="text-[11px] text-[var(--sub-2)]">점선 안쪽이 편하게 보이는 통로입니다</span>
          </div>
        </>
      }
      controls={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Seg
            value={grade}
            onChange={setGrade}
            label="설계 등급"
            options={[
              { value: 'entry', label: '입문' },
              { value: 'mid', label: '중급' },
              { value: 'premium', label: '프리미엄' },
              { value: 'custom', label: '개인맞춤' },
            ]}
          />
          <div className="text-[11.5px] text-[var(--sub)]">
            편한 시야 폭 <b className="text-[var(--ink)]">{current.field}%</b> · 가장자리 흔들림{' '}
            <b className="text-[var(--ink)]">{Math.round((current.blur / 0.024) * 100)}%</b>
          </div>
        </div>
      }
      facts={[
        { label: '시야 폭', value: `${current.field}%` },
        { label: '적응', value: grade === 'entry' ? '3~7일' : '1~3일' },
        { label: '가격대', value: grade === 'entry' ? '20만~' : grade === 'mid' ? '40만~' : '60만~' },
      ]}
      notes={[
        {
          title: '등급이 올라가면',
          body: '원·중·근거리 사이 전환부가 부드러워지고, 곁눈질로 볼 때 흔들리는 면적이 줄어듭니다. 같은 도수라도 체감이 크게 다릅니다.',
          tone: 'brand',
        },
        {
          title: '처음 쓰는 분',
          body: '입문 설계는 가격 부담이 적지만 시야 폭이 좁아 적응이 오래 걸릴 수 있습니다. 40대 중반 첫 누진이라면 중급 이상을 권합니다.',
        },
        {
          title: '적응이 안 된다면',
          body: '도수·안경테 크기·착용 위치를 먼저 확인하세요. 그래도 어지러우면 개인맞춤 등급이나 오피스 렌즈가 답인 경우가 많습니다.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?kind=progressive"
      priceLabel="누진다초점 가격"
    />
  )
}
