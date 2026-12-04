import { useEffect, useMemo, useState } from 'react'
import { BRANDS, KIND_LABEL, PRODUCTS, won, type BrandKey, type Kind, type Product } from '../data/lenses'
import { useStore } from '../lib/store'
import { Icon, Btn, Chip, Seg, Modal, TextInput, Switch, Stat, Empty } from '../ui'

const KIND_OPTIONS: { value: Kind | 'all'; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'single', label: '단초점' },
  { value: 'progressive', label: '누진' },
  { value: 'office', label: '오피스' },
  { value: 'function', label: '기능성' },
]

const INDEX_OPTIONS = [0, 1.56, 1.6, 1.67, 1.74]

export default function Prices({ go }: { go: (p: string) => void }) {
  const { settings, setSettings, storePrice, listPrice, setPrice, overrides, toggleQuote, inQuote, quote } = useStore()
  const [brand, setBrand] = useState<BrandKey | 'all'>('all')
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const [index, setIndex] = useState(0)
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    const read = () => {
      const hash = window.location.hash
      const qi = hash.indexOf('?')
      if (qi < 0) return
      const params = new URLSearchParams(hash.slice(qi + 1))
      const b = params.get('brand')
      const k = params.get('kind')
      if (b && BRANDS.some((x) => x.key === b)) setBrand(b as BrandKey)
      if (k && ['single', 'progressive', 'office', 'function'].includes(k)) setKind(k as Kind)
    }
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  const rows = useMemo(() => {
    const order = BRANDS.map((b) => b.key)
    const ko: Record<Kind, number> = { single: 0, progressive: 1, office: 2, function: 3 }
    return PRODUCTS.filter((p) => {
      if (brand !== 'all' && p.brand !== brand) return false
      if (kind !== 'all' && p.kind !== kind) return false
      if (index && p.index !== index) return false
      if (q.trim()) {
        const needle = q.trim().toLowerCase()
        if (!`${p.name} ${BRANDS.find((b) => b.key === p.brand)?.name} ${p.tags.join(' ')}`.toLowerCase().includes(needle)) return false
      }
      return true
    }).sort((a, b) => order.indexOf(a.brand) - order.indexOf(b.brand) || ko[a.kind] - ko[b.kind] || a.index - b.index)
  }, [brand, kind, index, q])

  const activeBrand = brand !== 'all' ? BRANDS.find((b) => b.key === brand) : null
  const quoteTotal = quote.reduce((s, item) => {
    const p = PRODUCTS.find((x) => x.id === item.productId)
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

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 md:px-7 md:py-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">BRAND PRICE</div>
          <h1 className="h1 mt-1">브랜드별 렌즈 가격표</h1>
          <p className="lead mt-2 max-w-[640px]">
            {settings.consultMode
              ? '매장 판매가 기준으로 안내합니다. 도수·코팅·옵션에 따라 달라질 수 있습니다.'
              : '권장소비자가 기준으로 매장가를 자동 계산합니다. 품목별로 직접 입력하면 그 값이 우선합니다.'}
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-full border border-[var(--line-2)] bg-white px-3 py-2">
          <span className="text-[11.5px] font-bold text-[var(--sub)]">상담 모드</span>
          <Switch on={settings.consultMode} onChange={(v) => setSettings({ ...settings, consultMode: v })} label="상담 모드" />
        </div>
      </div>

      {/* brand strip */}
      <div className="mt-5 -mx-4 overflow-x-auto px-4 pb-1 no-scrollbar md:mx-0 md:px-0">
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

      {activeBrand && (
        <div className="card mt-3 flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[16px] font-extrabold">{activeBrand.name}</span>
              <span className="text-[11px] font-bold text-[var(--sub-2)]">{activeBrand.en}</span>
              <span className="tag tag-blue">{activeBrand.tier}</span>
              <span className="tag tag-gray">{activeBrand.country}</span>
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
          <div className="shrink-0 text-[10.5px] text-[var(--sub-2)]">출처 · {activeBrand.source}</div>
        </div>
      )}

      {/* filters */}
      <div className="mt-4 flex flex-col gap-3 rounded-[16px] border border-[var(--line)] bg-white p-3 md:flex-row md:items-center">
        <Seg value={kind} onChange={setKind} options={KIND_OPTIONS} label="렌즈 종류" />
        <div className="flex flex-wrap gap-1.5">
          <Chip on={index === 0} onClick={() => setIndex(0)}>
            굴절률 전체
          </Chip>
          {INDEX_OPTIONS.filter(Boolean).map((i) => (
            <Chip key={i} on={index === i} onClick={() => setIndex(i as number)}>
              {i.toFixed(2)}
            </Chip>
          ))}
        </div>
        <div className="relative md:ml-auto md:w-[240px]">
          <Icon name="search" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--sub-2)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="제품명·특징 검색"
            className="h-10 w-full rounded-[11px] border border-[var(--line-2)] bg-white pl-9 pr-3 text-[13px] font-medium outline-none focus:border-[var(--brand-2)] focus:ring-4 focus:ring-[rgba(31,78,140,.08)]"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--sub)]">
        <span>
          총 <b className="text-[var(--ink)]">{rows.length}</b>개 품목
        </span>
        <span className="text-[var(--sub-2)]">기본 할인율 {settings.discount}%</span>
        <span className="text-[var(--sub-2)]">값이 비어 있는 품목은 본사 가격표 확인 후 입력하세요.</span>
      </div>

      {/* table (desktop) */}
      <div className="mt-3 hidden overflow-hidden rounded-[16px] border border-[var(--line)] bg-white md:block">
        <div className="max-h-[calc(100svh-260px)] overflow-auto thin-scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 96 }}>브랜드</th>
                <th>제품</th>
                <th style={{ width: 118 }}>구분</th>
                <th style={{ width: 70 }}>굴절률</th>
                {!settings.consultMode && <th style={{ width: 118, textAlign: 'right' }}>권장소비자가</th>}
                <th style={{ width: 130, textAlign: 'right' }}>매장가</th>
                {!settings.consultMode && <th style={{ width: 210 }}>안경사 메모</th>}
                <th style={{ width: 132 }} />
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const b = BRANDS.find((x) => x.key === p.brand)!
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
                        {p.tags.slice(0, 3).map((t) => (
                          <span key={t} className="tag tag-gray">
                            {t}
                          </span>
                        ))}
                        {overrides[p.id] != null && <span className="tag tag-ok">직접 입력</span>}
                      </div>
                    </td>
                    <td>
                      <span className="text-[12px] font-semibold text-[var(--sub)]">{KIND_LABEL[p.kind]}</span>
                      {p.design && <span className="ml-1 text-[10.5px] text-[var(--sub-2)]">{p.design === 'spherical' ? '구면' : p.design === 'aspheric' ? '비구면' : p.design === 'double' ? '양면' : '프리폼'}</span>}
                    </td>
                    <td className="mono text-[12.5px] font-bold">{p.index.toFixed(2)}</td>
                    {!settings.consultMode && <td className="mono text-right text-[12px] text-[var(--sub)]">{won(list)}</td>}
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
                      <td>
                        <span className="text-[11.5px] leading-snug text-[var(--sub)]">{p.memo}</span>
                      </td>
                    )}
                    <td>
                      <div className="flex justify-end gap-1.5">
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

      {/* cards (mobile) */}
      <div className="mt-3 grid gap-2 md:hidden">
        {rows.map((p) => {
          const b = BRANDS.find((x) => x.key === p.brand)!
          const store = storePrice(p)
          const list = listPrice(p)
          const picked = inQuote(p.id)
          return (
            <div key={p.id} className={`card p-4 ${picked ? 'border-[var(--brand)]' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10.5px] font-extrabold text-[var(--sub-2)]">{b.name} · {KIND_LABEL[p.kind]}</div>
                  <div className="mt-0.5 text-[14px] font-extrabold leading-snug">{p.name}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <span className="tag tag-gray">{p.index.toFixed(2)}</span>
                    {p.tags.slice(0, 2).map((t) => (
                      <span key={t} className="tag tag-blue">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <button onClick={() => openEdit(p)} className="mono text-[16px] font-extrabold text-[var(--brand)]">
                    {won(store)}
                  </button>
                  {!settings.consultMode && <div className="mono text-[10.5px] text-[var(--sub-2)] line-through">{won(list)}</div>}
                </div>
              </div>
              {!settings.consultMode && <div className="mt-2 text-[11.5px] leading-snug text-[var(--sub)]">{p.memo}</div>}
              <button
                onClick={() => toggleQuote(p.id)}
                className={`mt-2.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] text-[12.5px] font-bold ${
                  picked ? 'bg-[var(--brand)] text-white' : 'bg-[#f1f2f4] text-[var(--sub)]'
                }`}
              >
                <Icon name={picked ? 'check' : 'basket'} size={14} /> {picked ? '견적에 담김' : '견적 비교에 담기'}
              </button>
            </div>
          )
        })}
        {rows.length === 0 && <Empty title="조건에 맞는 렌즈가 없습니다" />}
      </div>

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
              {BRANDS.find((b) => b.key === editing.brand)?.name} · {KIND_LABEL[editing.kind]}
            </div>
            <div className="mt-1 text-[15px] font-extrabold">{editing.name}</div>
            <div className="mt-1 text-[12px] text-[var(--sub)]">
              굴절률 {editing.index} · 권장소비자가 {won(editing.price)}
            </div>
            <div className="mt-4">
              <TextInput value={draft} onChange={setDraft} inputMode="numeric" placeholder="예: 215000" />
              <div className="mt-2 text-[11.5px] text-[var(--sub-2)]">
                기본 할인율 {settings.discount}% 적용 시 {won(Math.round(((editing.price ?? 0) * (1 - settings.discount / 100)) / 1000) * 1000)}입니다.
              </div>
            </div>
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

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <div className="card p-4">
          <Stat label="등록 품목" value={PRODUCTS.length} unit="개" />
          <div className="mt-1 text-[11px] text-[var(--sub)]">8개 브랜드 · 단초점·누진·오피스·기능성</div>
        </div>
        <div className="card p-4">
          <Stat label="매장가 직접 입력" value={Object.keys(overrides).length} unit="개" tone="brand" />
          <div className="mt-1 text-[11px] text-[var(--sub)]">입력값은 이 브라우저에 저장됩니다</div>
        </div>
        <div className="card p-4">
          <div className="text-[11px] font-bold text-[var(--sub-2)]">가격 기준</div>
          <div className="mt-1 text-[11.5px] leading-relaxed text-[var(--sub)]">
            브랜드 2025~2026 소비자가 가이드. 값이 확인되지 않은 품목은 ‘문의’로 표시했습니다. 판매 전 본사 최신 가격표를 확인하세요.
          </div>
        </div>
      </div>
    </div>
  )
}
