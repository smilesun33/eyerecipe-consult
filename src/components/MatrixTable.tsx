import { useEffect, useMemo, useRef, useState } from 'react'
import {
  GRADES,
  OPT_KEYS,
  OPT_LABEL,
  gradeBy,
  manwon,
  optionValue,
  tierOfLine,
  type MatrixGroup,
  type MatrixLine,
  type OptKey,
} from '../data/matrix'
import { useStore } from '../lib/store'
import { discounted } from '../lib/priceEdit'
import { FovCircle, Heatmap, HeatLegend, LensGlyph } from './vision'
import { Icon } from '../ui'

const ROW_LABEL: Record<string, string> = {
  price: '가격',
  opt: '옵션 추가금',
  perf: '성능',
  heat: '가장자리 왜곡',
  lens: '실물 렌즈',
}

const PERF_LABEL = ['시야 범위', '적응 속도', '왜곡 억제']

export type MatrixSelection = Record<string, string> // groupKey → lineId

/** 그룹마다 고른 제품 줄 */
export function resolveLines(groups: MatrixGroup[], selection: MatrixSelection): Record<string, MatrixLine | null> {
  const out: Record<string, MatrixLine | null> = {}
  for (const g of groups) {
    const want = selection[g.key]
    out[g.key] =
      g.lines.find((l) => l.id === want) ??
      // 기본 단가표(국산·아사히) 품목이 있는 등급 그룹은 그 품목을 먼저 보여 줍니다.
      g.lines.find((l) => l.basic) ??
      g.lines[Math.floor(g.lines.length / 2)] ??
      null
  }
  return out
}

function LinePicker({
  group,
  line,
  onPick,
}: {
  group: MatrixGroup
  line: MatrixLine | null
  onPick: (lineId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  if (group.lines.length <= 1) {
    return (
      <div className="px-2 py-1.5 text-center text-[11.5px] font-bold leading-tight text-[#1a2b45]">
        {line?.name ?? '-'}
      </div>
    )
  }
  return (
    <div ref={ref} className="relative px-1.5 py-1">
      <button
        onClick={() => setOpen((v) => !v)}
        className="focus-ring flex w-full items-center justify-center gap-1 rounded-[8px] px-1.5 py-1 text-center text-[11.5px] font-bold leading-tight text-[#1a2b45] hover:bg-white/70"
        title={`${group.label} 라인 ${group.lines.length}개 중 선택`}
      >
        <span className="line-clamp-2">{line?.name ?? '제품 선택'}</span>
        <Icon name="down" size={11} className="shrink-0 opacity-60" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-1 max-h-[280px] w-[240px] overflow-y-auto rounded-[12px] border border-[var(--line-2)] bg-white p-1 shadow-[0_18px_44px_-20px_rgba(16,20,28,.5)]">
          {group.lines.map((l) => (
            <button
              key={l.id}
              onClick={() => {
                onPick(l.id)
                setOpen(false)
              }}
              className="flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-2 text-left text-[12px] hover:bg-[#f3f7fd]"
              style={{ background: l.id === line?.id ? '#eef4fe' : undefined, fontWeight: l.id === line?.id ? 800 : 500 }}
            >
              <span className="min-w-0 truncate">{l.name}</span>
              <span className="mono shrink-0 text-[11px] text-[var(--sub-2)]">{manwon(l.indices[0]?.price)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function PriceCell({
  line,
  index,
  price,
  discount,
  onClick,
  active,
}: {
  line: MatrixLine
  index: number
  price: number
  discount: number
  onClick: () => void
  active: boolean
}) {
  const { overrides } = useStore()
  const cell = line.indices.find((i) => i.index === index)!
  const override = overrides[cell.product.id]
  const sale = override ?? discounted(price, discount) ?? price
  const struck = override == null && discount > 0 && sale !== price
  return (
    <button
      onClick={onClick}
      className="focus-ring group flex w-full flex-col items-center justify-center rounded-[8px] px-1 py-1 transition-colors hover:bg-[#eaf3ff]"
      style={{ background: active ? '#e6f0ff' : undefined }}
      title="눌러서 옵션 담기"
    >
      {struck && <s className="mono mb-[1px] text-[10px] leading-none text-[#9aa3b0]">{manwon(price)}</s>}
      <span className="mono text-[15px] font-extrabold leading-tight text-[#1b3d73] group-hover:text-[var(--brand)]">{manwon(sale)}</span>
    </button>
  )
}

function OptCell({ value }: { value: number | 'no' | 'ask' | null }) {
  if (typeof value === 'number') return <span className="mono text-[12px] font-bold text-[#2c476e]">+{manwon(value)}</span>
  if (value === 'no') return <span className="text-[12px] text-[var(--sub-2)]">–</span>
  if (value === 'ask') return <span className="text-[10.5px] font-semibold text-[var(--sub-2)]">상담</span>
  return <span className="text-[12px] text-[#d5dae2]">–</span>
}

function PerfBars({ values }: { values: [number, number, number] }) {
  return (
    <div className="w-full space-y-[3px] px-1">
      {values.map((v, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="w-[38px] shrink-0 text-[9px] font-semibold text-[var(--sub-2)]">{PERF_LABEL[i]}</span>
          <span className="h-[5px] flex-1 overflow-hidden rounded-full bg-[#e9edf2]">
            <span className="block h-full rounded-full" style={{ width: `${v}%`, background: 'linear-gradient(90deg,#2f6ab5,#0a6ad6)' }} />
          </span>
          <span className="mono w-[18px] shrink-0 text-right text-[9px] font-bold text-[#33415c]">{v}</span>
        </div>
      ))}
    </div>
  )
}

export function MatrixTable({
  groups,
  selection,
  onSelect,
  discount,
  onCell,
  activeKey,
  sph = -1.25,
  compact = false,
  fovAdd = null,
}: {
  groups: MatrixGroup[]
  selection: MatrixSelection
  onSelect: (groupKey: string, lineId: string) => void
  discount: number
  onCell: (line: MatrixLine, index: number) => void
  activeKey: string | null
  sph?: number
  compact?: boolean
  /** 값이 있으면 다초점 시야 비교 원형 행을 그립니다 (ADD) */
  fovAdd?: number | null
}) {
  const lines = useMemo(() => resolveLines(groups, selection), [groups, selection])

  const cols = useMemo(() => {
    const list: { group: MatrixGroup; line: MatrixLine; indices: number[] }[] = []
    for (const g of groups) {
      const line = lines[g.key]
      if (!line) continue
      list.push({ group: g, line, indices: line.indices.map((i) => i.index) })
    }
    return list
  }, [groups, lines])

  const total = cols.reduce((s, c) => s + c.indices.length, 0)
  const template = `80px repeat(${total}, minmax(52px, 1fr))`

  if (cols.length === 0) {
    return (
      <div className="rounded-[16px] border border-[var(--line)] bg-white p-10 text-center text-[13px] text-[var(--sub)]">
        이 카테고리에 표시할 품목이 아직 없습니다.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-[16px] border border-[var(--line)] bg-white shadow-[0_10px_30px_-24px_rgba(16,20,28,.5)]">
      <div className="mx-wrap overflow-x-auto">
        <div className="mx-table" style={{ gridTemplateColumns: template }}>
          {/* 등급·브랜드 헤더 */}
          <div className="mx-lab mx-grouphead">제품</div>
          {cols.map(({ group }) => (
            <div
              key={`h-${group.key}`}
              className="mx-grouphead"
              style={{ gridColumn: `span ${group.lines.length ? cols.find((c) => c.group.key === group.key)!.indices.length : 1}` }}
            >
              <div className="text-[15px] font-extrabold tracking-tight text-white">{group.label}</div>
              {group.brand && <div className="text-[9.5px] font-semibold tracking-[.14em] text-white/60">{group.sub}</div>}
            </div>
          ))}

          {/* 제품 선택 */}
          <div className="mx-lab mx-pick">제품</div>
          {cols.map(({ group, line }) => (
            <div key={`p-${group.key}`} className="mx-pick" style={{ gridColumn: `span ${line.indices.length}` }}>
              <LinePicker group={group} line={line} onPick={(id) => onSelect(group.key, id)} />
            </div>
          ))}

          {/* 굴절률 */}
          <div className="mx-lab">굴절률</div>
          {cols.map(({ group, indices }) =>
            indices.map((idx) => (
              <div key={`i-${group.key}-${idx}`} className="mx-cell mx-idx">
                {idx.toFixed(2)}
              </div>
            )),
          )}

          {/* 가격 */}
          <div className="mx-lab">{ROW_LABEL.price}</div>
          {cols.map(({ group, line, indices }) =>
            indices.map((idx) => {
              const price = line.indices.find((i) => i.index === idx)!.price
              return (
                <div key={`pr-${group.key}-${idx}`} className="mx-cell">
                  <PriceCell
                    line={line}
                    index={idx}
                    price={price}
                    discount={discount}
                    active={activeKey === `${line.id}@${idx}`}
                    onClick={() => onCell(line, idx)}
                  />
                </div>
              )
            }),
          )}

          {/* 옵션 추가금 */}
          {OPT_KEYS.map((key: OptKey) => (
            <div key={`opt-${key}`} className="mx-optrow">
              <div className="mx-lab mx-lab-opt">{OPT_LABEL[key]}</div>
              {cols.map(({ group, line, indices }) =>
                indices.map((idx) => (
                  <div key={`o-${key}-${group.key}-${idx}`} className="mx-cell mx-cell-opt">
                    <OptCell value={optionValue(line.options, key, idx)} />
                  </div>
                )),
              )}
            </div>
          ))}

          {/* 성능 3바 */}
          {[0, 1, 2].map((row) => (
            <div key={`perf-${row}`} className="mx-perfrow">
              <div className="mx-lab">{row === 0 ? ROW_LABEL.perf : ''}</div>
              {cols.map(({ group, line }) => {
                const perf = group.grade ? gradeBy(group.grade).perf : gradeBy(tierOfLine(line).grade).perf
                const v = perf[row]
                return (
                  <div key={`pf-${row}-${group.key}`} className="mx-cell mx-cell-perf" style={{ gridColumn: `span ${line.indices.length}` }}>
                    <span className="flex w-full items-center gap-1.5 px-1">
                      <span className="w-[38px] shrink-0 text-[9px] font-semibold text-[var(--sub-2)]">{PERF_LABEL[row]}</span>
                      <span className="h-[5px] flex-1 overflow-hidden rounded-full bg-[#e9edf2]">
                        <span className="block h-full rounded-full" style={{ width: `${v}%`, background: 'linear-gradient(90deg,#2f6ab5,#0a6ad6)' }} />
                      </span>
                      <span className="mono w-[18px] shrink-0 text-right text-[9px] font-bold text-[#33415c]">{v}</span>
                    </span>
                  </div>
                )
              })}
            </div>
          ))}

          {/* 가장자리 왜곡 히트맵 */}
          <div className="mx-lab">가장자리<br />왜곡</div>
          {cols.map(({ group, line, indices }) => {
            const grade = group.grade ?? tierOfLine(line).grade
            const label = group.grade ? `${gradeBy(grade).label} · S ${sph.toFixed(2)}` : `${tierOfLine(line).label} 라인 · S ${sph.toFixed(2)}`
            return (
              <div key={`hm-${group.key}`} className="mx-cell mx-cell-heat" style={{ gridColumn: `span ${indices.length}` }}>
                <Heatmap grade={grade} sph={sph} size={compact ? 96 : 132} label={label} />
              </div>
            )
          })}

          {/* 다초점 시야 비교 */}
          {fovAdd != null && (
            <>
              <div className="mx-lab">시야 비교</div>
              {cols.map(({ group, line, indices }) => (
                <div key={`fv-${group.key}`} className="mx-cell mx-cell-fov" style={{ gridColumn: `span ${indices.length}` }}>
                  <FovCircle
                    src="images/skyline.jpg"
                    add={fovAdd}
                    grade={group.grade === 'custom' ? 0 : group.grade === 'double' ? 0.5 : 0.9}
                    size={compact ? 128 : 168}
                    label={`${group.label} · ADD +${fovAdd.toFixed(2)}`}
                  />
                </div>
              ))}
            </>
          )}

          {/* 실물 렌즈 */}
          <div className="mx-lab">실물<br />렌즈</div>
          {cols.map(({ group, line, indices }) => (
            <div key={`ln-${group.key}`} className="mx-cell mx-cell-lens" style={{ gridColumn: `span ${indices.length}` }}>
              <LensGlyph marking={line.marking} label={`${group.key}-lens`} size={compact ? 92 : 118} />
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] bg-[#fbfcfe] px-3 py-2">
        <HeatLegend />
        <div className="text-[10.5px] text-[var(--sub-2)]">
          성능·왜곡은 설계 등급 기준값입니다 · 옵션 ‘상담’은 카탈로그에 금액이 없는 항목
        </div>
      </div>
    </div>
  )
}
