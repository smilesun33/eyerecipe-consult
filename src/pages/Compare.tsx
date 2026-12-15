import { useEffect, useMemo, useState } from 'react'
import {
  CAT_META,
  GAUGE_LABELS,
  brandCompareLines,
  compareLines,
  defaultPair,
  linePrices,
  type CatId,
  type CmpLine,
} from '../data/compare'
import { KIND_LABEL, brandBy, type BrandKey, type Kind, type Product } from '../data/lenses'
import { useStore } from '../lib/store'
import { useLocalState } from '../lib/hooks'
import { requestPriceEdit } from '../lib/priceEdit'
import { asset } from '../lib/asset'
import { Icon } from '../ui'
import { PenCanvas, type PenMode } from '../components/PenLayer'
import { CATEGORIES } from '../data/categories'

/* --------------------------------- 유틸 --------------------------------- */

const CATS: CatId[] = ['basic', 'double', 'function', 'progressive', 'special', 'myopia']

function readParams() {
  const hash = window.location.hash
  const qi = hash.indexOf('?')
  const p = new URLSearchParams(qi >= 0 ? hash.slice(qi + 1) : '')
  return {
    cat: (p.get('cat') ?? '') as CatId | '',
    brand: p.get('brand') ?? '',
    kind: (p.get('kind') ?? '') as Kind | '',
    a: p.get('a') ?? '',
    b: p.get('b') ?? '',
  }
}

const KIND_TO_CAT: Record<string, CatId> = {
  single: 'basic',
  progressive: 'progressive',
  office: 'function',
  function: 'function',
  myopia: 'myopia',
}

/** 굴절률 표기 — 1.60 → 1.60, 1.5 → 1.50 */
const idxText = (n: number) => n.toFixed(2)

/** 단위 토글 — 만원이면 `208만`, 원이면 `2,080,000` */
type Unit = 'man' | 'won'

function money(n: number | null | undefined, unit: Unit): string {
  if (n == null) return '—'
  if (unit === 'won') return n.toLocaleString('ko-KR')
  const man = n / 10_000
  return `${Number.isInteger(man) ? man.toLocaleString('ko-KR') : man.toFixed(1)}만`
}

function shortWon(n: number | null | undefined): string {
  if (n == null) return '상담'
  if (n >= 10_000) return `${Math.round(n / 10_000)}만`
  return `${Math.round(n / 1000)}천`
}

/* ------------------------------ 라인업 선택기 ------------------------------ */

function LinePicker({
  lines,
  value,
  onPick,
  side,
}: {
  lines: CmpLine[]
  value: string
  onPick: (id: string) => void
  side: 'A' | 'B'
}) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const current = lines.find((l) => l.id === value) ?? lines[0]

  const grouped = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const map = new Map<string, CmpLine[]>()
    for (const l of lines) {
      if (needle && !`${l.name} ${l.brand} ${l.slogan}`.toLowerCase().includes(needle)) continue
      const arr = map.get(l.brand) ?? []
      arr.push(l)
      map.set(l.brand, arr)
    }
    return [...map.entries()]
  }, [lines, q])

  return (
    <div className="relative min-w-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="focus-ring flex w-full items-center gap-1.5 rounded-[8px] text-left"
        data-picker={side}
      >
        <span className="truncate text-[19px] font-extrabold leading-tight tracking-[-0.025em]">{current?.name ?? '라인업 선택'}</span>
        <Icon name="down" size={13} className="shrink-0 text-[var(--sub-2)]" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            className="absolute left-0 top-full z-50 mt-1.5 w-[320px] overflow-hidden rounded-[12px] border border-[var(--line-2)] bg-white shadow-[var(--shadow-lg)]"
            data-swipe-ignore
          >
            <div className="border-b border-[var(--line)] p-1.5">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="라인업 검색"
                className="h-8 w-full rounded-[7px] border border-[var(--line-2)] px-2.5 text-[12px] outline-none focus:border-[var(--brand-2)]"
              />
            </div>
            <div className="thin-scroll max-h-[300px] overflow-y-auto py-1">
              {grouped.map(([brand, items]) => (
                <div key={brand} className="px-1.5 pb-1">
                  <div className="px-1.5 pb-0.5 pt-1 text-[10px] font-extrabold tracking-[0.04em] text-[var(--sub-2)]">{brand}</div>
                  {items.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        onPick(l.id)
                        setOpen(false)
                        setQ('')
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-left text-[12px] font-bold hover:bg-[#f4f5f7] ${
                        l.id === current?.id ? 'bg-[var(--brand-soft)] text-[var(--brand-ink)]' : 'text-[var(--ink-2)]'
                      }`}
                    >
                      <span className="truncate">{l.name}</span>
                      <span className="mono shrink-0 text-[10.5px] font-semibold text-[var(--sub-2)]">
                        {shortWon(linePrices(l).find((p) => p.base != null)?.base ?? null)}
                      </span>
                    </button>
                  ))}
                </div>
              ))}
              {grouped.length === 0 && <div className="px-3 py-4 text-center text-[11.5px] text-[var(--sub-2)]">검색 결과가 없습니다</div>}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

/* ------------------------------- 시야 썸네일 ------------------------------- */

function VisionThumb({ line, label }: { line: CmpLine; label: string }) {
  // 시야 지표가 높을수록 또렷한 원이 넓습니다.
  const avg = (line.gauge[0] + line.gauge[1] + line.gauge[2]) / 3
  const r = Math.round(calcR(avg))
  return (
    <div className="dx-vision aspect-[4/3] w-full self-center" style={{ ['--r' as string]: `${r}%` }}>
      <img src={asset(line.hero)} alt="" className="blur" loading="lazy" />
      <img src={asset(line.hero)} alt="" className="clear" loading="lazy" />
      <span className="ring" />
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-3 text-[9px] font-extrabold leading-tight text-white/90">
        {label}
      </span>
    </div>
  )
}

function calcR(avg: number): number {
  // 60점 → 33%, 98점 → 52%
  return 33 + ((avg - 60) / 38) * 19
}

/* --------------------------------- 가격표 --------------------------------- */

type PriceCell = { index: number; product?: Product; base: number | null; net?: boolean; manualId?: string; addon?: string }

function PriceGrid({ line, unit }: { line: CmpLine; unit: Unit }) {
  const { settings, storePrice, overrides, inQuote, toggleQuote } = useStore()
  const prices = linePrices(line)
  const hasList = prices.some((p) => p.base != null && !p.net)

  const edit = (p: PriceCell) => {
    const product = p.product
    const id = product?.id ?? p.manualId ?? `m:cmp-${line.id}-${p.index}`
    requestPriceEdit({
      id,
      base: p.base,
      label: `${line.name} ${idxText(p.index)}`,
      mode: p.net || !p.base ? 'store' : 'catalog',
    })
  }

  const finalOf = (p: PriceCell) => {
    if (p.product) return storePrice(p.product)
    const id = p.manualId ?? `m:cmp-${line.id}-${p.index}`
    if (overrides[id] != null) return overrides[id]
    return null
  }

  if (prices.length === 0) {
    return <div className="rounded-[10px] border border-dashed border-[var(--line-2)] px-3 py-6 text-center text-[11.5px] text-[var(--sub-2)]">가격표에 등록된 굴절률이 없습니다</div>
  }

  return (
    <>
      <table className="dx-tbl hidden sm:table">
        <thead>
          <tr>
            <th className="first">굴절률</th>
            {prices.map((p) => (
              <th key={p.index}>
                <span className="idx">{idxText(p.index)}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>정상가</th>
            {prices.map((p) => (
              <td key={p.index} className="cell list">
                {p.base != null && !p.net ? (
                  <span className={`mono ${settings.discount > 0 || overrides[p.product?.id ?? ''] != null ? 'line-through' : ''}`}>
                    {money(p.base, unit)}
                  </span>
                ) : (
                  <span className="text-[var(--sub-2)]">—</span>
                )}
              </td>
            ))}
          </tr>
          <tr>
            <th>{hasList ? (settings.discount > 0 ? `매장가 −${settings.discount}%` : '매장가') : '매장 단가'}</th>
            {prices.map((p) => {
              const v = finalOf(p)
              return (
                <td key={p.index} className="cell sale">
                  <button type="button" onClick={() => edit(p)} title="눌러서 매장가 수정" className="focus-ring mono rounded px-1">
                    {v != null ? money(v, unit) : '상담'}
                  </button>
                </td>
              )
            })}
          </tr>
          <tr>
            <th>추가금</th>
            {prices.map((p) => (
              <td key={p.index} className="cell addon !h-[26px] !text-[10px] !font-bold">
                {p.addon ?? <span className="text-[var(--sub-2)]">—</span>}
              </td>
            ))}
          </tr>
          <tr>
            <th>견적</th>
            {prices.map((p) => {
              const on = p.product ? inQuote(p.product.id) : false
              return (
                <td key={p.index} className="py-[3px]">
                  <button
                    type="button"
                    className="dx-quote focus-ring"
                    data-on={on}
                    disabled={!p.product}
                    onClick={() => p.product && toggleQuote(p.product.id)}
                    style={!p.product ? { opacity: 0.35 } : undefined}
                  >
                    <Icon name={on ? 'check' : 'basket'} size={10} /> {on ? '담김' : '담기'}
                  </button>
                </td>
              )
            })}
          </tr>
        </tbody>
      </table>

      {/* 모바일 — 굴절률을 세로로 놓고 좁은 화면에서도 숫자가 겹치지 않게 */}
      <table className="dx-tbl dx-tbl-m sm:hidden">
        <thead>
          <tr>
            <th className="first">굴절률</th>
            <th>정상가</th>
            <th>매장가</th>
            <th>담기</th>
          </tr>
        </thead>
        <tbody>
          {prices.map((p) => {
            const v = finalOf(p)
            const on = p.product ? inQuote(p.product.id) : false
            return (
              <tr key={p.index}>
                <th className="!w-[54px] !py-0">
                  <span className="mono text-[12px] font-extrabold text-[var(--ink)]">{idxText(p.index)}</span>
                </th>
                <td className="cell list !h-[36px] !text-[11px]">
                  {p.base != null && !p.net ? <span className="mono">{money(p.base, unit)}</span> : <span className="text-[var(--sub-2)]">—</span>}
                </td>
                <td className="cell sale !h-[36px] !text-[13px]">
                  <button type="button" onClick={() => edit(p)} className="focus-ring mono rounded px-0.5">
                    {v != null ? money(v, unit) : '상담'}
                  </button>
                </td>
                <td className="!py-1">
                  <button
                    type="button"
                    className="dx-quote focus-ring !h-[22px] !px-1.5"
                    data-on={on}
                    disabled={!p.product}
                    onClick={() => p.product && toggleQuote(p.product.id)}
                    style={!p.product ? { opacity: 0.35 } : undefined}
                  >
                    <Icon name={on ? 'check' : 'basket'} size={10} />
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </>
  )
}

/* -------------------------------- 좌우 카드 -------------------------------- */

/** 어느 쪽을 ‘추천’, 어느 쪽을 ‘가성비’로 짚어 줄지 — 시야 지표와 가격으로 정합니다. */
function flagFor(line: CmpLine, other: CmpLine): '추천' | '가성비' | null {
  const avgOf = (l: CmpLine) => l.gauge.reduce((s, v) => s + v, 0) / (l.gauge.length || 1)
  const priceOf = (l: CmpLine) => {
    const v = linePrices(l)
      .map((p) => p.base)
      .filter((n): n is number => n != null)
    return v.length ? v[Math.floor(v.length / 2)] : null
  }
  const pa = priceOf(line)
  const pb = priceOf(other)
  const better = avgOf(line) >= avgOf(other)
  if (better) return '추천'
  if (pa != null && pb != null && pa < pb) return '가성비'
  return null
}

function SideCard({
  side,
  line,
  peer,
  lines,
  onPick,
  unit,
}: {
  side: 'A' | 'B'
  line: CmpLine
  peer: CmpLine
  lines: CmpLine[]
  onPick: (id: string) => void
  unit: Unit
}) {
  const labels = GAUGE_LABELS[line.cat]
  const flag = flagFor(line, peer)
  return (
    <article
      className={`dx-card dx-side-${side.toLowerCase()} flex min-w-0 flex-col overflow-visible`}
      data-side={side}
      data-line={line.id}
    >
      {/* 헤더 밴드 — 컬럼색 틴트가 아래로 사라집니다 */}
      <header className="dx-head !flex-wrap !items-start !gap-x-2.5 !gap-y-1 !px-3.5 !py-2.5">
        <span className="dx-role !h-[24px] !px-2.5 !text-[11px]">
          {side === 'A' ? '왼쪽 A' : '오른쪽 B'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[10.5px] font-extrabold tracking-[0.03em] text-[var(--sub-2)]">{line.brand}</span>
            <span className="tag tag-gray !py-0 !text-[9.5px]">{KIND_LABEL[line.kind]}</span>
            {line.design && <span className="tag tag-gray !py-0 !text-[9.5px]">{line.design}</span>}
          </div>
          <LinePicker lines={lines} value={line.id} onPick={onPick} side={side} />
          <div className="truncate text-[11.5px] font-semibold text-[var(--sub)]">{line.slogan}</div>
        </div>
        {flag && (
          <span
            className="shrink-0 rounded-full px-2 py-[3px] text-[10.5px] font-extrabold"
            style={
              flag === '추천'
                ? { background: 'var(--side)', color: '#fff' }
                : { background: '#fff', color: 'var(--side-deep)', boxShadow: 'inset 0 0 0 1px var(--side-soft)' }
            }
          >
            {flag}
          </span>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 px-3.5 pb-3 pt-2">
        <PriceGrid line={line} unit={unit} />

        {/* 시야 썸네일 + 5개 게이지 — 남는 높이는 여기서 흡수해 하단 빈 공간을 없앱니다 */}
        <div className="grid flex-1 grid-cols-[112px_minmax(0,1fr)] items-stretch gap-2.5 sm:grid-cols-[172px_minmax(0,1fr)] sm:gap-3">
          <VisionThumb line={line} label="시야 영역" />
          <div className="flex h-full flex-col justify-between gap-[11px] py-0.5">
            {labels.map((l, i) => (
              <div key={l} className="dx-gauge">
                <span>{l}</span>
                <div className="track">
                  <i style={{ width: `${Math.max(6, Math.min(100, line.gauge[i] ?? 0))}%` }} />
                </div>
                <span className="val">{line.gauge[i] ?? 0}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-1.5 sm:grid-cols-3">
          {line.badges.map((b) => (
            <div key={b.title} className="dx-feat">
              <span className="ic">
                <Icon name={b.icon} size={13} />
              </span>
              <div className="min-w-0">
                <div className="truncate text-[11.5px] font-extrabold leading-tight">{b.title}</div>
                <div className="mt-0.5 line-clamp-2 text-[10.5px] leading-[1.35] text-[var(--sub)]">{b.body}</div>
              </div>
            </div>
          ))}
        </div>

        {line.desc && <p className="text-[10.5px] leading-[1.5] text-[var(--sub-2)]">{line.desc}</p>}
      </div>
    </article>
  )
}

/* --------------------------------- 펜 메모 --------------------------------- */

const PEN_COLORS = { navy: '#1B3A6B', red: '#C62F3B' } as const
type PenColor = keyof typeof PEN_COLORS

/* --------------------------------- 페이지 --------------------------------- */

export default function Compare({ go }: { go: (p: string) => void }) {
  const { settings, setSettings, quote } = useStore()
  const [params, setParams] = useState(readParams)
  const [pen, setPen] = useState<PenMode>('off')
  const [penColor, setPenColor] = useState<PenColor>('red')
  const [unit, setUnit] = useLocalState<Unit>('er.unit.v1', 'man')

  useEffect(() => {
    const on = () => setParams(readParams())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const scopeBrand = (params.brand || '') as BrandKey | ''
  const scopeKind = (params.kind || '') as Kind | ''
  const cat: CatId = (params.cat as CatId) || (scopeKind ? KIND_TO_CAT[scopeKind] ?? 'progressive' : 'progressive')
  const scoped = !!(scopeBrand || scopeKind)

  const lines = useMemo(
    () => (scoped ? brandCompareLines(scopeBrand || 'all', scopeKind || 'all') : compareLines(cat)),
    [scoped, scopeBrand, scopeKind, cat],
  )

  const [a, setA] = useState(() => params.a || defaultPair(lines)[0])
  const [b, setB] = useState(() => params.b || defaultPair(lines)[1])

  useEffect(() => {
    const ids = new Set(lines.map((l) => l.id))
    const [dA, dB] = defaultPair(lines)
    if (!ids.has(a)) setA(dA)
    if (!ids.has(b)) setB(dB)
  }, [lines, a, b])

  const lineA = lines.find((l) => l.id === a) ?? lines[0]
  const lineB = lines.find((l) => l.id === b) ?? lines[1] ?? lines[0]

  const title = scoped
    ? `${scopeBrand ? brandBy(scopeBrand as BrandKey).name : '전체 브랜드'} · ${scopeKind ? KIND_LABEL[scopeKind as Kind] : '전체'}`
    : CAT_META[cat].title

  const penOn = pen !== 'off'

  return (
    <div className="dx-page flex min-h-[calc(100svh-60px)] flex-col pb-20 md:min-h-[calc(100svh-66px)] md:pb-2">
      <PenCanvas mode={pen} color={pen === 'highlighter' ? '#FFD640' : PEN_COLORS[penColor]} />

      {/* 상단 바 — 펜 메모가 켜지면 도구 전용 바로 바뀝니다 */}
      <div className={`sticky top-0 border-b backdrop-blur-xl ${penOn ? 'dx-penbar z-[80]' : 'z-30 border-[var(--line)] bg-[rgba(255,255,255,0.94)]'}`} data-pen-tools={penOn ? '' : undefined}>
        {penOn ? (
          <div className="mx-auto flex w-full max-w-[1640px] flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2 md:px-5">
            <span className="lab inline-flex items-center gap-1.5">
              <Icon name="edit" size={14} /> 펜 메모 켜짐
            </span>
            <div className="flex items-center gap-1.5" data-swipe-ignore>
              <button
                type="button"
                className="dx-swatch focus-ring"
                data-on={pen === 'pen' && penColor === 'navy'}
                onClick={() => {
                  setPenColor('navy')
                  setPen('pen')
                }}
                title="네이비 펜"
              >
                <i style={{ background: PEN_COLORS.navy }} />
              </button>
              <button
                type="button"
                className="dx-swatch focus-ring"
                data-on={pen === 'pen' && penColor === 'red'}
                onClick={() => {
                  setPenColor('red')
                  setPen('pen')
                }}
                title="레드 펜"
              >
                <i style={{ background: PEN_COLORS.red }} />
              </button>
              <button
                type="button"
                className="dx-swatch focus-ring"
                data-on={pen === 'highlighter'}
                onClick={() => setPen('highlighter')}
                title="형광노랑"
              >
                <i style={{ background: '#FFD640' }} />
              </button>
            </div>
            <button type="button" className="dx-pen-btn focus-ring" data-on={pen === 'eraser'} onClick={() => setPen('eraser')}>
              <Icon name="trash" size={12} /> 지우기
            </button>
            <div className="flex-1" />
            <button
              type="button"
              className="dx-pen-btn focus-ring"
              onClick={() => window.dispatchEvent(new Event('er:pen-clear'))}
            >
              모두 지움
            </button>
            <button type="button" className="dx-pen-btn focus-ring" onClick={() => setPen('off')}>
              <Icon name="close" size={12} /> 펜 메모 끄기
            </button>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-[1640px] flex-wrap items-center gap-x-2.5 gap-y-1.5 px-3 py-2 md:px-5">
            <button
              onClick={() => go('#/')}
              className="focus-ring flex items-center gap-1 rounded-lg text-[12px] font-bold text-[var(--sub)] hover:text-[var(--ink)]"
            >
              <Icon name="left" size={15} /> 닫기
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="tag tag-blue !py-0 !text-[9.5px]">2종 나란히 비교</span>
                <span className="hidden text-[10px] font-extrabold tracking-[0.04em] text-[var(--sub-2)] sm:inline">DIGITAL CATALOG</span>
              </div>
              <div className="truncate text-[14.5px] font-extrabold leading-tight">{title}</div>
            </div>

            {!scoped && (
              <div className="-mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto px-1 py-0.5 thin-scroll no-scrollbar" data-swipe-ignore>
                {CATS.map((c) => {
                  const on = c === cat
                  const meta = CATEGORIES.find((x) => x.id === c)
                  return (
                    <button key={c} className="dx-cat focus-ring" data-on={on} onClick={() => go(`#/compare?cat=${c}`)}>
                      {meta?.title ?? CAT_META[c].title}
                    </button>
                  )
                })}
              </div>
            )}
            {scoped && <div className="flex-1" />}

            {/* 단위 · 할인율 · 펜 — 좁은 가로(1080)에서는 한 줄 아래로 내려 잘리지 않게 */}
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2 max-[1150px]:basis-full max-[1150px]:justify-end">
            <div className="dx-unit" data-swipe-ignore>
              <button type="button" data-on={unit === 'man'} onClick={() => setUnit('man')} title="만원 단위로 보기">
                만원
              </button>
              <button type="button" data-on={unit === 'won'} onClick={() => setUnit('won')} title="원 단위로 보기">
                원
              </button>
            </div>

            <div className="dx-disc" data-swipe-ignore>
              <em>할인율</em>
              {[0, 10, 20, 30, 40, 50].map((d) => (
                <button
                  key={d}
                  type="button"
                  data-on={settings.discount === d}
                  onClick={() => setSettings({ ...settings, discount: d })}
                >
                  {d}
                </button>
              ))}
            </div>

            <button type="button" className="dx-pen-btn focus-ring !border-[var(--line-2)] !bg-white !text-[var(--sub)]" onClick={() => setPen('pen')}>
              <Icon name="edit" size={12} /> 펜 메모
            </button>
            </div>
          </div>
        )}
      </div>

      {/* 두 장 카드 — 태블릿 가로에서 하단까지 꽉 차게 */}
      <div className="mx-auto flex w-full max-w-[1640px] flex-1 flex-col px-3 py-2.5 md:px-5">
        <div className="grid flex-1 gap-3 lg:grid-cols-2">
          {lineA && <SideCard side="A" line={lineA} peer={lineB ?? lineA} lines={lines} onPick={setA} unit={unit} />}
          {lineB && <SideCard side="B" line={lineB} peer={lineA ?? lineB} lines={lines} onPick={setB} unit={unit} />}
        </div>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--line)] bg-white px-4 py-2 text-[11px] leading-relaxed text-[var(--sub)]">
          <span>
            금액을 누르면 그 자리에서 매장가를 고칠 수 있습니다 · 할인율은 정상가에만 적용되고, 이미 매장 단가인 품목(매장 표시)에는 적용되지 않습니다.
          </span>
          <div className="flex items-center gap-2">
            {quote.length > 0 && (
              <button onClick={() => window.dispatchEvent(new Event('er:open-quote'))} className="btn btn-ghost btn-sm focus-ring">
                <Icon name="basket" size={14} /> 견적 {quote.length}개 비교
              </button>
            )}
            <button onClick={() => go('#/prices?tab=brand')} className="btn btn-soft btn-sm focus-ring">
              브랜드 가격표 <Icon name="right" size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
