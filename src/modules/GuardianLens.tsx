import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useImage } from '../lib/hooks'
import { bandLuma, clarityIndex, contrastIndex, LightSpot, renderLensPair, ScenePreset } from '../lib/imaging'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { SplitStage } from '../components/SplitStage'
import { Icon, Seg, Stat } from '../components/ui'

const W = 1280
const H = 720

/** Oncoming LED headlights and street lamps in the night-road photo. */
const HEADS = [
  { x: 0.4145, y: 0.5735 },
  { x: 0.4295, y: 0.5765 },
]
const LAMPS = [
  { x: 0.715, y: 0.312 },
  { x: 0.795, y: 0.281 },
  { x: 0.505, y: 0.414 },
  { x: 0.541, y: 0.407 },
]

export default function GuardianLens({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const [level, setLevel] = useState(2)
  const img = useImage(asset('images/drive-night.jpg'))
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)
  const [m, setM] = useState({ clarity: 0, contrast: 0, light: 0 })

  const p = useMemo(() => {
    const g = (level - 1) / 2 // 0 · 0.5 · 1

    // 일반 렌즈: 전조등이 크게 번지고, 그 빛에 눈이 적응하느라 노면의 어두운 부분은 더 캄캄해진다
    const general: ScenePreset = {
      brightness: 0.95,
      contrast: 0.9,
      saturate: 1.02,
      gamma: 0.84,
      soften: { amount: 0.2, radius: 1.4 },
      bloomThreshold: 0.62,
      bloomRadius: 16 + g * 8,
      bloomStrength: 0.9,
      bloomTint: '186,212,255',
      veiling: 0.04 + g * 0.018,
      veilingColor: '204,220,244',
      lights: [
        ...HEADS.map((h) => ({ ...h, r: 0.024 + g * 0.01, s: 0.72, rays: 5, color: '214,232,255' })),
        ...LAMPS.map((h) => ({ ...h, r: 0.018 + g * 0.006, s: 0.4, rays: 3, color: '206,226,255' })),
      ] as LightSpot[],
    }

    // 가디언: 번짐만 걷어내고 노면을 살린다. 어둡게도, 누렇게도 만들지 않는다.
    const guardian: ScenePreset = {
      brightness: 1.1,
      contrast: 1.16,
      saturate: 1.0,
      tintMul: [1.008, 1.0, 0.99],
      gamma: 1.36,
      sharpen: { amount: 0.6, radius: 1.2 },
      bloomThreshold: 0.9,
      bloomRadius: 5,
      bloomStrength: 0.2,
      bloomTint: '255,252,244',
      veiling: 0.004,
      veilingColor: '240,242,246',
      lights: [
        ...HEADS.map((h) => ({ ...h, r: 0.016 + g * 0.004, s: 0.55, rays: 2, color: '255,252,242' })),
        ...LAMPS.map((h) => ({ ...h, r: 0.011 + g * 0.003, s: 0.32, rays: 2, color: '255,244,222' })),
      ] as LightSpot[],
    }

    return { general, guardian }
  }, [level])

  useEffect(() => {
    if (!img) return
    const a = aRef.current
    const b = bRef.current
    if (!a || !b) return
    for (const c of [a, b]) {
      c.width = W
      c.height = H
    }
    renderLensPair(a.getContext('2d')!, b.getContext('2d')!, img, W, H, p.general, p.guardian)
    setM({
      clarity: clarityIndex(b) / Math.max(0.001, clarityIndex(a)) - 1,
      contrast: contrastIndex(b) / Math.max(0.001, contrastIndex(a)) - 1,
      light: bandLuma(b, 0.62, 0.92) / Math.max(1, bandLuma(a, 0.62, 0.92)) - 1,
    })
  }, [img, p])

  const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      keyLine="마주 오는 LED 전조등이 ‘번진 형광등’에서 ‘또렷한 점’으로 바뀝니다. 그 빛에 가려졌던 노면이 함께 살아납니다."
      summary={{
        point: '전조등 번짐을 잠재워 밤길 노면이 더 멀리 보입니다.',
        who: '밤 운전이 잦고 LED 불빛이 부신 분',
        caution: '야간 운전 전용 — 낮 색 작업에는 부적합',
      }}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“밤길이 힘든 건 눈이 어두워서만이 아니에요. 마주 오는 불빛이 커다랗게 번져서 그 빛에 노면이 가려지거든요.”',
            '“가디언은 그 번짐을 잠재워서, 상대 차 불빛 너머의 차선과 보행자가 같이 보이게 해 줍니다.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['밤 운전이 잦은 분', 'LED 전조등·가로등에 눈이 부신 분', '비 오는 밤, 노면이 잘 안 보이는 분'],
        },
        {
          title: '꼭 짚어 주세요',
          lines: [
            '가디언은 야간 운전 전용 설계입니다. 낮 시간 색 재현이 중요한 작업용으로는 권하지 않습니다.',
            '어두운 곳에서 동공이 커지면 눈부심은 더 심해집니다. 착용 첫날은 익숙해지는 시간을 안내해 주세요.',
          ],
        },
      ]}
    >
      <SplitStage
        before={<canvas ref={aRef} className="h-full w-full" style={{ display: 'block' }} />}
        after={<canvas ref={bRef} className="h-full w-full" style={{ display: 'block' }} />}
        beforeLabel="일반 렌즈"
        afterLabel="가디언 렌즈"
        focusHint="좌우로 밀어 전조등 번짐과 노면을 비교하세요"
        footnote="같은 야간 도로 사진 · 마주 오는 차량 전조등과 가로등 · 렌즈 효과만 다름"
      />

      <div className="card mt-4 p-4 md:p-5">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-[260px] flex-1 space-y-4">
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[12.5px] font-semibold text-[var(--sub)]">마주 오는 차량 불빛</span>
                <span className="text-[11.5px] text-[var(--sub-2)]">야간 · 편도 2차로 도로</span>
              </div>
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
          </div>

          <div className="flex w-full items-center gap-6 border-t border-[var(--line)] pt-4 md:w-auto md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <Stat label="선명도" value={m.clarity ? pct(m.clarity) : '–'} hint="경계 대비" />
            <Stat label="대비감" value={m.contrast ? pct(m.contrast) : '–'} hint="밝고 어두움의 폭" />
            <Stat label="노면 밝기" value={m.light ? pct(m.light) : '–'} hint="아래쪽 노면" />
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[var(--sub)]">
          <Icon name="info" size={14} className="mt-[2px] shrink-0 opacity-70" />
          <span>
            가디언 쪽은 화면을 어둡게 하거나 노랗게 물들이지 않습니다. 번짐만 걷어내고 노면의 어두운 부분을 살려, 같은 밤길이 더
            멀리까지 보이게 만듭니다.
          </span>
        </div>
      </div>
    </ModuleFrame>
  )
}
