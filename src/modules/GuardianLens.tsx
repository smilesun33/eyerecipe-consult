import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useImage } from '../lib/hooks'
import { renderLensScene, ScenePreset } from '../lib/imaging'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { SplitStage } from '../components/SplitStage'
import { Icon, Seg, Stat } from '../components/ui'

const W = 1280
const H = 720

type Scene = 'phone' | 'monitor' | 'outside'
const SCENES: { key: Scene; label: string; file: string; caption: string }[] = [
  { key: 'phone', label: '스마트폰', file: 'images/phone-night.jpg', caption: '어두운 방에서 스마트폰 화면 보기' },
  { key: 'monitor', label: '모니터', file: 'images/office-night.jpg', caption: '야간 사무·모니터 작업' },
  { key: 'outside', label: '야외', file: 'images/glasses-sun.jpg', caption: '햇빛 아래 야외' },
]

function blueShare(c: HTMLCanvasElement): number {
  const s = document.createElement('canvas')
  s.width = 200
  s.height = Math.max(1, Math.round((c.height / c.width) * 200))
  const ctx = s.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(c, 0, 0, s.width, s.height)
  const d = ctx.getImageData(0, 0, s.width, s.height).data
  let b = 0
  let t = 0
  for (let i = 0; i < d.length; i += 4) {
    const sum = d[i] + d[i + 1] + d[i + 2]
    b += d[i + 2]
    t += sum
  }
  return t ? (b / t) * 100 : 0
}

export default function GuardianLens({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const [scene, setScene] = useState<Scene>('phone')
  const [bright, setBright] = useState(2)
  const conf = SCENES.find((s) => s.key === scene)!
  const img = useImage(asset(conf.file))
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)
  const [share, setShare] = useState({ a: 0, b: 0 })

  const p = useMemo(() => {
    const general: ScenePreset = {
      contrast: 0.98,
      saturate: 1.02,
      brightness: 1.09,
      bloomThreshold: 0.62,
      bloomRadius: 16 + bright * 4,
      bloomStrength: 0.9,
      bloomTint: '200,222,255',
      veiling: 0.045 + bright * 0.012,
      veilingColor: '202,220,246',
    }
    const guardian: ScenePreset = {
      contrast: 1.06,
      saturate: 1.0,
      brightness: 1.08,
      tintMul: [1.05, 1.0, 0.8],
      bloomThreshold: 0.82,
      bloomRadius: 7,
      bloomStrength: 0.5,
      bloomTint: '255,242,220',
      veiling: 0.012,
      veilingColor: '246,238,222',
    }
    return { general, guardian }
  }, [bright])

  useEffect(() => {
    if (!img) return
    const a = aRef.current
    const b = bRef.current
    if (!a || !b) return
    for (const c of [a, b]) {
      c.width = W
      c.height = H
    }
    renderLensScene(a.getContext('2d')!, img, W, H, p.general)
    renderLensScene(b.getContext('2d')!, img, W, H, p.guardian)
    setShare({ a: blueShare(a), b: blueShare(b) })
  }, [img, p])

  const cut = share.a ? Math.round(((share.a - share.b) / share.a) * 100) : 0

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“화면에서 나오는 푸른 빛과 강한 밝기가 눈을 피로하게 만드는 주된 원인이에요.”',
            '“같은 화면인데 하얀 부분의 번짐이 줄고, 색이 한결 차분해진 게 보이시죠.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['하루 6시간 이상 화면을 보는 분', '저녁·야간에 스마트폰을 오래 보는 분', '조명과 화면 밝기 차이가 큰 환경'],
        },
        {
          title: '꼭 짚어 주세요',
          lines: [
            '청광 차단은 눈의 피로를 줄이는 보조 수단이며, 근시 진행을 막는다는 뜻은 아닙니다.',
            '사진·인쇄처럼 색 재현이 중요한 작업은 색이 따뜻하게 보일 수 있어 샘플 확인을 권합니다.',
          ],
        },
      ]}
    >
      <SplitStage
        before={<canvas ref={aRef} className="h-full w-full" style={{ display: 'block' }} />}
        after={<canvas ref={bRef} className="h-full w-full" style={{ display: 'block' }} />}
        beforeLabel="일반 렌즈"
        afterLabel="가디언 렌즈"
        focusHint="좌우로 밀어 청광·눈부심 차이를 비교하세요"
        footnote={`${conf.caption} · 화면의 푸른 기운과 번짐을 비교`}
      />

      <div className="card mt-4 p-4 md:p-5">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-[280px] flex-1 space-y-4">
            <div>
              <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">보는 장면</div>
              <Seg
                ariaLabel="장면 선택"
                value={scene}
                onChange={setScene}
                options={SCENES.map((s) => ({ value: s.key, label: s.label }))}
              />
            </div>
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[12.5px] font-semibold text-[var(--sub)]">화면 밝기</span>
                <span className="text-[12px] text-[var(--sub-2)]">{['어두움', '보통', '매우 밝음'][bright - 1]}</span>
              </div>
              <Seg
                ariaLabel="화면 밝기"
                value={bright}
                onChange={setBright}
                options={[
                  { value: 1, label: '어두움' },
                  { value: 2, label: '보통' },
                  { value: 3, label: '매우 밝음' },
                ]}
              />
            </div>
          </div>

          <div className="flex w-full items-center gap-6 border-t border-[var(--line)] pt-4 md:w-auto md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <Stat label="일반 렌즈 청광 비율" value={share.a ? share.a.toFixed(1) : '–'} unit="%" />
            <Icon name="arrow" size={16} className="text-[var(--sub-2)]" />
            <Stat
              label="가디언 렌즈"
              value={share.b ? share.b.toFixed(1) : '–'}
              unit="%"
              hint={cut ? `청광 −${cut}% (시뮬레이션)` : undefined}
            />
          </div>
        </div>
      </div>
    </ModuleFrame>
  )
}
