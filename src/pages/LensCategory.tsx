import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import {
  BASIC_GROUPS,
  DESIGN_LABEL,
  KIND_LABEL,
  PRODUCTS,
  brandBy,
  basicColumnProduct,
  basicColumns,
  visualOf,
  won,
  type BasicGroup,
  type BrandKey,
  type Kind,
  type Product,
  type VisualKey,
} from '../data/lenses'
import { CATEGORIES, PROGRESSIVE_BRANDS, SPECIAL_ITEMS, categoryById } from '../data/categories'
import { PriceText } from '../lib/priceEdit'
import { MiniCard, NikonOfficePanel, VariluxOfficePanel, AsahiOfficePanel, ToniformPanel, VariluxEyezenPanel, AsahiReliefPanel } from './FunctionPanels'
import { useStore } from '../lib/store'
import { BasicCompare } from '../components/BasicCompare'
import { Icon } from '../ui'
import { asset } from '../lib/asset'

/* --------------------------------- 공통 타입 --------------------------------- */

/** 카드 하나가 보여 주는 렌즈 한 라인 (굴절률 여러 개를 한 카드로) */
type Cell = { index: number; label: string; product?: Product }

type Entry = {
  key: string
  brand: string
  name: string
  kind: Kind
  design: string
  desc: string
  memo?: string
  tags: string[]
  visual: VisualKey
  cells: Cell[]
  /** 매장 기본 단가표 라인업이면 그 key — 굴절률 비교표를 엽니다 */
  groupKey?: string
  /** 브랜드 가격표 품목이면 브랜드 key */
  brandKey?: BrandKey
}

const groupOf = (key: string) => BASIC_GROUPS.find((g) => g.key === key)

/** 금액을 카드 칩에 짧게 — 380,000 → 38만 */
function short(n: number | null): string {
  if (n == null) return '—'
  if (n >= 10_000) {
    const man = n / 10_000
    return `${man >= 10 ? Math.round(man) : Math.round(man * 10) / 10}만`
  }
  return `${Math.round(n / 1000)}천`
}

function basicEntry(g: BasicGroup): Entry {
  const cols = basicColumns(g)
  return {
    key: g.key,
    brand: g.brandLabel ?? '매장',
    name: g.name,
    kind: g.kind,
    design: DESIGN_LABEL[g.design] || '',
    desc: g.desc,
    memo: g.memo,
    tags: g.tags,
    visual: g.visual,
    groupKey: g.key,
    cells: cols.map((c) => ({
      index: c.index,
      label: c.label,
      product: basicColumnProduct(g.key, c.key),
    })),
  }
}

/** 같은 이름의 브랜드 품목(굴절률별)을 한 줄로 묶습니다. */
function productEntries(list: Product[]): Entry[] {
  const map = new Map<string, Product[]>()
  for (const p of list) {
    const key = `${p.brand}|${p.name}`
    const arr = map.get(key)
    if (arr) arr.push(p)
    else map.set(key, [p])
  }
  return [...map.entries()].map(([key, items]) => {
    const sorted = [...items].sort((a, b) => a.index - b.index)
    const head = sorted[0]
    return {
      key,
      brand: brandBy(head.brand).name,
      name: head.name,
      kind: head.kind,
      design: DESIGN_LABEL[head.design] || '',
      desc: '',
      memo: head.memo,
      tags: head.tags,
      visual: visualOf(head),
      brandKey: head.brand,
      cells: sorted.map((p) => ({ index: p.index, label: p.index.toFixed(2), product: p })),
    }
  })
}

/** 라인업들을 가격순(최저 굴절률 가격 기준)으로 정렬합니다. */
function byPrice(entries: Entry[]): Entry[] {
  const priceOf = (e: Entry) => {
    const prices = e.cells.map((c) => c.product?.price).filter((n): n is number => n != null)
    return prices.length ? Math.min(...prices) : Number.MAX_SAFE_INTEGER
  }
  return [...entries].sort((a, b) => priceOf(a) - priceOf(b))
}

/* --------------------------------- 카드 · 안내 --------------------------------- */

function EntryCard({ entry, rank }: { entry: Entry; rank?: string }) {
  const { settings, storePrice, inQuote, toggleQuote } = useStore()
  const { go } = usePageNav()
  const first = entry.cells.findIndex((c) => c.product && storePrice(c.product) != null)
  const [pick, setPick] = useState(first < 0 ? 0 : first)
  const cell = entry.cells[Math.min(pick, entry.cells.length - 1)]
  const product = cell?.product
  const price = product ? storePrice(product) : null
  const picked = product ? inQuote(product.id) : false

  return (
    <article className="card flex flex-col p-3.5" data-line={entry.key}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1">
            {rank && <span className="mono text-[10.5px] font-extrabold text-[var(--sub-2)]">{rank}</span>}
            <span className="tag tag-blue">{entry.brand}</span>
            <span className="text-[10.5px] font-extrabold tracking-[0.05em] text-[var(--sub-2)]">
              {KIND_LABEL[entry.kind]}
            </span>
          </div>
          <h3 className="mt-1 text-[15.5px] font-extrabold leading-snug">{entry.name}</h3>
        </div>
        {entry.design && <span className="tag shrink-0 tag-gray">{entry.design}</span>}
      </div>

        {entry.desc ? (
          <p className="mt-1.5 text-[11.5px] leading-[1.55] text-[var(--sub)]">{entry.desc}</p>
        ) : (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {entry.tags.slice(0, 3).map((t) => (
              <span key={t} className="tag tag-gray">
                {t}
              </span>
            ))}
          </div>
        )}
        {!settings.consultMode && entry.memo && (
          <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-snug text-[var(--sub-2)]">안경사 · {entry.memo}</p>
        )}

        <div className="mt-auto pt-3">
          <div className="flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-[var(--sub-2)]">
                {cell ? `${cell.label} 기준` : ''} · 눌러서 수정
              </div>
              <div className="mt-0.5 text-[20px] font-extrabold leading-none text-[var(--brand)]">
                {product ? (
                  <PriceText
                    id={product.id}
                    base={product.price}
                    mode={product.net || product.fixed ? 'store' : 'catalog'}
                    label={`${brandBy(product.brand).name} · ${product.name} ${cell?.label ?? ''}`}
                    className="mono text-[20px] font-extrabold text-[var(--brand)]"
                  />
                ) : (
                  <span className="text-[var(--sub-2)]">상담</span>
                )}
              </div>
            </div>
            <button
              onClick={() => product && toggleQuote(product.id)}
              disabled={!product}
              className={`focus-ring flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-[12px] font-extrabold transition-colors ${
                picked
                  ? 'bg-[var(--brand)] text-white'
                  : product
                    ? 'bg-[var(--brand-soft)] text-[var(--brand-ink)] hover:bg-[#e3ebf7]'
                    : 'bg-[#f1f2f4] text-[var(--sub-2)]'
              }`}
            >
              <Icon name={picked ? 'check' : 'basket'} size={14} /> {picked ? '담김' : '견적'}
            </button>
          </div>

          {entry.cells.length > 1 && (
          <div
            className="mt-2.5 grid gap-1 border-t border-[var(--line)] pt-2.5"
            style={{ gridTemplateColumns: `repeat(${entry.cells.length}, minmax(0,1fr))` }}
          >
            {entry.cells.map((c, i) => {
              const cp = c.product ? storePrice(c.product) : null
              const on = i === pick
              return (
                <button
                  key={c.label + i}
                  onClick={() => setPick(i)}
                  className={`focus-ring rounded-[8px] px-0.5 py-1 text-center transition-colors ${
                    on ? 'bg-[var(--ink)] text-white' : 'text-[var(--sub)] hover:bg-[#f4f5f7]'
                  }`}
                  aria-label={`${c.label} 가격 보기`}
                >
                  <span className={`block text-[9px] font-bold ${on ? 'text-white/70' : 'text-[var(--sub-2)]'}`}>
                    {chipLabel(entry.cells, c)}
                  </span>
                  <span className={`mono block text-[11px] font-extrabold ${on ? 'text-white' : 'text-[var(--ink-2)]'}`}>
                    {short(cp)}
                  </span>
                </button>
              )
            })}
          </div>
          )}

          {entry.groupKey ? (
            <CompareButton groupKey={entry.groupKey} count={entry.cells.length} />
          ) : entry.brandKey ? (
            <button
              onClick={() => go(`#/prices?brand=${entry.brandKey}&kind=${entry.kind}`)}
              className="focus-ring mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-[9px] border border-[var(--line-2)] text-[11px] font-extrabold text-[var(--sub)] transition-colors hover:border-[var(--brand-2)] hover:text-[var(--brand)]"
            >
              <Icon name="chart" size={12} /> 브랜드 가격표에서 보기 <Icon name="right" size={11} />
            </button>
          ) : null}
        </div>
      </article>
  )
}

/** 같은 굴절률이 둘 이상이면(1.60 SP·ASP) 칩에도 설계를 붙여 구분합니다. */
function chipLabel(cells: Cell[], c: Cell): string {
  const dup = cells.filter((x) => x.index === c.index).length > 1
  if (!dup) return c.index.toFixed(2)
  const suffix = c.label.replace(c.index.toFixed(2), '').trim()
  return suffix ? `${c.index.toFixed(2)} ${suffix}` : c.index.toFixed(2)
}

/** 굴절률별 가격을 한 줄로 — 각 금액을 눌러 그 자리에서 고칩니다. */
function LinePrices({ products, className = '' }: { products: Product[]; className?: string }) {
  return (
    <span className={`mono text-[11px] font-semibold leading-relaxed text-[var(--ink-2)] ${className}`}>
      {products.map((p, i) => (
        <span key={p.id}>
          {i > 0 && ' · '}
          {p.index.toFixed(2).replace(/0$/, '')}{' '}
          <PriceText
            id={p.id}
            base={p.price}
            label={`${p.name} ${p.index.toFixed(2)}`}
            format={(n) => `${Math.round(n / 10_000)}만`}
            className="mono text-[11px] font-semibold text-[var(--ink-2)]"
          />
        </span>
      ))}
    </span>
  )
}

/** 카드의 '굴절률 비교' 버튼 — BasicCompare 시트를 엽니다. */
function CompareButton({ groupKey, count }: { groupKey: string; count: number }) {
  const { openDetail } = usePageNav()
  return (
    <button
      onClick={() => openDetail(groupKey)}
      className="focus-ring mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-[9px] border border-[var(--line-2)] text-[11px] font-extrabold text-[var(--sub)] transition-colors hover:border-[var(--brand-2)] hover:text-[var(--brand)]"
    >
      <Icon name="grid" size={12} /> 굴절률 {count}종 한눈에 비교 <Icon name="right" size={11} />
    </button>
  )
}

/**
 * 카드 아래 버튼이 페이지 이동·상세 열기를 쓰도록, 페이지가 내려주는 컨텍스트.
 * (깊게 props를 넘기지 않으려고 얇은 컨텍스트 하나만 둡니다.)
 */
const PageNav = createContext<{ go: (p: string) => void; openDetail: (key: string) => void }>({
  go: () => {},
  openDetail: () => {},
})
const usePageNav = () => useContext(PageNav)

function SectionHead({ tag, title, sub, right }: { tag: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="mt-6 flex flex-wrap items-end justify-between gap-2 first:mt-0">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="tag tag-blue">{tag}</span>
          <h2 className="text-[16px] font-extrabold tracking-tight">{title}</h2>
        </div>
        {sub && <p className="mt-1 max-w-[760px] text-[11.5px] leading-snug text-[var(--sub)]">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

function GuideBanner({ href, title, desc, icon = 'layers' }: { href: string; title: string; desc: string; icon?: string }) {
  const { go } = usePageNav()
  return (
    <button
      onClick={() => go(href)}
      className="focus-ring card card-hover mt-3 flex w-full items-center justify-between gap-4 p-4 text-left"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
          <Icon name={icon} size={18} />
        </span>
        <div className="min-w-0">
          <div className="text-[13.5px] font-extrabold">{title}</div>
          <div className="mt-0.5 text-[11.5px] leading-snug text-[var(--sub)]">{desc}</div>
        </div>
      </div>
      <span className="flex shrink-0 items-center gap-1 text-[11.5px] font-extrabold text-[var(--brand)]">
        비교샷 <Icon name="right" size={13} />
      </span>
    </button>
  )
}

/* ---------------------------------- 페이지 ---------------------------------- */

export default function LensCategory({ id, go }: { id: string; go: (p: string) => void }) {
  const cat = categoryById(id) ?? CATEGORIES[0]
  const [detail, setDetail] = useState<string | null>(null)

  const lead: Record<string, string> = {
    basic: '국산·아사히 프리미엄 단초점을 1.50부터 1.74까지. 라인업을 누르면 굴절률별 가로 비교표가 열립니다.',
    double: '앞뒤를 모두 다듬은 양면비구면. 두께·눈 크기·가장자리 왜곡을 비교샷으로 보여 주고, 라인업별 단가를 바로 봅니다.',
    function: '오피스와 피로완화 렌즈를 브랜드별로 나눠 놓았습니다. 손님의 사용 환경에 맞는 브랜드부터 골라 설명하세요.',
    progressive: '니콘 8라인과 바리락스·아사히라이트·토니폼 누진을 브랜드별로 모았습니다. 가격을 누르면 그 자리에서 매장가로 고칠 수 있습니다.',
    special: '드라이브·변색·편광·근적외선·가디언. 같은 사진에서 렌즈 효과만 바꾼 비교샷으로 바로 보여 줍니다.',
    myopia: '근시억제 렌즈의 원리 비교샷과 스텔리스트·프리벤시아 정찰가.',
  }

  return (
    <PageNav.Provider value={{ go, openDetail: setDetail }}>
      <div className="mx-auto w-full max-w-[1240px] px-4 py-5 md:px-7 md:py-8">
        {/* 카테고리 이동 줄 */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => go('#/')}
            className="focus-ring flex items-center gap-1.5 rounded-lg text-[12.5px] font-bold text-[var(--sub)] hover:text-[var(--ink)]"
          >
            <Icon name="left" size={15} /> 홈
          </button>
          <div className="-mx-1 flex flex-1 gap-1.5 overflow-x-auto px-1 py-0.5 thin-scroll">
            {CATEGORIES.map((c) => {
              const on = c.id === cat.id
              return (
                <button
                  key={c.id}
                  onClick={() => go(c.href)}
                  data-cat={c.id}
                  className={`focus-ring flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-[12px] font-bold transition-colors ${
                    on
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                      : 'border-[var(--line-2)] bg-white text-[var(--sub)] hover:text-[var(--ink)]'
                  }`}
                >
                  <span className={`mono text-[10px] ${on ? 'text-white/70' : 'text-[var(--sub-2)]'}`}>{c.no}</span>
                  {c.title}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="eyebrow">{cat.en}</div>
            <h1 className="h1 mt-1">{cat.title}</h1>
            <p className="lead mt-2 max-w-[760px]">{lead[cat.id]}</p>
          </div>
          <button
            onClick={() => go(`#/compare?cat=${cat.id === 'special' ? 'special' : cat.id}`)}
            className="btn btn-dark focus-ring shrink-0"
            data-compare-entry={cat.id}
          >
            <Icon name="grid" size={15} /> 2종 나란히 비교
          </button>
        </div>

        {cat.id === 'basic' && <BasicPage />}
        {cat.id === 'double' && <DoublePage />}
        {cat.id === 'function' && <FunctionPage />}
        {cat.id === 'progressive' && <ProgressivePage />}
        {cat.id === 'special' && <SpecialPage />}

        <BasicCompare group={BASIC_GROUPS.find((g) => g.key === detail) ?? null} onClose={() => setDetail(null)} />
      </div>
    </PageNav.Provider>
  )
}

/* --------------------------------- ① 기본렌즈 --------------------------------- */

function BasicPage() {
  const { go } = usePageNav()
  const groups = ['kr', 'asahi'].map(groupOf).filter(Boolean) as BasicGroup[]
  return (
    <>
      <SectionHead
        tag="단초점"
        title="기본렌즈 단가표"
        sub="국산 단초점과 아사히 프리미엄 단초점. 굴절률 칸을 눌러 가격을 보고, 라인업을 누르면 카탈로그형 가로 비교표가 열립니다."
        right={
          <button
            onClick={() => go('#/prices?tab=basic')}
            className="focus-ring flex items-center gap-1 text-[11.5px] font-extrabold text-[var(--brand)]"
          >
            매장 전체 단가표 (변색·누진) <Icon name="right" size={12} />
          </button>
        }
      />
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {groups.map((g) => (
          <EntryCard key={g.key} entry={basicEntry(g)} />
        ))}
      </div>

      <BasicPriceTable groups={groups} />

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button
          onClick={() => go('#/lens/double')}
          className="focus-ring card card-hover flex items-center justify-between gap-3 p-4 text-left"
        >
          <div>
            <div className="eyebrow">NEXT</div>
            <div className="mt-1 text-[13.5px] font-extrabold">고도수·얇은 렌즈는 양면비구면</div>
            <div className="text-[11.5px] text-[var(--sub)]">국산·아사히 양면, 니콘 마이옵시, 씨맥스 INF</div>
          </div>
          <Icon name="right" size={16} className="shrink-0 text-[var(--sub)]" />
        </button>
        <button
          onClick={() => go('#/lens/special')}
          className="focus-ring card card-hover flex items-center justify-between gap-3 p-4 text-left"
        >
          <div>
            <div className="eyebrow">OPTION</div>
            <div className="mt-1 text-[13.5px] font-extrabold">변색·편광을 더하려면 특수렌즈</div>
            <div className="text-[11.5px] text-[var(--sub)]">기본 변색·아사히 변색 단가와 비교샷</div>
          </div>
          <Icon name="right" size={16} className="shrink-0 text-[var(--sub)]" />
        </button>
      </div>
    </>
  )
}

/** 기본렌즈 전 라인업 × 굴절률 가격을 한 표에 — "쫙 보이게" */
function BasicPriceTable({ groups }: { groups: BasicGroup[] }) {
  const { storePrice } = useStore()
  const indices = [1.5, 1.56, 1.6, 1.67, 1.74]
  return (
    <div className="mt-4 overflow-hidden rounded-[16px] border border-[var(--line)] bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--line)] bg-[#fafbfc] px-4 py-2.5">
        <div className="text-[12px] font-extrabold">기본렌즈 단가 한눈에</div>
        <div className="text-[10.5px] font-semibold text-[var(--sub-2)]">코팅·가공·부가세 포함 · 매장 판매가</div>
      </div>
      <div className="overflow-x-auto thin-scroll">
        <table className="tbl">
          <thead>
            <tr>
              <th style={{ minWidth: 168 }}>라인업</th>
              {indices.map((i) => (
                <th key={i} className="whitespace-nowrap" style={{ textAlign: 'right', width: 104 }}>
                  {i.toFixed(2)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.key}>
                <td>
                  <div className="flex flex-wrap items-center gap-1">
                    {g.brandLabel && <span className="tag tag-blue">{g.brandLabel}</span>}
                    <span className="text-[13px] font-extrabold">{g.name}</span>
                  </div>
                </td>
                {indices.map((i) => {
                  const cols = basicColumns(g).filter((c) => c.index === i)
                  return (
                    <td key={i} className="text-right">
                      {cols.length === 0 ? (
                        <span className="text-[12px] text-[var(--sub-2)]">—</span>
                      ) : (
                        cols.map((c) => {
                          const p = basicColumnProduct(g.key, c.key)
                          const price = p ? storePrice(p) : c.price
                          const suffix = c.label.replace(i.toFixed(2), '').trim()
                          return (
                            <div key={c.key} className="whitespace-nowrap">
                              {suffix && suffix !== 'SP' && (
                                <span className="mr-1 text-[9.5px] font-bold text-[var(--sub-2)]">{suffix}</span>
                              )}
                              {p ? (
                                <PriceText
                                  id={p.id}
                                  base={p.price}
                                  mode="store"
                                  label={`${p.name} ${c.label}`}
                                  format={short}
                                  className="mono text-[12.5px] font-extrabold"
                                />
                              ) : (
                                <span className="mono text-[12.5px] font-extrabold">{short(price ?? null)}</span>
                              )}
                            </div>
                          )
                        })
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* -------------------------------- ② 양면비구면 -------------------------------- */

function DoublePage() {
  const groups = ['kr-dbl', 'asahi-dbl', 'myopsi', 'seemax-inf'].map(groupOf).filter(Boolean) as BasicGroup[]
  const nikonDouble = useMemo(
    () => productEntries(PRODUCTS.filter((p) => p.brand === 'nikon' && p.design === 'double')),
    [],
  )
  return (
    <>
      <GuideBanner
        href="#/guide/surface"
        title="양면비구면 비교샷"
        desc="두께 3단 비교 · 눈이 작아 보이는 정도 · 가장자리 왜곡을 같은 사진에서 비교합니다."
      />
      <SectionHead
        tag="아사히라이트"
        title="다스 모노비전 프로 · 모노비전 프로"
        sub="100% 개인 맞춤형 단초점. 주변부 흐림(수차)을 최소화해 넓고 편안한 단초점 시야를 만듭니다."
      />
      <div className="mt-3 grid gap-3 md:grid-cols-[1.15fr_1fr]">
        <figure className="card overflow-hidden">
          <img
            src={asset('images/asahi-monovision-compare.jpg')}
            alt="일반렌즈와 다스 모노비전·모노비전의 주변부 흐림 비교"
            loading="lazy"
            className="block w-full bg-[#faf8f2] object-contain"
          />
          <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
            일반렌즈는 주변부 흐림 현상이 남습니다. 다스 모노비전·모노비전은 하이테크놀로지 점 가공으로 수차를 최소화해 넓이
            편안한 시야를 제공합니다.
          </figcaption>
        </figure>
        <div className="grid gap-3">
          <MiniCard
            name="다스 모노비전 프로"
            tag="아사히라이트"
            age="양면복합 설계"
            prices={[['1.56', '48만'], ['1.60', '60만'], ['1.67', '76만'], ['1.74', '100만']]}
            lines={[
              ['MPD청광', '53 / 65 / 81 / 105만'],
              ['변색', '1.56 82만'],
              ['스핀변색', '102 / 124 / 148 / 178만'],
              ['추가금', '청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만'],
            ]}
          />
          <MiniCard
            name="모노비전 프로"
            tag="아사히라이트"
            age="내면 프리폼"
            prices={[['1.56', '30만'], ['1.60', '34만'], ['1.67', '42만'], ['1.74', '58만']]}
            lines={[
              ['MPD청광', '34 / 38 / 46 / 62만'],
              ['변색', '1.56 48만'],
              ['스핀변색', '58 / 78 / 108 / 140만'],
              ['편광', '1.56 58만 · 1.60 78만'],
            ]}
          />
        </div>
      </div>
      <SectionHead
        tag="토니폼"
        title="슈퍼토니 싱글핏 — 내면 아토릭 · DAS 양면비구면"
        sub="점 가공 수차제어로 주변부 흐림을 줄인 개인맞춤 단초점입니다."
      />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <MiniCard
          name="슈퍼토니 싱글핏"
          tag="토니폼"
          age="내면 아토릭"
          prices={[['1.56', '13만'], ['1.60', '17만'], ['1.67', '25만'], ['1.74', '45만']]}
          lines={[
            ['청광', '16 / 20 / 28 / 48만'],
            ['변색', '일반 1.56 25만 · 스핀 35/45/55만'],
            ['편광', '1.56 26만 · 1.60 41만'],
            ['마킹', 'SS'],
          ]}
        />
        <MiniCard
          name="슈퍼토니 싱글핏 DAS"
          tag="토니폼 · 양면비구면"
          age="1.60 / 1.67 / 1.74"
          prices={[['1.60', '25만'], ['1.67', '30만'], ['1.74', '50만']]}
          lines={[
            ['청광', '28 / 33 / 53만'],
            ['평가', '수차제어·적응력·편안함 100'],
            ['추가금', '블루코팅 +2만 · 착색 +3만 · 미러 +5만'],
            ['마킹', 'SS (DAS)'],
          ]}
        />
      </div>
      <SectionHead tag="매장 단가" title="양면비구면 라인업" sub="카드를 누르면 굴절률별 가로 비교표가 열립니다. 전 품목 주문 가공(2~3일)입니다." />
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {groups.map((g) => (
          <EntryCard key={g.key} entry={basicEntry(g)} />
        ))}
      </div>

      <SectionHead tag="브랜드" title="니콘 브랜드 양면비구면" sub="니콘 NL EP 양면비구면 — 권장소비자가 기준으로 매장가를 계산합니다." />
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {nikonDouble.map((e) => (
          <EntryCard key={e.key} entry={e} />
        ))}
      </div>
    </>
  )
}

/* -------------------------------- ③ 기능성렌즈 -------------------------------- */

type BrandBlock = { name: string; en: string; groups: string[]; pick?: (p: Product) => boolean }

function BrandSection({ block }: { block: BrandBlock }) {
  const groups = block.groups.map(groupOf).filter(Boolean) as BasicGroup[]
  const entries = [...groups.map(basicEntry), ...(block.pick ? productEntries(PRODUCTS.filter(block.pick)) : [])]
  if (entries.length === 0) return null
  return (
    <div className="mt-3">
      <div className="flex items-center gap-2 px-0.5">
        <span className="text-[13px] font-extrabold">{block.name}</span>
        <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--sub-2)]">{block.en}</span>
        <span className="ml-auto mono text-[10.5px] font-bold text-[var(--sub-2)]">{entries.length}라인</span>
      </div>
      <div className="mt-2 grid gap-3 lg:grid-cols-2">
        {entries.map((e) => (
          <EntryCard key={e.key} entry={e} />
        ))}
      </div>
    </div>
  )
}

const NIKON_OFFICE_BLOCK: BrandBlock = { name: '니콘', en: 'Nikon', groups: ['home-office-pro', 'soltes-pro', 'soltes-neo'] }
const VARILUX_OFFICE_BLOCK: BrandBlock = { name: '바리락스', en: 'VARILUX', groups: [], pick: (p) => p.brand === 'essilor' && p.kind === 'office' }
const ASAHI_OFFICE_BLOCK: BrandBlock = { name: '아사히라이트', en: 'ASAHI-LITE', groups: [], pick: (p) => p.brand === 'asahi' && (p.name.includes('오피스 프로')) }
const TONIFORM_OFFICE_BLOCK: BrandBlock = { name: '토니폼', en: 'TONIFORM', groups: [], pick: (p) => p.brand === 'toniform' && p.kind === 'office' }
const BASIC_OFFICE_BLOCK: BrandBlock = { name: '매장 기본', en: 'BASIC', groups: ['office'] }

const NIKON_RELAX_BLOCK: BrandBlock = { name: '니콘', en: 'Nikon', groups: ['relaxsee-plus', 'relaxsee-neo', 'bluv-plus'] }
const VARILUX_RELAX_BLOCK: BrandBlock = { name: '바리락스', en: 'VARILUX', groups: [], pick: (p) => p.brand === 'essilor' && p.name.includes('아이젠') }
const ASAHI_RELAX_BLOCK: BrandBlock = { name: '아사히라이트', en: 'ASAHI-LITE', groups: [], pick: (p) => p.brand === 'asahi' && p.name.includes('이라이프') }
const TONIFORM_RELAX_BLOCK: BrandBlock = { name: '토니폼', en: 'TONIFORM', groups: [], pick: (p) => p.brand === 'toniform' && p.kind === 'function' }

/** 니콘 피로완화 카탈로그 — 눈의 피로 원인 · 클리어존/릴랙스존 · BLUV PLUS · 추천 고객과 옵션 */
function NikonReliefPanel() {
  const recommend = [
    '양안시 정밀 검사에서 조절 이완이 부족한 고객',
    '오후에 눈의 피로를 자주 느끼는 고객',
    '디지털 기기 사용 시 뻑뻑함·충혈을 자주 느끼는 고객',
    '근거리 작업 시 피로를 느끼는 초기 중년안',
  ]
  const pick = [
    ['BLUV PLUS', '태블릿 등 가까운 거리의 디지털 기기 사용 빈도가 높은 고객'],
    ['릴랙씨 네오', '컴퓨터·노트북 등 사무 업무 빈도가 높은 고객'],
    ['릴랙씨 네오 플러스', '사무 업무 빈도가 높고 높은 도수·복잡한 도수의 고객'],
  ]
  const price = [
    ['릴랙씨 네오 플러스', '1.74 75만 · 1.67 60만 · 1.60 50만'],
    ['릴랙씨 네오', '1.74 68만 · 1.67 48만 · 1.60 38만 · 1.50 28만'],
    ['BLUV PLUS', '1.67 35만 · 1.60 25만 · 1.56 18만'],
    ['PURE BLUE UV', '네오 플러스 1.67 65만·1.60 55만 / 네오 1.67 53만·1.60 43만'],
    ['추가금', '변색 GEN S +17만(네오·네오 플러스) · 착색 +3만(수입 주문 불가) · 프리즘 +10만'],
  ]

  return (
    <div className="mt-3 grid gap-3">
      <div className="card overflow-hidden">
        <div className="grid md:grid-cols-[1.02fr_1fr]">
          <div className="p-4 md:p-5">
            <div className="eyebrow">NIKON · RELAXSEE NEO</div>
            <h3 className="mt-1 text-[16.5px] font-extrabold leading-snug">가까운 곳을 오래 보면 모양체근이 긴장합니다</h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--sub)]">
              먼 곳을 볼 때는 수정체가 얇게, 가까운 곳을 볼 때는 모양체근이 수축하며 수정체를 두껍게 만듭니다. 이 조절 작용이
              오랜 시간 지속되면 근육이 피로해지고 눈의 긴장이 높아집니다. 릴랙씨 네오는 트윈 존 기술과 9개축 수차 제어로
              이 조절을 완화해, 장시간 근거리 시생활의 피로감을 덜어 줍니다.
            </p>
            <div className="mt-3 grid gap-1.5">
              {[
                ['클리어존', '선명하게 잘 보이도록 도와주는 영역 — 선명한 원거리 시야'],
                ['릴랙스존', '눈의 피로를 줄여 주는 영역 — 장시간 디지털 기기 사용에도 편안한 시야'],
                ['최대 도수 변화량', '네오 플러스·네오 0.75~1.75 · BLUV PLUS 0.50~1.75'],
              ].map(([k, v]) => (
                <div key={k} className="flex gap-2 rounded-[10px] bg-[var(--card-2)] px-2.5 py-1.5 text-[11px] leading-snug">
                  <span className="w-[74px] shrink-0 font-extrabold text-[var(--sub-2)]">{k}</span>
                  <span className="min-w-0 flex-1 font-semibold text-[var(--sub)]">{v}</span>
                </div>
              ))}
            </div>
          </div>
          <figure className="flex flex-col border-t border-[var(--line)] bg-[#f7f3ea] p-3 md:border-l md:border-t-0">
            <img
              src={asset('images/nikon-relief-eye.jpg')}
              alt="먼 곳과 가까운 곳을 볼 때 수정체와 모양체근의 상태"
              loading="lazy"
              className="block h-full w-full flex-1 rounded-[10px] object-cover object-center"
            />
            <figcaption className="mt-2 text-[10.5px] leading-snug text-[var(--sub-2)]">
              먼 곳 ↔ 가까운 곳 · 가까이 볼수록 과도하게 긴장되는 모양체근 (니콘 카탈로그)
            </figcaption>
          </figure>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <figure className="card overflow-hidden">
          <img
            src={asset('images/nikon-relief-zone.jpg')}
            alt="릴랙씨 네오의 클리어존과 릴랙스존"
            loading="lazy"
            className="block aspect-[16/9] w-full object-cover object-center"
          />
          <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
            <b className="text-[var(--ink)]">클리어존</b>은 먼 거리를 선명하게, <b className="text-[var(--ink)]">릴랙스존</b>은 가까운 거리에서 눈의 긴장을 최소화합니다.
          </figcaption>
        </figure>
        <figure className="card overflow-hidden">
          <img
            src={asset('images/nikon-relief-bluv.jpg')}
            alt="BLUV PLUS — 양면 자외선 차단 · 블루라이트 눈 보호 · 스마트폰을 고려한 설계"
            loading="lazy"
            className="block aspect-[16/9] w-full bg-[#faf8f2] object-contain object-top"
          />
          <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
            <b className="text-[var(--ink)]">BLUV PLUS</b> — 양면 자외선 차단(E-SPF 25) · 블루라이트 평균 34.5% 이상 필터링(청광영역 380~500nm) · 스크린 부스터로 근용 시야 최대 8% 확대.
          </figcaption>
        </figure>
      </div>

      <div className="grid gap-3 md:grid-cols-[1.15fr_1fr]">
        <div className="card p-4">
          <div className="text-[12.5px] font-extrabold">이런 손님께 권합니다</div>
          <ul className="mt-2 grid gap-1.5">
            {recommend.map((r) => (
              <li key={r} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-[var(--sub)]">
                <span className="mt-[1px] shrink-0 text-[var(--brand)]"><Icon name="check" size={13} /></span>
                {r}
              </li>
            ))}
          </ul>
          <div className="mt-3 grid gap-1.5 border-t border-[var(--line)] pt-3">
            {pick.map(([k, v]) => (
              <div key={k} className="flex gap-2 text-[11px] leading-snug">
                <span className="w-[92px] shrink-0 font-extrabold text-[var(--sub-2)]">{k}</span>
                <span className="min-w-0 flex-1 font-semibold text-[var(--sub)]">{v}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-4">
          <div className="text-[12.5px] font-extrabold">권장소비자가 · 옵션</div>
          <div className="mt-2 grid gap-1.5">
            {price.map(([k, v]) => (
              <div key={k} className="flex gap-2 text-[11px] leading-snug">
                <span className="w-[92px] shrink-0 font-extrabold text-[var(--sub-2)]">{k}</span>
                <span className="min-w-0 flex-1 font-semibold text-[var(--sub)]">{v}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 text-[10.5px] leading-relaxed text-[var(--sub-2)]">
            태국 주문 8~9일. 아래 카드 금액을 누르면 우리 매장가로 고쳐 쓸 수 있습니다.
          </div>
        </div>
      </div>
    </div>
  )
}

function FunctionPage() {
  return (
    <>
      <GuideBanner
        href="#/guide/office"
        title="오피스 시야 거리 비교"
        desc="2m 노트북 · 3m 테이블 · 4m 회의실 — 실내에서 어디까지 편하게 보이는지 부채꼴로 보여 줍니다."
      />

      <SectionHead
        tag="오피스"
        title="오피스 렌즈"
        sub="실내 전용. 모니터·서류·회의실 거리에 맞춰 설계가 나뉩니다. 운전·원거리에는 쓰지 않는다고 꼭 안내하세요."
      />
      <NikonOfficePanel />
      <BrandSection block={NIKON_OFFICE_BLOCK} />
      <VariluxOfficePanel />
      <BrandSection block={VARILUX_OFFICE_BLOCK} />
      <AsahiOfficePanel />
      <BrandSection block={ASAHI_OFFICE_BLOCK} />
      <ToniformPanel mode="office" />
      <BrandSection block={TONIFORM_OFFICE_BLOCK} />
      <BrandSection block={BASIC_OFFICE_BLOCK} />

      <SectionHead
        tag="피로완화"
        title="피로완화 렌즈"
        sub="가까운 거리를 오래 볼 때 조절 부담을 덜어 주는 설계. 40대 전후·스마트폰 사용이 많은 손님에게."
      />
      <NikonReliefPanel />
      <BrandSection block={NIKON_RELAX_BLOCK} />
      <VariluxEyezenPanel />
      <BrandSection block={VARILUX_RELAX_BLOCK} />
      <AsahiReliefPanel />
      <BrandSection block={ASAHI_RELAX_BLOCK} />
      <ToniformPanel mode="relax" />
      <BrandSection block={TONIFORM_RELAX_BLOCK} />
    </>
  )
}

/* -------------------------------- ④ 누진다초점 -------------------------------- */


/** 니콘 누진 8라인 — 카탈로그 시야 비교 컷과 추천 고객 */
const PROGRESSIVE_SHOTS: { name: string; img: string; who: string[] }[] = [
  { name: '프레지오 엔트리', img: 'images/prog-entry.jpg', who: ['초기 노안의 첫 누진렌즈 착용자'] },
  { name: '프레지오 퍼스트', img: 'images/prog-first.jpg', who: ['일상생활 중 운전이 잦은 고객', '좌우 시야 움직임에 울렁임을 느끼는 고객'] },
  { name: '프레지오 무브 INF', img: 'images/prog-move.jpg', who: ['다양한 프레임 선택과 개인 안면 구조에 맞는 편안한 렌즈를 원하는 고객'] },
  { name: '프레지오 어드밴스 Z', img: 'images/prog-advance.jpg', who: ['다양한 디지털 기기를 사용하는 고객', '편안하고 빠른 적응을 원하는 고객'] },
  { name: '프레지오 와이드 Z', img: 'images/prog-wide.jpg', who: ['동적 시선 이동이 많은 고객', '울렁임에 예민하며 넓은 원용 시야를 원하는 고객'] },
  { name: '프레지오 파워 Z', img: 'images/prog-power.jpg', who: ['가입도 2.00 이상 고객', '울렁임과 시야 왜곡에 민감한 고객', '골프 등 활동적인 고객·스포츠를 즐기는 고객'] },
  { name: '씨맥스 마스터 Z', img: 'images/prog-master.jpg', who: ['고도수·고난시에도 안정적인 시야를 원하는 고객', '누진렌즈 장시간 사용 시 피로함을 느끼는 고객'] },
  { name: '씨맥스 얼티밋 Z', img: 'images/prog-ultimate.jpg', who: ['도수 변화에 예민하며, 밝기에 따라 시력 변화를 많이 느끼는 고객'] },
]


/** 바리락스 누진 4시리즈 — 리버티 → 컴포트 맥스 → 피지오 익스텐시 → Varilux XR */
const VARILUX_SERIES: {
  title: string
  lines: string[]
  img?: string
  points: string[]
  who: string[]
}[] = [
  {
    title: '리버티',
    lines: ['리버티 클래식', '리버티 3.0', '리버티 3.0 Fit'],
    img: 'images/varilux-prog-liberty.jpg',
    points: ['넓은 근거리 시야로 편안한 근거리 시생활', '선명한 초점으로 깨끗한 시야', '매끄러운 시선 이동으로 빠르고 편안한 적응'],
    who: ['쉽고 편안한 누진 렌즈 적응을 원하는 고객', '첫 누진 렌즈 착용 고객', '합리적인 가격으로 고품질 누진을 원하는 고객'],
  },
  {
    title: '컴포트 맥스',
    lines: ['컴포트 맥스', '컴포트 맥스 KAN', '컴포트 맥스 Fit'],
    points: ['울렁임이 적고 목·어깨가 편한 자세', '자연스러운 자세·머리 움직임과 야간 대비감도', 'KAN은 한국인 맞춤, Fit은 개인맞춤 설계'],
    who: ['누진 적응이 어려웠던 고객', '장시간 착용 시 목·어깨 통증을 호소하는 고객', '야간 운전 대비감도가 중요한 고객'],
  },
  {
    title: '피지오 익스텐시',
    lines: ['바리락스 피지오 익스텐시', '바리락스 피지오 익스텐시 KAN', '바리락스 피지오 익스텐시 Fit', '바리락스 피지오 익스텐시 Track'],
    points: ['동공 반응을 반영해 피지오 3.0 대비 대비감·선명도 +18%', 'Track은 NVB 근거리 시습관으로 근용 +25% 확장', 'KAN 한국인 맞춤 · Fit 개인맞춤 · Track 근거리 강화'],
    who: ['장시간 근거리 활동이 많은 고객', '양안시 기술로 넓어진 시야를 원하는 고객', '먼 거리와 가까운 거리를 모두 편하게 보려는 고객'],
  },
  {
    title: 'Varilux XR',
    lines: ['Varilux XR Design', 'Varilux XR Fit', 'Varilux XR Track', 'Varilux XR PRO'],
    points: ['X 시리즈 대비 선명 시야 +49% 확대(광대역 비전 볼륨)', 'XR PRO는 4D 개인맞춤(아이코드 · 우위안 · NVB)', 'XR Track은 NVB 근거리 시습관으로 근용 +25% 확장'],
    who: ['다양한 거리의 디지털 생활을 하는 고객', '양안시 기술로 선명한 시야를 원하는 고객', '첫날부터 빠른 적응을 원하는 고객'],
  },
]

function VariluxProgressivePanel() {
  const lines = useMemo(
    () => PRODUCTS.filter((p) => p.brand === 'essilor' && p.kind === 'progressive'),
    [],
  )
  const priceOf = (name: string) =>
    lines.filter((p) => p.name === name).sort((a, b) => a.index - b.index)

  return (
    <div className="mt-3 grid gap-3">
      {VARILUX_SERIES.map((s) => (
        <div key={s.title} className="card overflow-hidden">
          <div className={`grid ${s.img ? 'md:grid-cols-[1fr_1.1fr]' : ''}`}>
            <div className="p-4 md:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tag tag-blue">바리락스</span>
                <span className="text-[15.5px] font-extrabold">{s.title}</span>
              </div>
              <div className="mt-2 grid gap-1.5">
                {s.lines.map((ln) => (
                  <div key={ln} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-[10px] bg-[var(--card-2)] px-2.5 py-1.5">
                    <span className="text-[11.5px] font-extrabold text-[var(--ink-2)]">{ln.replace('바리락스 ', '')}</span>
                    <LinePrices products={priceOf(ln)} className="text-[10.5px] text-[var(--sub)]" />
                  </div>
                ))}
              </div>
              <div className="mt-2.5 grid gap-1">
                {s.points.map((p) => (
                  <div key={p} className="flex items-start gap-1.5 text-[11px] leading-snug text-[var(--sub)]">
                    <span className="mt-[2px] shrink-0 text-[var(--brand)]"><Icon name="check" size={12} /></span>
                    {p}
                  </div>
                ))}
              </div>
              <div className="mt-2 text-[10.5px] leading-relaxed text-[var(--sub-2)]">
                추천 · {s.who.join(' / ')}
              </div>
            </div>
            {s.img && (
              <figure className="border-t border-[var(--line)] bg-[#0d1116] p-3 md:border-l md:border-t-0">
                <img src={asset(s.img)} alt={`${s.title} 시야 비교`} loading="lazy" className="block w-full rounded-[10px]" />
                <figcaption className="mt-2 text-[10.5px] leading-snug text-white/60">
                  {s.title} 제품 이점 — 근거리 시야와 시선 이동 (바리락스 카탈로그)
                </figcaption>
              </figure>
            )}
          </div>
        </div>
      ))}
      <div className="rounded-[14px] bg-[#eef1f5] p-3.5 text-[11px] leading-relaxed text-[var(--sub)]">
        모든 라인 공통 옵션 — Crizal Sapphire HR +5만 · BlueUV Capture +5만 · 변색 GEN S +20만 · XTRACTIVE +20만* · 아이코드 +10만(Fit)
        · 프리즘 +10만 · 착색 +3만 · 수입 주문 8~9일.
      </div>
    </div>
  )
}


/** 아사히라이트 누진 6종 */
function AsahiProgressivePanel() {
  const rows = [
    ['보웰', '기존 원용 누진에 불편함을 느끼는 고객'],
    ['루쎈 프로', '일상적인 누진 사용 고객'],
    ['모바일 프로', '넓은 원용부와 편안한 중근용 시야를 원하는 고객'],
    ['다스 제니스 프로', '100% 개인 맞춤으로 넓은 시야를 원하는 고객'],
    ['다스 글란츠 프로', '시습관을 반영한 하이엔드 양면 설계'],
    ['다스 로얄 프로', '라이프 스타일을 반영한 최상위 프리미엄'],
  ] as [string, string][]

  return (
    <div className="mt-3 grid gap-3">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(([name, who]) => (
          <div key={name} className="card p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="tag tag-blue">아사히라이트</span>
              <span className="text-[13.5px] font-extrabold">{name}</span>
            </div>
            <div className="mt-2">
              <LinePrices products={PRODUCTS.filter((p) => p.brand === 'asahi' && p.name === name).sort((a, b) => a.index - b.index)} />
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-[var(--sub)]">추천 · {who}</p>
          </div>
        ))}
      </div>
      <div className="rounded-[14px] bg-[#eef1f5] p-3.5 text-[11px] leading-relaxed text-[var(--sub)]">
        공통 옵션 — 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만 · 누진대 9·11·13·15mm · ADD +0.50~+3.50. MPD청광·변색·스핀변색·편광 가격은
        각 제품 안경사 메모와 브랜드 가격표에서 확인하세요.
      </div>
    </div>
  )
}


/** 토니폼 누진 6종 */
function ToniformProgressivePanel() {
  const rows: [string, string, string][] = [
    ['슈퍼토니 S1', 'ST1 · 11/13/15mm', '첫 누진·입문'],
    ['슈퍼토니 S3', 'ST3 · 9/11/13/15mm', '입문·사무'],
    ['슈퍼토니 S5', 'ST5 · 9/11/13/15mm', '사무·독서'],
    ['슈퍼토니 S7', 'ST7 · 9/11/13/15mm', '프리미엄'],
    ['슈퍼토니 S9', 'ST9 · 9/11/13/15mm', '프리미엄'],
    ['듀오슬림', 'DAS · 양면설계 · 9/11/13/15mm', '양면 설계 프리미엄'],
  ]
  return (
    <div className="mt-3 grid gap-3">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(([name, mark, who]) => (
          <div key={name} className="card p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="tag tag-blue">토니폼</span>
              <span className="text-[13.5px] font-extrabold">{name}</span>
            </div>
            <div className="mono mt-1 text-[10.5px] font-semibold text-[var(--sub-2)]">{mark}</div>
            <div className="mt-2">
              <LinePrices products={PRODUCTS.filter((p) => p.brand === 'toniform' && p.name === name).sort((a, b) => a.index - b.index)} />
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-[var(--sub)]">추천 · {who}</p>
          </div>
        ))}
      </div>
      <div className="rounded-[14px] bg-[#eef1f5] p-3.5 text-[11px] leading-relaxed text-[var(--sub)]">
        공통 — ADD +0.75~+3.50 · 블루코팅 +2만 · 일반착색 +3만 · 미러 +5만 · 75파이/커브지정/4Δ 이상 각 +3만. 청광·변색·스핀변색·편광
        가격은 브랜드 가격표의 안경사 메모에서 확인하세요.
      </div>
    </div>
  )
}

function ProgressivePage() {
  const { go } = usePageNav()
  const [brand, setBrand] = useState<'nikon' | 'barilux' | 'asahi' | 'toniform'>('nikon')
  const nikon = useMemo(
    () => byPrice(productEntries(PRODUCTS.filter((p) => p.brand === 'nikon' && p.kind === 'progressive'))),
    [],
  )
  const active = PROGRESSIVE_BRANDS.find((b) => b.key === brand)!

  return (
    <>
      <GuideBanner
        href="#/guide/progressive"
        title="누진 시야폭 비교"
        desc="입문·고급·최고급 설계에서 편하게 보이는 통로 폭과 가장자리 흔들림을 나란히 봅니다."
        icon="target"
      />

      {/* 브랜드 탭 */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="flex w-full gap-1.5 rounded-[14px] border border-[var(--line)] bg-white p-1.5 sm:w-auto">
          {PROGRESSIVE_BRANDS.map((b) => {
            const on = brand === b.key
            return (
              <button
                key={b.key}
                onClick={() => setBrand(b.key)}
                data-brand-tab={b.key}
                className={`focus-ring flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-4 text-[13.5px] font-extrabold transition-colors sm:flex-none ${
                  on ? 'bg-[var(--brand)] text-white' : 'text-[var(--sub)] hover:text-[var(--ink)]'
                }`}
              >
                {b.name}
                {!b.ready && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold ${
                      on ? 'bg-white/20 text-white' : 'bg-[var(--warn-soft)] text-[var(--warn)]'
                    }`}
                  >
                    준비중
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {!active.ready && (
          <span className="text-[11.5px] font-semibold text-[var(--sub-2)] sm:ml-auto">{active.note}</span>
        )}
      </div>

      {brand === 'nikon' ? (
        <>
          <SectionHead
            tag="니콘"
            title="니콘 누진 8라인 · 시야 비교"
            sub="카탈로그 시야 비교 컷으로 라인별 차이를 먼저 보여 주고, 아래 가격 카드에서 굴절률별 금액을 확인하세요."
          />
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {PROGRESSIVE_SHOTS.map((p) => (
              <figure key={p.name} className="card overflow-hidden">
                <img
                  src={asset(p.img)}
                  alt={`${p.name} 시야 비교`}
                  loading="lazy"
                  className="block aspect-[16/9] w-full bg-[#0b0f14] object-cover object-center"
                />
                <figcaption className="p-3">
                  <div className="text-[12.5px] font-extrabold">{p.name}</div>
                  <ul className="mt-1 grid gap-0.5">
                    {p.who.map((w) => (
                      <li key={w} className="flex items-start gap-1 text-[10.5px] leading-snug text-[var(--sub)]">
                        <span className="mt-[2px] shrink-0 text-[var(--brand)]">·</span>
                        {w}
                      </li>
                    ))}
                  </ul>
                </figcaption>
              </figure>
            ))}
          </div>

          <SectionHead
            tag="가격"
            title="니콘 누진 8라인 · 가격순"
            sub={`입문 프레지오 엔트리 ${won(180_000)}에서 씨맥스 얼티밋 Z ${won(2_100_000)}까지. 굴절률 칸을 눌러 가격을 보고 견적으로 담으세요.`}
            right={<span className="mono text-[11px] font-bold text-[var(--sub-2)]">8라인 · 1.50~1.74</span>}
          />
          <div className="mt-3 grid gap-3 lg:grid-cols-2">
            {nikon.map((e, i) => (
              <EntryCard key={e.key} entry={e} rank={String(i + 1).padStart(2, '0')} />
            ))}
          </div>
        </>
      ) : brand === 'barilux' ? (
        <VariluxProgressivePanel />
      ) : brand === 'asahi' ? (
        <AsahiProgressivePanel />
      ) : brand === 'toniform' ? (
        <ToniformProgressivePanel />
      ) : (
        <div className="mt-4 rounded-[20px] border border-dashed border-[var(--line-2)] bg-white p-8 text-center md:p-12">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
            <Icon name="layers" size={22} />
          </span>
          <div className="mt-3 text-[16px] font-extrabold">{active.name} 카탈로그</div>
          <div className="mt-1 text-[13px] font-extrabold text-[var(--warn)]">카탈로그 사진 준비 중 (업데이트 예정)</div>
          <p className="mx-auto mt-2 max-w-[440px] text-[11.5px] leading-relaxed text-[var(--sub)]">
            사진을 찍어 보내주시면 이 틀에 브랜드별 라인업·가격·특징을 그대로 채워 넣습니다. 지금은 니콘 탭에서
            누진 상담을 이어가세요.
          </p>
          <button
            onClick={() => setBrand('nikon')}
            className="btn btn-soft focus-ring mt-4"
          >
            <Icon name="chart" size={15} /> 니콘 누진 가격 보기
          </button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-white p-4">
        <div className="min-w-0">
          <div className="text-[13px] font-extrabold">바리락스 누진도 있습니다</div>
          <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--sub)]">
            바리락스 XR·컴포트 맥스·리버티 3.0·피지오. 브랜드 가격표에서 정상가와 할인가를 함께 봅니다.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button onClick={() => go('#/prices?brand=essilor&kind=progressive')} className="btn btn-ghost btn-sm">
            바리락스 누진
          </button>
        </div>
      </div>
    </>
  )
}

/* -------------------------------- ⑤ 특수렌즈 -------------------------------- */

function SpecialPage() {
  const { go } = usePageNav()
  return (
    <>
      <SectionHead
        tag="비교샷"
        title="특수렌즈 5종"
        sub="손님 앞에서 눌러 바로 보여 주는 순서입니다. 각 카드에서 비교샷과 가격으로 들어갑니다."
      />
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SPECIAL_ITEMS.map((s) => (
          <article key={s.id} className="card flex flex-col overflow-hidden" data-special={s.id}>
            <button onClick={() => go(s.href)} className="focus-ring group relative block aspect-[16/9] w-full overflow-hidden bg-[var(--media)]">
              <img
                src={asset(s.image)}
                alt=""
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
              <span className="absolute left-3 top-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-[var(--brand-ink)]">
                <Icon name={s.icon} size={16} />
              </span>
              <div className="absolute inset-x-3 bottom-2.5">
                <div className="text-[17px] font-extrabold tracking-tight text-white">{s.title}</div>
                <div className="text-[10.5px] font-semibold text-white/80">{s.scene}</div>
              </div>
            </button>
            <div className="flex flex-1 flex-col p-4">
              <div className="flex flex-wrap gap-1">
                {s.chips.map((c) => (
                  <span key={c} className="tag tag-gray">
                    {c}
                  </span>
                ))}
              </div>
              <p className="mt-1.5 text-[11.5px] leading-[1.55] text-[var(--sub)]">{s.desc}</p>
              <div className="mt-auto flex gap-2 pt-3">
                <button onClick={() => go(s.href)} className="btn btn-primary btn-sm focus-ring flex-1">
                  비교샷 보기 <Icon name="right" size={13} />
                </button>
                <button onClick={() => go(s.priceHref)} className="btn btn-ghost btn-sm focus-ring shrink-0">
                  가격
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <SectionHead
        tag="아사히라이트"
        title="방탄렌즈 · Smart All MPD"
        sub="충격에 강한 방탄렌즈와, PC·모바일·드라이브를 한 장으로 쓰는 청광차단+ 렌즈입니다."
      />
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <MiniCard
          name="BANGTAN 방탄렌즈"
          tag="아사히라이트"
          age="1.60 ASP"
          prices={[['1.60', '20만원'], ['고난시', '+2만원']]}
          lines={[
            ['강점', '외부 충격에 강한 내구성'],
            ['코팅', '초발수 코팅 비구면'],
            ['차단', 'UV 99.9% · 블루라이트 차단'],
            ['소재', 'MR · 아사히 인증 포그마킹'],
          ]}
        />
        <MiniCard
          name="Smart All MPD 청광차단+"
          tag="아사히라이트"
          age="드라이브 · PC · 모바일"
          prices={[['1.60 SP', '15만원'], ['1.67 ASP', '20만원']]}
          lines={[
            ['고난시', '1.60 +2만원 · 1.67 +3만원'],
            ['소재', 'MR-8(1.60) · MR-7(1.67)'],
            ['차단', 'HEV 영역까지 차단 · 운전 시 자외선·눈부심'],
            ['마킹', '아사히 인증 포그마킹'],
          ]}
        />
        <div className="card p-4">
          <div className="text-[12.5px] font-extrabold">이런 고객께</div>
          <ul className="mt-2 grid gap-1.5">
            {[
              '야간 눈부심에 민감한 운전자',
              '전자기기 사용량이 많은 고객',
              '안과적 수술을 받은 고객',
            ].map((r) => (
              <li key={r} className="flex items-start gap-1.5 text-[11.5px] leading-snug text-[var(--sub)]">
                <span className="mt-[2px] shrink-0 text-[var(--brand)]"><Icon name="check" size={12} /></span>
                {r}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4 rounded-[16px] bg-[#eef1f5] p-4 text-[11.5px] leading-relaxed text-[var(--sub)]">
        비교샷은 렌즈 효과를 이해하기 위한 근사 시뮬레이션입니다. 실제 착용감·색·두께는 도수, 안테, 제조사 사양에 따라
        달라집니다. 드라이브는 주·야간 대비감도, 가디언은 야간운전 전용으로 구분해 설명하세요.
      </div>
    </>
  )
}
