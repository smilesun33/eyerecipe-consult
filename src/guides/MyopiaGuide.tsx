import { useState } from 'react'
import { GuideShell } from '../components/GuideShell'
import MyopiaProjection from '../components/MyopiaProjection'
import { Icon, Seg } from '../ui'
import { asset } from '../lib/asset'
import { PRODUCTS, brandBy, won } from '../data/lenses'

type Mode = 'single' | 'control'
type Pattern = 'dims' | 'halt' | 'care'
type Tab = 'eye' | 'lens' | 'product'

/** 카탈로그(에실로 스텔리스트) 도해 — 실물 자료를 그대로 보여 줍니다. */
function CatalogShot({ src, caption, note }: { src: string; caption: string; note?: string }) {
  return (
    <figure className="overflow-hidden rounded-[16px] border border-[var(--line)] bg-white">
      <img src={asset(src)} alt={caption} className="block w-full bg-white object-contain" />
      <figcaption className="border-t border-[var(--line)] bg-[#fafbfc] px-3.5 py-2 text-[10.5px] leading-snug text-[var(--sub-2)]">
        {caption}
        {note && <span className="ml-1 text-[var(--sub)]">{note}</span>}
      </figcaption>
    </figure>
  )
}

const PATTERN_LABEL: Record<Pattern, string> = { dims: 'D.I.M.S.', halt: 'H.A.L.T.', care: 'C.A.R.E.' }

/** 눈 단면 위에 중심광선과 주변광선의 초점 위치를 그립니다. */
function EyeDiagram({ mode }: { mode: Mode }) {
  const retinaX = 566
  const focusX = mode === 'single' ? 646 : 498
  const focusY = 168
  const accent = mode === 'single' ? '#f08a7a' : '#7fd8bd'

  return (
    <svg viewBox="0 0 720 360" className="w-full" role="img" aria-label={mode === 'single' ? '일반 단초점 렌즈의 주변부 원시성 탈초점' : '근시억제 렌즈의 주변부 근시성 탈초점'}>
      <defs>
        <linearGradient id="my-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0e141c" />
          <stop offset="100%" stopColor="#131c26" />
        </linearGradient>
        <radialGradient id="my-focus" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.55" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="my-lens" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(214,236,255,.42)" />
          <stop offset="100%" stopColor="rgba(150,196,246,.18)" />
        </linearGradient>
      </defs>
      <rect width="720" height="360" fill="url(#my-bg)" />

      {/* 빛 */}
      <g strokeLinecap="round">
        <line x1="24" y1="102" x2="148" y2="102" stroke="rgba(226,240,255,.45)" strokeWidth="1.6" />
        <line x1="24" y1="168" x2="148" y2="168" stroke="rgba(226,240,255,.85)" strokeWidth="1.8" />
        <line x1="24" y1="234" x2="148" y2="234" stroke="rgba(226,240,255,.45)" strokeWidth="1.6" />
      </g>

      {/* 안경 렌즈 */}
      <path d="M148,80 C134,112 134,224 148,256 L176,256 C190,224 190,112 176,80 Z" fill="url(#my-lens)" stroke="rgba(214,238,255,.9)" strokeWidth="1.6" />
      {mode === 'control' &&
        [0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <circle cx={162} cy={104 + i * 32} r={3.2} fill="rgba(127,216,189,.95)" />
            <text x={162} y={104 + i * 32 + 3} fontSize="7" fontWeight="900" fill="#0e141c" textAnchor="middle">
              +
            </text>
          </g>
        ))}
      <text x={162} y={66} textAnchor="middle" fontSize="11.5" fontWeight="800" fill="rgba(226,238,251,.62)">
        {mode === 'single' ? '일반 단초점' : '근시억제 렌즈'}
      </text>
      {mode === 'control' && (
        <text x={162} y={278} textAnchor="middle" fontSize="10" fontWeight="700" fill="rgba(127,216,189,.85)">
          주변부 +3.50D
        </text>
      )}

      {/* 눈 */}
      <circle cx={462} cy={168} r={102} fill="rgba(255,255,255,.035)" stroke="rgba(226,240,255,.5)" strokeWidth="1.6" />
      <path d="M354,168 C384,128 420,112 462,112 C504,112 540,130 566,168 C540,206 504,224 462,224 C420,224 384,208 354,168 Z" fill="none" stroke="rgba(226,240,255,.12)" strokeWidth="1" />
      {/* 망막 */}
      <path d={`M${retinaX},98 C${retinaX + 14},132 ${retinaX + 14},204 ${retinaX},238`} fill="none" stroke="rgba(255,255,255,.5)" strokeWidth="3" strokeLinecap="round" />
      <text x={retinaX + 20} y={92} fontSize="10.5" fontWeight="800" fill="rgba(255,255,255,.6)">
        망막
      </text>
      <circle cx={retinaX} cy={168} r={6} fill="rgba(255,226,160,.95)" />
      <text x={retinaX - 8} y={196} fontSize="10" fontWeight="700" fill="rgba(255,226,160,.75)" textAnchor="end">
        중심와
      </text>

      {/* 중심 광선 */}
      <path d={`M176,168 L${retinaX},168`} stroke="rgba(255,226,160,.9)" strokeWidth="1.8" />
      <text x={300} y={158} fontSize="10" fontWeight="700" fill="rgba(255,226,160,.7)" textAnchor="middle">
        중심 = 망막에 선명
      </text>

      {/* 주변 광선 */}
      {[102, 234].map((y) => (
        <line
          key={y}
          x1={176}
          y1={y}
          x2={focusX}
          y2={focusY}
          stroke={accent}
          strokeWidth="1.6"
          strokeDasharray={mode === 'single' ? '5 4' : '0'}
          opacity={0.9}
        />
      ))}
      <circle cx={focusX} cy={focusY} r={24} fill="url(#my-focus)" />
      <circle cx={focusX} cy={focusY} r={5.5} fill={accent} />
      <text x={focusX} y={focusY + 34} textAnchor="middle" fontSize="10.5" fontWeight="800" fill={accent}>
        {mode === 'single' ? '망막 뒤' : '망막 앞'}
      </text>

      {/* 안축장 */}
      <g>
        <line x1={354} y1={292} x2={retinaX} y2={292} stroke="rgba(255,255,255,.25)" strokeWidth="1" />
        <line x1={354} y1={285} x2={354} y2={299} stroke="rgba(255,255,255,.4)" strokeWidth="1.2" />
        <line x1={retinaX} y1={285} x2={retinaX} y2={299} stroke="rgba(255,255,255,.4)" strokeWidth="1.2" />
        <text x={(354 + retinaX) / 2} y={284} textAnchor="middle" fontSize="10" fontWeight="700" fill="rgba(255,255,255,.45)">
          안축장 (눈의 길이)
        </text>
      </g>

      {/* 범례 */}
      <circle cx={150} cy={334} r={4} fill={accent} />
      <text x={162} y={338} fontSize="10.5" fontWeight="700" fill="rgba(255,255,255,.68)">
        {mode === 'single'
          ? '주변부 초점이 망막 뒤 → 안구가 더 길어지도록 자극 (원시성 탈초점)'
          : '주변부 초점이 망막 앞 → 안구 성장을 멈추는 신호 (근시성 탈초점)'}
      </text>
    </svg>
  )
}

/** 렌즈 앞면의 미세 구조를 그립니다. */
function LensPattern({ pattern }: { pattern: Pattern }) {
  const cx = 360
  const cy = 172
  const R = 138
  const dots: { x: number; y: number; r: number }[] = []

  if (pattern === 'dims') {
    // 벌집형 세그먼트
    const step = 21
    for (let row = -6; row <= 6; row++) {
      for (let col = -6; col <= 6; col++) {
        const x = cx + col * step + (row % 2 ? step / 2 : 0)
        const y = cy + row * step * 0.88
        const d = Math.hypot(x - cx, y - cy)
        if (d > 44 && d < R - 10) dots.push({ x, y, r: 4.2 })
      }
    }
  } else if (pattern === 'halt') {
    for (let ring = 0; ring < 9; ring++) {
      const radius = 50 + ring * 10.5
      const n = Math.round((Math.PI * 2 * radius) / 13)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ring * 0.18
        dots.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius, r: 2.9 })
      }
    }
  }

  return (
    <svg viewBox="0 0 720 340" className="w-full" role="img" aria-label={`${PATTERN_LABEL[pattern]} 렌즈 앞면 구조`}>
      <defs>
        <linearGradient id="lp-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0e141c" />
          <stop offset="100%" stopColor="#141d28" />
        </linearGradient>
        <radialGradient id="lp-glass" cx="42%" cy="34%" r="70%">
          <stop offset="0%" stopColor="rgba(214,238,255,.20)" />
          <stop offset="100%" stopColor="rgba(214,238,255,.05)" />
        </radialGradient>
      </defs>
      <rect width="720" height="340" fill="url(#lp-bg)" />
      <circle cx={cx} cy={cy} r={R} fill="url(#lp-glass)" stroke="rgba(214,238,255,.7)" strokeWidth="1.6" />

      {pattern === 'care'
        ? [64, 84, 104, 124].map((r, i) => (
            <circle key={r} cx={cx} cy={cy} r={r} fill="none" stroke={i % 2 ? 'rgba(127,216,189,.45)' : 'rgba(127,216,189,.75)'} strokeWidth={11} />
          ))
        : dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="rgba(127,216,189,.6)" stroke="rgba(190,240,222,.7)" strokeWidth={0.6} />)}

      <circle cx={cx} cy={cy} r={38} fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.85)" strokeWidth="1.6" />
      <text x={cx} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="800" fill="#fff">
        선명
      </text>
      <text x={cx} y={cy + 22} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="rgba(255,255,255,.65)">
        9mm
      </text>

      <text x={26} y={40} fontSize="13" fontWeight="800" fill="rgba(255,255,255,.9)">
        {PATTERN_LABEL[pattern]}
      </text>
      <text x={26} y={60} fontSize="10.5" fill="rgba(255,255,255,.55)">
        {pattern === 'dims' ? '벌집형 +3.50D 세그먼트 약 400개' : pattern === 'halt' ? '비구면 렌즈릿 1,021개 · 11개 동심원' : '동심원 환형 굴절 요소 · 후면 클리어포커스'}
      </text>
      <text x={26} y={318} fontSize="10.5" fill="rgba(255,255,255,.42)">
        렌즈 앞면을 확대한 개념 도해 · 실제 제품은 육안으로 거의 보이지 않습니다
      </text>
    </svg>
  )
}

export default function MyopiaGuide({ go }: { go: (p: string) => void }) {
  const [tab, setTab] = useState<Tab>('eye')
  const [mode, setMode] = useState<Mode>('single')
  const [pattern, setPattern] = useState<Pattern>('halt')

  /** 가격표에 올라 있는 근시억제 렌즈 — 자이스 마이오케어 · 에실로 스텔리스트 */
  const myopia = PRODUCTS.filter((p) => p.kind === 'myopia')
  const priceRange = myopia.length
    ? `${Math.min(...myopia.map((p) => p.price ?? 0)) / 10_000}~${Math.max(...myopia.map((p) => p.price ?? 0)) / 10_000}만`
    : '문의'

  return (
    <GuideShell
      id="myopia"
      go={go}
      scene={
        tab === 'eye' ? (
          <div className="overflow-hidden rounded-[16px] bg-[#0f1319]">
            <EyeDiagram mode={mode} />
          </div>
        ) : tab === 'lens' ? (
          <div className="overflow-hidden rounded-[16px] bg-[#0f1319]">
            <LensPattern pattern={pattern} />
          </div>
        ) : (
          <CatalogShot
            src="images/myopia-halt.jpg"
            caption="에실로 스텔리스트 H.A.L.T. — 중심부 착용 영역 약 9mm · 근시억제존 약 57.1mm · 11개 링"
            note="고도화 비구면 마이크로렌즈 1,021개"
          />
        )
      }
      controls={
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Seg
              value={tab}
              onChange={setTab}
              label="보기"
              options={[
                { value: 'eye', label: '눈 속 초점' },
                { value: 'lens', label: '렌즈 구조' },
                { value: 'product', label: '제품·가격' },
              ]}
            />
            {tab === 'eye' && (
              <Seg
                value={mode}
                onChange={setMode}
                label="렌즈"
                options={[
                  { value: 'single', label: '일반 단초점' },
                  { value: 'control', label: '근시억제' },
                ]}
              />
            )}
            {tab === 'lens' && (
              <Seg
                value={pattern}
                onChange={setPattern}
                label="설계"
                options={[
                  { value: 'dims', label: 'D.I.M.S.' },
                  { value: 'halt', label: 'H.A.L.T.' },
                  { value: 'care', label: 'C.A.R.E.' },
                ]}
              />
            )}
            {tab === 'product' && (
              <span className="text-[10.5px] font-bold text-[var(--sub-2)]">권장소비자가 · 자동 할인 없음</span>
            )}
          </div>

          {tab === 'product' ? (
            <div className="grid gap-2">
              {myopia.map((p) => {
                const b = brandBy(p.brand)
                return (
                  <div
                    key={p.id}
                    className="flex items-start justify-between gap-3 rounded-[12px] border border-[var(--line)] bg-[#fafbfc] px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="tag tag-blue">{b.name}</span>
                        <span className="text-[12.5px] font-extrabold">{p.name}</span>
                        <span className="mono text-[10.5px] font-bold text-[var(--sub-2)]">{p.index.toFixed(2)}</span>
                      </div>
                      <div className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-[var(--sub-2)]">{p.memo}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="mono text-[14.5px] font-extrabold text-[var(--brand)]">{won(p.price)}</div>
                      <div className="text-[9.5px] font-semibold text-[var(--sub-2)]">권장가</div>
                    </div>
                  </div>
                )
              })}
              <button
                onClick={() => go('#/prices?tab=brand&kind=myopia')}
                className="focus-ring flex items-center justify-between gap-2 rounded-[12px] bg-[var(--brand-soft)] px-3.5 py-2.5 text-[11.5px] font-extrabold text-[var(--brand-ink)]"
              >
                <span>브랜드 가격표에서 근시억제 렌즈 전체 보기</span>
                <Icon name="right" size={14} />
              </button>
            </div>
          ) : (
            <p className="text-[12px] leading-relaxed text-[var(--sub)]">
              {tab === 'eye'
                ? mode === 'single'
                  ? '일반 단초점은 중심은 망막에 맞지만, 주변부 빛은 망막 뒤에 맺힙니다. 이 원시성 탈초점이 안구를 더 길게 자라게 합니다.'
                  : '근시억제 렌즈는 중심은 그대로 선명하게 두고, 주변부 빛을 망막 앞에 맺히게 해 안구 성장을 멈추는 신호를 보냅니다.'
                : pattern === 'dims'
                  ? 'D.I.M.S. — 중심 9mm를 비우고 주변을 +3.50D 벌집 세그먼트로 채우는 설계(호야 마이오스마트). 저희 가격표에서는 자이스·에실로 두 제품으로 안내합니다.'
                  : pattern === 'halt'
                    ? '에실로 스텔리스트 — 1,021개 비구면 렌즈릿을 11개 링(직경 약 57.1mm)으로 배치해 망막 앞에 입체적인 탈초점 영역을 만듭니다.'
                    : '자이스 마이오케어 — 동심원 환형 굴절 요소(C.A.R.E.)와 후면 클리어포커스로 사방에 얇은 탈초점 띠를 만듭니다.'}
            </p>
          )}
        </div>
      }
      facts={
        tab === 'product'
          ? [
              { label: '스텔리스트', value: '52만' },
              { label: '프리벤시아', value: '57만' },
              { label: '마이오케어', value: priceRange },
            ]
          : [
              { label: '근시 억제', value: '약 60~71%' },
              { label: '중심 선명', value: '직경 9mm' },
              { label: '착용 시간', value: '하루 12h' },
            ]
      }
      notes={[
        {
          title: '일반 단초점과 무엇이 다른가요',
          body: '일반 단초점은 중심 시력만 교정합니다. 근시억제 렌즈는 중심은 선명하게 두고 주변부에 근시성 탈초점을 만들어, 안축장이 덜 자라도록 신호를 보냅니다. 근시를 없애는 렌즈가 아니라 진행 속도를 늦추는 렌즈입니다.',
          tone: 'brand',
        },
        {
          title: 'D.I.M.S. · H.A.L.T. · C.A.R.E.',
          body: '호야는 벌집형 세그먼트(D.I.M.S.), 에실로는 비구면 렌즈릿 1,021개를 11개 링으로(H.A.L.T.), 자이스는 동심원 환형 띠(C.A.R.E.)를 씁니다. 방식은 달라도 중심부를 비우고 주변부에 탈초점을 만드는 원리는 같습니다. 저희 가격표로 안내하는 제품은 자이스 마이오케어와 에실로 스텔리스트입니다.',
        },
        {
          title: '가격과 납기',
          body: '스텔리스트 52만 · 프리벤시아 57만 · 마이오케어 1.50 50만 / 1.60 60만(권장소비자가). 스텔리스트는 PC 1.59, 납기 5~6일, 착색 +3만·프리즘 +10만입니다. 마이오케어는 365 안심케어(12개월 내 1회 교체) 가입이 가능합니다.',
          tone: 'gold',
        },
        {
          title: '부모님께 이렇게 설명하세요',
          body: '효과는 하루 12시간 이상 착용에 달려 있습니다. 학교에서도 계속 쓰도록 안내하고, 2주 뒤 첫 확인과 3~6개월 간격 검진을 잡아 드립니다. 도수는 완전교정으로 맞춥니다.',
          tone: 'gold',
        },
      ]}
      footnote="억제율은 각 사 임상시험(2년) 기준이며 착용 시간·유전·환경에 따라 달라집니다. 식약처 허가·적응증과 처방은 제조사 자료와 검안 결과를 따릅니다."
      extra={
        <div className="grid gap-2">
        {tab === 'eye' && (
          <CatalogShot
            src="images/myopia-eye.jpg"
            caption="카탈로그 · 에실로 스텔리스트 근시 진행 억제 원리"
            note="망막 앞에 맺히는 억제 신호 / 황반에 초점을 맞혀 선명한 시력"
          />
        )}
        {tab === 'product' && (
          <div className="grid gap-2 sm:grid-cols-2">
            <CatalogShot
              src="images/myopia-lightsan.jpg"
              caption="스텔리스트 프리벤시아 · Light Scan (E-SPF 35 · 블루 바이올렛 필터링)"
              note="렌즈 앞·뒤면에서 자외선과 블루라이트를 함께 막습니다."
            />
            <div className="rounded-[16px] border border-[var(--line)] bg-white p-4">
              <div className="text-[11px] font-extrabold tracking-[0.08em] text-[var(--sub-2)]">CATALOG</div>
              <div className="mt-1 text-[13.5px] font-extrabold">스텔리스트 처방 범위</div>
              <div className="mt-2 grid gap-1">
                {[
                  ['소재', '폴리카보네이트(PC) · 1.59'],
                  ['도수', '구면 0.00~-12.00D'],
                  ['난시', '0.00~-4.00D (합도수 -12.00)'],
                  ['직경', '70 / 65 / 60 / 55mm'],
                  ['프리즘', '단안 2Δ까지'],
                  ['납기', '5~6일 (영업일 기준)'],
                ].map(([k, v]) => (
                  <div key={k} className="flex gap-2 text-[11px] leading-snug">
                    <span className="w-[42px] shrink-0 font-extrabold text-[var(--sub-2)]">{k}</span>
                    <span className="font-semibold text-[var(--sub)]">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        <MyopiaProjection />
        <div className="rounded-[16px] border border-[var(--line)] bg-white p-3.5 sm:p-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">WHY IT MATTERS</div>
              <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">근시 관리가 필요한 이유</div>
            </div>
            <span className="tag tag-warn">-6.00D 이상 고도근시</span>
          </div>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--sub)]">
            고도근시(-6.00D 이상)에서는 안구가 길어지면서 황반변성·망막박리·백내장·녹내장 위험이 기하급수적으로 커집니다. 근시는 안경으로 교정되는 굴절 이상이지만, 진행은 눈 건강의 문제입니다.
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {[
              ['황반변성', '근시성'],
              ['망막박리', '일반인 대비 8배'],
              ['백내장', '조기 발생'],
              ['녹내장', '개방각'],
            ].map(([name, sub]) => (
              <div key={name} className="rounded-[10px] bg-[var(--card-2)] px-2.5 py-2">
                <div className="text-[11.5px] font-extrabold">{name}</div>
                <div className="mt-0.5 text-[10px] font-semibold text-[var(--sub-2)]">{sub}</div>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <div className="text-[10.5px] font-extrabold text-[var(--sub-2)]">근시 1디옵터 늘 때 위험도</div>
            <div className="mt-1.5 grid gap-1.5">
              {[
                ['근시성 황반변성', 58],
                ['망막박리', 30],
                ['백내장', 21],
                ['개방각 녹내장', 20],
              ].map(([name, pct]) => (
                <div key={name as string} className="flex items-center gap-2">
                  <span className="w-[86px] shrink-0 text-[10.5px] font-bold text-[var(--sub)]">{name}</span>
                  <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#eef1f5]">
                    <span className="block h-full rounded-full bg-[var(--brand)]" style={{ width: `${(pct as number) * 1.5}%` }} />
                  </span>
                  <span className="mono w-[42px] text-right text-[11px] font-extrabold text-[var(--ink)]">+{pct}%</span>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-[var(--sub-2)]">
            Bullimore 등 근시 역학 연구 기준. 근시 1D 증가마다 위험이 함께 올라가므로, 진행 중인 어린이는 지금 관리하는 편이 좋습니다.
          </p>

          <div className="mt-3 rounded-[12px] border border-[var(--line)] bg-[var(--card-2)] p-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="tag tag-blue">에실로 스텔리스트</span>
              <span className="text-[11.5px] font-extrabold">H.A.L.T. — 근시 진행 2년 평균 71% 억제</span>
            </div>
            <div className="mt-1.5 grid gap-1 sm:grid-cols-2">
              {[
                ['가격', '스텔리스트 52만 · 프리벤시아 57만* (PC 1.59)'],
                ['도수 범위', '구면 0.00~-12.00D · 난시 0.00~-4.00D'],
                ['근시억제존', '11개 링 · 약 57.1mm · 마이크로렌즈 1,021개'],
                ['인증', '식약처 임상 심사 완료 · 미국 FDA 승인'],
                ['프리벤시아', 'Crizal Prevencia · Light Scan E-SPF 35'],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-1.5 text-[10.5px] leading-snug">
                  <span className="w-[58px] shrink-0 font-extrabold text-[var(--sub-2)]">{k}</span>
                  <span className="font-semibold text-[var(--sub)]">{v}</span>
                </div>
              ))}
            </div>
            <p className="mt-1.5 text-[10px] leading-relaxed text-[var(--sub-2)]">
              중심 약 9mm는 단초점으로 선명하게, 11개 링의 고도화 비구면 마이크로렌즈는 망막 앞에 억제 신호를 만들어 안축장 성장을 늦춥니다.
            </p>
          </div>
        </div>
        </div>
      }
      priceHref="#/prices?tab=brand&kind=myopia"
      priceLabel="근시억제 렌즈 가격 보기"
    />
  )
}
