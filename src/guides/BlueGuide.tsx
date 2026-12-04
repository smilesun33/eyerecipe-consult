import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, makeCanvas, tint } from '../lib/imaging'
import { Seg, Slider } from '../ui'
import { asset } from '../lib/asset'

type Mode = 'blue' | 'nir'

export default function BlueGuide({ go }: { go: (p: string) => void }) {
  const [mode, setMode] = useState<Mode>('blue')
  const [block, setBlock] = useState(80)
  const k = block / 100

  const renderBlue = (blocked: boolean) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = applyLens(lensBase(img, W, H), {
      contrast: 1.02,
      brightness: 1.02,
      bloomStrength: blocked ? 0.62 : 0.9,
      bloomThreshold: 0.66,
      bloomRadius: 18,
      bloomTint: '190,215,255',
    })
    if (!blocked) {
      ctx.drawImage(base, 0, 0)
      return
    }
    const out = makeCanvas(W, H)
    out.ctx.drawImage(tint(base, [1 - 0.02 * k, 1 - 0.05 * k, 1 - 0.22 * k]), 0, 0)
    // warm the highlights slightly, as a blue-filter lens does
    out.ctx.globalCompositeOperation = 'screen'
    out.ctx.fillStyle = `rgba(255,214,150,${0.05 * k})`
    out.ctx.fillRect(0, 0, W, H)
    ctx.drawImage(out.c, 0, 0)
  }

  const renderNir = (blocked: boolean) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    ctx.drawImage(base, 0, 0)
    // heat stays under the skin around the eye area when NIR is not filtered
    const heat = blocked ? 0.1 : 0.5
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (const cx of [0.36, 0.63]) {
      const g = ctx.createRadialGradient(W * cx, H * 0.44, 1, W * cx, H * 0.46, W * 0.2)
      g.addColorStop(0, `rgba(255,92,42,${heat})`)
      g.addColorStop(0.55, `rgba(255,126,52,${heat * 0.45})`)
      g.addColorStop(1, 'rgba(255,160,80,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.ellipse(W * cx, H * 0.46, W * 0.18, H * 0.19, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    ctx.save()
    ctx.font = `700 ${Math.round(W * 0.014)}px -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
    ctx.fillStyle = 'rgba(255,255,255,.85)'
    ctx.shadowColor = 'rgba(0,0,0,.5)'
    ctx.shadowBlur = 8
    ctx.fillText(blocked ? '눈가 열감 · 차단' : '눈가 열감 · 그대로', W * 0.04, H * 0.94)
    ctx.restore()
  }

  return (
    <GuideShell
      id="blue"
      go={go}
      scene={
        <>
          <SplitStage
            before={
              mode === 'blue' ? (
                <SceneCanvas src={asset('images/office-night.jpg')} render={renderBlue(false)} version="b0" />
              ) : (
                <SceneCanvas src={asset('images/portrait.jpg')} render={renderNir(false)} version="n0" />
              )
            }
            after={
              mode === 'blue' ? (
                <SceneCanvas src={asset('images/office-night.jpg')} render={renderBlue(true)} version={`b-${block}`} />
              ) : (
                <SceneCanvas src={asset('images/portrait.jpg')} render={renderNir(true)} version={`n-${block}`} />
              )
            }
            beforeLabel={mode === 'blue' ? '일반 렌즈' : '차단 없음'}
            afterLabel={mode === 'blue' ? '청광 차단' : '근적외선 차단'}
            footnote={
              mode === 'blue'
                ? '밤에 모니터를 볼 때 눈으로 들어오는 청광과 번짐을 비교합니다.'
                : '햇빛·난방기의 근적외선이 눈가에 남기는 열감을 비교합니다(열화상 느낌의 시뮬레이션).'
            }
          />
          <Spectrum mode={mode} block={block} />
        </>
      }
      controls={
        <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-end">
          <Seg
            value={mode}
            onChange={setMode}
            label="차단 종류"
            options={[
              { value: 'blue', label: '청광 (415~455nm)' },
              { value: 'nir', label: '근적외선 (780nm+)' },
            ]}
          />
          <Slider
            label="차단율"
            display={`${block}%`}
            min={0}
            max={100}
            value={block}
            onChange={setBlock}
            minLabel="없음"
            maxLabel="최대"
            brandTrack
          />
        </div>
      }
      facts={[
        { label: '청광', value: `${Math.max(0, Math.round(block * 0.35))}%` },
        { label: 'NIR', value: `${block}%` },
        { label: '색감', value: mode === 'blue' ? '살짝 따뜻' : '그대로' },
      ]}
      notes={[
        {
          title: '청광 차단',
          body: '모니터·스마트폰의 415~455nm 청광을 줄입니다. 눈부심과 취침 전 피로감을 덜어주는 목적이며, 색을 보는 업무에는 부담이 됩니다.',
          tone: 'brand',
        },
        {
          title: '근적외선(NIR)',
          body: '780nm 이상의 열선을 막아 눈가 건조·열감을 줄이는 설계입니다. 루티나·레드킷 계열이 대표적입니다.',
        },
        {
          title: '과장하지 않기',
          body: '청광 차단이 근시 진행을 막는다는 근거는 아직 약합니다. 수면·눈부심·피로 완화 관점에서 설명하는 편이 정확합니다.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?kind=function"
      priceLabel="청광·NIR 렌즈 가격"
    />
  )
}

function Spectrum({ mode, block }: { mode: Mode; block: number }) {
  const visible = mode === 'blue'
  return (
    <div className="mt-3 rounded-[16px] border border-[var(--line)] bg-white p-4">
      <div className="flex items-center justify-between">
        <div className="text-[11.5px] font-extrabold text-[var(--ink)]">파장별 투과</div>
        <div className="text-[10.5px] font-semibold text-[var(--sub-2)]">{visible ? '가시광선 380–780nm' : '근적외선 780–1400nm'}</div>
      </div>
      <div className="relative mt-2.5 h-3 w-full overflow-hidden rounded-full" style={{ background: 'linear-gradient(90deg,#7c3aed,#3b82f6,#22c55e,#eab308,#f97316,#ef4444,#7f1d1d)' }}>
        <div
          className="absolute inset-y-0 border-x border-white/70"
          style={
            visible
              ? { left: '9%', width: `${12 + block * 0.1}%`, background: 'rgba(10,13,18,.55)' }
              : { left: '76%', width: `${10 + block * 0.22}%`, background: 'rgba(10,13,18,.6)' }
          }
        />
      </div>
      <div className="mt-1 flex justify-between text-[10px] font-semibold text-[var(--sub-2)]">
        <span>380</span>
        <span>500</span>
        <span>600</span>
        <span>700</span>
        <span>780+</span>
      </div>
      <div className="mt-2 text-[11.5px] leading-relaxed text-[var(--sub)]">
        {visible
          ? '어두운 띠가 차단 구간입니다. 415~455nm 청광을 줄이고, 나머지 색은 남겨 색 구분을 유지합니다.'
          : '780nm 이상 열선을 막습니다. 눈가 열감과 건조를 줄이는 목적입니다.'}
      </div>
    </div>
  )
}
