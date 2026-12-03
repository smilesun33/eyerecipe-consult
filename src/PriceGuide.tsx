import { useEffect, useMemo, useState } from 'react'
import { BRANDS, GRADE_LABEL, Grade, LENS_TYPES } from './data/pricebook'
import { Icon, Tag } from './components/ui'

const STORAGE = 'er-pricebook-v1'
const GRADES: Grade[] = ['basic', 'standard', 'premium', 'custom']

type Saved = { overrides: Record<string, string>; hidden: boolean }

function load(): Saved {
  try {
    const raw = localStorage.getItem(STORAGE)
    if (!raw) return { overrides: {}, hidden: false }
    const v = JSON.parse(raw) as Saved
    return { overrides: v.overrides ?? {}, hidden: !!v.hidden }
  } catch {
    return { overrides: {}, hidden: false }
  }
}

export default function PriceGuide({ go }: { go: (p: string) => void }) {
  const [tab, setTab] = useState<'lens' | 'brand'>('lens')
  const [saved, setSaved] = useState<Saved>(() => load())
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE, JSON.stringify(saved))
    } catch {
      /* storage may be blocked; the page still works without saving */
    }
  }, [saved])

  const changed = useMemo(() => Object.keys(saved.overrides).length, [saved])

  const priceOf = (typeKey: string, grade: Grade, fallback?: string) =>
    saved.overrides[`${typeKey}.${grade}`] ?? fallback ?? ''

  const isEdited = (typeKey: string, grade: Grade) => Boolean(saved.overrides[`${typeKey}.${grade}`])

  return (
    <div className="fade-up">
      <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 pt-6 md:px-8 md:pt-9">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="eyebrow">Brand · Lens · Price</div>
            <h1 className="title-lg mt-1.5">브랜드 · 가격 안내</h1>
            <p className="body-sub mt-1.5 max-w-[680px]">
              손님 앞에서 그대로 보여 주는 설명 화면입니다. 브랜드 성격과 렌즈 종류를 고르고, 마지막에 가격으로 정리하세요.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className={'btn !min-h-[40px] !px-3 text-[12.5px]' + (saved.hidden ? ' btn-primary' : '')}
              onClick={() => setSaved((s) => ({ ...s, hidden: !s.hidden }))}
              aria-pressed={saved.hidden}
            >
              <Icon name={saved.hidden ? 'eye' : 'search'} size={15} />
              {saved.hidden ? '가격 보이기' : '가격 숨기기'}
            </button>
            <button className="btn !min-h-[40px] !px-3 text-[12.5px]" onClick={() => setEditing((v) => !v)}>
              <Icon name="doc" size={15} />
              {editing ? '편집 끝내기' : '가격 편집'}
            </button>
          </div>
        </div>

        {/* quick flow */}
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {[
            { n: '1', t: '환경·고민 확인', d: '상담 홈에서 두 가지만 고르기' },
            { n: '2', t: '시뮬레이션 보여 주기', d: '같은 사진에서 좌우 비교' },
            { n: '3', t: '브랜드·가격 정리', d: '이 화면에서 마무리' },
          ].map((s) => (
            <div key={s.n} className="card-flat flex items-center gap-3 px-3.5 py-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-[11px] font-bold text-[var(--bg)]">
                {s.n}
              </span>
              <span className="min-w-0">
                <span className="block text-[12.5px] font-bold leading-tight">{s.t}</span>
                <span className="block text-[11px] text-[var(--sub-2)]">{s.d}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="seg inline-flex">
            <button className="seg-btn" data-on={tab === 'lens'} onClick={() => setTab('lens')}>
              렌즈 종류 · 가격
            </button>
            <button className="seg-btn" data-on={tab === 'brand'} onClick={() => setTab('brand')}>
              취급 브랜드
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--sub-2)]">
            <span className="shrink-0 whitespace-nowrap rounded-full border border-[var(--line)] px-2 py-[3px] font-semibold">한 쌍 기준</span>
            <span>기본값은 예시 가격대입니다 · 매장가로 수정하면 이 브라우저에 저장됩니다</span>
          </div>
        </div>

        {editing && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--brass)]/40 bg-[var(--brass-soft)] px-3.5 py-2.5">
            <p className="text-[12px] font-semibold leading-relaxed text-[var(--ink)]">
              칸을 눌러 매장 판매가로 바꿔 주세요. 예: <span className="tabular">18~25만</span> 또는{' '}
              <span className="tabular">220,000</span> (자유롭게 입력)
            </p>
            <button
              className="btn !min-h-[34px] !px-2.5 text-[11.5px]"
              onClick={() => setSaved((s) => ({ ...s, overrides: {} }))}
            >
              <Icon name="reset" size={13} />
              예시값으로 되돌리기
            </button>
          </div>
        )}

        {tab === 'lens' ? (
          <div className="mt-3 space-y-2.5">
            {LENS_TYPES.map((t) => (
              <div key={t.key} className="card p-4 md:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[15px] font-bold">{t.name}</h2>
                      {t.sim && (
                        <button
                          onClick={() => go(t.sim!.path)}
                          className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-[3px] text-[11px] font-bold text-[var(--accent)]"
                        >
                          {t.sim.label}
                          <Icon name="arrow" size={11} />
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--sub)]">{t.oneLine}</p>
                    <p className="mt-1 text-[11.5px] text-[var(--sub-2)]">권하는 분 · {t.who}</p>
                  </div>
                </div>

                <div className="mt-3 grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
                  {GRADES.filter((g) => t.prices[g] !== undefined).map((g) => {
                    const value = priceOf(t.key, g, t.prices[g])
                    const edited = isEdited(t.key, g)
                    return (
                      <div
                        key={g}
                        className={
                          'rounded-xl border px-3 py-2.5 ' +
                          (edited ? 'border-[var(--ink)]/25 bg-[var(--accent-soft)]' : 'border-[var(--line)] bg-[var(--surface)]')
                        }
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[var(--sub)]">{GRADE_LABEL[g]}</span>
                          <span
                            className={
                              'rounded-full px-1.5 py-[1px] text-[9.5px] font-bold ' +
                              (edited ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'bg-[var(--surface-2)] text-[var(--sub-2)]')
                            }
                          >
                            {edited ? '매장가' : '예시'}
                          </span>
                        </div>
                        {editing ? (
                          <input
                            value={value}
                            onChange={(e) =>
                              setSaved((s) => ({
                                ...s,
                                overrides: { ...s.overrides, [`${t.key}.${g}`]: e.target.value },
                              }))
                            }
                            className="mt-1 w-full rounded-md border border-[var(--line-strong)] bg-[var(--surface)] px-2 py-1 text-[13px] font-bold tabular outline-none focus:border-[var(--ink)]"
                            aria-label={`${t.name} ${GRADE_LABEL[g]} 가격`}
                          />
                        ) : (
                          <div className="mt-1 text-[15px] font-bold tabular">
                            {saved.hidden ? <span className="text-[12px] font-semibold text-[var(--sub-2)]">가격 상담</span> : value || '–'}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3">
              <p className="text-[11.5px] leading-relaxed text-[var(--sub)]">
                가격은 렌즈 한 쌍 기준 예시입니다. 도수·코팅·프레임·매장 정책에 따라 달라지며, 정확한 금액은 검안 후 안내해 주세요.
              </p>
              <button
                className="btn !min-h-[34px] !px-2.5 text-[11.5px]"
                onClick={() => window.print()}
              >
                <Icon name="doc" size={13} />
                인쇄하기
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 grid items-start gap-2.5 md:grid-cols-2">
            {BRANDS.map((b) => (
              <div key={b.en} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[14.5px] font-bold">{b.name}</h2>
                      <span className="text-[11px] font-semibold text-[var(--sub-2)]">{b.en}</span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[var(--sub)]">
                      {b.country} · {b.distributor}
                    </p>
                  </div>
                  <Tag tone={b.tier === '프리미엄' ? 'brass' : b.tier === '표준' ? 'accent' : 'default'}>{b.tier}</Tag>
                </div>
                <p className="mt-2 text-[12px] font-semibold text-[var(--ink)]">{b.line}</p>
                <ul className="mt-1.5 space-y-1">
                  {b.points.map((p) => (
                    <li key={p} className="flex gap-1.5 text-[11.5px] leading-relaxed text-[var(--sub)]">
                      <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-[var(--brass)]" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="md:col-span-2 text-[11px] leading-relaxed text-[var(--sub-2)]">
              브랜드·유통 정보는 공개 자료(제조사·유통사 자료, 국내 가격표, 안경사 실측 자료)를 기준으로 정리했습니다. 실제 취급 라인업과
              가격은 매장 기준으로 조정해 주세요. 렌즈 판별은 숨김마킹 화면과 함께 보시면 정확합니다.
            </p>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4 text-[11.5px] text-[var(--sub-2)]">
          <span>EyeRecipe · 아이레시피 렌즈 상담 솔루션</span>
          <span>
            {changed > 0 ? `매장가 ${changed}칸 저장됨 · 브라우저에만 보관` : '저장된 매장가 없음 · 예시 가격 표시 중'}
          </span>
        </div>
      </div>
    </div>
  )
}
