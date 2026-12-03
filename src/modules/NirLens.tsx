import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useImage } from '../lib/hooks'
import { renderLensPair, ScenePreset } from '../lib/imaging'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { SplitStage } from '../components/SplitStage'
import { Seg, Stat } from '../components/ui'

const W = 1280
const H = 720

const SUN = [0.5, 1, 2]

export default function NirLens({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const img = useImage(asset('images/glasses-sun.jpg'))
  const [level, setLevel] = useState(2)
  const [heat, setHeat] = useState(true)
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)

  const p = useMemo(() => {
    const lv = SUN[level - 1]
    const general: ScenePreset = {
      contrast: 0.98,
      saturate: 1.04,
      brightness: 1.02,
      bloomThreshold: 0.55,
      bloomRadius: 22 + lv * 4,
      bloomStrength: 0.9,
      bloomTint: '255,226,190',
      veiling: 0.03 * lv,
      veilingColor: '255,220,186',
      warmWash: 0.06 * lv,
      lights: heat
        ? [
            { x: 0.44, y: 0.46, r: 0.13, s: 0.34 * lv, rays: 0, color: '255,104,52' },
            { x: 0.58, y: 0.45, r: 0.1, s: 0.26 * lv, rays: 0, color: '255,140,80' },
            { x: 0.5, y: 0.3, r: 0.08, s: 0.18 * lv, rays: 0, color: '255,160,96' },
          ]
        : [],
    }
    const nir: ScenePreset = {
      contrast: 1.05,
      saturate: 0.98,
      brightness: 1.0,
      tintMul: [0.99, 1.0, 1.03],
      bloomThreshold: 0.86,
      bloomRadius: 7,
      bloomStrength: 0.4,
      bloomTint: '236,246,255',
      veiling: 0.008,
      veilingColor: '226,238,252',
      lights: heat
        ? [{ x: 0.5, y: 0.46, r: 0.14, s: 0.05 * lv, rays: 0, color: '255,150,100' }]
        : [],
    }
    return { general, nir }
  }, [level, heat])

  useEffect(() => {
    if (!img) return
    const a = aRef.current
    const b = bRef.current
    if (!a || !b) return
    for (const c of [a, b]) {
      c.width = W
      c.height = H
    }
    renderLensPair(a.getContext('2d')!, b.getContext('2d')!, img, W, H, p.general, p.nir)
  }, [img, p])

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      keyLine="햇빛에는 보이는 빛 말고 ‘열을 가진 빛’이 함께 옵니다. 그 열선을 렌즈 앞에서 되돌려, 눈가에 쌓이는 열을 줄입니다."
      summary={{
        point: '망막·눈가까지 가던 근적외선을 표면에서 차단 — 열감 완화(쿨링).',
        who: '야외 활동이 많고 햇빛에 눈이 시큰한 분',
        caution: '자외선 차단과는 별개 항목 — 제조사 사양 확인',
      }}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“햇빛에는 눈에 보이는 빛 말고도 열을 가진 근적외선이 함께 들어옵니다. 이건 수정체를 지나 망막까지 닿아 열로 흡수돼요.”',
            '“이 렌즈는 그 열선을 렌즈 앞면에서 되돌려, 눈과 눈가에 닿는 열을 줄여 줍니다.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['야외 활동·골프·등산이 많은 분', '햇빛 아래에서 눈이 시큰거리고 눈가가 달아오르는 분', '자외선 차단을 기본으로 챙기고 싶은 분'],
        },
        {
          title: '꼭 짚어 주세요',
          lines: [
            '근적외선 차단은 자외선(UV) 차단과 다른 항목입니다. 두 가지를 함께 확인해 주세요.',
            '제품별 차단 파장·차단율이 다르므로 제조사 사양표로 확인하는 것이 정확합니다.',
            '눈이 시리고 시야가 흐리는 증상은 안과 진료가 우선입니다. 렌즈로 질환을 치료하는 것은 아닙니다.',
          ],
        },
      ]}
    >
      <SplitStage
        before={<canvas ref={aRef} className="h-full w-full" style={{ display: 'block' }} />}
        after={<canvas ref={bRef} className="h-full w-full" style={{ display: 'block' }} />}
        beforeLabel="일반 렌즈"
        afterLabel="근적외선 차단"
        focusHint="눈가의 열감(붉은 기운)을 비교해 보세요"
        footnote="같은 햇빛 사진 · 눈가로 모이는 열선을 표현한 시뮬레이션 · 렌즈 효과만 다름"
      />

      <div className="card mt-4 p-4 md:p-5">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-[280px] flex-1 space-y-4">
            <div>
              <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">햇빛 세기</div>
              <Seg
                ariaLabel="햇빛 세기"
                value={level}
                onChange={setLevel}
                options={[
                  { value: 1, label: '오후' },
                  { value: 2, label: '한낮' },
                  { value: 3, label: '강한 직사광' },
                ]}
              />
            </div>
            <button className="flex items-center gap-3 text-left" onClick={() => setHeat((v) => !v)} aria-pressed={heat}>
              <span
                className={
                  'relative h-7 w-12 shrink-0 rounded-full border transition-colors ' +
                  (heat ? 'border-[var(--accent)] bg-[var(--accent)]' : 'border-[var(--line-strong)] bg-[var(--surface-2)]')
                }
              >
                <span
                  className={
                    'absolute top-[3px] h-[20px] w-[20px] rounded-full bg-white shadow transition-all ' +
                    (heat ? 'left-[25px]' : 'left-[3px]')
                  }
                />
              </span>
              <span>
                <span className="block text-[13px] font-semibold">열 분포 표시</span>
                <span className="block text-[11.5px] text-[var(--sub-2)]">눈가에 모이는 열을 색으로 표시합니다</span>
              </span>
            </button>
          </div>

          <div className="flex w-full items-center gap-6 border-t border-[var(--line)] pt-4 md:w-auto md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <Stat label="일반 렌즈 근적외선" value="85" unit="% 통과" hint="예시" />
            <Stat label="NIR 차단 렌즈" value="10" unit="% 통과" hint="예시" />
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="card p-4 md:p-5">
          <div className="text-[12px] font-bold">빛이 눈에 닿는 경로</div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--sub)]">
            근적외선은 수정체를 지나 망막과 홍채에 열로 흡수됩니다. 차단 렌즈는 렌즈 표면에서 이 열선을 되돌립니다.
          </p>
          <EyePath blocking={false} />
        </div>
        <div className="card p-4 md:p-5">
          <div className="text-[12px] font-bold">파장별 투과(예시)</div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--sub)]">
            가시광(380~700nm)은 통과시키고, 근적외선(780~1400nm)만 골라 줄이는 구조입니다.
          </p>
          <TransmissionChart />
        </div>
      </div>
    </ModuleFrame>
  )
}

function EyePath({ blocking }: { blocking: boolean }) {
  return (
    <svg viewBox="0 0 340 130" className="mt-2 w-full" aria-hidden="true">
      <defs>
        <linearGradient id="irGlow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ff7a3c" stopOpacity="0" />
          <stop offset="1" stopColor="#ff7a3c" stopOpacity="0.75" />
        </linearGradient>
      </defs>
      {/* eye */}
      <ellipse cx="200" cy="70" rx="62" ry="46" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
      <path d="M140 44 C126 55 126 85 140 96" fill="none" stroke="var(--line-strong)" strokeWidth="1.2" />
      <path d="M158 46 C150 58 150 82 158 94 C166 82 166 58 158 46 Z" fill="var(--brass)" opacity="0.5" stroke="var(--brass)" strokeWidth="0.8" />
      <path d="M236 44 C252 56 252 84 236 96" fill="none" stroke="var(--line-strong)" strokeWidth="1.6" strokeDasharray="3 2" />
      <circle cx="196" cy="70" r="9" fill="var(--ink)" opacity="0.5" />
      <text x="158" y="110" fontSize="8" fill="var(--sub)" textAnchor="middle">수정체</text>
      <text x="243" y="110" fontSize="8" fill="var(--sub)" textAnchor="middle">망막</text>
      {/* incoming rays */}
      {[58, 70, 82].map((y, i) => (
        <g key={y}>
          <path
            d={`M20 ${y} L${blocking ? 150 : 232} ${y}`}
            stroke="#f08a4b"
            strokeWidth="1.6"
            strokeDasharray={blocking ? '0' : '5 4'}
            opacity="0.85"
          />
          <circle cx={blocking ? 150 : 232} cy={y} r="2.2" fill="#f08a4b" />
          {blocking && <path d={`M150 ${y - 5} l8 10`} stroke="#f08a4b" strokeWidth="1.6" />}
          {i === 1 && <text x="64" y="52" fontSize="8" fill="var(--sub)">근적외선</text>}
        </g>
      ))}
      {blocking ? (
        <g>
          <path d="M150 44 q-10 26 0 52" stroke="#3f8f7a" strokeWidth="2.4" fill="none" />
          <text x="112" y="122" fontSize="8" fill="#3f8f7a" textAnchor="middle">표면에서 반사</text>
        </g>
      ) : (
        <g>
          <ellipse cx="215" cy="70" rx="34" ry="26" fill="url(#irGlow)" opacity="0.5" />
          <text x="215" y="122" fontSize="8" fill="#c25a2a" textAnchor="middle">열로 흡수</text>
        </g>
      )}
    </svg>
  )
}

function TransmissionChart() {
  const data = [
    { nm: '780', a: 88, b: 12 },
    { nm: '900', a: 90, b: 9 },
    { nm: '1100', a: 86, b: 7 },
    { nm: '1300', a: 82, b: 6 },
  ]
  return (
    <svg viewBox="0 0 340 130" className="mt-2 w-full" aria-hidden="true">
      {data.map((d, i) => {
        const x = 26 + i * 76
        const ha = (d.a / 100) * 74
        const hb = (d.b / 100) * 74
        return (
          <g key={d.nm}>
            <rect x={x} y={96 - ha} width="17" height={ha} rx="2" fill="var(--brass)" opacity="0.55" />
            <rect x={x + 21} y={96 - hb} width="17" height={hb} rx="2" fill="var(--accent)" />
            <text x={x + 9} y={107} fontSize="8" fill="var(--sub)" textAnchor="middle">{d.nm}</text>
            <text x={x + 9} y={91 - ha} fontSize="7.5" fill="var(--sub)" textAnchor="middle">{d.a}</text>
            <text x={x + 30} y={91 - hb} fontSize="7.5" fill="var(--sub)" textAnchor="middle">{d.b}</text>
          </g>
        )
      })}
      <line x1="20" y1="96" x2="322" y2="96" stroke="var(--line-strong)" strokeWidth="1" />
      <text x="300" y="122" fontSize="8" fill="var(--sub-2)" textAnchor="end">nm · 투과율 %</text>
      <g transform="translate(26 14)">
        <rect width="9" height="9" rx="1.5" fill="var(--brass)" opacity="0.55" />
        <text x="13" y="8" fontSize="8" fill="var(--sub)">일반</text>
        <rect x="52" width="9" height="9" rx="1.5" fill="var(--accent)" />
        <text x="65" y="8" fontSize="8" fill="var(--sub)">NIR 차단</text>
      </g>
    </svg>
  )
}
