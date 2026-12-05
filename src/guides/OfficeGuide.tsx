import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, makeCanvas } from '../lib/imaging'
import { Icon, Seg } from '../ui'
import { asset } from '../lib/asset'

type Mode = 'room' | 'near'

/** 실내·오피스 렌즈 4종의 시야 범위 (카탈로그 기준 3단계) */
const ZONES = [
  { name: '누진다초점', sub: '근거리 ~ 원거리', far: 3, mid: 2, near: 1, hi: false, note: '모든 거리를 볼 수 있지만, 장시간 중·근거리에서는 자세가 불편합니다.' },
  { name: '홈&오피스', sub: '실내 전용', far: 1, mid: 3, near: 2, hi: true, note: '실내 생활에 필요한 넓은 중간거리와 충분한 근거리.' },
  { name: '솔테스 와이드', sub: '데스크 전용', far: 0, mid: 2, near: 3, hi: true, note: '데스크 업무 최적화. 일반 돋보기보다 넓은 시야와 명시거리.' },
  { name: '근용 렌즈', sub: '근거리 전용', far: 0, mid: 0, near: 3, hi: false, note: '근거리만 가능. 돋보기 대용입니다.' },
]

const OFFICE_PICKS = [
  {
    title: '홈&오피스 추천',
    items: ['집 안에서 주로 생활하는 주부', '카페·식당·부동산·병원·미용실 등 한정된 실내에서 일하는 고객', '회의실 안에서 동료와 회의가 잦은 고객'],
  },
  {
    title: '솔테스 추천',
    items: ['장시간 데스크 업무가 많은 고객', '돋보기·누진으로 데스크 시야가 답답한 고객', '바느질·수술·공예·네일아트 등 가까운 거리에서 오래 작업하는 고객', '여러 디지털 기기를 동시에 쓰는 고객 (솔테스 프로)'],
  },
]

export default function OfficeGuide({ go }: { go: (p: string) => void }) {
  const [distance, setDistance] = useState<1 | 2 | 3 | 4>(4)
  const mode: Mode = distance === 1 ? 'near' : 'room'
  const setMode = (m: Mode) => setDistance(m === 'near' ? 1 : 4)

  /** 명시거리 원뿔 — 눈(화면 아래)에서 선택한 거리까지 뻗는 부채꼴 */
  const CONE: Record<1 | 2 | 3 | 4, { y: number; half: number; label: string }> = {
    1: { y: 0.8, half: 0.4, label: '1m · Near' },
    2: { y: 0.64, half: 0.33, label: '2m' },
    3: { y: 0.5, half: 0.27, label: '3m' },
    4: { y: 0.37, half: 0.22, label: '4m · Room' },
  }

  const render = (kind: 'progressive' | Mode) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = applyLens(lensBase(img, W, H), { contrast: 1.04, saturate: 1.02, brightness: 1.02 })
    ctx.drawImage(base, 0, 0)

    const blur = (strength: number) => {
      const b = makeCanvas(W, H)
      b.ctx.filter = `blur(${Math.max(1, W * strength)}px)`
      b.ctx.drawImage(base, 0, 0)
      b.ctx.filter = 'none'
      return b
    }

    const maskBand = (y0: number, y1: number, feather: number) => {
      const m = makeCanvas(W, H)
      const g = m.ctx.createLinearGradient(0, H * y0, 0, H * y1)
      g.addColorStop(0, 'rgba(0,0,0,0)')
      g.addColorStop(feather, 'rgba(0,0,0,1)')
      g.addColorStop(1 - feather, 'rgba(0,0,0,1)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      m.ctx.fillStyle = g
      m.ctx.fillRect(0, H * y0, W, H * (y1 - y0))
      return m
    }

    if (kind === 'progressive') {
      // 모니터가 중간거리 구역에 걸려 살짝 흐려지고, 목을 젖혀야 맞는 상황
      const b = blur(0.012)
      const m = maskBand(0.3, 0.62, 0.22)
      b.ctx.globalCompositeOperation = 'destination-in'
      b.ctx.drawImage(m.c, 0, 0)
      ctx.globalAlpha = 0.88
      ctx.drawImage(b.c, 0, 0)
      ctx.globalAlpha = 1
    } else if (kind === 'room') {
      // 4m 밖(창가·복도)은 흐리고, 책상 위는 선명
      const b = blur(0.016)
      const m = makeCanvas(W, H)
      const g = m.ctx.createLinearGradient(0, 0, 0, H * 0.42)
      g.addColorStop(0, 'rgba(0,0,0,1)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      m.ctx.fillStyle = g
      m.ctx.fillRect(0, 0, W, H * 0.42)
      b.ctx.globalCompositeOperation = 'destination-in'
      b.ctx.drawImage(m.c, 0, 0)
      ctx.globalAlpha = 0.9
      ctx.drawImage(b.c, 0, 0)
      ctx.globalAlpha = 1
    } else {
      // 1m 안쪽(문서·키보드)만 선명, 그 밖은 흐림
      const b = blur(0.02)
      const m = makeCanvas(W, H)
      const g = m.ctx.createLinearGradient(0, H * 0.5, 0, H * 0.78)
      g.addColorStop(0, 'rgba(0,0,0,1)')
      g.addColorStop(0.4, 'rgba(0,0,0,0.9)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      m.ctx.fillStyle = g
      m.ctx.fillRect(0, 0, W, H)
      b.ctx.globalCompositeOperation = 'destination-in'
      b.ctx.drawImage(m.c, 0, 0)
      ctx.globalAlpha = 0.9
      ctx.drawImage(b.c, 0, 0)
      ctx.globalAlpha = 1
    }

    // distance guides
    const rows = [
      { y: 0.16, label: '4m · 회의실·창가' },
      { y: 0.44, label: '2m · 모니터' },
      { y: 0.72, label: '1m · 문서' },
    ]
    ctx.save()
    ctx.font = `700 ${Math.round(W * 0.0125)}px -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
    for (const r of rows) {
      ctx.strokeStyle = 'rgba(255,255,255,.22)'
      ctx.setLineDash([4, 6])
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, H * r.y)
      ctx.lineTo(W, H * r.y)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,.72)'
      ctx.fillText(r.label, W * 0.02, H * r.y - 6)
    }
    ctx.restore()
  }

  return (
    <GuideShell
      id="office"
      go={go}
      scene={
        <div className="relative">
          <SplitStage
            before={<SceneCanvas src={asset('images/office-night.jpg')} render={render('progressive')} version="prog" />}
            after={<SceneCanvas src={asset('images/office-night.jpg')} render={render(mode)} version={mode} />}
            beforeLabel="누진다초점"
            afterLabel={mode === 'room' ? '오피스 Room' : '오피스 Near'}
            footnote={mode === 'room' ? '책상 위 4m까지 한 초점으로, 모니터를 볼 때 목을 젖히지 않습니다.' : '1m 안쪽 문서·키보드에 맞춘 설계. 그 밖은 흐려집니다.'}
          />
          <svg
            className="pointer-events-none absolute inset-0 z-[3] h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="coneGrad" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.42" />
                <stop offset="70%" stopColor="#60a5fa" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#93c5fd" stopOpacity="0.06" />
              </linearGradient>
            </defs>
            <polygon
              points={`50,100 ${50 - CONE[distance].half * 100},${CONE[distance].y * 100} ${50 + CONE[distance].half * 100},${CONE[distance].y * 100}`}
              fill="url(#coneGrad)"
              style={{ transition: 'all .45s ease' }}
            />
            <line
              x1={50 - CONE[distance].half * 100}
              y1={CONE[distance].y * 100}
              x2={50 + CONE[distance].half * 100}
              y2={CONE[distance].y * 100}
              stroke="#bfdbfe"
              strokeWidth="0.5"
              strokeDasharray="1.6 1.4"
              vectorEffect="non-scaling-stroke"
              style={{ transition: 'all .45s ease' }}
            />
          </svg>
          <div
            className="pointer-events-none absolute left-1/2 z-[4] -translate-x-1/2 rounded-full bg-[#1d4ed8]/85 px-2.5 py-1 text-[10.5px] font-extrabold text-white backdrop-blur"
            style={{ top: `${CONE[distance].y * 100}%`, transform: 'translate(-50%,-140%)', transition: 'top .45s ease' }}
          >
            {CONE[distance].label}
          </div>
          <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
            <div className="mt-2 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#7dd3fc]" />
              {mode === 'room' ? '모니터·회의실까지 한 켤레' : '문서·독서 전용'}
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1.5">
            <span className="rounded-full bg-black/60 px-2.5 py-1 text-[10.5px] font-bold text-white backdrop-blur">
              누진 · 모니터 볼 때 목을 15° 젖힘
            </span>
            <span className="rounded-full bg-[var(--brand)] px-2.5 py-1 text-[10.5px] font-bold text-white">
              {mode === 'room' ? '오피스 Room · 자세 그대로' : '오피스 Near · 자세 그대로'}
            </span>
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Seg
            value={String(distance) as '1' | '2' | '3' | '4'}
            onChange={(v) => setDistance(Number(v) as 1 | 2 | 3 | 4)}
            label="명시거리"
            options={[
              { value: '1', label: '1m Near' },
              { value: '2', label: '2m' },
              { value: '3', label: '3m' },
              { value: '4', label: '4m Room' },
            ]}
          />
          <div className="text-[11.5px] leading-relaxed text-[var(--sub)]">
            누진으로 목이 아팠던 분께는 <b className="text-[var(--ink)]">Room</b>, 독서·서류가 많으면 <b className="text-[var(--ink)]">Near</b>.
          </div>
        </div>
      }
      facts={[
        { label: '편한 거리', value: mode === 'room' ? '~4m' : '~1m' },
        { label: '자세', value: '그대로' },
        { label: '실외', value: '부적합' },
      ]}
      notes={[
        {
          title: '오피스 렌즈란',
          body: '원거리 대신 실내 거리(1~4m)에 초점을 넓게 배분한 렌즈입니다. 모니터·회의·서류를 오가며 목을 덜 젖히게 됩니다.',
          tone: 'brand',
        },
        {
          title: '누진과의 차이',
          body: '누진은 먼 곳까지 보지만 중간 구역이 좁아 모니터에서 목을 젖혀야 합니다. 오피스는 그 중간 구역을 크게 넓힌 대신 운전·야외에는 맞지 않습니다.',
        },
        {
          title: '추천 조합',
          body: '실내 업무가 많으면 오피스 + 외출용 단초점, 두 켤레가 가장 편합니다. 한 켤레로 해결하려면 중간거리 확장형 누진을 권합니다.',
          tone: 'gold',
        },
      ]}
      extra={
        <div className="grid gap-2">
          <div className="rounded-[16px] border border-[var(--line)] bg-white p-3.5 sm:p-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">E-LIFE · FIELD OF VIEW</div>
                <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">렌즈 종류별 시야와 명시거리</div>
              </div>
              <span className="text-[10.5px] font-semibold text-[var(--sub-2)]">● 많을수록 그 거리를 넓게 봅니다</span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-4">
              {ZONES.map((z) => (
                <div
                  key={z.name}
                  className={`rounded-[12px] border p-2.5 ${z.hi ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-[var(--line)] bg-[var(--card-2)]'}`}
                >
                  <div className="text-[12px] font-extrabold leading-tight">{z.name}</div>
                  <div className="text-[9.5px] font-bold text-[var(--sub-2)]">{z.sub}</div>
                  <div className="mt-2 grid gap-1">
                    {([
                      ['원', z.far],
                      ['중', z.mid],
                      ['근', z.near],
                    ] as [string, number][]).map(([label, n]) => (
                      <div key={label} className="flex items-center gap-1.5">
                        <span className="w-3 text-[9.5px] font-extrabold text-[var(--sub-2)]">{label}</span>
                        <span className="flex gap-[3px]">
                          {[0, 1, 2].map((i) => (
                            <span
                              key={i}
                              className="h-[7px] w-[7px] rounded-full"
                              style={{ background: i < n ? 'var(--brand)' : '#dfe3e8' }}
                            />
                          ))}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] leading-[1.45] text-[var(--sub)]">{z.note}</p>
                </div>
              ))}
            </div>
            <p className="mt-2.5 text-[10.5px] leading-relaxed text-[var(--sub-2)]">
              누진은 원거리까지 되지만 중간 구역이 좁아 모니터 앞에서 목을 젖히게 됩니다. 실내 전용은 그 중간·근거리를 넓힌 대신 운전·야외에는 맞지 않습니다.
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {OFFICE_PICKS.map((p) => (
              <div key={p.title} className="rounded-[14px] border border-[var(--line)] bg-white p-3">
                <div className="text-[12px] font-extrabold">{p.title}</div>
                <ul className="mt-1.5 grid gap-1">
                  {p.items.map((it) => (
                    <li key={it} className="flex items-start gap-1.5 text-[11px] leading-snug text-[var(--sub)]">
                      <Icon name="check" size={12} className="mt-[2px] shrink-0 text-[var(--brand)]" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <details className="rounded-[14px] border border-[var(--line)] bg-white p-3">
            <summary className="cursor-pointer list-none text-[12px] font-extrabold">
              솔테스 시리즈 처방·피팅 가이드 <span className="ml-1 text-[10.5px] font-semibold text-[var(--sub-2)]">안경사용 · 눌러서 펼치기</span>
            </summary>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-4">
              {[
                ['타입 1', '상부 −1.00D', '아이포인트 −0.50'],
                ['타입 2', '상부 −1.50D', '아이포인트 −0.75'],
                ['타입 3', '상부 −2.00D', '아이포인트 −1.00'],
                ['타입 4', '상부 −2.50D', '아이포인트 −1.25'],
              ].map(([k, a, b]) => (
                <div key={k} className="rounded-[10px] bg-[var(--card-2)] px-2.5 py-2">
                  <div className="text-[10.5px] font-extrabold text-[var(--brand-ink)]">{k}</div>
                  <div className="mt-0.5 text-[10px] font-semibold text-[var(--sub)]">{a}</div>
                  <div className="text-[10px] font-semibold text-[var(--sub)]">{b}</div>
                </div>
              ))}
            </div>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              <div className="rounded-[10px] bg-[var(--card-2)] px-2.5 py-2 text-[10.5px] leading-relaxed text-[var(--sub)]">
                <b className="text-[var(--ink)]">처방 Tip</b> — 작업거리 가입도와 근용 가입도의 차이 값이 가상 원용아이포인트(•)에 오도록 타입을 고릅니다.
              </div>
              <div className="rounded-[10px] bg-[var(--card-2)] px-2.5 py-2 text-[10.5px] leading-relaxed text-[var(--sub)]">
                <b className="text-[var(--ink)]">피팅 Tip</b> — 원용 동공중심에 가상 원용아이포인트(•)를 맞춥니다. 원용 PD·OH를 쓰고 <b className="text-warn">십자포인트(+)는 쓰지 않습니다.</b>
              </div>
            </div>
          </details>

          <div className="rounded-[14px] border border-[var(--line)] bg-white p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tag tag-blue">바리락스</span>
              <span className="text-[13px] font-extrabold">이머시아 · 이머시아 Fit</span>
              <span className="text-[10.5px] font-semibold text-[var(--sub-2)]">실내 전용 · Mid ~1.5m / Room ~3m</span>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-[1.6] text-[var(--sub)]">
              근거리·디지털 기기 사용에 최적화된 실내 전용 렌즈입니다. AI 디지털 트윈으로 실생활을 시뮬레이션해 성능을 검증하고, W.A.V.E 2.0이 동공 크기를 반영해 화면 밝기가 바뀌어도 안정적인 시각 품질을 지킵니다. 대화 거리·작업 거리·스마트폰 거리 세 가지를 기준으로 3D 환경의 중·근거리를 설계합니다.
            </p>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-3">
              {[
                ['Mid 타입', '~1.5m · 듀얼모니터·노트북·태블릿 등 정적인 근거리'],
                ['Room 타입', '~3m · 회의·사무실 이동, 멀티포컬 보조'],
                ['Fit', '누진대 7~11mm 자동 지정 · 개인맞춤'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-[10px] bg-[var(--card-2)] px-2.5 py-2">
                  <div className="text-[10px] font-extrabold text-[var(--brand-ink)]">{k}</div>
                  <div className="mt-0.5 text-[10.5px] leading-snug text-[var(--sub)]">{v}</div>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10.5px] font-semibold text-[var(--sub-2)]">일반 누진렌즈 대비 최대 76% 더 넓고 선명한 근거리 시야 (소비자 이점, 이미지 기준)</p>
          </div>
        </div>
      }
      priceHref="#/prices?kind=office"
      priceLabel="오피스 렌즈 가격"
    />
  )
}
