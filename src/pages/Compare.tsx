import { useEffect, useMemo, useState, type CSSProperties } from 'react'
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
import { requestPriceEdit } from '../lib/priceEdit'
import { asset } from '../lib/asset'
import { Icon } from '../ui'
import { PenCanvas, PenToolbar, type PenMode } from '../components/PenLayer'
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

/** 금액 — 표 안에서는 원 단위 그대로, 좁으면 만 단위 */
function money(n: number | null | undefined): string {
  if (n == null) return '—'
  return n.toLocaleString('ko-KR')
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
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="focus-ring flex w-full items-center gap-1.5 rounded-[8px] text-left"
        data-picker={side}
      >
        <span className="truncate text-[18px] font-extrabold leading-tight tracking-[-0.025em]">{current?.name ?? '라인업 선택'}</span>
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
    <div className="dx-vision aspect-[4/3] w-full" style={{ ['--r' as string]: `${r}%` }}>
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

function PriceGrid({ line }: { line: CmpLine }) {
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
          <th>권장가</th>
          {prices.map((p) => (
            <td key={p.index} className="cell list">
              {p.base != null && !p.net ? (
                <span className={`mono ${settings.discount > 0 || overrides[p.product?.id ?? ''] != null ? 'line-through' : ''}`}>{money(p.base)}</span>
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
                  {v != null ? money(v) : '상담'}
                </button>
              </td>
            )
          })}
        </tr>
        <tr>
          <th>추가금</th>
          {prices.map((p) => (
            <td key={p.index} className="cell !h-[28px] !text-[10px] !font-bold !text-[var(--brand)]">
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
          <th>권장가</th>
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
              <td className="cell list !h-[38px] !text-[11.5px]">
                {p.base != null && !p.net ? <span className="mono">{money(p.base)}</span> : <span className="text-[var(--sub-2)]">—</span>}
              </td>
              <td className="cell sale !h-[38px] !text-[13px]">
                <button type="button" onClick={() => edit(p)} className="focus-ring mono rounded px-0.5">
                  {v != null ? money(v) : '상담'}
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

function SideCard({
  side,
  line,
  lines,
  onPick,
}: {
  side: 'A' | 'B'
  line: CmpLine
  lines: CmpLine[]
  onPick: (id: string) => void
}) {
  const labels = GAUGE_LABELS[line.cat]
  return (
    <article className={`dx-card dx-side-${side.toLowerCase()} flex min-w-0 flex-col overflow-visible`} data-side={side} data-line={line.id}>
      <header className="dx-head !flex-wrap !gap-x-2.5 !gap-y-1">
        <span className="dx-role">{side === 'A' ? '왼쪽 A' : '오른쪽 B'}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <span className="text-[10.5px] font-extrabold tracking-[0.03em] text-[var(--sub-2)]">{line.brand}</span>
            <span className="tag tag-gray !py-0 !text-[9.5px]">{KIND_LABEL[line.kind]}</span>
            {line.design && <span className="tag tag-gray !py-0 !text-[9.5px]">{line.design}</span>}
          </div>
          <LinePicker lines={lines} value={line.id} onPick={onPick} side={side} />
          <div className="truncate text-[11px] font-semibold text-[var(--sub)]">{line.slogan}</div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3.5">
        <PriceGrid line={line} />

        <div className="grid grid-cols-[148px_minmax(0,1fr)] items-stretch gap-3">
          <VisionThumb line={line} label="시야 영역" />
          <div className="grid content-center gap-[9px]">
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

        {line.desc && <p className="mt-auto text-[10.5px] leading-[1.5] text-[var(--sub-2)]">{line.desc}</p>}
      </div>
    </article>
  )
}

/* --------------------------------- 페이지 --------------------------------- */

export default function Compare({ go }: { go: (p: string) => void }) {
  const { settings, setSettings, quote } = useStore()
  const [params, setParams] = useState(readParams)
  const [pen, setPen] = useState<PenMode>('off')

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

  return (
    <div className="dx-page flex min-h-[calc(100svh-64px)] flex-col pb-20 md:pb-3">
      <PenCanvas mode={pen} />
      {pen !== 'off' && (
        <div
          className="fixed bottom-4 right-4 z-[80] flex items-center gap-2 rounded-[12px] border border-[var(--line-2)] bg-[rgba(255,255,255,0.96)] px-2 py-1.5 shadow-[var(--shadow-lg)] backdrop-blur"
          data-pen-tools
        >
          <span className="hidden text-[10.5px] font-extrabold text-[var(--brand)] sm:inline">펜 메모 켜짐</span>
          <PenToolbar mode={pen} onChange={setPen} onClear={() => {}} />
        </div>
      )}

      {/* 상단 바 */}
      <div className="sticky top-0 z-30 border-b border-[var(--line)] bg-[rgba(255,255,255,0.92)] backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1640px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 md:px-5">
          <button onClick={() => go('#/')} className="focus-ring flex items-center gap-1 rounded-lg text-[12px] font-bold text-[var(--sub)] hover:text-[var(--ink)]">
            <Icon name="left" size={15} /> 닫기
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="tag tag-blue !py-0 !text-[9.5px]">2종 나란히 비교</span>
              <span className="text-[10px] font-extrabold tracking-[0.04em] text-[var(--sub-2)]">DIGITAL CATALOG</span>
            </div>
            <div className="truncate text-[14.5px] font-extrabold leading-tight">{title}</div>
          </div>

          {!scoped && (
            <div className="-mx-1 flex flex-1 gap-1 overflow-x-auto px-1 py-0.5 thin-scroll no-scrollbar">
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

          <div className="flex items-center gap-1 rounded-[10px] border border-[var(--line-2)] bg-white px-1.5 py-1">
            <span className="pl-1 text-[10.5px] font-extrabold text-[var(--sub-2)]">할인율</span>
            {[0, 10, 20, 30, 40, 50].map((d) => (
              <button
                key={d}
                onClick={() => setSettings({ ...settings, discount: d })}
                className={`focus-ring h-6 min-w-[34px] rounded-[6px] px-1 text-[11px] font-extrabold ${
                  settings.discount === d ? 'bg-[var(--brand)] text-white' : 'text-[var(--sub)] hover:bg-[#f2f3f5]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <PenToolbar mode={pen} onChange={setPen} onClear={() => {}} />
        </div>
      </div>

      {/* 두 장 카드 */}
      <div className="mx-auto flex w-full max-w-[1640px] flex-1 flex-col px-3 py-3 md:px-5">
        <div className="grid flex-1 gap-3 lg:grid-cols-2">
          {lineA && <SideCard side="A" line={lineA} lines={lines} onPick={setA} />}
          {lineB && <SideCard side="B" line={lineB} lines={lines} onPick={setB} />}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--line)] bg-white px-4 py-2.5 text-[11px] leading-relaxed text-[var(--sub)]">
          <span>
            금액을 누르면 그 자리에서 매장가를 고칠 수 있습니다 · 할인율은 권장가에만 적용되고, 이미 매장 단가인 품목(매장 표시)에는 적용되지 않습니다.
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
