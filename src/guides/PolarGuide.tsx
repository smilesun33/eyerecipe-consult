import { DragLensStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { asset } from '../lib/asset'
import { Icon } from '../ui'

/**
 * 편광렌즈 가이드 — 수면·설면·노면의 난반사(반사광)를 얼마나 걷어내는지 보여 줍니다.
 * 같은 자리에서 찍은 두 장(수면 반사가 덮인 물 / 반사가 걷힌 물)을 겹쳐 두고,
 * 손가락으로 끄는 렌즈 창 안쪽만 편광을 통과한 장면이 보이게 했습니다.
 */
const GLARE = 'images/polar-glare.jpg'
const CLEAR = 'images/polar-fish.jpg'

const layer = (src: string, alt: string) => (
  <img src={asset(src)} alt={alt} draggable={false} className="absolute inset-0 h-full w-full object-cover" />
)

export default function PolarGuide({ go }: { go: (p: string) => void }) {
  return (
    <GuideShell
      id="polar"
      go={go}
      scene={
        <DragLensStage
          before={layer(GLARE, '수면 반사로 물고기가 흐릿하게 보이는 물')}
          after={layer(CLEAR, '편광렌즈로 본 물속 물고기 떼')}
          beforeLabel="맨눈 · 수면 반사"
          afterLabel="편광렌즈 · 물속이 보임"
          hint="렌즈 창을 끌어 물속을 들여다보세요"
          footprint="수면 난반사 제거 · 물고기 떼와 바닥 윤곽"
        />
      }
      controls={
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-start gap-2 rounded-[12px] bg-[#fafbfc] px-3 py-2">
            <span className="mt-[2px] grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#e9ecf1] text-[11px] font-extrabold text-[var(--sub-2)]">
              ✕
            </span>
            <div>
              <div className="text-[11.5px] font-extrabold text-[var(--sub)]">창 밖 · 맨눈</div>
              <div className="text-[11px] leading-snug text-[var(--sub-2)]">수면 반사가 덮여 물고기가 흐릿한 그림자로만 보입니다.</div>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-[12px] bg-[var(--brand-soft)] px-3 py-2">
            <span className="mt-[2px] grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--brand)] text-white">
              <Icon name="check" size={12} />
            </span>
            <div>
              <div className="text-[11.5px] font-extrabold text-[var(--brand-ink)]">창 안 · 편광렌즈</div>
              <div className="text-[11px] leading-snug text-[var(--sub)]">수면 난반사를 걸러 물속 물고기 떼와 바닥 윤곽이 선명하게 드러납니다.</div>
            </div>
          </div>
        </div>
      }
      facts={[
        { label: '반사 제거', value: '수면·노면' },
        { label: '대비', value: '+30%' },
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
      priceHref="#/prices?kind=function"
      priceLabel="편광 렌즈 가격"
    />
  )
}
