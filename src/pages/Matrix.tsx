import { useEffect, useMemo, useState } from 'react'
import {
  GRADES,
  RAIL_CATS,
  RAIL_PARENT_LABEL,
  allLines,
  buildMatrix,
  expertRoute,
  railCat,
  type MatrixLine,
  type RailParent,
} from '../data/matrix'
import { MatrixTable, resolveLines, type MatrixSelection } from '../components/MatrixTable'
import { PricePanel } from '../components/PricePanel'
import { ConsultationChrome, DiscountModal, HomeLink, ToolRail, type RailAction } from '../components/shell'
import { Icon } from '../ui'
import { useConsult } from '../lib/consult'
import { useStore } from '../lib/store'

const PARENTS: RailParent[] = ['single', 'function', 'progressive']

/** 렌즈 가이드(예전 #/prices?kind=progressive)에서 넘어오는 주소도 받아 줍니다. */
const KIND_TO_CAT: Record<string, string> = {
  single: 'single-general',
  basic: 'single-general',
  function: 'func-fatigue',
  office: 'func-office',
  progressive: 'prog-general',
  myopia: 'func-myopia',
}

function catFromHash(): string {
  const h = window.location.hash
  const q = h.split('?')[1] ?? ''
  const p = new URLSearchParams(q)
  const cat = p.get('cat')
  if (cat && RAIL_CATS.some((c) => c.key === cat)) return cat
  const kind = p.get('kind') || p.get('tab')
  if (kind && KIND_TO_CAT[kind]) return KIND_TO_CAT[kind]
  return 'single-general'
}

export default function Matrix({ go }: { go: (p: string) => void }) {
  const { rx, setPicked } = useConsult()
  const { settings, setSettings } = useStore()
  const [catKey, setCatKey] = useState<string>(() => catFromHash())
  const [groupBy, setGroupBy] = useState<'grade' | 'brand' | undefined>(undefined)
  const [selection, setSelection] = useState<MatrixSelection>({})
  const [panel, setPanel] = useState<{ line: MatrixLine; index: number } | null>(null)
  const [discountOpen, setDiscountOpen] = useState(false)
  const [gradeOpen, setGradeOpen] = useState(false)
  const [add, setAdd] = useState(rx.cur.r.add ?? 0)

  useEffect(() => {
    const onHash = () => setCatKey(catFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const cat = railCat(catKey)
  const groups = useMemo(() => buildMatrix(cat, groupBy), [cat, groupBy])
  const subCats = useMemo(() => RAIL_CATS.filter((c) => c.parent === cat.parent), [cat.parent])

  useEffect(() => {
    setSelection({})
  }, [catKey, groupBy])

  const sph = rx.cur.r.sph ?? -1.25

  // 지금 화면에 보이는 줄 중 첫 번째를 기준으로 '전문가 모드' 목적지를 정합니다.
  const expertHref = (() => {
    const shown = Object.values(resolveLines(groups, selection)).find((l): l is MatrixLine => !!l)
    // 아무 줄도 고르지 않았으면 가장 기준이 되는 기본 단초점(국산·아사히 aspheric)으로 엽니다.
    const base = allLines().find((l) => l.basic && l.kind === 'single' && l.grade === 'aspheric') ?? null
    return expertRoute(catKey, shown ?? base)
  })()

  const goCat = (key: string) => {
    setCatKey(key)
    setGroupBy(undefined)
    window.location.hash = `#/matrix?cat=${key}`
  }

  const actions: RailAction[] = [
    { key: 'blue', label: '블루라이트 3D', icon: 'drop', onClick: () => go('#/guide/blue') },
    { key: 'thick', label: '두께 가이드', icon: 'layers', onClick: () => go('#/thickness') },
    { key: 'grade', label: '등급/설계', icon: 'target', onClick: () => setGradeOpen(true) },
    { key: 'mark', label: '마킹 검색', icon: 'search', onClick: () => go('#/library?tab=marking') },
    { key: 'catalog', label: '브랜드 카탈로그', icon: 'book', onClick: () => go('#/catalog') },
    { key: 'price', label: '가격표 수정', icon: 'edit', onClick: () => setDiscountOpen(true) },
    { key: 'expert', label: '전문가 모드', icon: 'eye', onClick: () => go(expertHref) },
  ]

  return (
    <div className="min-h-[100svh] bg-[var(--bg)]">
      <ConsultationChrome rx={rx} go={go}>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setDiscountOpen(true)}
            className="focus-ring rounded-full border border-[var(--line-2)] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[var(--sub)] hover:border-[#b9d4f6] hover:text-[var(--brand)]"
          >
            할인 {settings.discount}%
          </button>
          <HomeLink go={go} />
        </div>
      </ConsultationChrome>

      <div className="mx-auto flex max-w-[1600px] gap-3 px-3 pb-28 pt-3 sm:px-4">
        {/* 좌측 레일 */}
        <aside className="sticky top-[68px] hidden w-[104px] shrink-0 flex-col gap-1.5 md:flex">
          <button
            onClick={() => go('#/')}
            className="focus-ring rounded-[12px] border border-[#22314a] bg-[#22314a] py-2.5 text-[11.5px] font-bold text-white"
          >
            상담종료
          </button>
          <button onClick={() => go('#/consult')} className="focus-ring rounded-[12px] border border-[var(--line-2)] bg-white py-2.5 text-[11.5px] font-bold text-[#33415c]">
            렌즈선택
          </button>
          <div className="mt-1 space-y-1.5">
            {PARENTS.map((p) => {
              const on = cat.parent === p
              return (
                <button
                  key={p}
                  onClick={() => goCat(RAIL_CATS.find((c) => c.parent === p)!.key)}
                  className="focus-ring relative w-full rounded-[12px] border py-2.5 text-[11.5px] font-extrabold transition-colors"
                  style={{ borderColor: on ? '#0072ef' : 'var(--line-2)', background: on ? '#0072ef' : '#fff', color: on ? '#fff' : '#33415c' }}
                >
                  {RAIL_PARENT_LABEL[p]}
                  {p === 'function' && (
                    <span className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-[#ef4444]" aria-label="신규" />
                  )}
                </button>
              )
            })}
          </div>
          <div className="mt-1 space-y-1">
            {subCats.map((c) => {
              const on = c.key === catKey
              return (
                <button
                  key={c.key}
                  onClick={() => goCat(c.key)}
                  className="focus-ring w-full rounded-[9px] border px-1 py-1.5 text-[10.5px] font-bold leading-tight transition-colors"
                  style={{
                    borderColor: on ? '#b9d4f6' : 'var(--line)',
                    background: on ? '#eef4fe' : '#fff',
                    color: on ? 'var(--brand)' : 'var(--sub)',
                  }}
                >
                  {c.label}
                </button>
              )
            })}
          </div>
          <button
            onClick={() => go('#/consult')}
            className="focus-ring mt-2 rounded-[12px] border border-[var(--line-2)] bg-white py-2.5 text-[11px] font-bold text-[var(--sub)]"
          >
            눈 상태 분석
          </button>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0">
              <h1 className="text-[19px] font-extrabold tracking-tight sm:text-[22px]">
                {RAIL_PARENT_LABEL[cat.parent]} · {cat.label}
              </h1>
              <p className="mt-0.5 max-w-[720px] text-[11.5px] leading-relaxed text-[var(--sub)]">{cat.lead}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex overflow-hidden rounded-full border border-[var(--line-2)] bg-white">
                <button
                  onClick={() => setGroupBy(undefined)}
                  className="px-2.5 py-1.5 text-[11px] font-bold"
                  style={{ background: groupBy == null ? '#eef4fe' : '#fff', color: groupBy == null ? 'var(--brand)' : 'var(--sub)' }}
                >
                  기본
                </button>
                <button
                  onClick={() => setGroupBy('grade')}
                  className="px-2.5 py-1.5 text-[11px] font-bold"
                  style={{ background: groupBy === 'grade' ? '#eef4fe' : '#fff', color: groupBy === 'grade' ? 'var(--brand)' : 'var(--sub)' }}
                >
                  등급별
                </button>
                <button
                  onClick={() => setGroupBy('brand')}
                  className="px-2.5 py-1.5 text-[11px] font-bold"
                  style={{ background: groupBy === 'brand' ? '#eef4fe' : '#fff', color: groupBy === 'brand' ? 'var(--brand)' : 'var(--sub)' }}
                >
                  브랜드별
                </button>
              </div>
            </div>
          </div>

          <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1 md:hidden">
            {RAIL_CATS.map((c) => (
              <button
                key={c.key}
                onClick={() => goCat(c.key)}
                className="shrink-0 rounded-full border px-2.5 py-1.5 text-[11px] font-bold"
                style={{ borderColor: c.key === catKey ? 'var(--brand)' : 'var(--line-2)', background: c.key === catKey ? '#eef4fe' : '#fff', color: c.key === catKey ? 'var(--brand)' : 'var(--sub)' }}
              >
                {c.label}
              </button>
            ))}
          </div>

          <MatrixTable
            groups={groups}
            selection={selection}
            onSelect={(groupKey, lineId) => setSelection((s) => ({ ...s, [groupKey]: lineId }))}
            discount={settings.discount}
            onCell={(line, index) => setPanel({ line, index })}
            activeKey={panel ? `${panel.line.id}@${panel.index}` : null}
            sph={sph}
            fovAdd={cat.parent === 'progressive' ? add : null}
          />

          {cat.parent === 'progressive' && (
            <div className="mt-2 flex flex-wrap items-center gap-3 rounded-[14px] border border-[var(--line)] bg-white px-4 py-3">
              <span className="text-[11.5px] font-extrabold text-[var(--sub)]">ADD</span>
              <input
                type="range"
                min={0}
                max={4}
                step={0.25}
                value={add}
                onChange={(e) => setAdd(Number(e.target.value))}
                className="rng min-w-[160px] flex-1"
                style={{ ['--fill' as string]: `${(add / 4) * 100}%` }}
                aria-label="ADD"
              />
              <span className="mono w-16 text-right text-[15px] font-extrabold text-[var(--brand)]">+{add.toFixed(2)}</span>
              <span className="text-[10.5px] text-[var(--sub-2)]">가운데 통로만 선명 · ADD를 올리면 주변 번짐이 넓어집니다</span>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[#0f2a52] px-4 py-3 text-white">
            <div className="text-[12px] font-bold">더 신경 쓰고 편안한 렌즈를 찾으시나요? 카탈로그에서 4사 전체 라인업을 볼 수 있습니다.</div>
            <div className="flex gap-1.5">
              <button onClick={() => go(expertHref)} className="focus-ring rounded-full bg-white px-3.5 py-1.5 text-[11.5px] font-extrabold text-[#0f2a52]">
                전문가 모드
              </button>
              <button onClick={() => go('#/catalog')} className="focus-ring rounded-full border border-white/40 px-3.5 py-1.5 text-[11.5px] font-bold text-white">
                브랜드 카탈로그
              </button>
            </div>
          </div>
        </main>

        <ToolRail actions={actions} />
      </div>

      <PricePanel
        line={panel?.line ?? null}
        index={panel?.index ?? 0}
        open={!!panel}
        onClose={() => setPanel(null)}
        go={go}
        catKey={catKey}
        onPick={(label, total) => {
          if (!panel) return
          const cell = panel.line.indices.find((i) => i.index === panel.index) ?? panel.line.indices[0]
          setPicked({ productId: cell.product.id, index: cell.index, total, label })
        }}
      />

      <DiscountModal open={discountOpen} onClose={() => setDiscountOpen(false)} value={settings.discount} onChange={(v) => setSettings({ ...settings, discount: v })} />

      {gradeOpen && (
        <div className="fixed inset-0 z-[70] grid place-items-center p-4" data-swipe-guard>
          <div className="absolute inset-0 bg-[#0b1220]/35 backdrop-blur-[2px]" onClick={() => setGradeOpen(false)} />
          <div className="relative z-10 w-full max-w-[520px] rounded-[20px] bg-white p-5 shadow-[0_30px_80px_-30px_rgba(10,20,40,.5)]">
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-extrabold">등급 · 설계</div>
              <button onClick={() => setGradeOpen(false)} className="grid h-8 w-8 place-items-center rounded-full bg-[#f1f3f6] text-[var(--sub)]" aria-label="닫기">
                <Icon name="close" size={15} />
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {GRADES.map((g) => (
                <li key={g.key} className="rounded-[12px] border border-[var(--line)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-extrabold text-[#22314a]">{g.label}</span>
                    <span className="mono text-[10.5px] text-[var(--sub-2)]">
                      {g.perf[0]} · {g.perf[1]} · {g.perf[2]}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--sub)]">{g.desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
