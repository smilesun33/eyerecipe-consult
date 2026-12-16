import { useState } from 'react'
import { DragLensStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { Slider, Seg } from '../ui'
import { useLineRoute, numParam } from '../lib/useLineRoute'

type Dir = 'BO' | 'BI' | 'BU' | 'BD'

const DIR_LABEL: Record<Dir, string> = { BO: 'Base Out', BI: 'Base In', BU: 'Base Up', BD: 'Base Down' }

/** 프리즘 1Δ ≈ 화면에서 6px 정도 상을 옮기는 것으로 보여 줍니다(연출값). */
const PX_PER_DIHEDRAL = 7

/** 시표판 — 한 장을 두 번 겹쳐 '겹쳐 보이는 상'을 만듭니다. */
function TargetCard({ tone = 'ghost' }: { tone?: 'ghost' | 'clear' }) {
  const ghost = tone === 'ghost'
  return (
    <div
      className="absolute inset-0 grid place-items-center"
      style={{
        background: ghost
          ? 'radial-gradient(circle at 50% 42%, #1b2739 0%, #0d1622 62%, #0a111b 100%)'
          : 'radial-gradient(circle at 50% 42%, #22334b 0%, #101c2b 62%, #0a111b 100%)',
      }}
    >
      <div className="flex flex-col items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          {['E', 'F', 'P'].map((ch, i) => (
            <span
              key={ch}
              className="grid place-items-center rounded-[10px] border font-black"
              style={{
                width: i === 0 ? 92 : 68,
                height: i === 0 ? 92 : 68,
                fontSize: i === 0 ? 54 : 38,
                color: ghost ? 'rgba(214,232,255,.9)' : '#eaf4ff',
                borderColor: 'rgba(150,190,240,.28)',
                background: ghost ? 'rgba(20,32,48,.55)' : 'rgba(30,48,70,.65)',
                textShadow: ghost ? '0 0 18px rgba(120,180,255,.35)' : '0 0 22px rgba(150,210,255,.55)',
              }}
            >
              {ch}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: ghost ? 'rgba(190,215,245,.5)' : '#dff0ff' }}
            />
          ))}
        </div>
        <div className="text-[10px] font-bold tracking-[0.18em]" style={{ color: ghost ? 'rgba(180,205,235,.45)' : 'rgba(210,235,255,.7)' }}>
          DISTANCE 5m
        </div>
      </div>
    </div>
  )
}

export default function PrismGuide({ go }: { go: (p: string) => void }) {
  const { params, preset } = useLineRoute()
  const [prism, setPrism] = useState(() => Math.max(0, Math.min(6, numParam(params, 'prism', 2))))
  const [dir, setDir] = useState<Dir>('BO')
  const [lensOn, setLensOn] = useState(true)

  const shift = prism * PX_PER_DIHEDRAL
  const dx = dir === 'BO' || dir === 'BI' ? shift : 0
  const dy = dir === 'BU' || dir === 'BD' ? shift : 0
  // Base Out/Up 이면 안쪽(중심 쪽)으로, Base In/Down 이면 바깥쪽으로 겹침이 벌어집니다.
  const signX = dir === 'BO' ? 1 : dir === 'BI' ? -1 : 0
  const signY = dir === 'BU' ? 1 : dir === 'BD' ? -1 : 0

  const split = (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{ transform: `translate(${signX * dx - (dx ? 0 : 0)}px, ${signY * dy}px)`, opacity: 0.72 }}
      >
        <TargetCard tone="ghost" />
      </div>
      <div
        className="absolute inset-0"
        style={{ transform: `translate(${signX * -dx}px, ${signY * -dy}px)`, opacity: 0.72 }}
      >
        <TargetCard tone="ghost" />
      </div>
    </div>
  )

  return (
    <GuideShell
      id="prism"
      go={go}
      scene={
        <div>
          <DragLensStage
            aspect={16 / 9}
            before={split}
            after={
              lensOn ? (
                <div className="absolute inset-0">
                  <TargetCard tone="clear" />
                </div>
              ) : (
                split
              )
            }
            beforeLabel="맨눈 · 상이 둘로"
            afterLabel="프리즘 · 상이 하나로"
            hint="렌즈 창을 끌어 두 상을 겹쳐 보세요"
            footprint={`프리즘 ${prism.toFixed(1)}Δ · ${DIR_LABEL[dir]}`}
          />
        </div>
      }
      controls={
        <div className="grid gap-4 md:grid-cols-[auto_1fr] md:items-end">
          <div className="grid gap-2">
            <Seg
              value={dir}
              onChange={setDir}
              label="프리즘 방향"
              options={[
                { value: 'BO', label: 'Base Out' },
                { value: 'BI', label: 'Base In' },
                { value: 'BU', label: 'Base Up' },
                { value: 'BD', label: 'Base Down' },
              ]}
            />
            <button
              onClick={() => setLensOn((v) => !v)}
              className="focus-ring justify-self-start rounded-full border border-[var(--line-2)] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[var(--sub)]"
            >
              {lensOn ? '렌즈 빼기' : '렌즈 넣기'}
            </button>
          </div>
          <Slider
            label="프리즘 양"
            display={`${prism.toFixed(1)} Δ`}
            min={0}
            max={6}
            step={0.5}
            value={prism}
            onChange={setPrism}
            minLabel="0"
            maxLabel="6Δ"
            brandTrack
          />
        </div>
      }
      facts={[
        { label: '프리즘', value: `${prism.toFixed(1)}Δ` },
        { label: '방향', value: dir },
        { label: '처방', value: '검사 결과' },
      ]}
      notes={[
        {
          title: '프리즘이 하는 일',
          body: '빛을 꺾어 상의 위치를 옮깁니다. 두 눈이 서로 다른 곳을 보느라 겹쳐 보일 때, 상을 한곳으로 모아 양안 정렬을 돕습니다.',
          tone: 'brand',
        },
        {
          title: '양과 방향은 검사대로',
          body: '프리즘 양(Δ)과 방향(Base In·Out·Up·Down)은 처방값 그대로 넣습니다. 화면의 이동 거리는 원리를 보여 주기 위한 연출이고, 실제 상 이동량과 비례하지는 않습니다.',
        },
        {
          title: '이런 분께',
          body: '사시·복시로 사물이 둘로 보이는 분, 눈이 쉽게 피로한 분. 프리즘은 증상을 줄이는 보조 처방이며, 원인 검사와 경과 확인이 함께 필요합니다.',
          tone: 'gold',
        },
      ]}
      footnote="화면의 상 이동은 프리즘 원리를 보여 주기 위한 연출입니다. 실제 프리즘 효과는 디옵터(Δ)·방향·렌즈 위치에 따라 달라지고, 처방은 검안 결과를 따릅니다."
      priceHref="#/prices?kind=single"
      priceLabel="프리즘 추가금 · 단초점 가격"
    />
  )
}
