import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useImage } from '../lib/hooks'
import { contrastIndex, renderLensScene, ScenePreset, LightSpot } from '../lib/imaging'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { SplitStage } from '../components/SplitStage'
import { Icon, Seg, Stat } from '../components/ui'

const W = 1280
const H = 720

const HEAD = [
  { x: 0.4145, y: 0.5735 },
  { x: 0.4295, y: 0.5765 },
]
const GREEN = [
  { x: 0.505, y: 0.414 },
  { x: 0.541, y: 0.407 },
]
const LAMPS = [
  { x: 0.715, y: 0.312 },
  { x: 0.795, y: 0.281 },
]
const REFLECTIONS = [
  { x: 0.44, y: 0.7 },
  { x: 0.505, y: 0.66 },
  { x: 0.53, y: 0.72 },
  { x: 0.6, y: 0.62 },
]

function presets(level: number, wet: boolean): { general: ScenePreset; drive: ScenePreset } {
  const grow = (level - 1) * 0.022
  const generalLights: LightSpot[] = [
    ...HEAD.map((p) => ({ ...p, r: 0.075 + grow * 1.6, s: 0.95, rays: 8, color: '255,246,226' })),
    ...GREEN.map((p) => ({ ...p, r: 0.032 + grow * 0.5, s: 0.65, rays: 4, color: '186,255,222' })),
    ...LAMPS.map((p) => ({ ...p, r: 0.03 + grow * 0.4, s: 0.55, rays: 4, color: '255,228,188' })),
  ]
  if (wet) {
    for (const p of REFLECTIONS) generalLights.push({ ...p, r: 0.05 + grow, s: 0.4, rays: 0, color: '210,240,255' })
  }

  const driveLights: LightSpot[] = [
    ...HEAD.map((p) => ({ ...p, r: 0.021 + grow * 0.25, s: 0.75, rays: 3, color: '255,250,238' })),
    ...GREEN.map((p) => ({ ...p, r: 0.012 + grow * 0.1, s: 0.5, rays: 3, color: '196,255,228' })),
    ...LAMPS.map((p) => ({ ...p, r: 0.011 + grow * 0.08, s: 0.42, rays: 2, color: '255,234,198' })),
  ]

  return {
    general: {
      contrast: 0.94,
      saturate: 0.94,
      brightness: 1.04,
      bloomThreshold: 0.44,
      bloomRadius: 26 + level * 6,
      bloomStrength: 1,
      veiling: 0.085 + (wet ? 0.03 : 0) + level * 0.012,
      veilingColor: '198,214,232',
      lights: generalLights,
    },
    drive: {
      contrast: 1.2,
      saturate: 1.14,
      brightness: 0.97,
      bloomThreshold: 0.93,
      bloomRadius: 5,
      bloomStrength: 0.55,
      veiling: 0.004,
      lights: driveLights,
    },
  }
}

export default function DriveLens({
  meta,
  go,
}: {
  meta: ModuleMeta
  go: (p: string) => void
}) {
  const img = useImage(asset('images/drive-night.jpg'))
  const [level, setLevel] = useState(2)
  const [wet, setWet] = useState(true)
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)
  const [ci, setCi] = useState({ a: 0, b: 0 })

  const p = useMemo(() => presets(level, wet), [level, wet])

  useEffect(() => {
    if (!img) return
    const a = aRef.current
    const b = bRef.current
    if (!a || !b) return
    for (const c of [a, b]) {
      c.width = W
      c.height = H
    }
    const actx = a.getContext('2d')!
    const bctx = b.getContext('2d')!
    renderLensScene(actx, img, W, H, p.general)
    renderLensScene(bctx, img, W, H, p.drive)
    setCi({ a: contrastIndex(a), b: contrastIndex(b) })
  }, [img, p])

  const gain = ci.a > 0 ? Math.round(((ci.b - ci.a) / ci.a) * 100) : 0

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“전조등이 번져 보이는 건 렌즈가 빛을 조금씩 흩뿌리기 때문이에요.”',
            '“같은 장면인데 차선 경계와 보행자 윤곽이 살아나는 걸 보세요.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['밤 운전이 잦은 분', '비 오는 날 운전이 불안한 분', '상대 차량 불빛에 눈이 부신 분'],
        },
        {
          title: '확인 포인트',
          lines: ['도수가 높을수록 빛번짐 차이가 커집니다.', '코팅·설계에 따라 정도가 다르므로 착용 후 야간 적응을 안내하세요.'],
        },
      ]}
    >
      <SplitStage
        before={
          <CanvasLayer refEl={aRef} ready={!!img} label="일반" />
        }
        after={<CanvasLayer refEl={bRef} ready={!!img} label="드라이브" />}
        beforeLabel="일반 렌즈"
        afterLabel="드라이브 렌즈"
        focusHint="가운데 손잡이를 좌우로 밀어 보세요"
        footnote="야간·우천 도로 장면 · 상대 차량 전조등을 함께 보고 비교"
      />

      <div className="card mt-4 p-4 md:p-5">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-[260px] flex-1 space-y-4">
            <div>
              <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">상대 차량 전조등</div>
              <Seg
                ariaLabel="전조등 밝기"
                value={level}
                onChange={setLevel}
                options={[
                  { value: 1, label: '보통' },
                  { value: 2, label: '강함' },
                  { value: 3, label: '매우 강함' },
                ]}
              />
            </div>
            <button
              className="flex items-center gap-3 text-left"
              onClick={() => setWet((v) => !v)}
              aria-pressed={wet}
            >
              <span
                className={
                  'relative h-7 w-12 shrink-0 rounded-full border transition-colors ' +
                  (wet ? 'border-[var(--accent)] bg-[var(--accent)]' : 'border-[var(--line-strong)] bg-[var(--surface-2)]')
                }
              >
                <span
                  className={
                    'absolute top-[3px] h-[20px] w-[20px] rounded-full bg-white shadow transition-all ' +
                    (wet ? 'left-[25px]' : 'left-[3px]')
                  }
                />
              </span>
              <span>
                <span className="block text-[13px] font-semibold">빗길 노면 반사</span>
                <span className="block text-[11.5px] text-[var(--sub-2)]">젖은 노면의 반사광까지 함께 봅니다</span>
              </span>
            </button>
          </div>

          <div className="flex w-full items-center gap-6 border-t border-[var(--line)] pt-4 md:w-auto md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <Stat label="일반 렌즈 명암 대비" value={ci.a ? ci.a.toFixed(0) : '–'} />
            <Icon name="arrow" size={16} className="text-[var(--sub-2)]" />
            <Stat label="드라이브 렌즈" value={ci.b ? ci.b.toFixed(0) : '–'} unit={gain ? `+${gain}%` : undefined} />
          </div>
        </div>
      </div>
    </ModuleFrame>
  )
}

function CanvasLayer({
  refEl,
  ready,
  label,
}: {
  refEl: React.RefObject<HTMLCanvasElement>
  ready: boolean
  label: string
}) {
  return (
    <>
      <canvas ref={refEl} className="h-full w-full" style={{ width: '100%', height: '100%', display: 'block' }} />
      {!ready && (
        <div className="absolute inset-0 grid place-items-center text-[12px] font-semibold text-white/50">
          장면 준비 중
        </div>
      )}
      <span className="sr-only">{label}</span>
    </>
  )
}
