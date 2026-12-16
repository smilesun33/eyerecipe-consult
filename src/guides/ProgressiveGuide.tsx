import { useMemo, useState } from 'react'
import { GuideShell } from '../components/GuideShell'
import { EyewearStage, PROG_GRADES, SINGLE_DESIGNS, type Grade, type SimMode, type ViewMode } from '../components/EyewearScene'
import { Icon } from '../ui'
import { asset } from '../lib/asset'
import { useLineRoute, numParam } from '../lib/useLineRoute'

const IMG = 'images/skyline.jpg'

/** 다크 하단 바 슬라이더 */
function SimSlider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  display: string
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <span className="sim-label">{label}</span>
        <span className="mono text-[12px] font-extrabold text-white">{display}</span>
      </div>
      <input
        type="range"
        className="sim-rng"
        style={{ ['--fill' as string]: `${pct}%` }}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  )
}

export default function ProgressiveGuide({ go }: { go: (p: string) => void }) {
  const { params, preset } = useLineRoute()
  const progKeys = PROG_GRADES.map((g) => g.key)
  const lr = (params.get('lr') ?? '').split(',')
  const startLeft = preset && lr[0] && progKeys.includes(lr[0]) ? lr[0] : 'advanced'
  const startRight = preset && lr[1] && progKeys.includes(lr[1]) ? lr[1] : 'entry'
  const startAdd = numParam(params, 'add', preset ? 2 : 1.5)
  const startSph = numParam(params, 'sph', -5.5)

  const [mode, setMode] = useState<SimMode>('prog')
  const [twoUp, setTwoUp] = useState(true)
  const [view, setView] = useState<ViewMode>(params.get('view') === 'contour' ? 'contour' : 'blur')
  const [sph, setSph] = useState(startSph)
  const [add, setAdd] = useState(startAdd)
  const [cyl, setCyl] = useState(0)
  const [leftKey, setLeftKey] = useState(startLeft)
  const [rightKey, setRightKey] = useState(startRight)

  const grades = mode === 'prog' ? PROG_GRADES : SINGLE_DESIGNS
  const left: Grade = grades.find((g) => g.key === leftKey) ?? grades[3] ?? grades[0]
  const right: Grade = grades.find((g) => g.key === rightKey) ?? grades[1] ?? grades[0]

  const switchMode = (m: SimMode) => {
    setMode(m)
    if (m === 'single') {
      setLeftKey('double')
      setRightKey('spherical')
      setAdd(0.75)
    } else {
      setLeftKey('advanced')
      setRightKey('entry')
      setAdd(1.5)
    }
  }

  const addRange = mode === 'prog' ? { min: 0.75, max: 3, step: 0.25 } : { min: 0, max: 2.5, step: 0.25 }
  const addK = mode === 'prog' ? Math.max(0, Math.min(1, (add - 0.75) / 1.75)) : Math.max(0, Math.min(1, 1 - add / 2.5))

  const summary = useMemo(() => {
    if (mode === 'prog') {
      return [
        { label: '왼쪽 렌즈', value: left.label, note: `시야 폭 ${left.field}%` },
        { label: '오른쪽 렌즈', value: right.label, note: `시야 폭 ${right.field}%` },
        { label: '가입도', value: `+${add.toFixed(2)}`, note: add >= 2 ? '통로가 좁아짐' : '무난한 통로' },
      ]
    }
    return [
      { label: '왼쪽 렌즈', value: left.label, note: left.note },
      { label: '오른쪽 렌즈', value: right.label, note: right.note },
      { label: '근거리', value: add <= 0.5 ? '흐림' : '보정', note: add <= 0.5 ? '가입도가 없어 가까운 글씨가 번짐' : '가입도로 가까운 글씨를 보정' },
    ]
  }, [mode, left, right, add])

  return (
    <GuideShell
      id="progressive"
      go={go}
      scene={
        <div className="sim-shell overflow-hidden rounded-[20px] p-2 sm:p-2.5">
          {/* 상단 탭 */}
          <div className="flex flex-wrap items-center gap-1.5 px-1 pb-2">
            <span className="mr-1 text-[9.5px] font-extrabold tracking-[0.16em] text-white/35">VISION SIMULATOR</span>
            <button className="sim-tab focus-ring" data-on={mode === 'prog'} onClick={() => switchMode('prog')}>
              누진다초점
            </button>
            <button className="sim-tab focus-ring" data-on={mode === 'single'} onClick={() => switchMode('single')}>
              단초점
            </button>
            <div className="ml-auto flex items-center gap-1">
              <button
                className="sim-btn focus-ring"
                data-on={!twoUp}
                onClick={() => setTwoUp(false)}
                title="렌즈 한 개만 크게 보기"
              >
                <Icon name="eye" size={13} /> 1개
              </button>
              <button className="sim-btn focus-ring" data-on={twoUp} onClick={() => setTwoUp(true)} title="왼쪽·오른쪽 나란히 보기">
                <Icon name="grid" size={13} /> 2개 나란히
              </button>
            </div>
          </div>

          {/* 안경 장면 */}
          <EyewearStage src={asset(IMG)} opt={{ mode, left, right, twoUp, view, sph, add, cyl }} aspect={2.2} />

          {/* 왼쪽 / 오른쪽 렌즈 등급 — 좌 블루 / 우 레드로 통일 */}
          <div className="mt-2 grid gap-1.5">
            {[
              { side: 'a' as const, name: '왼쪽 렌즈', g: left, set: setLeftKey },
              { side: 'b' as const, name: '오른쪽 렌즈', g: right, set: setRightKey },
            ].map(({ side, name, g, set }) => {
              const off = !twoUp && side === 'b'
              return (
                <div key={name} className="flex items-center gap-1.5 rounded-[10px] bg-white/[0.05] px-2 py-1.5">
                  <span className="sim-side-chip shrink-0" data-side={side}>
                    {name}
                  </span>
                  <div className="flex flex-1 gap-1 overflow-x-auto no-scrollbar">
                    {grades.map((x) => (
                      <button
                        key={x.key}
                        className="sim-index focus-ring"
                        data-side={side}
                        data-on={x.key === g.key}
                        onClick={() => set(x.key)}
                        disabled={off}
                        style={off ? { opacity: 0.35 } : undefined}
                      >
                        {x.label}
                      </button>
                    ))}
                  </div>
                  <span className="hidden shrink-0 text-[10px] font-semibold text-white/35 sm:inline">{g.note}</span>
                </div>
              )
            })}
          </div>

          {/* 하단 한 줄 컨트롤 — 슬라이더와 블러·등고선·복귀를 같은 줄에 */}
          <div className="mt-1.5 flex flex-wrap items-end gap-x-3 gap-y-2 rounded-[12px] bg-[#0c1016]/80 px-3 py-2.5 md:flex-nowrap">
            <div className="min-w-[132px] flex-1">
              <SimSlider label="SPH 구면도수" value={sph} display={`${sph.toFixed(2)}`} min={-8} max={-1} step={0.25} onChange={setSph} />
            </div>
            <div className={`min-w-[132px] flex-1 ${mode === 'single' ? 'sim-off' : ''}`}>
              <SimSlider
                label={mode === 'prog' ? 'ADD 가입도' : 'ADD 근거리'}
                value={add}
                display={`+${add.toFixed(2)}`}
                min={addRange.min}
                max={addRange.max}
                step={addRange.step}
                onChange={setAdd}
              />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button className="sim-btn focus-ring !h-[38px] !px-4 !text-[12px]" data-on={view === 'blur'} onClick={() => setView('blur')}>
                블러
              </button>
              <button className="sim-btn focus-ring !h-[38px] !px-4 !text-[12px]" data-on={view === 'contour'} onClick={() => setView('contour')}>
                등고선
              </button>
              <button
                className="sim-btn focus-ring !h-[38px] !px-3 !text-[12px]"
                onClick={() => {
                  setSph(startSph)
                  setAdd(startAdd)
                  setView(params.get('view') === 'contour' ? 'contour' : 'blur')
                  setTwoUp(true)
                  setLeftKey(startLeft)
                  setRightKey(startRight)
                }}
              >
                <Icon name="refresh" size={12} /> 복귀
              </button>
            </div>
          </div>

          {/* 안내 한 줄 */}
          <div className="mt-1.5 flex items-start gap-1.5 px-1 text-[10.5px] leading-snug text-white/45">
            <Icon name="info" size={12} className="mt-[1px] shrink-0" />
            <span>
              {mode === 'prog'
                ? '원거리(도시) → 중간거리(노트북 글씨) → 근거리(스마트폰 글씨) 순으로 통로가 이어집니다. 등급이 높을수록 양옆이 덜 흐려집니다.'
                : '중심은 선명하고, 가입도가 낮으면 가까운 글씨가 흐려집니다. 구면보다 양면비구면이 가장자리까지 덜 흐립니다.'}
            </span>
          </div>
        </div>
      }
      controls={
        <div className="grid gap-3">
          <div className="grid gap-2 sm:grid-cols-3">
            {summary.map((s) => (
              <div key={s.label} className="rounded-[12px] border border-[var(--line)] bg-[var(--card-2)] px-3 py-2">
                <div className="text-[10px] font-extrabold tracking-[0.02em] text-[var(--sub-2)]">{s.label}</div>
                <div className="mt-0.5 text-[14px] font-extrabold">{s.value}</div>
                <div className="text-[10.5px] leading-snug text-[var(--sub)]">{s.note}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => go('#/prices?kind=progressive')} className="btn btn-soft btn-sm focus-ring">
              누진 가격 보기 <Icon name="right" size={13} />
            </button>
            <button onClick={() => go('#/compare?cat=progressive')} className="btn btn-ghost btn-sm focus-ring">
              <Icon name="grid" size={13} /> 2종 나란히 비교
            </button>
          </div>
        </div>
      }
      facts={[
        { label: '왼쪽', value: left.label },
        { label: '오른쪽', value: right.label },
        { label: 'ADD', value: `+${add.toFixed(2)}` },
      ]}
      notes={[
        {
          title: '등급이 올라가면',
          body: '원·중·근거리로 이어지는 통로가 넓어지고, 곁눈질할 때 흔들리는 면적이 줄어듭니다. 같은 도수라도 체감 차이가 큽니다.',
          tone: 'brand',
        },
        {
          title: '가입도가 높아지면',
          body: '가까운 거리에 맞춰지는 힘이 커지는 대신 통로가 좁아지고 주변부 흐림이 강해집니다. +2.00를 넘으면 등급을 한 단계 올리는 편이 편합니다.',
        },
        {
          title: '단초점 손님께',
          body: '단초점 탭에서 같은 장면을 보여 주면 "가까운 글씨가 왜 흐린지"가 한 번에 설명됩니다. 가입도를 올린 안경과 비교해 보세요.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?kind=progressive"
      priceLabel="누진다초점 가격"
    />
  )
}
