import { useState } from 'react'
import { DragLensStage, SceneCanvas } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, type ScenePreset } from '../lib/imaging'
import { asset } from '../lib/asset'
import { Icon } from '../ui'
import { useLineRoute } from '../lib/useLineRoute'

/**
 * 편광렌즈 가이드 — 수면·설면·노면의 난반사(반사광)를 얼마나 걷어내는지 보여 줍니다.
 *
 * 두 장면을 고를 수 있습니다.
 *  - 낚시: 반사가 덮인 물 / 반사가 걷힌 물을 같은 자리에서 겹쳐 두고, 끄는 렌즈 창 안쪽만 편광 통과 장면
 *  - 수면: 뮤즈가 만든 수면 반사광 장면(실사)에서 반사광만 걷어 낸 비교
 */
const GLARE = 'images/polar-glare.jpg'
const CLEAR = 'images/polar-fish.jpg'
const WATER = 'images/sim-polar-water.jpg'

type Scene = 'fish' | 'water'

const layer = (src: string, alt: string) => (
  <img src={asset(src)} alt={alt} draggable={false} className="absolute inset-0 h-full w-full object-cover" />
)

/** 편광 렌즈를 낀 장면 — 물 위 반사(하이라이트)를 줄이고 대비를 세웁니다. */
const polarPreset: ScenePreset = {
  contrast: 1.16,
  saturate: 1.2,
  brightness: 0.97,
  bloomThreshold: 0.9,
  bloomStrength: 0.18,
  bloomRadius: 14,
  veiling: 0.015,
  sharpen: { amount: 0.55, radius: 1.6 },
  gamma: 0.97,
  tintMul: [0.99, 1.0, 1.03],
}

const renderWater = (on: boolean) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
  const base = lensBase(img, W, H)
  ctx.drawImage(on ? applyLens(base, polarPreset) : base, 0, 0)
}

export default function PolarGuide({ go }: { go: (p: string) => void }) {
  const { params } = useLineRoute()
  const [scene, setScene] = useState<Scene>(() => (params.get('scene') === 'water' ? 'water' : 'fish'))

  return (
    <GuideShell
      id="polar"
      go={go}
      scene={
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] font-extrabold tracking-[0.08em] text-[var(--sub-2)]">장면</span>
            {([
              { key: 'fish' as Scene, label: '낚시 · 물속' },
              { key: 'water' as Scene, label: '수면 반사광' },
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
          </div>

          {scene === 'fish' ? (
            <DragLensStage
              before={layer(GLARE, '수면 반사로 물고기가 흐릿하게 보이는 물')}
              after={layer(CLEAR, '편광렌즈로 본 물속 물고기 떼')}
              beforeLabel="맨눈 · 수면 반사"
              afterLabel="편광렌즈 · 물속이 보임"
              hint="렌즈 창을 끌어 물속을 들여다보세요"
              footprint="수면 난반사 제거 · 물고기 떼와 바닥 윤곽"
            />
          ) : (
            <DragLensStage
              aspect={16 / 8.8}
              before={<SceneCanvas src={asset(WATER)} render={renderWater(false)} version="polar-water-b" />}
              after={<SceneCanvas src={asset(WATER)} render={renderWater(true)} version="polar-water-a" />}
              beforeLabel="맨눈 · 수면 반사광"
              afterLabel="편광렌즈 · 반사 제거"
              hint="렌즈 창을 끌어 수면 위 반짝임을 지워 보세요"
              footprint="한낮 수면 반사 · 물빛과 대비"
            />
          )}
        </div>
      }
      controls={
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-start gap-2 rounded-[12px] bg-[#fafbfc] px-3 py-2">
            <span className="mt-[2px] grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#e9ecf1] text-[11px] font-extrabold text-[var(--sub-2)]">
              ✕
            </span>
            <div>
              <div className="text-[11.5px] font-extrabold text-[var(--sub)]">창 밖 · 맨눈</div>
              <div className="text-[11px] leading-snug text-[var(--sub-2)]">
                {scene === 'fish'
                  ? '수면 반사가 덮여 물고기가 흐릿한 그림자로만 보입니다.'
                  : '수면의 반짝임이 눈을 덮어 물빛과 경계가 뭉개집니다.'}
              </div>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-[12px] bg-[var(--brand-soft)] px-3 py-2">
            <span className="mt-[2px] grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--brand)] text-white">
              <Icon name="check" size={12} />
            </span>
            <div>
              <div className="text-[11.5px] font-extrabold text-[var(--brand-ink)]">창 안 · 편광렌즈</div>
              <div className="text-[11px] leading-snug text-[var(--sub)]">
                {scene === 'fish'
                  ? '수면 난반사를 걸러 물속 물고기 떼와 바닥 윤곽이 선명하게 드러납니다.'
                  : '가로로 눕는 반사광만 걷혀 물빛과 경계가 되살아납니다.'}
              </div>
            </div>
          </div>
        </div>
      }
      facts={[
        { label: '반사 제거', value: '수면·노면' },
        { label: '편광 효율', value: '최대 90%*' },
        { label: '권장', value: '낚시·골프·스키' },
      ]}
      notes={[
        {
          title: '편광이 걷어내는 것',
          body: '물·눈·아스팔트·차 유리에 가로로 눕는 반사광만 골라 막습니다. 그 빛을 걷으면 물속 물고기와 바닥 윤곽, 노면·설면의 무늬와 경계가 되살아납니다.',
          tone: 'brand',
        },
        {
          title: '이런 분께',
          body: '낚시(입질 보기), 골프(페어웨이 그린 읽기), 스키·스노보드(설면 눈부심), 낚시·등산·운전이 많은 분. 밝은 날 야외에서 차이가 가장 큽니다.',
        },
        {
          title: '주의',
          body: '액정 화면(스마트폰·내비·계기판)은 각도에 따라 어두워지거나 무지갯빛이 돌 수 있습니다. 편광 축이 화면과 어긋나면 특히 심합니다.',
          tone: 'gold',
        },
      ]}
      footnote="*편광 효율 최대 90%는 Transitions XTRActive Polarized 공식 표기(실외 기준)입니다. 제품마다 편광 효율·색상은 다르므로 취급 카탈로그로 확인하세요."
      priceHref="#/prices?kind=function"
      priceLabel="편광 렌즈 가격"
    />
  )
}
