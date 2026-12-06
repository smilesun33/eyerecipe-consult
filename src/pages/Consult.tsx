import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { recommend, AGE_OPTIONS, SCENE_OPTIONS, SYMPTOM_OPTIONS, BUDGET_OPTIONS, type Answers } from '../lib/recommend'
import { KIND_LABEL, brandBy, won } from '../data/lenses'
import { Icon, Btn, Chip, TextInput, Stat, Meter, Seg } from '../ui'

const STEP_TITLES = ['누구를 위한 상담인가요', '주로 어디에서 쓰나요', '무엇이 불편한가요', '예산과 누진 경험']

export default function Consult({ go }: { go: (p: string) => void }) {
  const { settings, storePrice, listPrice, saveConsult, toggleQuote, inQuote, consults, removeConsult } = useStore()
  const [step, setStep] = useState(0)
  const [customer, setCustomer] = useState('')
  const [answers, setAnswers] = useState<Answers>({ age: '40', scenes: [], symptoms: [], budget: 'mid', progressive: 'none' })
  const [done, setDone] = useState(false)
  const [saved, setSaved] = useState(false)

  const picks = useMemo(() => (done ? recommend(answers) : []), [done, answers])

  const toggle = (key: 'scenes' | 'symptoms', value: string) => {
    setAnswers((a) => {
      const cur = a[key]
      return { ...a, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value].slice(0, 3) }
    })
  }

  const canNext = step === 0 ? true : step === 1 ? answers.scenes.length > 0 : step === 2 ? answers.symptoms.length > 0 : true

  const finish = () => {
    setDone(true)
    const recs = recommend(answers)
    saveConsult({ customer: customer.trim(), answers: answers as unknown as Record<string, string[]>, picks: recs.map((r) => r.product.id) })
    setSaved(true)
  }

  const restart = () => {
    setDone(false)
    setSaved(false)
    setStep(0)
    setCustomer('')
    setAnswers({ age: '40', scenes: [], symptoms: [], budget: 'mid', progressive: 'none' })
  }

  if (done) {
    return (
      <div className="mx-auto w-full max-w-[1040px] px-4 py-6 md:px-7 md:py-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="eyebrow">CONSULT RESULT</div>
            <h1 className="h1 mt-1">{customer ? `${customer} 님 추천 렌즈` : '추천 렌즈'}</h1>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="tag tag-blue">{AGE_OPTIONS.find((a) => a.value === answers.age)?.label}</span>
              {answers.scenes.map((s) => (
                <span key={s} className="tag tag-gray">
                  {SCENE_OPTIONS.find((o) => o.value === s)?.label}
                </span>
              ))}
              {answers.symptoms.map((s) => (
                <span key={s} className="tag tag-gray">
                  {SYMPTOM_OPTIONS.find((o) => o.value === s)?.label}
                </span>
              ))}
              <span className="tag tag-gray">{BUDGET_OPTIONS.find((b) => b.value === answers.budget)?.label}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Btn variant="ghost" size="sm" onClick={() => setDone(false)}>
              문진 수정
            </Btn>
            <Btn variant="ghost" size="sm" onClick={restart}>
              <Icon name="plus" size={14} /> 새 상담
            </Btn>
          </div>
        </div>

        <div className="mt-5 grid gap-3 lg:grid-cols-3">
          {picks.map((r, i) => {
            const brand = brandBy(r.product.brand)
            const store = storePrice(r.product)
            const list = listPrice(r.product)
            const guide =
              r.product.kind === 'myopia'
                ? 'myopia'
                : r.product.fit.includes('night')
                  ? 'drive'
                  : r.product.kind === 'office' || r.product.fit.includes('monitor')
                    ? 'office'
                    : r.product.fit.includes('outdoor')
                      ? 'photochromic'
                      : r.product.kind === 'progressive'
                        ? 'progressive'
                        : 'surface'
            return (
              <div key={r.product.id} className="card flex flex-col overflow-hidden">
                <div className="flex items-center justify-between border-b border-[var(--line)] bg-[#fafbfc] px-4 py-2.5">
                  <span className="text-[11px] font-extrabold tracking-wide text-[var(--brand)]">
                    {i === 0 ? '1순위 추천' : i === 1 ? '2순위 · 타 브랜드 대안' : '3순위 · 예산 대안'}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--sub-2)]">{brand?.name}</span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="text-[16.5px] font-extrabold leading-snug">{r.product.name}</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <span className="tag tag-gray">{KIND_LABEL[r.product.kind]}</span>
                    <span className="tag tag-gray">{r.product.index.toFixed(2)}</span>
                    {r.product.tags.filter((t) => t !== KIND_LABEL[r.product.kind]).slice(0, 2).map((t) => (
                      <span key={t} className="tag tag-blue">
                        {t}
                      </span>
                    ))}
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[var(--sub-2)]">
                      <span>추천 근거</span>
                      <span className="mono">적합도 {r.score}%</span>
                    </div>
                    <div className="mt-1">
                      <Meter value={r.score} />
                    </div>
                  </div>
                  <ul className="mt-3 grid gap-1.5">
                    {r.reasons.map((why) => (
                      <li key={why} className="flex items-start gap-1.5 text-[12px] leading-snug text-[var(--sub)]">
                        <Icon name="check" size={13} className="mt-[2px] shrink-0 text-[var(--brand)]" />
                        {why}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 rounded-[12px] bg-[#fafbfc] p-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] font-bold text-[var(--sub)]">매장가</span>
                      <span className="mono text-[17px] font-extrabold text-[var(--brand)]">{won(store)}</span>
                    </div>
                    {!settings.consultMode && list != null && list !== store && (
                      <div className="mt-0.5 flex items-baseline justify-between">
                        <span className="text-[10.5px] text-[var(--sub-2)]">권장가</span>
                        <span className="mono text-[11px] text-[var(--sub-2)] line-through">{won(list)}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Btn variant="soft" size="sm" onClick={() => go(`#/guide/${guide}`)}>
                      <Icon name="layers" size={14} /> 비교샷
                    </Btn>
                    <Btn variant={inQuote(r.product.id) ? 'ghost' : 'primary'} size="sm" onClick={() => toggleQuote(r.product.id)}>
                      <Icon name={inQuote(r.product.id) ? 'check' : 'basket'} size={14} />
                      {inQuote(r.product.id) ? '담김' : '견적 담기'}
                    </Btn>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-white p-4">
          <div className="flex items-center gap-2 text-[12.5px] text-[var(--sub)]">
            <Icon name="check" size={15} className="text-[var(--ok)]" />
            {saved ? '이 상담을 저장했습니다. 상담 탭에서 다시 볼 수 있습니다.' : '상담을 저장했습니다.'}
          </div>
          <Btn size="sm" onClick={() => go('#/prices')}>
            가격표에서 비교 <Icon name="right" size={14} />
          </Btn>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-[1040px] px-4 py-6 md:px-7 md:py-9">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="eyebrow">CONSULT</div>
          <h1 className="h1 mt-1">4단계 문진</h1>
        </div>
        <button onClick={restart} className="text-[12px] font-bold text-[var(--sub)] hover:text-[var(--ink)]">
          처음부터
        </button>
      </div>

      <div className="mt-4 grid items-start gap-3 md:grid-cols-[240px_minmax(0,1fr)] md:gap-5 lg:grid-cols-[240px_minmax(0,1fr)_260px]">
        {/* progress / recent */}
        <aside className="grid content-start gap-3">
          <div className="card p-4">
            <div className="text-[10.5px] font-extrabold tracking-[0.1em] text-[var(--sub-2)]">STEP {step + 1} / 4</div>
            <div className="mt-2 grid gap-2">
              {STEP_TITLES.map((t, i) => (
                <button
                  key={t}
                  onClick={() => i < step && setStep(i)}
                  className={`flex items-center gap-2 text-left text-[12.5px] font-bold ${
                    i === step ? 'text-[var(--ink)]' : i < step ? 'text-[var(--sub)]' : 'text-[var(--sub-2)]'
                  }`}
                >
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full text-[10px] font-extrabold"
                    style={{
                      background: i === step ? 'var(--brand)' : i < step ? 'var(--brand-soft)' : '#eef0f3',
                      color: i === step ? '#fff' : i < step ? 'var(--brand)' : 'var(--sub-2)',
                    }}
                  >
                    {i < step ? '✓' : i + 1}
                  </span>
                  {t}
                </button>
              ))}
            </div>
            <div className="mt-4">
              <Meter value={((step + 1) / 4) * 100} />
            </div>
          </div>

          {consults.length > 0 && (
            <div className="card p-4">
              <div className="text-[10.5px] font-extrabold tracking-[0.1em] text-[var(--sub-2)]">최근 상담</div>
              <div className="mt-2 grid gap-2">
                {consults.slice(0, 3).map((c) => (
                  <div key={c.id} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-bold">{c.customer || '이름 없음'}</div>
                      <div className="text-[10.5px] text-[var(--sub-2)]">
                        {new Date(c.at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })} · {c.picks.length}개 추천
                      </div>
                    </div>
                    <button onClick={() => removeConsult(c.id)} aria-label="상담 삭제" className="grid h-7 w-7 place-items-center rounded-full text-[var(--sub-2)] hover:bg-[#f1f2f4]">
                      <Icon name="close" size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* question */}
        <div className="card p-5 md:p-7">
          {step === 0 && (
            <>
              <div className="h2">{STEP_TITLES[0]}</div>
              <p className="small mt-1">손님 이름은 선택입니다. 저장해 두면 다음에 이어서 상담할 수 있습니다.</p>
              <div className="mt-4 max-w-[320px]">
                <TextInput value={customer} onChange={setCustomer} placeholder="예: 김민수 (선택)" />
              </div>
              <div className="mt-6 text-[12.5px] font-bold text-[var(--sub)]">연령대</div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {AGE_OPTIONS.map((a) => (
                  <button
                    key={a.value}
                    onClick={() => setAnswers({ ...answers, age: a.value })}
                    className={`focus-ring rounded-[12px] border px-2 py-3 text-center text-[13px] font-bold transition-all ${
                      answers.age === a.value ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-ink)]' : 'border-[var(--line-2)] bg-white text-[var(--sub)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="h2">{STEP_TITLES[1]}</div>
              <p className="small mt-1">가장 중요한 환경을 최대 3개까지.</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {SCENE_OPTIONS.map((s) => {
                  const on = answers.scenes.includes(s.value)
                  return (
                    <button
                      key={s.value}
                      onClick={() => toggle('scenes', s.value)}
                      className={`focus-ring flex items-center justify-between gap-3 rounded-[14px] border p-4 text-left transition-all ${
                        on ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-[var(--line-2)] bg-white hover:border-[rgba(16,20,28,.24)]'
                      }`}
                    >
                      <div>
                        <div className={`text-[14px] font-extrabold ${on ? 'text-[var(--brand-ink)]' : ''}`}>{s.label}</div>
                        <div className="text-[11.5px] text-[var(--sub)]">{s.hint}</div>
                      </div>
                      <span className={`grid h-6 w-6 place-items-center rounded-full ${on ? 'bg-[var(--brand)] text-white' : 'bg-[#eef0f3] text-transparent'}`}>
                        <Icon name="check" size={13} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="h2">{STEP_TITLES[2]}</div>
              <p className="small mt-1">불편한 점을 최대 3개까지.</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {SYMPTOM_OPTIONS.map((s) => {
                  const on = answers.symptoms.includes(s.value)
                  return (
                    <button
                      key={s.value}
                      onClick={() => toggle('symptoms', s.value)}
                      className={`focus-ring flex items-center justify-between gap-3 rounded-[14px] border p-4 text-left transition-all ${
                        on ? 'border-[var(--brand)] bg-[var(--brand-soft)]' : 'border-[var(--line-2)] bg-white hover:border-[rgba(16,20,28,.24)]'
                      }`}
                    >
                      <div>
                        <div className={`text-[14px] font-extrabold ${on ? 'text-[var(--brand-ink)]' : ''}`}>{s.label}</div>
                        <div className="text-[11.5px] text-[var(--sub)]">{s.hint}</div>
                      </div>
                      <span className={`grid h-6 w-6 place-items-center rounded-full ${on ? 'bg-[var(--brand)] text-white' : 'bg-[#eef0f3] text-transparent'}`}>
                        <Icon name="check" size={13} />
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="h2">{STEP_TITLES[3]}</div>
              <div className="mt-5 text-[12.5px] font-bold text-[var(--sub)]">렌즈 예산 (양안 1조)</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {BUDGET_OPTIONS.map((b) => (
                  <Chip key={b.value} on={answers.budget === b.value} onClick={() => setAnswers({ ...answers, budget: b.value })}>
                    {b.label}
                  </Chip>
                ))}
              </div>
              <div className="mt-6 text-[12.5px] font-bold text-[var(--sub)]">누진다초점 경험</div>
              <div className="mt-2">
                <Seg
                  value={answers.progressive}
                  onChange={(v) => setAnswers({ ...answers, progressive: v })}
                  label="누진 경험"
                  options={[
                    { value: 'none', label: '처음' },
                    { value: 'some', label: '써 봤지만 불편' },
                    { value: 'wearing', label: '지금도 착용' },
                  ]}
                />
              </div>
              <div className="mt-6 rounded-[14px] bg-[#fafbfc] p-4 text-[12px] leading-relaxed text-[var(--sub)]">
                추천은 사용 환경·불편·예산을 점수로 합산해 2~3개를 고릅니다. 최종 선택은 검안 결과와 착용 테스트로 정하세요.
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {[
                  '추천 렌즈는 브랜드가 겹치지 않게 3개',
                  '비교샷으로 빛·두께를 바로 확인',
                  '가격표에서 2~3개 견적 비교',
                ].map((t) => (
                  <div key={t} className="flex items-start gap-1.5 rounded-[10px] border border-[var(--line)] px-2.5 py-2 text-[11px] font-semibold text-[var(--sub)]">
                    <Icon name="check" size={12} className="mt-[1px] shrink-0 text-[var(--brand)]" />
                    {t}
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="mt-7 flex items-center justify-between">
            <Btn variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
              <Icon name="left" size={15} /> 이전
            </Btn>
            {step < 3 ? (
              <Btn onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
                다음 <Icon name="right" size={15} />
              </Btn>
            ) : (
              <Btn onClick={finish}>
                추천 보기 <Icon name="sparkle" size={15} />
              </Btn>
            )}
          </div>
        </div>

        {/* right helper column */}
        <aside className="hidden content-start gap-3 lg:grid">
          <div className="card p-4">
            <div className="text-[10.5px] font-extrabold tracking-[0.1em] text-[var(--sub-2)]">이렇게 이어집니다</div>
            <div className="mt-2 grid gap-2.5">
              {[
                ['문진', '4단계, 1분'],
                ['추천', '브랜드 겹치지 않게 3개'],
                ['비교샷', '손님 앞에서 바로'],
                ['견적', '2~3개 나란히'],
              ].map(([t, d], i) => (
                <div key={t} className="flex items-start gap-2">
                  <span className="mono mt-[1px] grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[10px] font-extrabold text-[var(--brand)]">
                    {i + 1}
                  </span>
                  <div>
                    <div className="text-[12.5px] font-bold">{t}</div>
                    <div className="text-[10.5px] text-[var(--sub)]">{d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-4">
            <div className="text-[10.5px] font-extrabold tracking-[0.1em] text-[var(--sub-2)]">바로 보여줄 비교샷</div>
            <div className="mt-2 grid gap-1">
              {[
                ['drive', '주·야간 대비감도'],
                ['photochromic', '변색 농도'],
                ['surface', '구면 vs 양면비구면'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => go(`#/guide/${id}`)}
                  className="flex items-center justify-between rounded-[9px] bg-[#fafbfc] px-2.5 py-2 text-left text-[11.5px] font-bold text-[var(--sub)] hover:bg-[#f1f3f6] hover:text-[var(--ink)]"
                >
                  {label}
                  <Icon name="right" size={12} />
                </button>
              ))}
            </div>
          </div>
          <div className="rounded-[14px] bg-[var(--brand-soft)] p-3.5 text-[11px] leading-relaxed text-[var(--brand-ink)]">
            상담 모드를 켜면 가격표에서 안경사 메모와 권장가가 숨고 매장가만 보입니다.
          </div>
        </aside>
      </div>
    </div>
  )
}
