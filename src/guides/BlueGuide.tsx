import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, makeCanvas, tint } from '../lib/imaging'
import { Icon, Seg, Slider } from '../ui'
import { asset } from '../lib/asset'
import { useLineRoute } from '../lib/useLineRoute'

type Mode = 'blue' | 'relief'

export default function BlueGuide({ go }: { go: (p: string) => void }) {
  const { params } = useLineRoute()
  const [mode, setMode] = useState<Mode>(() => (params.get('mode') === 'relief' ? 'relief' : 'blue'))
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
            before={<SceneCanvas src={asset('images/office-night.jpg')} render={renderBlue(false)} version="b0" />}
            after={<SceneCanvas src={asset('images/office-night.jpg')} render={renderBlue(true)} version={`b-${block}`} />}
            beforeLabel="일반 렌즈"
            afterLabel="청광 차단"
            footnote="밤에 모니터를 볼 때 눈으로 들어오는 청광과 번짐을 비교합니다." 
          />
          <Spectrum block={block} />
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
              { value: 'relief', label: '피로완화 (BLUV+)' },
            ]}
          />
          <Slider
            label="차단 연출"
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
              { label: '청광 대역', value: '400~455nm*' },
              { label: '필터', value: '최소 20%*' },
              { label: '색감', value: '살짝 따뜻' },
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
          body: '모니터·스마트폰의 청보라광을 줄입니다. 대역은 브랜드마다 다릅니다 — 에실로 400~455nm(최소 20% 필터), 케미 380~500nm(34.5%), 호야 420~430nm. 눈부심과 취침 전 피로감을 덜어주는 목적이며, 색을 보는 업무에는 부담이 됩니다.',
          tone: 'brand',
        },
        {
          title: '근적외선(NIR)은 따로',
          body: '780nm 이상의 열선 차단은 별도 가이드(근적외선렌즈)에서 확인하세요. 루티나·레드킷 계열이 대표적입니다.',
        },
        {
          title: '과장하지 않기',
          body: '청광 차단이 근시 진행을 막는다는 근거는 아직 약합니다. 수면·눈부심·피로 완화 관점에서 설명하는 편이 정확합니다.',
          tone: 'gold',
        },
      ]
      }
      footnote="*에실로(Eyezen·Crizal Prevencia) 공식 표기 기준입니다. 청광 대역·차단율은 브랜드마다 다르고, 화면의 슬라이더는 차이를 보여 주기 위한 연출값입니다."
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

function Spectrum({ block }: { block: number }) {
  return (
    <div className="mt-3 rounded-[16px] border border-[var(--line)] bg-white p-4">
      <div className="flex items-center justify-between">
        <div className="text-[11.5px] font-extrabold text-[var(--ink)]">파장별 투과</div>
        <div className="text-[10.5px] font-semibold text-[var(--sub-2)]">가시광선 380–780nm</div>
      </div>
      <div className="relative mt-2.5 h-3 w-full overflow-hidden rounded-full" style={{ background: 'linear-gradient(90deg,#7c3aed,#3b82f6,#22c55e,#eab308,#f97316,#ef4444,#7f1d1d)' }}>
        <div
          className="absolute inset-y-0 border-x border-white/70"
          style={{ left: '9%', width: `${12 + block * 0.1}%`, background: 'rgba(10,13,18,.55)' }}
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
        어두운 띠가 차단 구간입니다. 브랜드마다 대역이 달라 에실로 400~455nm · 케미 380~500nm · 호야 420~430nm로 표기합니다(415~455nm로 통일하지 않습니다). 나머지 색은 남겨 색 구분을 유지합니다.
      </div>
    </div>
  )
}
