import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { lensBase } from '../lib/imaging'
import { Icon, Slider } from '../ui'
import { asset } from '../lib/asset'

/**
 * 근적외선(NIR) 차단 렌즈 가이드.
 *
 * 780nm 이상의 근적외선은 열로 느껴집니다. 햇빛·난방기·할로겐 조명에서 눈가로
 * 들어오는 열을 막으면 건조감과 열감이 줄어듭니다. 루티나·레드킷 계열이 대표적입니다.
 *
 * 시뮬레이션은 이해를 돕기 위한 근사치이고, 실제 차단율은 제조사 카탈로그를 따릅니다.
 */

const IMG = 'images/portrait.jpg'

/** 눈가 영역 (portrait.jpg 1086x1448 기준 비율) — 두 눈 중심 */
const EYES: [number, number][] = [
  [0.378, 0.403],
  [0.636, 0.400],
]

export default function NirGuide({ go }: { go: (p: string) => void }) {
  const [block, setBlock] = useState(80)
  const k = block / 100

  const render = (blocked: boolean) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = lensBase(img, W, H)
    ctx.drawImage(base, 0, 0)

    // 열화상 느낌: 차단이 없으면 눈가에 열이 머물고, 차단하면 거의 사라진다.
    const heat = blocked ? 0.14 * (1 - k * 0.7) : 0.55 + 0.45 * k
    if (heat > 0.02) {
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      for (const [cx, cy] of EYES) {
        const rx = W * 0.15
        const ry = H * 0.105
        const g = ctx.createRadialGradient(W * cx, H * cy, 1, W * cx, H * cy, rx)
        g.addColorStop(0, `rgba(255,58,20,${heat})`)
        g.addColorStop(0.38, `rgba(255,110,30,${heat * 0.78})`)
        g.addColorStop(0.7, `rgba(255,168,60,${heat * 0.34})`)
        g.addColorStop(1, 'rgba(255,190,90,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(W * cx, H * cy, rx, ry, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      // 열이 얼굴 전체로 번지는 옅은 기운
      ctx.save()
      ctx.globalCompositeOperation = 'soft-light'
      const face = ctx.createRadialGradient(W * 0.5, H * 0.45, W * 0.05, W * 0.5, H * 0.45, W * 0.55)
      face.addColorStop(0, `rgba(255,120,60,${heat * 0.3})`)
      face.addColorStop(1, 'rgba(255,120,60,0)')
      ctx.fillStyle = face
      ctx.fillRect(0, 0, W, H)
      ctx.restore()
    }

    // 차단 시: 눈가에 옅은 쿨톤을 얹어 열이 빠진 느낌을 준다
    if (blocked && k > 0) {
      ctx.save()
      ctx.globalCompositeOperation = 'soft-light'
      for (const [cx, cy] of EYES) {
        const g = ctx.createRadialGradient(W * cx, H * cy, 1, W * cx, H * cy, W * 0.17)
        g.addColorStop(0, `rgba(120,185,255,${0.42 * k})`)
        g.addColorStop(0.55, `rgba(150,200,255,${0.18 * k})`)
        g.addColorStop(1, 'rgba(150,200,255,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(W * cx, H * cy, W * 0.16, H * 0.12, 0, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
  }

  return (
    <GuideShell
      id="nir"
      go={go}
      scene={
        <SplitStage
          aspect={3 / 4}
          maxVh={56}
          before={<SceneCanvas src={asset(IMG)} render={render(false)} version="nir-b" />}
          after={<SceneCanvas src={asset(IMG)} render={render(true)} version={`nir-a-${block}`} />}
          beforeLabel="차단 없음"
          afterLabel="근적외선 차단"
          footnote="햇빛·난방기·할로겐 조명의 근적외선이 눈가에 남기는 열감을 비교합니다(열화상 느낌의 시뮬레이션). 실제 온도 변화를 측정한 값이 아닙니다."
        />
      }
      controls={
        <Slider
          label="근적외선 차단 연출"
          display={`${block}%`}
          min={0}
          max={100}
          value={block}
          onChange={setBlock}
          minLabel="없음"
          maxLabel="최대"
          brandTrack
        />
      }
      extra={
        <div className="grid gap-3">
          <div className="rounded-[16px] border border-[var(--line)] bg-white p-3.5 sm:p-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">NEAR INFRARED</div>
                <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">근적외선이 눈에 하는 일</div>
              </div>
              <span className="tag tag-blue">780nm 이상</span>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--sub)]">
              근적외선은 우리 눈에 보이지 않지만 열로 느껴지는 파장입니다. 햇빛·난방기·백열등에서 눈가로
              들어오면 수정체와 망막에 열부하가 쌓이고, 눈이 건조해지고 뻑뻑해지는 느낌이 들 수 있습니다.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                { t: '눈가 열감 감소', d: '열선을 걸러 눈 주위가 덜 달아오릅니다.', icon: 'sun' },
                { t: '건조감 완화', d: '열로 인한 눈물 증발을 줄이는 데 도움을 줍니다.', icon: 'drop' },
                { t: '색감 그대로', d: '가시광선은 거의 통과시켜 색이 변하지 않습니다.', icon: 'eye' },
                { t: '실내·야외 겸용', d: '난방기 앞, 야외 활동 모두에서 쓸 수 있습니다.', icon: 'home' },
              ].map((a) => (
                <div key={a.t} className="rounded-[12px] bg-[#fafbfc] p-3">
                  <div className="flex items-center gap-1.5">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[7px] bg-[var(--brand-soft)] text-[var(--brand-ink)]">
                      <Icon name={a.icon} size={13} />
                    </span>
                    <span className="text-[12.5px] font-extrabold">{a.t}</span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--sub)]">{a.d}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[16px] border border-[#e8d9a8] bg-[#fdf9ec] p-3.5 sm:p-4">
            <div className="flex items-center gap-1.5">
              <Icon name="target" size={14} className="text-[#8a6d1f]" />
              <span className="text-[12.5px] font-extrabold text-[#6b5416]">이런 분께 권합니다</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {['야외 활동이 많음', '난방기·할로겐 조명 아래 오래 있음', '눈이 자주 건조함', '눈가 열감이 느껴짐', '백내장 가족력'].map((t) => (
                <span key={t} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#6b5416] ring-1 ring-[#e8d9a8]">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      }
      facts={[
        { label: '차단 파장', value: '780~1400nm' },
        { label: '차단율', value: '44.7%*' },
        { label: '색감', value: '그대로' },
      ]}
      notes={[
        {
          title: '근적외선(NIR)이란',
          body: '780nm 이상의 보이지 않는 빛으로, 열을 전달합니다. 우리 눈에는 보이지 않지만 피부와 눈에는 열로 느껴집니다.',
          tone: 'brand',
        },
        {
          title: '막으면 무엇이 달라지나',
          body: '눈가에 머무는 열을 줄여 건조감과 뻑뻑함이 덜해집니다. 백내장·황반 관련 연구에서는 근적외선 노출을 줄이는 편이 좋다고 보고됩니다. 다만 렌즈만으로 모든 열을 막지는 못합니다.',
        },
        {
          title: '대표 제품',
          body: '근적외선 차단은 렌즈 소재·코팅 설계에 따라 달라집니다(근적외선·황반 보호 설계, 레드킷 계열 등). 브랜드·굴절률에 따라 차단율이 다르니 카탈로그로 확인하고, 취급 중인 제품으로 안내하세요.',
          tone: 'gold',
        },
      ]}
      footnote="*케미렌즈 IR 발표 기준(780~1400nm 44.7% 차단·청색광 380~500nm 34.5%·UV400 99.9%). 제품마다 차단 파장과 비율이 다르므로 카탈로그로 확인하세요. 화면의 슬라이더는 열부하 차이를 보여 주기 위한 연출값입니다."
      priceHref="#/prices?kind=function"
      priceLabel="청광·NIR 렌즈 가격"
    />
  )
}
