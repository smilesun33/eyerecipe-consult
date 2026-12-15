import { useMemo, useState } from 'react'
import { allLines, manwon, type MatrixLine } from '../data/matrix'
import { BRANDS, type BrandKey } from '../data/lenses'
import { PricePanel } from '../components/PricePanel'
import { HomeLink } from '../components/shell'
import { Icon } from '../ui'
import { useStore } from '../lib/store'
import { discounted } from '../lib/priceEdit'
import { useConsult } from '../lib/consult'

type CatPage = { key: string; label: string; kinds: string[] }

const PAGES: CatPage[] = [
  { key: 'single', label: '단초점', kinds: ['single'] },
  { key: 'progressive', label: '다초점', kinds: ['progressive'] },
  { key: 'functional', label: '기능성 · 오피스', kinds: ['function', 'office', 'myopia'] },
]

const BRAND_TABS: BrandKey[] = ['nikon', 'essilor', 'asahi', 'toniform']

export default function Catalog({ go }: { go: (p: string) => void }) {
  const { settings } = useStore()
  const { setPicked } = useConsult()
  const [brand, setBrand] = useState<BrandKey>('nikon')
  const [page, setPage] = useState(0)
  const [q, setQ] = useState('')
  const [panel, setPanel] = useState<{ line: MatrixLine; index: number } | null>(null)

  const lines = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return allLines()
      .filter((l) => l.brand === brand)
      .filter((l) => (needle ? `${l.name} ${l.memo} ${l.indices.map((i) => i.index).join(' ')}`.toLowerCase().includes(needle) : true))
  }, [brand, q])

  const cat = PAGES[page]
  const rows = useMemo(() => lines.filter((l) => cat.kinds.includes(l.kind)), [lines, cat])
  const half = Math.ceil(rows.length / 2)
  const left = rows.slice(0, half)
  const right = rows.slice(half)
  const brandInfo = BRANDS.find((b) => b.key === brand)!

  const cols = useMemo(() => {
    const set = new Set<number>()
    for (const l of rows) for (const i of l.indices) set.add(i.index)
    return [...set].sort((a, b) => a - b)
  }, [rows])

  const Table = ({ items, side }: { items: MatrixLine[]; side: 'left' | 'right' }) => (
    <div className="min-h-[420px] flex-1 overflow-hidden bg-white px-3 py-3 sm:px-5 sm:py-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-[10.5px] font-extrabold tracking-[.16em] text-[var(--sub-2)]">
          {brandInfo.en} · {cat.label}
        </div>
        <div className="mono text-[10px] text-[var(--sub-2)]">{brandInfo.source}</div>
      </div>
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="bg-[#285496] text-white">
            <th className="rounded-l-[6px] px-2 py-1.5 text-left font-bold">제품</th>
            {cols.map((c) => (
              <th key={c} className="px-1 py-1.5 text-center font-bold">{c.toFixed(2)}</th>
            ))}
            <th className="rounded-r-[6px] px-1.5 py-1.5 text-center font-bold">마킹</th>
          </tr>
        </thead>
        <tbody>
          {items.map((l, i) => (
            <tr key={l.id} className={i % 2 ? 'bg-[#fafbfd]' : ''}>
              <td className="max-w-[190px] px-2 py-1.5 align-middle">
                <span className="line-clamp-2 font-semibold leading-tight text-[#22314a]">{l.name}</span>
                <span className="mt-0.5 block text-[9.5px] text-[var(--sub-2)]">{l.indices.length}개 굴절률</span>
              </td>
              {cols.map((c) => {
                const hit = l.indices.find((x) => x.index === c)
                if (!hit) return <td key={c} className="px-1 py-1.5 text-center text-[#d7dce4]">–</td>
                const sale = discounted(hit.price, settings.discount) ?? hit.price
                return (
                  <td key={c} className="px-0.5 py-1">
                    <button
                      onClick={() => setPanel({ line: l, index: c })}
                      className="focus-ring mx-auto block w-full rounded-[5px] px-1 py-1 text-center text-[11.5px] font-bold text-[#1b3d73] hover:bg-[#eaf3ff]"
                      title="눌러서 옵션 담기"
                    >
                      {settings.discount > 0 && sale !== hit.price ? (
                        <>
                          <s className="mono block text-[8.5px] leading-none text-[var(--sub-2)]">{manwon(hit.price)}</s>
                          <span className="mono">{manwon(sale)}</span>
                        </>
                      ) : (
                        <span className="mono">{manwon(hit.price)}</span>
                      )}
                    </button>
                  </td>
                )
              })}
              <td className="px-1 py-1.5 text-center text-[9.5px] font-semibold text-[var(--sub-2)]">{l.marking || '–'}</td>
            </tr>
          ))}
          {items.length === 0 && (
            <tr>
              <td colSpan={cols.length + 2} className="py-10 text-center text-[11.5px] text-[var(--sub-2)]">이 페이지에 품목이 없습니다.</td>
            </tr>
          )}
        </tbody>
      </table>
      <div className="mt-2 flex items-center justify-between text-[9.5px] text-[var(--sub-2)]">
        <span>{side === 'left' ? '왼쪽 면' : '오른쪽 면'} · 금액은 1개 기준</span>
        <span className="mono">{brandInfo.name}</span>
      </div>
    </div>
  )

  return (
    <div className="min-h-[100svh] bg-[#eef1f6] pb-24">
      <div className="mx-auto max-w-[1400px] px-3 pt-3 sm:px-5">
        <div className="flex items-center justify-between">
          <button onClick={() => go('#/')} className="focus-ring inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--sub)]">
            <Icon name="left" size={14} /> 메인
          </button>
          <HomeLink go={go} />
        </div>

        <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-[22px] font-extrabold tracking-tight">브랜드 카탈로그</h1>
            <p className="mt-0.5 text-[11.5px] text-[var(--sub)]">2026-12 카탈로그 가격표를 그대로 옮긴 표입니다 · 금액을 누르면 옵션을 담습니다.</p>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <Icon name="search" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--sub-2)]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="제품·마킹 검색"
                className="h-9 w-[180px] rounded-full border border-[var(--line-2)] bg-white pl-8 pr-3 text-[12px] outline-none focus:border-[var(--brand)]"
              />
            </div>
            <button onClick={() => window.print()} className="focus-ring rounded-full border border-[var(--line-2)] bg-white px-3 py-2 text-[11.5px] font-bold text-[var(--sub)] hover:text-[var(--brand)]">
              인쇄
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {BRAND_TABS.map((b) => {
            const info = BRANDS.find((x) => x.key === b)!
            const on = b === brand
            return (
              <button
                key={b}
                onClick={() => {
                  setBrand(b)
                  setPage(0)
                }}
                className="focus-ring rounded-full border px-3.5 py-2 text-[12px] font-bold transition-colors"
                style={{ borderColor: on ? '#285496' : 'var(--line-2)', background: on ? '#285496' : '#fff', color: on ? '#fff' : '#4a5567' }}
              >
                {info.name}
              </button>
            )
          })}
        </div>

        {/* 책 뷰어 */}
        <div className="mt-3 overflow-hidden rounded-[18px]" style={{ background: 'linear-gradient(150deg,#20406f,#152a4c)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-extrabold text-white">{brandInfo.name}</span>
              <span className="text-[10.5px] text-white/60">{brandInfo.line}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {PAGES.map((p, i) => (
                <button
                  key={p.key}
                  onClick={() => setPage(i)}
                  className="focus-ring rounded-full px-2.5 py-1 text-[11px] font-bold"
                  style={{ background: i === page ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.12)', color: i === page ? '#152a4c' : 'rgba(255,255,255,.8)' }}
                >
                  {p.label}
                </button>
              ))}
              <span className="mono ml-1 text-[10.5px] text-white/55">{rows.length}품목</span>
            </div>
          </div>

          <div className="relative flex flex-col gap-1 px-2 pb-3 sm:flex-row sm:px-3">
            <Table items={left} side="left" />
            <div className="hidden w-[2px] shrink-0 rounded bg-gradient-to-b from-transparent via-black/10 to-transparent sm:block" />
            <Table items={right} side="right" />

            <button
              onClick={() => setPage((p) => (p + PAGES.length - 1) % PAGES.length)}
              className="focus-ring absolute left-1 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#152a4c] shadow sm:grid"
              aria-label="이전 페이지"
            >
              <Icon name="left" size={16} />
            </button>
            <button
              onClick={() => setPage((p) => (p + 1) % PAGES.length)}
              className="focus-ring absolute right-1 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#152a4c] shadow sm:grid"
              aria-label="다음 페이지"
            >
              <Icon name="right" size={16} />
            </button>
          </div>
        </div>

        <div className="mt-3 rounded-[14px] border border-[var(--line)] bg-white px-4 py-3 text-[11px] leading-relaxed text-[var(--sub)]">
          <b className="text-[var(--ink-2)]">금액 읽는 법</b> — 굴절률 열의 값은 렌즈 1개 기준이며, 옵션(블루라이트·착색·변색·편광·미러)을 더하면
          가격이 올라갑니다. 표시 금액을 누르면 그 굴절률의 옵션과 합계를 바로 볼 수 있고, 여기서 고른 렌즈는 상담 화면으로 이어집니다.
        </div>
      </div>

      <PricePanel
        line={panel?.line ?? null}
        index={panel?.index ?? 0}
        open={!!panel}
        onClose={() => setPanel(null)}
        go={go}
        onPick={(label, total) => {
          if (!panel) return
          const cell = panel.line.indices.find((i) => i.index === panel.index) ?? panel.line.indices[0]
          setPicked({ productId: cell.product.id, index: cell.index, total, label })
        }}
      />
    </div>
  )
}
