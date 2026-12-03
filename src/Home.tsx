import { useMemo, useState } from 'react'
import { CONCERNS, ConcernKey, ENVS, EnvKey, MODULES, recommend } from './lib/modules'
import { Icon, Tag } from './components/ui'

export default function Home({ go }: { go: (p: string) => void }) {
  const [envs, setEnvs] = useState<EnvKey[]>([])
  const [concerns, setConcerns] = useState<ConcernKey[]>([])
  const recs = useMemo(() => recommend(envs, concerns), [envs, concerns])

  const toggle = <T,>(list: T[], v: T, set: (x: T[]) => void) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  return (
    <div className="fade-up">
      {/* hero */}
      <section className="mx-auto w-full max-w-[1240px] px-4 pt-8 md:px-8 md:pt-14">
        <div className="grid items-center gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          <div>
            <div className="eyebrow">EyeRecipe · Lens Consultation</div>
            <h1 className="title-xl mt-2.5">
              말로 설명하던 렌즈를,
              <br />
              손님과 함께 <span className="text-[var(--accent)]">눈으로</span> 확인합니다.
            </h1>
            <p className="body-sub mt-4 max-w-[520px]">
              야간 빛번짐부터 누진 시야까지. 아이패드나 매장 PC에서 장면을 밀어 보며 3분 안에 상담을 마칩니다.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12.5px] text-[var(--sub)]">
              <span className="flex items-center gap-1.5"><Icon name="layers" size={15} />9가지 렌즈 시뮬레이션</span>
              <span className="flex items-center gap-1.5"><Icon name="eye" size={15} />Before / After 비교</span>
              <span className="flex items-center gap-1.5"><Icon name="doc" size={15} />브랜드·가격 안내</span>
            </div>
          </div>
          <div className="hidden justify-center lg:flex">
            <LensMark />
          </div>
        </div>
      </section>

      {/* consultation */}
      <section className="mx-auto mt-8 w-full max-w-[1240px] px-4 md:mt-12 md:px-8">
        <div className="grid items-start gap-3 lg:grid-cols-[1.35fr_1fr]">
          <div className="card p-4 md:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="eyebrow">Step 01 · 간편 상담</div>
                <h2 className="title-md mt-1.5">손님의 환경과 고민을 골라 주세요</h2>
              </div>
              {(envs.length > 0 || concerns.length > 0) && (
                <button
                  className="btn btn-quiet !min-h-[34px] !px-2.5 text-[11.5px]"
                  onClick={() => {
                    setEnvs([])
                    setConcerns([])
                  }}
                >
                  <Icon name="reset" size={13} />
                  초기화
                </button>
              )}
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ink)] text-[10.5px] font-bold text-[var(--bg)]">1</span>
                <span className="text-[13px] font-semibold">주로 어떤 상황에서 쓰시나요?</span>
                <span className="text-[11px] text-[var(--sub-2)]">여러 개 선택 가능</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {ENVS.map((e) => {
                  const on = envs.includes(e.key)
                  return (
                    <button key={e.key} className="chip !justify-start !px-3.5 !py-3 text-left" data-on={on} onClick={() => toggle(envs, e.key, setEnvs)}>
                      <Icon name={e.icon} size={18} className="shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-semibold leading-tight">{e.label}</span>
                        <span className={'block text-[11px] leading-tight ' + (on ? 'text-white/70' : 'text-[var(--sub-2)]')}>{e.hint}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2 flex items-center gap-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ink)] text-[10.5px] font-bold text-[var(--bg)]">2</span>
                <span className="text-[13px] font-semibold">요즘 가장 불편한 점은?</span>
                <span className="text-[11px] text-[var(--sub-2)]">여러 개 선택 가능</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {CONCERNS.map((c) => {
                  const on = concerns.includes(c.key)
                  return (
                    <button key={c.key} className="chip !justify-start !px-3.5 !py-3 text-left" data-on={on} onClick={() => toggle(concerns, c.key, setConcerns)}>
                      <Icon name={c.icon} size={18} className="shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-[13.5px] font-semibold leading-tight">{c.label}</span>
                        <span className={'block text-[11px] leading-tight ' + (on ? 'text-white/70' : 'text-[var(--sub-2)]')}>{c.hint}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="card flex flex-col p-4 md:p-6">
            <div className="flex items-center justify-between">
              <div className="eyebrow">Step 02 · 추천</div>
              {recs.length > 0 && <Tag tone="accent">추천 {recs.length}가지</Tag>}
            </div>

            {recs.length === 0 ? (
              <div className="flex flex-1 flex-col items-start justify-center gap-3 py-8">
                <Icon name="eye" size={30} className="text-[var(--sub-2)]" />
                <div className="text-[14px] font-semibold">왼쪽에서 환경이나 고민을 골라 주세요</div>
                <p className="text-[12.5px] leading-relaxed text-[var(--sub)]">
                  선택하면 그 자리에서 맞는 렌즈를 추천하고, 바로 해당 장면 시뮬레이션으로 연결합니다.
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-2">
                {recs.map((r, i) => (
                  <button
                    key={r.moduleId}
                    onClick={() => go(`#/sim/${r.moduleId}`)}
                    className="group w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3.5 text-left transition-all hover:border-[var(--ink)]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[11.5px] font-bold text-[var(--accent)]">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-[14px] font-bold">{r.name}</span>
                          <Icon name="arrow" size={16} className="shrink-0 text-[var(--sub-2)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--ink)]" />
                        </span>
                        <span className="mt-0.5 block text-[11.5px] text-[var(--sub)]">{r.reason}</span>
                        <span className="mt-1.5 flex flex-wrap gap-1">
                          {r.tags.map((t) => (
                            <Tag key={t}>{t}</Tag>
                          ))}
                        </span>
                      </span>
                    </div>
                  </button>
                ))}
                <div className="pt-1.5">
                  <button className="btn btn-primary w-full" onClick={() => go(`#/sim/${recs[0].moduleId}`)}>
                    <Icon name="eye" size={17} />
                    {recs[0].name} 장면으로 보기
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* modules */}
      <section className="mx-auto mt-10 w-full max-w-[1240px] px-4 md:mt-14 md:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="eyebrow">Lens Modules</div>
            <h2 className="title-md mt-1.5">렌즈별 시뮬레이션</h2>
          </div>
          <span className="hidden text-[11.5px] text-[var(--sub-2)] sm:block">번호 순서대로 보여 주셔도 좋습니다</span>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((m) => (
            <button
              key={m.id}
              onClick={() => go(`#/sim/${m.id}`)}
              className="card group flex flex-col p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--line-strong)]"
            >
              <div className="flex items-center justify-between">
                <span className="tabular text-[11px] font-bold text-[var(--sub-2)]">{m.no}</span>
                <Icon name={m.icon} size={18} className="text-[var(--sub)]" />
              </div>
              <div className="mt-3 text-[14.5px] font-bold leading-snug">{m.title}</div>
              <div className="mt-1 text-[11.5px] leading-relaxed text-[var(--sub)]">{m.short}</div>
              <div className="mt-auto flex items-center gap-1 pt-3 text-[11.5px] font-semibold text-[var(--accent)]">
                보기
                <Icon name="arrow" size={13} className="transition-transform group-hover:translate-x-0.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* guide + markings banners */}
      <section className="mx-auto mt-6 grid w-full max-w-[1240px] gap-2.5 px-4 md:mt-8 md:grid-cols-2 md:px-8">
        <button
          onClick={() => go('#/guide')}
          className="group flex w-full items-center gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-4 text-left transition-colors hover:border-[var(--line-strong)] md:px-6"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--ink)] shadow-sm">
            <Icon name="doc" size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-bold">브랜드 · 가격 안내</span>
            <span className="mt-0.5 block text-[11.5px] leading-relaxed text-[var(--sub)]">
              취급 브랜드 12곳과 렌즈 종류별 참고 가격 — 매장가로 수정해 쓰세요
            </span>
          </span>
          <Icon name="arrow" size={18} className="shrink-0 text-[var(--sub)] transition-transform group-hover:translate-x-0.5" />
        </button>
        <button
          onClick={() => go('#/markings')}
          className="group flex w-full items-center gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-4 text-left transition-colors hover:border-[var(--line-strong)] md:px-6"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--ink)] shadow-sm">
            <Icon name="search" size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[14px] font-bold">숨김마킹 검색</span>
            <span className="mt-0.5 block text-[11.5px] leading-relaxed text-[var(--sub)]">
              타 매장에서 맞춰 온 렌즈를 레이저 음각만으로 판별 — 20개 브랜드 · 100여 개 코드
            </span>
          </span>
          <Icon name="arrow" size={18} className="shrink-0 text-[var(--sub)] transition-transform group-hover:translate-x-0.5" />
        </button>
      </section>

      <footer className="mx-auto mt-10 w-full max-w-[1240px] px-4 pb-10 md:px-8">
        <div className="flex flex-col gap-2 border-t border-[var(--line)] pt-5 text-[11.5px] text-[var(--sub-2)] sm:flex-row sm:items-center sm:justify-between">
          <span>EyeRecipe | 아이레시피 렌즈 상담 솔루션</span>
          <span>화면의 시뮬레이션은 렌즈 원리를 설명하기 위한 예시입니다. 실제 처방은 검안 결과에 따릅니다.</span>
        </div>
      </footer>
    </div>
  )
}

function LensMark() {
  return (
    <svg width="270" height="270" viewBox="0 0 270 270" aria-hidden="true">
      <defs>
        <radialGradient id="lensGrad" cx="0.42" cy="0.38" r="0.7">
          <stop offset="0" stopColor="var(--surface)" />
          <stop offset="0.65" stopColor="var(--accent-soft)" />
          <stop offset="1" stopColor="var(--brass-soft)" />
        </radialGradient>
        <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.9" />
          <stop offset="1" stopColor="var(--brass)" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <circle cx="135" cy="135" r="112" fill="none" stroke="var(--line)" strokeWidth="1" />
      <circle cx="135" cy="135" r="86" fill="url(#lensGrad)" stroke="var(--line-strong)" strokeWidth="1.2" />
      <circle cx="135" cy="135" r="86" fill="none" stroke="url(#ringGrad)" strokeWidth="2" opacity="0.55" />
      <circle cx="135" cy="135" r="34" fill="none" stroke="var(--brass)" strokeWidth="1.2" opacity="0.75" />
      <circle cx="135" cy="135" r="5" fill="var(--ink)" opacity="0.75" />
      <path d="M135 27 A108 108 0 0 1 243 135" fill="none" stroke="var(--brass)" strokeWidth="1" opacity="0.5" strokeDasharray="2 6" />
      <text x="135" y="24" fontSize="9" textAnchor="middle" fill="var(--sub-2)" letterSpacing="3">EYE RECIPE</text>
      <text x="135" y="258" fontSize="9" textAnchor="middle" fill="var(--sub-2)" letterSpacing="2">LENS CONSULTATION</text>
    </svg>
  )
}
