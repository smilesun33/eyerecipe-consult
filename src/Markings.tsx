import { useMemo, useState } from 'react'
import { BRANDS, BrandEntry, DAVICH, META, NOT_CONFIRMED, QUICK, READING, searchAll } from './lib/markings'
import { Icon, Tag } from './components/ui'

type Tab = 'brands' | 'davich' | 'codes'

export default function Markings({ go }: { go: (p: string) => void }) {
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<Tab>('brands')
  const [open, setOpen] = useState<string[]>([])
  const res = useMemo(() => searchAll(q), [q])
  const searching = q.trim().length > 0

  const toggle = (k: string) => setOpen((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]))

  const dav = DAVICH as unknown as {
    summary: string
    common_mark: { mark: string; meaning: string; evidence: string }
    partner_mapping: Record<string, string[]>
    observed_markings: { mark: string; identified: string; evidence?: string; evidence_level?: string }[]
    practical_rule: string
    caution: string
    hoya_bluelight?: { fact: string }
  }

  return (
    <div className="fade-up">
      <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 pt-6 md:px-8 md:pt-9">
        <button className="btn btn-quiet !min-h-[34px] !px-2 text-[12px]" onClick={() => go('#/')}>
          <Icon name="left" size={14} />
          상담 홈
        </button>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="eyebrow">Lens Identification</div>
            <h1 className="title-lg mt-1.5">숨김마킹 검색</h1>
            <p className="body-sub mt-1.5 max-w-[620px]">
              타 매장에서 맞춰 온 렌즈를 레이저 음각(숨김마킹)만으로 판별합니다. 국내 유통 20개 브랜드와 다비치 PB 매핑을 담았습니다.
            </p>
          </div>
          <Tag tone="brass">상담용 내부 자료</Tag>
        </div>

        {/* search */}
        <div className="relative mt-5">
          <Icon name="search" size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--sub-2)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            inputMode="search"
            placeholder="코드·브랜드·제품명  (예: I274, MSV27, 호야)"
            aria-label="숨김마킹 검색"
            className="h-[54px] w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] pl-12 pr-12 text-[15px] font-medium outline-none transition-colors placeholder:text-[var(--sub-2)] focus:border-[var(--ink)]"
          />
          {q && (
            <button
              onClick={() => setQ('')}
              aria-label="지우기"
              className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-[var(--sub)] hover:bg-[var(--surface-2)]"
            >
              <span className="text-[16px] leading-none">×</span>
            </button>
          )}
        </div>

        {searching ? (
          <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1.2fr]">
            <div className="card p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-bold">코드 일치</span>
                <span className="text-[11px] text-[var(--sub-2)]">{res.codes.length}건</span>
              </div>
              {res.codes.length === 0 ? (
                <p className="mt-3 text-[12px] text-[var(--sub)]">일치하는 코드가 없습니다. 대소문자를 바꿔 보거나 브랜드명으로 검색해 보세요.</p>
              ) : (
                <ul className="mt-2 divide-y divide-[var(--line)]">
                  {res.codes.map((c, i) => (
                    <li key={c.code + c.brand + i}>
                      <button
                        className="flex w-full items-center gap-3 py-2.5 text-left"
                        onClick={() => {
                          if (c.brandKey) {
                            setOpen((o) => (o.includes(c.brandKey) ? o : [...o, c.brandKey]))
                            setQ('')
                            setTab('brands')
                            setTimeout(() => document.getElementById('b-' + c.brandKey)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
                          }
                        }}
                      >
                        <span className="rounded-md bg-[var(--surface-2)] px-2 py-1 font-mono text-[12.5px] font-bold tracking-tight">{c.code}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12.5px] font-semibold">{c.brand}</span>
                          {c.product && <span className="block truncate text-[11px] text-[var(--sub)]">{c.product}</span>}
                        </span>
                        <Icon name="right" size={14} className="text-[var(--sub-2)]" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              {res.brands.length === 0 ? (
                <div className="card p-4 text-[12px] text-[var(--sub)]">브랜드 설명에서 일치하는 항목이 없습니다.</div>
              ) : (
                res.brands.map((b) => <BrandCard key={b.key} b={b} open={true} toggle={() => {}} />)
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="card mt-4 grid gap-4 p-4 md:grid-cols-[1.4fr_1fr] md:p-5">
              <div>
                <div className="flex items-center gap-2">
                  <Icon name="info" size={15} className="text-[var(--brass)]" />
                  <span className="text-[12px] font-bold">읽는 법</span>
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--sub)]">{READING.summary}</p>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--sub-2)]">{READING.how_to_see}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11.5px]">
                <div className="rounded-lg bg-[var(--surface-2)] p-2.5">
                  <div className="font-bold text-[var(--ink)]">코쪽 (nasal)</div>
                  <div className="mt-0.5 text-[var(--sub)]">제품·디자인 코드 + 굴절률</div>
                </div>
                <div className="rounded-lg bg-[var(--surface-2)] p-2.5">
                  <div className="font-bold text-[var(--ink)]">귀쪽 (temporal)</div>
                  <div className="mt-0.5 text-[var(--sub)]">ADD(가입도), 코팅·타입</div>
                </div>
                <div className="rounded-lg bg-[var(--surface-2)] p-2.5">
                  <div className="font-bold text-[var(--ink)]">기준점</div>
                  <div className="mt-0.5 text-[var(--sub)]">동그라미 2개, 간격 34mm</div>
                </div>
                <div className="rounded-lg bg-[var(--surface-2)] p-2.5">
                  <div className="font-bold text-[var(--ink)]">주의</div>
                  <div className="mt-0.5 text-[var(--sub)]">에징으로 마킹이 잘릴 수 있음</div>
                </div>
              </div>
            </div>

            <div className="seg mt-4 inline-flex">
              {(
                [
                  { k: 'brands', l: `브랜드 ${BRANDS.length}` },
                  { k: 'davich', l: '다비치 M마크' },
                  { k: 'codes', l: '코드표' },
                ] as { k: Tab; l: string }[]
              ).map((t) => (
                <button key={t.k} className="seg-btn" data-on={tab === t.k} onClick={() => setTab(t.k)}>
                  {t.l}
                </button>
              ))}
            </div>

            {tab === 'brands' && (
              <div className="mt-3 grid items-start gap-2.5 lg:grid-cols-2">
                {BRANDS.map((b) => (
                  <BrandCard key={b.key} b={b} open={open.includes(b.key)} toggle={() => toggle(b.key)} />
                ))}
              </div>
            )}

            {tab === 'davich' && (
              <div className="mt-3 grid gap-3 lg:grid-cols-[1.1fr_1fr]">
                <div className="card p-4 md:p-5">
                  <div className="flex items-center gap-2">
                    <span className="title-md">다비치 PB · 전용</span>
                    <Tag tone="brass">{dav.common_mark.mark}</Tag>
                  </div>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--sub)]">{dav.summary}</p>

                  <div className="mt-3 space-y-2">
                    {Object.entries(dav.partner_mapping).map(([maker, items]) => (
                      <div key={maker} className="rounded-lg border border-[var(--line)] p-2.5">
                        <div className="text-[11.5px] font-bold">{maker}</div>
                        <div className="mt-0.5 text-[11.5px] leading-relaxed text-[var(--sub)]">{items.join(' · ')}</div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 rounded-lg bg-[var(--accent-soft)] p-3 text-[12px] leading-relaxed text-[var(--ink)]">
                    {dav.practical_rule}
                  </div>
                  <div className="mt-2 rounded-lg border border-[var(--brass)]/40 bg-[var(--brass-soft)] p-3 text-[11.5px] leading-relaxed text-[var(--ink)]">
                    {dav.caution}
                  </div>
                </div>

                <div className="card p-4 md:p-5">
                  <div className="text-[12px] font-bold">실측 사례</div>
                  <ul className="mt-2 divide-y divide-[var(--line)]">
                    {dav.observed_markings.map((m, i) => (
                      <li key={i} className="py-2.5">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[11px] font-bold">{m.mark}</span>
                          {m.evidence_level && <Tag>{m.evidence_level === 'community' ? '실측' : m.evidence_level}</Tag>}
                        </div>
                        <div className="mt-1 text-[12px] leading-relaxed text-[var(--sub)]">{m.identified}</div>
                        {m.evidence && <div className="mt-0.5 text-[10.5px] text-[var(--sub-2)]">{m.evidence}</div>}
                      </li>
                    ))}
                  </ul>
                  {dav.hoya_bluelight && (
                    <div className="mt-3 rounded-lg bg-[var(--surface-2)] p-3 text-[11.5px] leading-relaxed text-[var(--sub)]">
                      {dav.hoya_bluelight.fact}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'codes' && (
              <div className="card mt-3 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-[var(--surface-2)] text-[11px] text-[var(--sub)]">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold">코드</th>
                      <th className="px-3 py-2.5 font-semibold">브랜드</th>
                      <th className="px-3 py-2.5 font-semibold">제품</th>
                      <th className="px-3 py-2.5 font-semibold">굴절률</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {QUICK.map((r, i) => (
                      <tr key={i} className="text-[12px]">
                        <td className="px-4 py-2.5 font-mono font-semibold">{r.code}</td>
                        <td className="px-3 py-2.5">{r.brand}</td>
                        <td className="px-3 py-2.5 text-[var(--sub)]">{r.product}</td>
                        <td className="px-3 py-2.5 tabular text-[var(--sub)]">{r.index}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="card mt-4 p-4 md:p-5">
              <div className="flex items-center gap-2">
                <Icon name="info" size={15} className="text-[var(--brass)]" />
                <span className="text-[12px] font-bold">판별 전에 꼭 확인하세요</span>
              </div>
              <ul className="mt-2 grid gap-2 md:grid-cols-2">
                {(META.critical_caveats as unknown as string[]).map((c) => (
                  <li key={c} className="flex gap-2 text-[11.5px] leading-relaxed text-[var(--sub)]">
                    <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-[var(--brass)]" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
              {NOT_CONFIRMED.length > 0 && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-[11.5px] font-semibold text-[var(--sub)]">
                    공개 자료로 확인되지 않은 항목 {NOT_CONFIRMED.length}건
                  </summary>
                  <ul className="mt-2 space-y-1.5">
                    {NOT_CONFIRMED.map((n, i) => (
                      <li key={i} className="text-[11.5px] leading-relaxed text-[var(--sub-2)]">
                        <b className="text-[var(--sub)]">{n.brand ?? ''}</b> {n.item ?? ''} {n.reason ? `— ${n.reason}` : ''}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function BrandCard({ b, open, toggle }: { b: BrandEntry; open: boolean; toggle: () => void }) {
  return (
    <div id={'b-' + b.key} className="card overflow-hidden">
      <button className="flex w-full items-center gap-3 px-4 py-3.5 text-left" onClick={toggle} aria-expanded={open}>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="text-[14px] font-bold">{b.name}</span>
            <Tag tone={b.evidenceShort.includes('공식') ? 'accent' : 'default'}>{b.evidenceShort}</Tag>
          </span>
          <span className="mt-0.5 block truncate text-[11px] text-[var(--sub-2)]">
            {b.distributor || b.en}
            {b.codes.length > 0 ? ` · 코드 ${b.codes.length}개` : ''}
          </span>
        </span>
        <Icon name="down" size={16} className={(open ? 'rotate-180 ' : '') + 'shrink-0 text-[var(--sub-2)] transition-transform'} />
      </button>
      {open && (
        <div className="border-t border-[var(--line)] px-4 py-3">
          {b.sections.map((s, i) => (
            <div key={i} className="mb-3 last:mb-0">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--sub-2)]">{s.label}</div>
              <div className={s.rows.length > 12 ? 'max-h-[260px] overflow-y-auto pr-1' : ''}>
                {s.rows.map((r, j) => (
                  <div key={j} className="mt-1">
                    {r.label && <span className="text-[11.5px] font-semibold">{r.label}</span>}
                    <p className="whitespace-pre-line text-[11.5px] leading-relaxed text-[var(--sub)]">{r.text}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
