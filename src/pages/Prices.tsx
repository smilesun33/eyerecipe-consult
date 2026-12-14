import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ALL_PRODUCTS,
  BASIC_GROUPS,
  BASIC_INDICES,
  BASIC_INDICES_ALL,
  BRAND_LIST_PRODUCTS,
  BRANDS,
  DESIGN_LABEL,
  KIND_LABEL,
  PRODUCTS,
  basicProduct,
  brandBy,
  brandName,
  visualOf,
  won,
  type BasicGroup,
  type BrandKey,
  type Kind,
  type Product,
} from '../data/lenses'
import { useStore } from '../lib/store'
import { LensVisual } from '../components/LensVisual'
import { BasicCompare } from '../components/BasicCompare'
import { Icon, Btn, Chip, Seg, Modal, TextInput, Empty } from '../ui'

type Tab = 'basic' | 'brand'
type View = 'card' | 'table'

const KIND_OPTIONS: { value: Kind | 'all'; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'single', label: '단초점' },
  { value: 'progressive', label: '누진' },
  { value: 'office', label: '오피스' },
  { value: 'function', label: '기능성' },
  { value: 'myopia', label: '근시억제' },
]

const INDEX_OPTIONS = [0, 1.5, 1.56, 1.59, 1.6, 1.67, 1.74]

const VIEW_OPTIONS: { value: View; label: string }[] = [
  { value: 'card', label: '사진 카드' },
  { value: 'table', label: '표로 보기' },
]

export default function Prices({ go }: { go: (p: string) => void }) {
  const { settings, setSettings, storePrice, listPrice, setPrice, overrides, toggleQuote, inQuote, quote } = useStore()
  const [tab, setTab] = useState<Tab>('basic')
  const [view, setView] = useState<View>('card')
  const [index, setIndex] = useState(1.6)
  const [brand, setBrand] = useState<BrandKey | 'all'>('all')
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const [indexFilter, setIndexFilter] = useState(0)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [draft, setDraft] = useState('')
  /** 한눈에 비교(카탈로그형 상세표)로 열어 둔 라인업 */
  const [detail, setDetail] = useState<string | null>(null)
  /** 카드를 좌우로 밀어 탭을 넘길 때는 클릭으로 보지 않도록 누른 위치를 기록합니다. */
  const press = useRef({ x: 0, y: 0, moved: false })
  const onCardDown = (e: React.PointerEvent) => {
    press.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const onCardMove = (e: React.PointerEvent) => {
    if (press.current.moved) return
    if (Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 16) press.current.moved = true
  }
  /** 카드 열기 — 스와이프로 넘긴 손가락에는 반응하지 않습니다. */
  const openDetail = (key: string) => {
    if (press.current.moved) return
    setDetail(key)
  }

  useEffect(() => {
    const read = () => {
      const hash = window.location.hash
      const qi = hash.indexOf('?')
      if (qi < 0) return
      const params = new URLSearchParams(hash.slice(qi + 1))
      const t = params.get('tab')
      const b = params.get('brand')
      const k = params.get('kind')
      if (t === 'basic' || t === 'brand') setTab(t)
      // 브랜드·종류로 들어온 링크(가이드·상담에서)는 브랜드 탭으로 엽니다.
      else if (b || k) setTab('brand')
      if (b) {
        if (BRANDS.some((x) => x.key === b)) setBrand(b as BrandKey)
        // 취급하지 않는 브랜드(삭제된 브랜드)로 들어온 링크·옛 캐시는 '전체 브랜드'로 안전하게 되돌립니다.
        else setBrand('all')
      }
      if (k && ['single', 'progressive', 'office', 'function', 'myopia'].includes(k)) setKind(k as Kind)
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  const rows = useMemo(() => {
    const order = BRANDS.map((b) => b.key)
    const ko: Record<Kind, number> = { single: 0, progressive: 1, office: 2, function: 3, myopia: 4 }
    return BRAND_LIST_PRODUCTS.filter((p) => {
      if (brand !== 'all' && p.brand !== brand) return false
      if (kind !== 'all' && p.kind !== kind) return false
      if (indexFilter && p.index !== indexFilter) return false
      if (q.trim()) {
        const needle = q.trim().toLowerCase()
        if (!`${p.name} ${brandBy(p.brand).name} ${p.tags.join(' ')}`.toLowerCase().includes(needle)) return false
      }
      return true
    }).sort((a, b) => order.indexOf(a.brand) - order.indexOf(b.brand) || ko[a.kind] - ko[b.kind] || a.index - b.index)
  }, [brand, kind, indexFilter, q])

  const activeBrand = brand !== 'all' ? brandBy(brand) : null
  const quoteTotal = quote.reduce((s, item) => {
    const p = ALL_PRODUCTS.find((x) => x.id === item.productId)
    return s + (p ? (storePrice(p) ?? 0) * item.qty : 0)
  }, 0)

  const openEdit = (p: Product) => {
    setEditing(p)
    setDraft(String(storePrice(p) ?? p.price ?? ''))
  }

  const saveEdit = () => {
    if (!editing) return
    const n = Number(draft.replace(/[^0-9]/g, ''))
    if (!n) return
    setPrice(editing.id, n)
    setEditing(null)
  }

  const myopiaCount = BRAND_LIST_PRODUCTS.filter((p) => p.kind === 'myopia').length


  /* ------------------------ 기본렌즈 단가표: 선(line)별 ------------------------ */
  const BASIC_SECTIONS = [
    {
      key: 'single',
      tag: '단초점',
      title: '단초점 라인업 8',
      sub: '국산·아사히·마이옵시·씨맥스 INF · 기본 변색(국산 ARION / 아사히 ASAHI-LITE) — 1.50부터 1.74까지',
      groups: BASIC_GROUPS.filter((g) => g.family === 'single'),
      indices: BASIC_INDICES_ALL,
    },
    {
      key: 'function',
      tag: '기능성',
      title: '피로완화 기능성 단초점',
      sub: '니콘 릴랙씨 네오 · BLUV PLUS — 트윈 존 · 눈보호 설계',
      groups: BASIC_GROUPS.filter((g) => g.family === 'function'),
      indices: BASIC_INDICES_ALL,
    },
    {
      key: 'office',
      tag: '실내·오피스',
      title: '니콘 E-Life 실내·오피스',
      sub: '홈&오피스 프로 · 솔테스 와이드 프로 / 네오',
      groups: BASIC_GROUPS.filter((g) => g.family === 'office'),
      indices: BASIC_INDICES_ALL,
    },
    {
      key: 'multi',
      tag: '누진·오피스',
      title: '누진 · 오피스 · 근적외선',
      sub: '누진 입문~프리미엄 · 오피스 · 근적외선 차단',
      groups: BASIC_GROUPS.filter((g) => g.family === 'multi'),
      indices: BASIC_INDICES,
    },
  ]

  const indicesOf = (g: BasicGroup) => g.indices ?? BASIC_INDICES
  const shownIndexOf = (g: BasicGroup) => (indicesOf(g).includes(index) ? index : indicesOf(g)[0])

  const renderBasicCard = (g: BasicGroup) => {
    const idx = shownIndexOf(g)
    const p = basicProduct(g.key, idx)
    const store = p ? storePrice(p) : null
    const picked = p ? inQuote(p.id) : false
    return (
      <article
        key={g.key}
        className="card card-hover group flex cursor-pointer flex-col overflow-hidden"
        data-group={g.key}
        onPointerDown={onCardDown}
        onPointerMove={onCardMove}
        onClick={() => openDetail(g.key)}
      >
        <div className="relative">
          <LensVisual visual={g.visual} label={g.short} rounded="rounded-none" className="aspect-[16/9] w-full" />
          <span className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[10.5px] font-bold text-white/95 backdrop-blur">
            <Icon name="grid" size={11} /> 굴절률 한눈에
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1">
                {g.brandLabel && <span className="tag tag-blue">{g.brandLabel}</span>}
                <span className="text-[10.5px] font-extrabold tracking-[0.06em] text-[var(--sub-2)]">{KIND_LABEL[g.kind]}</span>
              </div>
              <h3 className="mt-1 text-[16px] font-extrabold leading-snug">{g.name}</h3>
            </div>
            <span className="tag shrink-0 tag-gray">
              {DESIGN_LABEL[g.design] || KIND_LABEL[g.kind]}
            </span>
          </div>
          <p className="mt-1.5 text-[12px] leading-[1.55] text-[var(--sub)]">{g.desc}</p>

          {!settings.consultMode && g.extras && (
            <dl className="mt-2 grid gap-[3px] rounded-[10px] bg-[var(--card-2)] px-2.5 py-2">
              {g.extras.map((e) => (
                <div key={e.label} className="flex gap-2 text-[10.5px] leading-snug">
                  <dt className="w-[60px] shrink-0 font-extrabold text-[var(--sub-2)]">{e.label}</dt>
                  <dd className="min-w-0 flex-1 font-semibold text-[var(--sub)]">{e.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-auto pt-3">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10.5px] font-bold text-[var(--sub-2)]">{idx.toFixed(2)} 기준 · 매장 단가</div>
                {p ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      openEdit(p)
                    }}
                    className="focus-ring group/edit mt-0.5 flex items-baseline gap-1.5 rounded-md text-left"
                    title="매장 단가 수정"
                  >
                    <span className="mono text-[22px] font-extrabold leading-none text-[var(--brand)]">{won(store)}</span>
                    <Icon name="edit" size={12} className="text-[var(--sub-2)] opacity-0 transition-opacity group-hover/edit:opacity-100" />
                  </button>
                ) : (
                  <div className="mono mt-0.5 text-[18px] font-extrabold text-[var(--sub-2)]">상담</div>
                )}
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  if (p) toggleQuote(p.id)
                }}
                disabled={!p}
                className={`focus-ring flex h-11 shrink-0 items-center gap-1.5 rounded-[11px] px-4 text-[13px] font-extrabold transition-colors ${
                  picked
                    ? 'bg-[var(--brand)] text-white'
                    : p
                      ? 'bg-[var(--brand-soft)] text-[var(--brand-ink)] hover:bg-[#e3ebf7]'
                      : 'bg-[#f1f2f4] text-[var(--sub-2)]'
                }`}
              >
                <Icon name={picked ? 'check' : 'basket'} size={15} /> {picked ? '담김' : '견적 담기'}
              </button>
            </div>

            <div className="mt-2.5 flex gap-1 border-t border-[var(--line)] pt-2.5" style={{ display: 'grid', gridTemplateColumns: `repeat(${indicesOf(g).length}, minmax(0,1fr))` }}>
              {indicesOf(g).map((i) => {
                const ip = basicProduct(g.key, i)
                const ipPrice = ip ? storePrice(ip) : null
                return (
                  <button
                    key={i}
                    onClick={(e) => {
                      e.stopPropagation()
                      setIndex(i)
                    }}
                    className={`focus-ring rounded-[8px] px-1 py-1.5 text-center transition-colors ${
                      idx === i ? 'bg-[var(--ink)] text-white' : 'text-[var(--sub)] hover:bg-[#f4f5f7]'
                    }`}
                  >
                    <span className={`block text-[10px] font-bold ${idx === i ? 'text-white/70' : 'text-[var(--sub-2)]'}`}>{i.toFixed(2)}</span>
                    <span className={`mono block text-[11.5px] font-extrabold ${idx === i ? 'text-white' : 'text-[var(--ink-2)]'}`}>
                      {g.priceText?.[i] ?? (ipPrice != null ? Math.round(ipPrice / 1000).toLocaleString('ko-KR') : '—')}
                    </span>
                  </button>
                )
              })}
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setDetail(g.key)
              }}
              className="focus-ring mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-[9px] border border-[var(--line-2)] text-[11.5px] font-extrabold text-[var(--sub)] transition-colors hover:border-[var(--brand-2)] hover:text-[var(--brand)]"
              aria-label="굴절률 한눈에 비교"
            >
              <Icon name="grid" size={13} /> 굴절률 {indicesOf(g).length}종 한눈에 비교
              <Icon name="right" size={12} />
            </button>
            {!settings.consultMode && <p className="mt-2 line-clamp-2 text-[10.5px] leading-snug text-[var(--sub-2)]">안경사 · {g.memo}</p>}
          </div>
        </div>
      </article>
    )
  }

  const renderBasicTable = (groups: BasicGroup[], cols: number[]) => (
    <div className="mt-2.5 overflow-hidden rounded-[16px] border border-[var(--line)] bg-white">
      <div className="scroll-hint overflow-x-auto thin-scroll">
        <table className="tbl">
          <thead>
            <tr>
              <th style={{ minWidth: 168 }}>구성</th>
              <th className="hidden xl:table-cell">손님께 이렇게 설명</th>
              {cols.map((i) => (
                <th key={i} className="whitespace-nowrap" style={{ width: 96, textAlign: 'right' }}>
                  {i.toFixed(2)}
                </th>
              ))}
              <th style={{ width: 104 }} />
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => {
              const idx = shownIndexOf(g)
              const p = basicProduct(g.key, idx)
              return (
                <tr key={g.key}>
                  <td>
                    <div className="flex flex-wrap items-center gap-1">
                      {g.brandLabel && <span className="tag tag-blue">{g.brandLabel}</span>}
                      <button
                        onClick={() => setDetail(g.key)}
                        className="focus-ring rounded text-left text-[13px] font-extrabold underline-offset-2 hover:text-[var(--brand)] hover:underline"
                        title="굴절률 한눈에 비교"
                      >
                        {g.name}
                      </button>
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-1">
                      <span className="tag tag-gray">{KIND_LABEL[g.kind]}</span>
                      {!settings.consultMode && DESIGN_LABEL[g.design] && <span className="tag tag-gray">{DESIGN_LABEL[g.design]}</span>}
                    </div>
                  </td>
                  <td className="hidden xl:table-cell">
                    <span className="text-[11.5px] leading-snug text-[var(--sub)]">{g.desc}</span>
                  </td>
                  {cols.map((i) => {
                    const ip = basicProduct(g.key, i)
                    const price = ip ? storePrice(ip) : null
                    return (
                      <td key={i} className="text-right">
                        {ip ? (
                          <button
                            onClick={() => openEdit(ip)}
                            className={`mono focus-ring whitespace-nowrap rounded-md px-1 text-[12.5px] font-extrabold ${
                              idx === i ? 'text-[var(--brand)]' : 'text-[var(--ink-2)]'
                            }`}
                            title="매장 단가 수정"
                          >
                            {won(price)}
                          </button>
                        ) : (
                          <span className="text-[12px] text-[var(--sub-2)]">—</span>
                        )}
                      </td>
                    )
                  })}
                  <td>
                    <button
                      onClick={() => p && toggleQuote(p.id)}
                      disabled={!p}
                      className={`focus-ring flex h-8 w-full items-center justify-center gap-1 whitespace-nowrap rounded-full text-[10.5px] font-bold ${
                        p && inQuote(p.id) ? 'bg-[var(--brand)] text-white' : 'border border-[var(--line-2)] text-[var(--sub)]'
                      }`}
                    >
                      <Icon name={p && inQuote(p.id) ? 'check' : 'basket'} size={12} /> {p && inQuote(p.id) ? '담김' : `${idx.toFixed(2)} 담기`}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 md:px-7 md:py-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">LENS PRICE</div>
          <h1 className="h1 mt-1">{tab === 'basic' ? '기본렌즈 단가표' : '브랜드별 렌즈 가격표'}</h1>
          <p className="lead mt-2 max-w-[680px]">
            {tab === 'basic'
              ? '매장 기본 단가표입니다. 라인업을 누르면 카탈로그처럼 굴절률·설계별 가격과 특징을 가로로 나란히 비교합니다. 가격을 눌러 우리 매장 단가로 고쳐 쓰면 됩니다.'
              : settings.consultMode
                ? '매장 판매가 기준으로 안내합니다. 도수·코팅·옵션에 따라 달라질 수 있습니다.'
                : '2026-12-13 카탈로그 가격표의 정상가입니다. 할인율을 정하면 할인가(매장가)를 자동 계산하고, 품목별로 직접 입력한 값이 있으면 그 값이 우선합니다.'}
          </p>
        </div>
      </div>

      {/* tabs */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="flex w-full gap-1.5 rounded-[14px] border border-[var(--line)] bg-white p-1.5 sm:w-auto">
          <button
            onClick={() => setTab('basic')}
            data-tab="basic"
            className={`focus-ring flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-4 text-[13.5px] font-extrabold transition-colors sm:flex-none ${
              tab === 'basic' ? 'bg-[var(--brand)] text-white' : 'text-[var(--sub)] hover:text-[var(--ink)]'
            }`}
          >
            <Icon name="grid" size={15} /> 기본렌즈 단가표
          </button>
          <button
            onClick={() => setTab('brand')}
            data-tab="brand"
            className={`focus-ring flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] px-4 text-[13.5px] font-extrabold transition-colors sm:flex-none ${
              tab === 'brand' ? 'bg-[var(--brand)] text-white' : 'text-[var(--sub)] hover:text-[var(--ink)]'
            }`}
          >
            <Icon name="chart" size={15} /> 브랜드 가격표
          </button>
        </div>
        <div className="w-full sm:ml-auto sm:w-auto">
          <Seg value={view} onChange={setView} options={VIEW_OPTIONS} label="보기 방식" className="w-full sm:w-auto [&>button]:flex-1 sm:[&>button]:flex-none" />
        </div>
      </div>

      {tab === 'brand' && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[16px] border border-[var(--line)] bg-white p-3">
          <span className="text-[12px] font-extrabold text-[var(--sub)]">할인율</span>
          <div className="flex flex-wrap gap-1.5">
            {[0, 10, 20, 30, 40, 50].map((d) => (
              <Chip key={d} brand on={settings.discount === d} onClick={() => setSettings({ ...settings, discount: d })}>
                {d}%
              </Chip>
            ))}
          </div>
          <span className="text-[11.5px] text-[var(--sub-2)]">
            정상가에서 이 비율만큼 뺀 할인가(매장가)를 함께 보여 줍니다 · 최대 50%
          </span>
        </div>
      )}

      {tab === 'basic' ? (
        <>
          {/* index picker */}
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[16px] border border-[var(--line)] bg-white p-3">
            <span className="text-[12px] font-extrabold text-[var(--sub)]">보는 굴절률</span>
            <div className="flex flex-wrap gap-1.5">
              {BASIC_INDICES.map((i) => (
                <Chip key={i} brand on={index === i} onClick={() => setIndex(i)}>
                  {i.toFixed(2)}
                </Chip>
              ))}
            </div>
            <span className="text-[11.5px] text-[var(--sub-2)]">
              1.50·1.56·1.60 여벌 재고 · 1.67·1.74 주문 가공(2~3일)
            </span>
            <span className="text-[11.5px] text-[var(--sub)] sm:ml-auto">
              단초점 8 · 기능성 3 · 오피스 3 · 누진·오피스 5
            </span>
          </div>
          <div className="mt-2 flex items-start gap-2 rounded-[12px] bg-[var(--warn-soft)] px-3.5 py-2.5 text-[11.5px] leading-snug text-[var(--warn)]">
            <Icon name="info" size={14} className="mt-[1px] shrink-0" />
            <span>금액은 매장 판매 단가(코팅·가공·부가세 포함)입니다. 카드의 금액을 눌러 고치면 이 브라우저에 저장되고, 설정의 ‘가격 초기화’로 되돌릴 수 있습니다.</span>
          </div>

          {BASIC_SECTIONS.map((sec) => (
            <section key={sec.key} className="mt-6">
              <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="tag tag-blue">{sec.tag}</span>
                    <h2 className="text-[16px] font-extrabold tracking-tight">{sec.title}</h2>
                  </div>
                  <p className="mt-1 text-[11.5px] text-[var(--sub)]">{sec.sub}</p>
                  <p className="mt-1 flex items-center gap-1 text-[11px] font-bold text-[var(--brand)]">
                    <Icon name="grid" size={12} /> 라인업을 누르면 굴절률별 가격·특징을 한눈에 비교합니다
                  </p>
                </div>
                <span className="mono text-[11px] font-bold text-[var(--sub-2)]">{sec.groups.length}종</span>
              </div>
              {view === 'card' ? (
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{sec.groups.map(renderBasicCard)}</div>
              ) : (
                renderBasicTable(sec.groups, sec.indices)
              )}
            </section>
          ))}

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--sub)]">
            <span>
              값은 <b className="text-[var(--ink)]">매장 판매 단가</b>입니다. 부가세·코팅(하드·AR)·가공비 포함.
            </span>
            <span className="text-[var(--sub-2)]">가격을 눌러 고친 값은 이 브라우저에 저장됩니다.</span>
            {Object.keys(overrides).length > 0 && <span className="tag tag-ok">직접 입력 {Object.keys(overrides).length}건</span>}
          </div>
          <div className="mt-2 text-[10.5px] leading-relaxed text-[var(--sub-2)]">
            니콘 기능성·오피스·씨맥스 INF 금액은 SEE+UV 또는 ECC 기준표를 매장 단가로 옮긴 값입니다. PURE BLUE UV·미러·변색·편광 등 옵션 가격은 카드의 안내를 확인하세요. * 표시(1.74·일부 코팅)는 태국 주문 8~9일입니다.
          </div>
        </>
      ) : (
        <>
          {/* brand strip */}
          <div className="-mx-4 overflow-x-clip md:mx-0"><div className="scroll-hint scroll-hint-on-bg mt-4 overflow-x-auto px-4 pb-1 md:px-0">
            <div className="flex gap-1.5">
              <Chip on={brand === 'all'} onClick={() => setBrand('all')}>
                전체 브랜드
              </Chip>
              {BRANDS.map((b) => (
                <Chip key={b.key} brand on={brand === b.key} onClick={() => setBrand(b.key)}>
                  {b.name}
                </Chip>
              ))}
            </div>
          </div>
          </div>

          {activeBrand && (
            <div className="card mt-3 flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[16px] font-extrabold">{activeBrand.name}</span>
                  <span className="text-[11px] font-bold text-[var(--sub-2)]">{activeBrand.en}</span>
                  {activeBrand.pending ? (
                    <span className="tag tag-warn">준비 중</span>
                  ) : (
                    <>
                      <span className="tag tag-blue">{activeBrand.tier}</span>
                      {activeBrand.country && <span className="tag tag-gray">{activeBrand.country}</span>}
                    </>
                  )}
                </div>
                <div className="mt-1 text-[11.5px] text-[var(--sub)]">{activeBrand.line}</div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-[var(--sub)]">
                {activeBrand.points.map((p) => (
                  <span key={p} className="flex items-center gap-1">
                    <Icon name="check" size={12} className="text-[var(--brand)]" /> {p}
                  </span>
                ))}
              </div>
              <div className="shrink-0 text-[10.5px] text-[var(--sub-2)]">{activeBrand.pending ? activeBrand.source : `출처 · ${activeBrand.source}`}</div>
            </div>
          )}

          {/* filters */}
          <>
          <div className="mt-4 flex flex-wrap items-center gap-2.5 rounded-[16px] border border-[var(--line)] bg-white p-3">
            <Seg value={kind} onChange={setKind} options={KIND_OPTIONS} label="렌즈 종류" />
            <div className="flex flex-wrap gap-1.5">
              <Chip on={indexFilter === 0} onClick={() => setIndexFilter(0)}>
                굴절률 전체
              </Chip>
              {INDEX_OPTIONS.filter(Boolean).map((i) => (
                <Chip key={i} on={indexFilter === i} onClick={() => setIndexFilter(i as number)}>
                  {i.toFixed(2)}
                </Chip>
              ))}
            </div>
            <div className="relative w-full xl:ml-auto xl:w-[220px]">
              <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sub-2)]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="제품명·특징 검색"
                className="h-11 w-full rounded-[11px] border border-[var(--line-2)] bg-white pl-9 pr-3 text-[13px] font-medium outline-none focus:border-[var(--brand-2)] focus:ring-4 focus:ring-[rgba(31,78,140,.08)]"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11.5px] text-[var(--sub)]">
            <span>
              총 <b className="text-[var(--ink)]">{rows.length}</b>개 품목
            </span>
            <span className="text-[var(--sub-2)]">
              {settings.discount > 0 ? `정상가 → 할인 ${settings.discount}%` : '2026-12-13 카탈로그 정상가'} · 근시억제는 정찰가
            </span>
            <button
              onClick={() => go(`#/compare?${brand !== 'all' ? `brand=${brand}&` : ''}${kind !== 'all' ? `kind=${kind}` : ''}`)}
              className="focus-ring flex items-center gap-1 rounded-full bg-[var(--ink)] px-3 py-1 text-[11.5px] font-bold text-white"
              data-compare-entry="brand"
            >
              <Icon name="grid" size={13} /> 2종 나란히 비교
            </button>
            {kind === 'myopia' && (
              <button onClick={() => go('#/guide/myopia')} className="focus-ring flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-3 py-1 text-[11.5px] font-bold text-[var(--brand-ink)]">
                <Icon name="layers" size={13} /> 근시억제 원리 비교샷 보기
              </button>
            )}
          </div>
          </>

          {view === 'card' ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="brand-cards">
              {rows.map((p) => {
                const b = brandBy(p.brand)
                const store = storePrice(p)
                const list = listPrice(p)
                const picked = inQuote(p.id)
                return (
                  <article key={p.id} className={`card flex overflow-hidden ${picked ? 'border-[var(--brand)]' : ''}`} data-id={p.id}>
                    <LensVisual visual={visualOf(p)} rounded="rounded-none" className="w-[118px] shrink-0 self-stretch sm:w-[132px]" />
                    <div className="flex min-w-0 flex-1 flex-col p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold tracking-wide text-[var(--brand)]">{b.name}</span>
                        <span className="tag tag-gray">{p.index.toFixed(2)}</span>
                      </div>
                      <div className="mt-0.5 line-clamp-2 text-[14.5px] font-extrabold leading-snug">{p.name}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <span className="tag tag-blue">{KIND_LABEL[p.kind]}</span>
                        {p.design && DESIGN_LABEL[p.design] && <span className="tag tag-gray">{DESIGN_LABEL[p.design]}</span>}
                        {p.tags.filter((t) => t !== KIND_LABEL[p.kind]).slice(0, 1).map((t) => (
                          <span key={t} className="tag tag-gray">
                            {t}
                          </span>
                        ))}
                        {overrides[p.id] != null && <span className="tag tag-ok">직접 입력</span>}
                      </div>

                      <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
                        <div className="min-w-0">
                          {list != null && (settings.discount > 0 || list !== store) && (
                            <div className="flex items-baseline gap-1">
                              <span className="text-[10px] font-bold text-[var(--sub-2)]">정상가</span>
                              <span
                                className={`mono whitespace-nowrap text-[10.5px] font-semibold text-[var(--sub-2)] ${
                                  list != null && list !== store ? 'line-through' : ''
                                }`}
                              >
                                {won(list ?? store)}
                              </span>
                            </div>
                          )}
                          <div className="mt-0.5 flex items-baseline gap-1">
                            <span className="text-[10px] font-bold text-[var(--sub-2)]">{list != null && settings.discount > 0 ? '할인가' : '매장가'}</span>
                            <button onClick={() => openEdit(p)} className="mono focus-ring block whitespace-nowrap rounded-md text-[17px] font-extrabold leading-none text-[var(--brand)]" title="가격 수정">
                              {won(store)}
                            </button>
                          </div>
                        </div>
                        <button
                          onClick={() => toggleQuote(p.id)}
                          className={`focus-ring flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] px-3 text-[12px] font-extrabold ${
                            picked ? 'bg-[var(--brand)] text-white' : 'border border-[var(--line-2)] text-[var(--sub)] hover:text-[var(--ink)]'
                          }`}
                        >
                          <Icon name={picked ? 'check' : 'basket'} size={14} /> {picked ? '담김' : '비교'}
                        </button>
                      </div>
                      {p.kind === 'myopia' && (
                        <button onClick={() => go('#/guide/myopia')} className="focus-ring mt-1.5 flex items-center gap-1 text-[11px] font-bold text-[var(--brand)]">
                          <Icon name="layers" size={12} /> 근시억제 원리 보기
                        </button>
                      )}
                      {!settings.consultMode && <p className="mt-1.5 line-clamp-1 text-[10px] leading-snug text-[var(--sub-2)]">{p.memo}</p>}
                    </div>
                  </article>
                )
              })}
              {rows.length === 0 && <div className="sm:col-span-2 xl:col-span-3"><Empty title="조건에 맞는 렌즈가 없습니다" body="브랜드·종류·굴절률 필터를 풀어 보세요." /></div>}
            </div>
          ) : (
            <div className="mt-3 overflow-hidden rounded-[16px] border border-[var(--line)] bg-white">
              <div className="scroll-hint max-h-[calc(100svh-300px)] overflow-auto thin-scroll">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th style={{ width: 104 }}>브랜드</th>
                      <th>제품</th>
                      <th className="hidden lg:table-cell" style={{ width: 108 }}>구분</th>
                      <th style={{ width: 64 }}>굴절률</th>
                      {settings.discount > 0 && <th className="hidden lg:table-cell" style={{ width: 112, textAlign: 'right' }}>정상가</th>}
                      <th style={{ width: 116, textAlign: 'right' }}>{settings.discount > 0 ? '할인가' : '매장가'}</th>
                      {!settings.consultMode && <th className="hidden xl:table-cell" style={{ width: 200 }}>안경사 메모</th>}
                      <th style={{ width: 96 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((p) => {
                      const b = brandBy(p.brand)
                      const store = storePrice(p)
                      const list = listPrice(p)
                      const picked = inQuote(p.id)
                      return (
                        <tr key={p.id} data-picked={picked}>
                          <td>
                            <div className="text-[12.5px] font-extrabold">{b.name}</div>
                            <div className="text-[10px] font-semibold text-[var(--sub-2)]">{b.en}</div>
                          </td>
                          <td>
                            <div className="text-[13px] font-bold">{p.name}</div>
                            <div className="mt-0.5 flex flex-wrap gap-1">
                              {p.tags
                                .filter((t) => t !== KIND_LABEL[p.kind])
                                .slice(0, 3)
                                .map((t) => (
                                  <span key={t} className="tag tag-gray">
                                    {t}
                                  </span>
                                ))}
                              {overrides[p.id] != null && <span className="tag tag-ok">직접 입력</span>}
                            </div>
                          </td>
                          <td className="hidden lg:table-cell">
                            <span className="text-[12px] font-semibold text-[var(--sub)]">{KIND_LABEL[p.kind]}</span>
                            {p.design && <span className="ml-1 text-[10.5px] text-[var(--sub-2)]">{DESIGN_LABEL[p.design]}</span>}
                          </td>
                          <td className="mono text-[12.5px] font-bold">{p.index.toFixed(2)}</td>
                          {settings.discount > 0 && (
                            <td className="mono hidden text-right text-[12px] text-[var(--sub)] line-through lg:table-cell">
                              {list != null ? won(list) : '—'}
                            </td>
                          )}
                          <td className="text-right">
                            <button
                              onClick={() => openEdit(p)}
                              className="mono group inline-flex items-center gap-1 text-[13.5px] font-extrabold text-[var(--brand)]"
                              title="매장가 수정"
                            >
                              {won(store)}
                              <Icon name="edit" size={12} className="opacity-0 transition-opacity group-hover:opacity-60" />
                            </button>
                          </td>
                          {!settings.consultMode && (
                            <td className="hidden xl:table-cell">
                              <span className="text-[11.5px] leading-snug text-[var(--sub)]">{p.memo}</span>
                            </td>
                          )}
                          <td>
                            <div className="flex justify-end">
                              <button
                                onClick={() => toggleQuote(p.id)}
                                className={`focus-ring inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11.5px] font-bold ${
                                  picked ? 'bg-[var(--brand)] text-white' : 'border border-[var(--line-2)] text-[var(--sub)] hover:text-[var(--ink)]'
                                }`}
                              >
                                <Icon name={picked ? 'check' : 'basket'} size={13} /> {picked ? '담김' : '비교'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {rows.length === 0 && <Empty title="조건에 맞는 렌즈가 없습니다" body="브랜드·종류·굴절률 필터를 풀어 보세요." />}
              </div>
            </div>
          )}

          <div className="mt-6 grid gap-3 md:grid-cols-3">
            <div className="card p-4">
              <div className="text-[11px] font-bold text-[var(--sub-2)]">등록 품목</div>
              <div className="mono mt-1 text-[19px] font-extrabold">{BRAND_LIST_PRODUCTS.length}개</div>
              <div className="mt-1 text-[11px] text-[var(--sub)]">{BRANDS.length}개 브랜드 · 근시억제 {myopiaCount}종</div>
            </div>
            <div className="card p-4">
              <div className="text-[11px] font-bold text-[var(--sub-2)]">매장가 직접 입력</div>
              <div className="mono mt-1 text-[19px] font-extrabold text-[var(--brand)]">{Object.keys(overrides).length}개</div>
              <div className="mt-1 text-[11px] text-[var(--sub)]">입력값은 이 브라우저에 저장됩니다</div>
            </div>
            <div className="card p-4">
              <div className="text-[11px] font-bold text-[var(--sub-2)]">가격 기준</div>
              <div className="mt-1 text-[11.5px] leading-relaxed text-[var(--sub)]">
                2026-12-13에 받은 카탈로그 가격표(니콘 · 바리락스 · 아사히라이트 · 토니폼)만 실었습니다. 표시가는 정상가이고, 위 할인율을 정하면 할인가(매장가)를 자동 계산합니다. 기본 단가표에서 그대로 가져온 니콘·아사히라이트 품목은 이미 매장가라 할인율을 적용하지 않고, 근시억제(스텔리스트·프리벤시아)는 정찰가 그대로입니다.
              </div>
            </div>
          </div>
        </>
      )}

      {/* 카탈로그형 상세 비교 (한눈에 보기) */}
      <BasicCompare group={BASIC_GROUPS.find((g) => g.key === detail) ?? null} onClose={() => setDetail(null)} />

      {/* quote bar */}
      {quote.length > 0 && (
        <div className="fixed inset-x-3 bottom-[76px] z-30 md:inset-x-auto md:right-6 md:bottom-6 md:w-[360px]">
          <div className="rise flex items-center justify-between gap-3 rounded-[16px] bg-[var(--ink)] px-4 py-3 text-white shadow-[var(--shadow-lg)]">
            <div>
              <div className="text-[10.5px] font-bold text-white/60">견적 {quote.length}개 · 매장가 합계</div>
              <div className="mono text-[16px] font-extrabold">{won(quoteTotal)}</div>
            </div>
            <Btn size="sm" className="!bg-white !text-[var(--ink)]" onClick={() => window.dispatchEvent(new Event('er:open-quote'))}>
              비교 보기
              <Icon name="right" size={14} />
            </Btn>
          </div>
        </div>
      )}

      {/* edit modal */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="매장 판매가 입력">
        {editing && (
          <div>
            <div className="text-[11.5px] font-bold text-[var(--sub-2)]">
              {brandName(editing)} · {KIND_LABEL[editing.kind]} · {editing.index.toFixed(2)}
            </div>
            <div className="mt-1 text-[15px] font-extrabold">{editing.name}</div>
            <div className="mt-1 text-[12px] text-[var(--sub)]">
              {editing.net
                ? '기본 단가표의 값이 곧 매장 판매 단가입니다.'
                : editing.fixed
                  ? `근시억제 정찰가 ${won(editing.price)} · 자동 할인 없이 이 값을 씁니다.`
                  : `정상가 ${won(editing.price)}`}
            </div>
            <div className="mt-4">
              <TextInput value={draft} onChange={setDraft} inputMode="numeric" placeholder="예: 215000" />
              <div className="mt-2 text-[11.5px] text-[var(--sub-2)]">
                {editing.net || editing.fixed
                  ? '입력한 값이 이 품목의 매장 단가로 저장됩니다.'
                  : `할인율 ${settings.discount}% 적용 시 ${won(Math.round(((editing.price ?? 0) * (1 - settings.discount / 100)) / 1000) * 1000)}입니다.`}
              </div>
            </div>
            {!settings.consultMode && <div className="mt-3 rounded-[10px] bg-[#fafbfc] p-3 text-[11.5px] leading-relaxed text-[var(--sub)]">안경사 메모 · {editing.memo}</div>}
            <div className="mt-5 flex justify-between">
              <Btn
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPrice(editing.id, null)
                  setEditing(null)
                }}
              >
                <Icon name="refresh" size={14} /> 기본값으로
              </Btn>
              <div className="flex gap-2">
                <Btn variant="ghost" size="sm" onClick={() => setEditing(null)}>
                  취소
                </Btn>
                <Btn size="sm" onClick={saveEdit}>
                  저장
                </Btn>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* 근시억제 안내 */}
      {tab === 'brand' && kind === 'myopia' && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-white p-4">
          <div className="min-w-0">
            <div className="text-[13px] font-extrabold">근시억제 렌즈는 원리부터 설명하세요</div>
            <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--sub)]">
              일반 단초점은 주변부가 망막 뒤에 맺혀 진행을 자극하고, 근시억제는 주변부를 망막 앞에 맺히게 해 진행을 늦춥니다.
            </p>
          </div>
          <Btn size="sm" onClick={() => go('#/guide/myopia')}>
            <Icon name="layers" size={15} /> 원리 비교샷
          </Btn>
        </div>
      )}
    </div>
  )
}
