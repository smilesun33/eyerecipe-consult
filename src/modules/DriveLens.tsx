import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useImage } from '../lib/hooks'
import { clarityIndex, contrastIndex, LightSpot, renderLensPair, ScenePreset } from '../lib/imaging'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { SplitStage } from '../components/SplitStage'
import { Icon, Seg, Stat } from '../components/ui'

const W = 1280
const H = 720

type Scene = 'day' | 'night'

const SCENES: { key: Scene; label: string; file: string; caption: string }[] = [
  {
    key: 'day',
    label: '주간',
    file: 'images/drive-day-kr.jpg',
    caption: '흐린 낮 고속도로 · 뿌옇게 뜬 차선과 표지판',
  },
  {
    key: 'night',
    label: '야간',
    file: 'images/drive-night.jpg',
    caption: '비 온 밤 도로 · 젖은 노면 반사까지',
  },
]

const HEADS = [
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

function presets(scene: Scene, level: number, wet: boolean): { general: ScenePreset; drive: ScenePreset } {
  const g = (level - 1) / 2 // 0 · 0.5 · 1
  const night = scene === 'night'

  const glare: LightSpot[] = night
    ? [
        ...HEADS.map((p) => ({ ...p, r: 0.04 + g * 0.02, s: 0.7, rays: 5, color: '236,244,255' })),
        ...GREEN.map((p) => ({ ...p, r: 0.028 + g * 0.012, s: 0.55, rays: 4, color: '186,255,222' })),
        ...LAMPS.map((p) => ({ ...p, r: 0.026 + g * 0.01, s: 0.45, rays: 4, color: '255,228,188' })),
      ]
    : []
  if (night && wet) {
    for (const p of REFLECTIONS) glare.push({ ...p, r: 0.045 + g * 0.02, s: 0.35, rays: 0, color: '210,240,255' })
  }

  const tight: LightSpot[] = glare.map((l) => ({ ...l, r: l.r * 0.4, s: l.s * 0.55, rays: 2 }))

  // 일반 렌즈: 낮에도 밤에도 뿌옇고 대비가 낮아 경계가 늦게 보인다
  const general: ScenePreset = night
    ? {
        contrast: 0.9,
        saturate: 0.96,
        brightness: 1.02,
        soften: { amount: 0.2, radius: 1.4 },
        bloomThreshold: 0.52,
        bloomRadius: 24 + g * 12,
        bloomStrength: 0.9,
        bloomTint: '210,226,252',
        veiling: 0.06 + g * 0.02 + (wet ? 0.02 : 0),
        veilingColor: '198,214,232',
        lights: glare,
      }
    : {
        contrast: 0.86,
        saturate: 0.94,
        brightness: 1.06,
        soften: { amount: 0.26, radius: 1.6 },
        bloomThreshold: 0.62,
        bloomRadius: 26,
        bloomStrength: 0.55,
        bloomTint: '236,242,250',
        veiling: 0.075 + g * 0.03,
        veilingColor: '228,234,242',
        warmWash: 0.02,
      }

  // 드라이브 렌즈: 빛번짐은 낮추고 경계 대비를 끌어올린다 (주·야간 공통)
  const drive: ScenePreset = {
    contrast: 1.22,
    saturate: 1.06,
    brightness: night ? 1.02 : 0.98,
    gamma: night ? 1.12 : 1.02,
    sharpen: { amount: 0.55, radius: 1.25 },
    bloomThreshold: 0.92,
    bloomRadius: 5,
    bloomStrength: 0.22,
    bloomTint: '255,250,238',
    veiling: 0.004,
    veilingColor: '232,238,246',
    lights: night ? tight : [],
  }

  return { general, drive }
}

export default function DriveLens({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const [scene, setScene] = useState<Scene>('day')
  const [level, setLevel] = useState(2)
  const [wet, setWet] = useState(true)
  const conf = SCENES.find((s) => s.key === scene)!
  const img = useImage(asset(conf.file))
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)
  const [m, setM] = useState({ clarity: 0, contrast: 0 })

  const p = useMemo(() => presets(scene, level, wet), [scene, level, wet])

  useEffect(() => {
    if (!img) return
    const a = aRef.current
    const b = bRef.current
    if (!a || !b) return
    for (const c of [a, b]) {
      c.width = W
      c.height = H
    }
    renderLensPair(a.getContext('2d')!, b.getContext('2d')!, img, W, H, p.general, p.drive)
    setM({
      clarity: clarityIndex(b) / Math.max(0.001, clarityIndex(a)) - 1,
      contrast: contrastIndex(b) / Math.max(0.001, contrastIndex(a)) - 1,
    })
  }, [img, p])

  const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      keyLine="안개 낀 유리에 김을 닦은 것처럼, 흐릿하던 차선과 표지판 경계가 또렷해집니다. 그래서 더 멀리, 더 빨리 알아봅니다."
      summary={{
        point: '밝기가 아니라 대비 — 차선·표지판 경계를 세웁니다.',
        who: '흐린 날·비 오는 날·밤 운전이 많은 분',
        caution: '코팅·설계에 따라 차이 — 착용 후 적응 안내',
      }}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“운전이 힘든 건 시력만이 아니라 ‘대비’ 때문이에요. 같은 밝기에서도 경계가 뚜렷하면 훨씬 빨리 알아봅니다.”',
            '“낮의 흐린 날, 비 오는 날, 밤까지 — 차선과 표지판 테두리가 살아나는 걸 같은 사진에서 보세요.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['밤 운전이 잦은 분', '비·눈·안개 등 흐린 날 운전이 불안한 분', '터널·고속도로 진출입이 많은 분'],
        },
        {
          title: '확인 포인트',
          lines: [
            '드라이브 렌즈의 핵심은 대비감도입니다. 밝기를 올리는 것이 아니라, 번짐을 줄여 경계를 세우는 방식입니다.',
            '도수가 높을수록 차이가 크게 느껴집니다. 코팅·설계에 따라 정도가 다르니 착용 후 야간 적응을 안내하세요.',
          ],
        },
      ]}
    >
      <SplitStage
        before={<CanvasLayer refEl={aRef} ready={!!img} label="일반" />}
        after={<CanvasLayer refEl={bRef} ready={!!img} label="드라이브" />}
        beforeLabel="일반 렌즈"
        afterLabel="드라이브 렌즈"
        focusHint="가운데 손잡이를 좌우로 밀어 보세요"
        footnote={`${conf.caption} · 같은 사진에서 렌즈 효과만 바꿔 비교`}
      />

      <div className="card mt-4 p-4 md:p-5">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-[260px] flex-1 space-y-4">
            <div>
              <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">주행 장면</div>
              <Seg
                ariaLabel="주행 장면"
                value={scene}
                onChange={setScene}
                options={SCENES.map((s) => ({ value: s.key, label: s.label }))}
              />
            </div>
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[12.5px] font-semibold text-[var(--sub)]">
                  {scene === 'night' ? '상대 차량 전조등' : '흐림·안개 정도'}
                </span>
                <span className="text-[11.5px] text-[var(--sub-2)]">{['보통', '강함', '매우 강함'][level - 1]}</span>
              </div>
              <Seg
                ariaLabel={scene === 'night' ? '전조등 밝기' : '흐림 정도'}
                value={level}
                onChange={setLevel}
                options={[
                  { value: 1, label: '보통' },
                  { value: 2, label: '강함' },
                  { value: 3, label: '매우 강함' },
                ]}
              />
            </div>
            {scene === 'night' && (
              <button className="flex items-center gap-3 text-left" onClick={() => setWet((v) => !v)} aria-pressed={wet}>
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
            )}
          </div>

          <div className="flex w-full items-center gap-6 border-t border-[var(--line)] pt-4 md:w-auto md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <Stat label="선명도" value={m.clarity ? pct(m.clarity) : '–'} hint="윤곽 대비" />
            <Icon name="arrow" size={16} className="text-[var(--sub-2)]" />
            <Stat label="대비감도" value={m.contrast ? pct(m.contrast) : '–'} hint="먼 곳 경계 인지" />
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
        <div className="absolute inset-0 grid place-items-center text-[12px] font-semibold text-white/50">장면 준비 중</div>
      )}
      <span className="sr-only">{label}</span>
    </>
  )
}
