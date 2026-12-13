import { useEffect, useMemo, useState } from 'react'
import { BRANDS, QUICK, READING, searchAll, type BrandEntry } from '../lib/markings'
import { Icon, Chip, Empty } from '../ui'

/** 홈의 숨김마킹 검색에서 넘어온 코드(#/markings?q=CV60)를 읽습니다. */
function queryFromHash(): string {
  const hash = window.location.hash
  const qi = hash.indexOf('?')
  if (qi < 0) return ''
  return new URLSearchParams(hash.slice(qi + 1)).get('q') || ''
}

export default function Markings({ go }: { go: (p: string) => void }) {
  const [q, setQ] = useState(queryFromHash)
  const [open, setOpen] = useState<BrandEntry | null>(null)

  // 홈에서 코드를 들고 다시 넘어오면 그 코드로 검색합니다.
  useEffect(() => {
    const read = () => {
      const next = queryFromHash()
      if (next) setQ(next)
    }
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [])

  const result = useMemo(() => searchAll(q), [q])
  const active = open

  const readingSteps = [
    { n: '01', t: '조명을 비스듬히', d: '렌즈를 들고 형광등 아래에서 30° 기울이면 레이저 음각이 가장 잘 보입니다.' },
    { n: '02', t: '코쪽부터 읽기', d: '제품 코드는 코 쪽(귀 반대), 홀마크는 귀 쪽에 있습니다. 좌우를 뒤집어 보세요.' },
    { n: '03', t: '굴절률 확인', d: '코드 뒤 숫자(60·67·74)가 굴절률입니다. 같은 코드라도 굴절률이 다르면 다른 렌즈입니다.' },
  ]

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-6 md:px-7 md:py-9">
      <div className="eyebrow">MARKING SEARCH</div>
      <h1 className="h1 mt-1">렌즈 숨김마킹 검색</h1>
      <p className="lead mt-2 max-w-[680px]">
        타 매장에서 맞춘 렌즈의 브랜드·제품·굴절률을 마킹으로 확인합니다. 국내 유통 20개 브랜드와 다비치 PB 코드를 담았습니다.
      </p>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--sub-2)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="마킹 코드 · 브랜드 · 굴절률 (예: I274, HOYA, 1.67)"
            className="h-12 w-full rounded-[14px] border border-[var(--line-2)] bg-white pl-11 pr-4 text-[15px] font-medium outline-none focus:border-[var(--brand-2)] focus:ring-4 focus:ring-[rgba(31,78,140,.08)]"
          />
        </div>
        {q && (
          <button onClick={() => setQ('')} className="btn btn-ghost">
            지우기
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK.slice(0, 10).map((c) => (
          <Chip key={c.code + c.brand} onClick={() => setQ(c.code)}>
            <span className="mono">{c.code}</span>
            <span className="text-[10.5px] text-[var(--sub-2)]">{c.brand}</span>
          </Chip>
        ))}
      </div>

      {q.trim() ? (
        <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_320px]">
          <div className="card overflow-hidden">
            <div className="border-b border-[var(--line)] px-4 py-3 text-[12px] font-extrabold">
              코드 검색 결과 <span className="text-[var(--sub-2)]">{result.codes.length}건</span>
            </div>
            {result.codes.length === 0 ? (
              <Empty title="일치하는 코드가 없습니다" body="코드를 일부만 입력해 보세요. 예: 60, CV, Z" />
            ) : (
              <div className="max-h-[460px] overflow-auto thin-scroll">
                {result.codes.map((c, i) => (
                  <div key={c.code + c.brand + i} className="flex items-start gap-3 border-b border-[var(--line)] px-4 py-3 last:border-0">
                    <span className="mono grid min-w-[62px] place-items-center rounded-[8px] bg-[var(--brand-soft)] px-2 py-1 text-[13px] font-extrabold text-[var(--brand-ink)]">
                      {c.code}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold">{c.brand}</div>
                      <div className="text-[11.5px] text-[var(--sub)]">{c.product || '제품 정보는 브랜드 상세 참고'}</div>
                    </div>
                    <button
                      onClick={() => setOpen(BRANDS.find((b) => b.key === c.brandKey) || null)}
                      className="ml-auto shrink-0 text-[11px] font-bold text-[var(--brand)]"
                    >
                      상세
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card p-4">
            <div className="text-[11px] font-extrabold tracking-[0.08em] text-[var(--sub-2)]">브랜드</div>
            {result.brands.length === 0 ? (
              <div className="mt-2 text-[12px] text-[var(--sub)]">일치하는 브랜드가 없습니다.</div>
            ) : (
              <div className="mt-2 grid gap-1.5">
                {result.brands.map((b) => (
                  <button key={b.key} onClick={() => setOpen(b)} className="rounded-[10px] bg-[#fafbfc] px-3 py-2 text-left hover:bg-[#f1f3f6]">
                    <div className="text-[12.5px] font-bold">{b.name}</div>
                    <div className="text-[10.5px] text-[var(--sub-2)]">{b.distributor}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 md:grid-cols-3">
            {readingSteps.map((s) => (
              <div key={s.n} className="card p-4">
                <div className="mono text-[11px] font-extrabold text-[var(--brand)]">{s.n}</div>
                <div className="mt-1 text-[14px] font-extrabold">{s.t}</div>
                <div className="mt-1 text-[11.5px] leading-relaxed text-[var(--sub)]">{s.d}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-end justify-between">
            <div>
              <div className="eyebrow">BRANDS</div>
              <h2 className="h2 mt-1">브랜드별 마킹 {BRANDS.length}</h2>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {BRANDS.map((b) => (
              <button key={b.key} onClick={() => setOpen(b)} className="card card-hover focus-ring p-4 text-left">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[14px] font-extrabold">{b.name}</div>
                    <div className="truncate text-[10.5px] font-semibold text-[var(--sub-2)]">{b.distributor}</div>
                  </div>
                  <span className="tag tag-gray shrink-0">{b.evidenceShort}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  {b.codes.slice(0, 4).map((c) => (
                    <span key={c.code} className="mono rounded-[6px] bg-[#f1f3f6] px-1.5 py-0.5 text-[10.5px] font-bold text-[var(--sub)]">
                      {c.code}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>

          {typeof READING === 'object' && READING && (
            <div className="mt-6 rounded-[16px] border border-[var(--line)] bg-white p-5">
              <div className="text-[12.5px] font-extrabold">읽는 법 · 주의</div>
              <pre className="mt-2 whitespace-pre-wrap text-[11.5px] leading-relaxed text-[var(--sub)]">
                {Object.values(READING as Record<string, unknown>)
                  .map((v) => (typeof v === 'string' ? v : ''))
                  .filter(Boolean)
                  .join('\n')}
              </pre>
            </div>
          )}
        </>
      )}

      {/* detail */}
      {active && (
        <>
          <div className="sheet-backdrop fade" data-swipe-guard onClick={() => setOpen(null)} />
          <div className="fixed inset-x-0 bottom-0 z-[61] max-h-[88svh] overflow-hidden rounded-t-[22px] bg-white shadow-[var(--shadow-lg)] md:inset-x-auto md:left-1/2 md:bottom-6 md:w-[720px] md:-translate-x-1/2 md:rounded-[22px]" data-swipe-guard>
            <div className="flex items-start justify-between border-b border-[var(--line)] px-5 py-4">
              <div>
                <div className="text-[16px] font-extrabold">{active.name}</div>
                <div className="text-[11.5px] text-[var(--sub)]">{active.distributor} · {active.evidenceShort}</div>
              </div>
              <button onClick={() => setOpen(null)} className="grid h-9 w-9 place-items-center rounded-full bg-[#f1f2f4] text-[var(--sub)]" aria-label="닫기">
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="thin-scroll max-h-[calc(88svh-130px)] overflow-y-auto px-5 py-4">
              {active.codes.length > 0 && (
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {active.codes.slice(0, 18).map((c, i) => (
                    <span key={c.code + i} className="mono rounded-[7px] bg-[var(--brand-soft)] px-2 py-1 text-[11.5px] font-bold text-[var(--brand-ink)]">
                      {c.code}
                    </span>
                  ))}
                </div>
              )}
              <div className="grid gap-3">
                {active.sections.map((s) => (
                  <div key={s.label} className="rounded-[12px] border border-[var(--line)] p-3">
                    <div className="text-[11px] font-extrabold tracking-wide text-[var(--sub-2)]">{s.label}</div>
                    {s.rows.map((r, i) => (
                      <div key={i} className="mt-1.5">
                        {r.label && <div className="text-[11.5px] font-bold text-[var(--sub)]">{r.label}</div>}
                        <div className="whitespace-pre-wrap text-[12px] leading-relaxed text-[var(--ink)]">{r.text}</div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-4 text-[10.5px] leading-relaxed text-[var(--sub-2)]">
                마킹은 제조 로트·연식에 따라 달라질 수 있습니다. 판별이 애매하면 제조사·유통사에 코드로 문의하세요.
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
