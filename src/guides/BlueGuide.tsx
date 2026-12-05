import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, makeCanvas, tint } from '../lib/imaging'
import { Icon, Seg, Slider } from '../ui'
import { asset } from '../lib/asset'

type Mode = 'blue' | 'nir' | 'relief'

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
        mode === 'relief' ? (
          <Relief />
        ) : (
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
        )
      }
      controls={
        mode === 'relief' ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-[11.5px] leading-relaxed text-[var(--sub)]">
              피로완화 렌즈는 <b className="text-[var(--ink)]">BLUV PLUS</b>(눈보호)와 <b className="text-[var(--ink)]">릴랙씨 네오</b>(트윈 존)로 나뉩니다. 청광·자외선 수치와 근용 시야 확대는 제조사 카탈로그 기준입니다.
            </div>
            <button onClick={() => go('#/prices?tab=basic')} className="focus-ring flex shrink-0 items-center gap-1 rounded-full bg-[var(--brand-soft)] px-3 py-1.5 text-[11.5px] font-bold text-[var(--brand-ink)]">
              기능성 단가표 <Icon name="right" size={12} />
            </button>
          </div>
        ) : (
        <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-end">
          <Seg
            value={mode}
            onChange={setMode}
            label="차단 종류"
            options={[
              { value: 'blue', label: '청광' },
              { value: 'nir', label: '근적외선' },
              { value: 'relief', label: '피로완화 (BLUV+)' },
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
        )
      }
      facts={
        mode === 'relief'
          ? [
              { label: '자외선', value: 'E-SPF 25' },
              { label: '블루라이트', value: '34.5%↑' },
              { label: '근용 시야', value: '최대 8%↑' },
            ]
          : [
              { label: '청광', value: `${Math.max(0, Math.round(block * 0.35))}%` },
              { label: 'NIR', value: `${block}%` },
              { label: '색감', value: mode === 'blue' ? '살짝 따뜻' : '그대로' },
            ]
      }
      notes={
        mode === 'relief'
          ? [
              { title: '피로의 두 원인', body: '① 장시간 근거리 활동 — 가까운 곳에 초점을 맞출 때 모양체근이 수축해 수정체를 두껍게 유지합니다. 오래 지속되면 근육이 피로해지고 눈의 긴장이 높아집니다. ② 디지털 기기 블루라이트(특히 450nm) — 망막 세포에 산화 스트레스를 주고, 멜라토닌 분비를 억제해 수면 리듬을 방해하며, 디지털 눈 피로·건조증·두통을 부릅니다.', tone: 'brand' as const },
              { title: 'BLUV PLUS 2-in-1', body: '양면 자외선 차단(E-SPF 25)과 블루라이트 필터링을 함께. 청광영역 380~500nm를 평균 34.5% 이상 걸러내고, 스크린 부스터 테크놀로지로 근용 시야를 최대 8% 넓혀 스마트폰을 볼 때 편안합니다.' },
              { title: '트윈 존 (릴랙씨 네오)', body: '상단 클리어존은 먼 거리를 선명하게, 하단 릴랙스존은 가까운 거리의 조절을 완화합니다. 9개축 수차 제어로 조절 완화와 넓은 시야를 함께 잡은 양면비구면 기능성 단초점입니다.' },
              { title: '가격', body: 'BLUV PLUS 1.56/1.60/1.67 18만·25만·35만, 릴랙씨 네오 28만~68만(SEE+UV). 착색 +3만·프리즘 +10만.', tone: 'gold' as const },
            ]
          : [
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
      ]
      }
      priceHref="#/prices?kind=function"
      priceLabel="청광·NIR 렌즈 가격"
    />
  )
}

function Relief() {
  const reasons = [
    {
      tag: '①',
      title: '장시간 근거리 활동',
      body: '가까운 곳에 초점을 맞출 때 수정체를 굴절시키려고 모양체근이 수축합니다. 이 작용이 오래 지속되면 근육이 피로해지고 눈의 긴장이 높아집니다.',
      icon: 'book',
    },
    {
      tag: '②',
      title: '디지털 기기의 블루라이트',
      body: '특히 450nm 파장은 에너지가 강해 망막 세포에 산화 스트레스를 줍니다. 멜라토닌 분비를 억제해 수면 리듬을 방해하고, 디지털 눈 피로·건조증·두통을 부릅니다.',
      icon: 'monitor',
    },
  ]
  const guards = [
    { title: '양면 자외선 차단', value: 'E-SPF 25', body: '자외선으로부터 눈을 앞뒤에서 보호합니다.' },
    { title: '블루라이트 눈 보호', value: '평균 34.5% 이상', body: '청광영역 380~500nm를 필터링합니다.' },
    { title: '스마트폰을 고려한 설계', value: '최대 8% 확대', body: '스크린 부스터로 근용 시야를 넓힙니다.' },
  ]
  return (
    <div className="grid gap-2">
      <div className="rounded-[16px] border border-[var(--line)] bg-white p-3.5 sm:p-4">
        <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">EYE FATIGUE</div>
        <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">눈의 피로, 왜 생길까요?</div>
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {reasons.map((r) => (
            <div key={r.tag} className="rounded-[12px] bg-[var(--card-2)] p-2.5">
              <div className="flex items-center gap-1.5">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--brand-soft)] text-[10px] font-extrabold text-[var(--brand-ink)]">{r.tag}</span>
                <span className="text-[11.5px] font-extrabold">{r.title}</span>
              </div>
              <p className="mt-1 text-[10.5px] leading-[1.55] text-[var(--sub)]">{r.body}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-[16px] border border-[var(--line)] bg-white p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[13px] font-extrabold">BLUV PLUS · 2-in-1 눈 보호</div>
          <span className="rounded-full bg-[#f0f2f6] px-2 py-1 text-[9.5px] font-extrabold tracking-[0.06em] text-[var(--sub)]">NIKON</span>
        </div>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-3">
          {guards.map((g) => (
            <div key={g.title} className="rounded-[12px] border border-[var(--line)] bg-[var(--card-2)] p-2.5">
              <div className="text-[10.5px] font-extrabold text-[var(--brand-ink)]">{g.title}</div>
              <div className="mono mt-0.5 text-[15px] font-extrabold">{g.value}</div>
              <p className="mt-0.5 text-[10px] leading-snug text-[var(--sub)]">{g.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-2.5 rounded-[10px] bg-[var(--brand-soft)] px-3 py-2 text-[10.5px] leading-relaxed text-[var(--brand-ink)]">
          <b>트윈 존 (릴랙씨 네오)</b> — 상단 클리어존은 먼 거리를 선명하게, 하단 릴랙스존은 가까운 거리의 조절을 완화합니다. 9개축 수차 제어로 넓은 시야까지 함께 잡습니다.
        </div>
      </div>
    </div>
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
