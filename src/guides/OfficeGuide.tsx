import { useState } from 'react'
import { Stage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { Icon } from '../ui'
import { asset } from '../lib/asset'
import { useLineRoute, numParam } from '../lib/useLineRoute'

type Meter = 2 | 3 | 4
type Scene = 'room' | 'desk'

/** 새 상담 장면(서류·모니터·회의실 거리)의 거리 지점 */
const DESK_MARKS: { m: Meter; label: string; x: number; y: number }[] = [
  { m: 2, label: '모니터 · 서류', x: 26, y: 57 },
  { m: 3, label: '회의 테이블', x: 55, y: 68 },
  { m: 4, label: '회의실 안쪽', x: 84, y: 36 },
]

/** 사진(1448×1086)에서 잰 안경(눈) 위치 — 부채꼴의 꼭짓점 */
const EYE = { x: 25.3, y: 41.5 }

/** 거리별 시야 부채꼴 — 사진 위에서 잰 좌표(%)와 바깥 흐림 정도. */
const CONE: Record<Meter, { edge: [{ x: number; y: number }, { x: number; y: number }]; blur: number }> = {
  2: { edge: [{ x: 45.8, y: 73.6 }, { x: 54.2, y: 58.4 }], blur: 1.6 },
  3: { edge: [{ x: 62.7, y: 73.5 }, { x: 69.3, y: 50.5 }], blur: 1.1 },
  4: { edge: [{ x: 84.9, y: 79.3 }, { x: 91.1, y: 46.7 }], blur: 0.8 },
}

/** 눈 → 선택한 거리까지 뻗는 시야 부채꼴 */
function conePath(m: Meter) {
  const { edge } = CONE[m]
  return `polygon(${EYE.x}% ${EYE.y}%, ${edge[0].x}% ${edge[0].y}%, ${edge[1].x}% ${edge[1].y}%)`
}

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
  const { params, preset } = useLineRoute()
  const [scene, setScene] = useState<Scene>(() => (numParam(params, 'm', 3) >= 4 ? 'room' : 'desk'))
  const [distance, setDistance] = useState<Meter>(() => {
    const m = numParam(params, 'm', 4)
    return m === 2 ? 2 : m === 3 ? 3 : 4
  })
  const cone = CONE[distance]

  /** 거리 칩 — 두 장면이 같은 거리 버튼을 같이 씁니다. */
  const distanceChips = (
    <div className="absolute right-3 top-3 z-[4] flex gap-1.5">
      {([2, 3, 4] as Meter[]).map((m) => {
        const on = distance === m
        return (
          <button
            key={m}
            onClick={() => setDistance(m)}
            aria-pressed={on}
            className={`focus-ring rounded-full px-3 py-1.5 text-[11.5px] font-extrabold backdrop-blur transition-colors ${
              on ? 'bg-[var(--brand)] text-white shadow-[0_3px_12px_rgba(10,13,18,.28)]' : 'bg-white/85 text-[#14161a] hover:bg-white'
            }`}
          >
            {m}미터
          </button>
        )
      })}
    </div>
  )

  return (
    <GuideShell
      id="office"
      go={go}
      scene={
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] font-extrabold tracking-[0.08em] text-[var(--sub-2)]">장면</span>
            {([
              { key: 'desk' as Scene, label: '서류 · 모니터' },
              { key: 'room' as Scene, label: '회의실' },
            ]).map((s) => (
              <button
                key={s.key}
                onClick={() => setScene(s.key)}
                aria-pressed={scene === s.key}
                className="focus-ring rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors"
                style={{
                  borderColor: scene === s.key ? 'var(--brand)' : 'var(--line-2)',
                  background: scene === s.key ? 'var(--brand-soft)' : '#fff',
                  color: scene === s.key ? 'var(--brand-ink)' : 'var(--sub)',
                }}
              >
                {s.label}
              </button>
            ))}
            <span className="ml-auto text-[10px] font-semibold text-[var(--sub-2)]">사진은 상담 이해를 돕기 위한 이미지입니다</span>
          </div>

          {scene === 'desk' ? (
            <Stage aspect={16 / 8.8}>
              <img
                src={asset('images/sim-office-desk.jpg')}
                alt="서류·모니터·회의실 거리를 한 화면에 보여 주는 상담 장면"
                className="absolute inset-0 h-full w-full object-cover"
              />
              {/* 거리 지점 — 선택한 거리만 밝게 */}
              {DESK_MARKS.map((mk) => {
                const on = mk.m === distance
                return (
                  <div
                    key={mk.m}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${mk.x}%`, top: `${mk.y}%` }}
                  >
                    <div
                      className="grid place-items-center rounded-full transition-all duration-300"
                      style={{
                        width: on ? 74 : 40,
                        height: on ? 74 : 40,
                        border: `${on ? 3 : 1.5}px solid ${on ? '#0072ef' : 'rgba(255,255,255,.6)'}`,
                        background: on ? 'rgba(0,114,239,.18)' : 'rgba(15,26,43,.18)',
                        boxShadow: on ? '0 0 0 6px rgba(0,114,239,.14)' : 'none',
                      }}
                    >
                      <span className={`mono text-[10px] font-extrabold ${on ? 'text-white' : 'text-white/70'}`}>{mk.m}m</span>
                    </div>
                    <div
                      className="mt-1 whitespace-nowrap rounded-full px-2 py-0.5 text-center text-[10px] font-bold transition-colors"
                      style={{ background: on ? 'rgba(0,114,239,.92)' : 'rgba(15,26,43,.55)', color: '#fff' }}
                    >
                      {mk.label}
                    </div>
                  </div>
                )
              })}
              {distanceChips}
            </Stage>
          ) : (
          <Stage aspect={4 / 3}>
            {/* 부채꼴 밖은 흐리게 — 볼 거리가 멀수록 덜 흐려집니다 */}
            <img
              src={asset('images/office-room.jpg')}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover"
              style={{
                filter: `blur(${cone.blur}px) saturate(1.02)`,
                transform: 'scale(1.03)',
                transition: 'filter .5s ease',
              }}
            />
            {/* 시야 부채꼴 안쪽만 선명한 원본 */}
            <img
              src={asset('images/office-room.jpg')}
              alt="회의실에서 노트북을 보는 안경 착용자"
              className="absolute inset-0 h-full w-full object-cover"
              style={{
                clipPath: conePath(distance),
                transition: 'clip-path .5s cubic-bezier(.4,0,.2,1)',
              }}
            />
            {/* 반투명 파란 시야 부채꼴 */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                clipPath: conePath(distance),
                transition: 'clip-path .5s cubic-bezier(.4,0,.2,1)',
                background:
                  'linear-gradient(90deg, rgba(37,99,235,0.16) 0%, rgba(37,99,235,0.24) 45%, rgba(59,130,246,0.46) 88%, rgba(147,197,253,0.38) 100%)',
              }}
            />
            {distanceChips}
          </Stage>
          )}
          <div className="mt-2.5 px-1 text-center text-[11px] leading-relaxed text-[var(--sub-2)]">
            위 사진은 소비자의 이해를 돕기 위한 이미지입니다. 실제 시야 범위는 도수와 제품에 따라 차이가 있을 수 있습니다.
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="text-[12px] font-bold text-[var(--sub)]">
            <span className="text-[var(--ink)]">2m</span> 노트북 · <span className="text-[var(--ink)]">3m</span> 회의 테이블 ·{' '}
            <span className="text-[var(--ink)]">4m</span> 회의실 안쪽
          </div>
          <div className="text-[11.5px] leading-relaxed text-[var(--sub)]">
            누진으로 목이 아팠던 분께는 <b className="text-[var(--ink)]">Room</b>, 독서·서류가 많으면 <b className="text-[var(--ink)]">Near</b>.
          </div>
        </div>
      }
      facts={[
        { label: '편한 거리', value: `~${distance}m` },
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
