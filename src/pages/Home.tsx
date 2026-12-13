import { useState } from 'react'
import { GUIDES } from '../data/guides'
import { BRANDS, PRODUCTS } from '../data/lenses'
import { QUICK } from '../lib/markings'
import { useStore } from '../lib/store'
import { asset } from '../lib/asset'
import { Icon } from '../ui'

export default function Home({ go }: { go: (p: string) => void }) {
  const { consults, settings } = useStore()
  const priced = PRODUCTS.filter((p) => p.price != null).length
  const [mark, setMark] = useState('')

  /** 숨김마킹 검색 — 코드·브랜드를 들고 검색 탭으로 넘깁니다. */
  const openMarkings = (code?: string) => {
    const q = (code ?? mark).trim()
    go(q ? `#/markings?q=${encodeURIComponent(q)}` : '#/markings')
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 md:px-7 md:py-10">
      {/* hero */}
      <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div>
          <div className="eyebrow flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-[var(--brand)]" /> EYERECIPE · LENS CONSULTATION
          </div>
          <h1 className="h-display mt-3">
            손님 앞에서 3분,
            <br />
            <span className="text-[var(--brand)]">렌즈</span>를 눈으로 보여줍니다.
          </h1>
          <p className="lead mt-4 max-w-[520px]">
            문진 → 추천 → 특수렌즈 비교 → 브랜드별 가격표까지 한 화면에서 이어집니다.
            아이패드·매장 PC·모바일에서 바로 열고, 손님과 같이 봅니다.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button onClick={() => go('#/consult')} className="btn btn-primary btn-lg focus-ring">
              <Icon name="user" size={18} /> 상담 시작
            </button>
            <button onClick={() => go('#/guides')} className="btn btn-ghost btn-lg focus-ring">
              <Icon name="layers" size={18} /> 렌즈 가이드
            </button>
            <button onClick={() => go('#/prices')} className="btn btn-soft btn-lg focus-ring">
              <Icon name="chart" size={18} /> 가격표
            </button>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-7 gap-y-3">
            {[
              [`${GUIDES.length}`, '특수렌즈 비교 가이드'],
              [`${BRANDS.length}`, '취급 브랜드'],
              [`${priced}+`, '브랜드별 가격'],
              ['20', '숨김마킹 브랜드'],
            ].map(([v, l]) => (
              <div key={l}>
                <div className="mono text-[21px] font-extrabold leading-none">{v}</div>
                <div className="mt-1 text-[11.5px] font-semibold text-[var(--sub)]">{l}</div>
              </div>
            ))}
          </div>
          {consults.length > 0 && (
            <button
              onClick={() => go('#/consult')}
              className="focus-ring mt-6 flex items-center gap-2 rounded-full bg-[var(--brand-soft)] px-3.5 py-2 text-[12px] font-bold text-[var(--brand-ink)]"
            >
              <Icon name="clock" size={14} /> 최근 상담 {consults.length}건 · {consults[0].customer || '이름 없음'} ·{' '}
              {new Date(consults[0].at).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' })}
            </button>
          )}
        </div>

        {/* 숨김마킹 검색 */}
        <div className="relative">
          <div className="flex h-full flex-col overflow-hidden rounded-[24px] border border-[var(--line)] bg-white shadow-[var(--shadow-lg)]">
            <div className="border-b border-[var(--line)] bg-[#fafbfc] px-5 py-4 md:px-6">
              <div className="flex items-center justify-between gap-2">
                <div className="eyebrow">MARKING SEARCH</div>
                <span className="tag tag-blue">국내 20개 브랜드</span>
              </div>
              <div className="mt-1.5 text-[19px] font-extrabold tracking-tight">렌즈 숨김마킹 검색</div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--sub)]">타 매장에서 맞춘 렌즈의 브랜드·제품·굴절률을 음각 마킹으로 확인합니다.</p>
            </div>
            <div className="flex flex-1 flex-col gap-3 p-5 md:p-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  openMarkings()
                }}
                className="flex gap-2"
              >
                <div className="relative min-w-0 flex-1">
                  <Icon name="search" size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sub-2)]" />
                  <input
                    value={mark}
                    onChange={(e) => setMark(e.target.value)}
                    placeholder="마킹 코드 · 브랜드 (예: I274, HOYA)"
                    className="h-11 w-full rounded-[12px] border border-[var(--line-2)] bg-white pl-10 pr-3 text-[13px] font-medium outline-none focus:border-[var(--brand-2)] focus:ring-4 focus:ring-[rgba(31,78,140,.08)]"
                  />
                </div>
                <button type="submit" className="btn btn-primary focus-ring h-11 shrink-0 px-4 text-[13px]">
                  마킹 찾기 <Icon name="right" size={14} />
                </button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {QUICK.slice(0, 4).map((c) => {
                  const code = c.code.split('/')[0].trim()
                  return (
                  <button
                    key={c.code + c.brand}
                    onClick={() => openMarkings(code)}
                    className="focus-ring flex items-center gap-1.5 rounded-full border border-[var(--line-2)] bg-white px-2.5 py-1 text-[11px] font-bold text-[var(--sub)] hover:border-[var(--brand)] hover:text-[var(--brand)]"
                  >
                    <span className="mono">{code}</span>
                    <span className="text-[10px] font-semibold text-[var(--sub-2)]">{c.brand}</span>
                  </button>
                  )
                })}
              </div>
              <ol className="mt-auto grid gap-2 border-t border-[var(--line)] pt-3">
                {[
                  ['01', '조명을 비스듬히', '형광등 아래 30°로 기울이면 레이저 음각이 가장 잘 보입니다.'],
                  ['02', '코쪽부터 읽기', '제품 코드는 코 쪽, 홀마크는 귀 쪽에 있습니다.'],
                  ['03', '굴절률 확인', '코드 뒤 숫자(60·67·74)가 굴절률입니다.'],
                ].map(([n, t, d]) => (
                  <li key={n} className="flex gap-3">
                    <span className="mono mt-[1px] w-[18px] shrink-0 text-[10.5px] font-extrabold text-[var(--brand)]">{n}</span>
                    <div className="min-w-0">
                      <div className="text-[12px] font-extrabold">{t}</div>
                      <div className="text-[11px] leading-snug text-[var(--sub)]">{d}</div>
                    </div>
                  </li>
                ))}
              </ol>
              <button
                onClick={() => openMarkings()}
                className="focus-ring flex items-center justify-between gap-2 rounded-[12px] bg-[var(--brand-soft)] px-3.5 py-2.5 text-left text-[12px] font-extrabold text-[var(--brand-ink)]"
              >
                <span>브랜드별 마킹 표 · 읽는 법 전체 보기</span>
                <Icon name="right" size={14} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* consult flow */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <div>
            <div className="eyebrow">CONSULT FLOW</div>
            <h2 className="h2 mt-1">손님과 앉으면 이 순서로</h2>
          </div>
          <button onClick={() => go('#/consult')} className="hidden items-center gap-1 text-[12.5px] font-bold text-[var(--brand)] sm:flex">
            바로 시작 <Icon name="right" size={13} />
          </button>
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-4">
          {[
            { n: '01', t: '문진', d: '연령·사용 환경·불편을 5문항으로', icon: 'user', href: '#/consult' },
            { n: '02', t: '추천', d: '근거와 함께 렌즈 2~3개 제시', icon: 'target', href: '#/consult' },
            { n: '03', t: '비교샷', d: '빛·변색·두께를 그 자리에서', icon: 'layers', href: '#/guides' },
            { n: '04', t: '견적', d: '브랜드 가격표에서 나란히 비교', icon: 'chart', href: '#/prices' },
          ].map((s) => (
            <button key={s.n} onClick={() => go(s.href)} className="card card-hover focus-ring group p-4 text-left">
              <div className="flex items-center justify-between">
                <span className="mono text-[11px] font-extrabold text-[var(--sub-2)]">{s.n}</span>
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)]">
                  <Icon name={s.icon} size={16} />
                </span>
              </div>
              <div className="mt-3 text-[15px] font-extrabold">{s.t}</div>
              <div className="mt-0.5 text-[11.5px] leading-snug text-[var(--sub)]">{s.d}</div>
            </button>
          ))}
        </div>
      </section>

      {/* guide cards */}
      <section className="mt-12">
        <div className="flex items-end justify-between">
          <div>
            <div className="eyebrow">LENS GUIDE</div>
            <h2 className="h2 mt-1">특수렌즈 비교샷</h2>
            <p className="small mt-1">같은 사진·같은 구도에서 렌즈 효과만 바꿔 비교합니다.</p>
          </div>
          <button onClick={() => go('#/guides')} className="hidden items-center gap-1 text-[12.5px] font-bold text-[var(--brand)] sm:flex">
            전체 보기 <Icon name="right" size={13} />
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GUIDES.slice(0, 6).map((g) => (
            <button
              key={g.id}
              onClick={() => go(`#/guide/${g.id}`)}
              className="card card-hover focus-ring group flex h-full w-full flex-col overflow-hidden text-left"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--media)]">
                <img
                  src={asset(g.image)}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
                  {g.scene}
                </span>
                <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between">
                  <span className="text-[12px] font-bold text-white/95">{g.brand}</span>
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white/90 text-[var(--ink)] opacity-0 transition-opacity group-hover:opacity-100">
                    <Icon name="arrowUpRight" size={13} />
                  </span>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center gap-2">
                  <span className="mono text-[10.5px] font-extrabold text-[var(--brand)]">{g.no}</span>
                  <span className="text-[15px] font-extrabold">{g.title}</span>
                </div>
                <div className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-[var(--sub)]">{g.lead}</div>
                <div className="mt-auto flex flex-wrap gap-1 pt-2.5">
                  {g.chips.slice(0, 3).map((c) => (
                    <span key={c} className="tag tag-gray">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* brand price strip */}
      <section className="mt-12">
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:p-6">
            <div className="min-w-0">
              <div className="eyebrow">LENS PRICE</div>
              <h2 className="h2 mt-1">기본렌즈 단가표 · 브랜드 가격표</h2>
              <p className="small mt-1">기본렌즈는 사진 카드로 바로 견적하고, 브랜드 렌즈는 권장소비자가에서 매장가를 계산해 씁니다. 상담 모드에서는 손님용 가격만 보입니다.</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button onClick={() => go('#/prices?tab=basic')} className="btn btn-dark focus-ring">
                기본렌즈 단가표 <Icon name="right" size={15} />
              </button>
              <button onClick={() => go('#/prices?tab=brand')} className="btn btn-ghost focus-ring">
                브랜드 가격표
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 border-t border-[var(--line)] bg-[#fafbfc] px-5 py-4">
            {BRANDS.map((b) => (
              <button
                key={b.key}
                onClick={() => go(`#/prices?brand=${b.key}`)}
                className="focus-ring rounded-full border border-[var(--line-2)] bg-white px-3 py-1.5 text-[12px] font-bold text-[var(--sub)] hover:border-[var(--brand)] hover:text-[var(--brand)]"
              >
                {b.name}
                <span className="ml-1 text-[10px] font-semibold text-[var(--sub-2)]">{b.en}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* markings */}
      <section className="mt-4 grid gap-3 md:grid-cols-[1.4fr_1fr]">
        <button onClick={() => go('#/markings')} className="card card-hover focus-ring flex items-center justify-between gap-4 p-5 text-left">
          <div>
            <div className="eyebrow">MARKING SEARCH</div>
            <div className="mt-1 text-[16px] font-extrabold">렌즈 숨김마킹 검색</div>
            <p className="small mt-1">타 매장에서 맞춘 렌즈의 브랜드·제품·굴절률을 마킹으로 확인합니다. 국내 20개 브랜드.</p>
          </div>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f1f2f4] text-[var(--sub)]">
            <Icon name="search" size={18} />
          </span>
        </button>
        <div className="card flex items-center gap-3 p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--gold-soft)] text-[var(--gold)]">
            <Icon name="pin" size={18} />
          </span>
          <div className="min-w-0">
            <div className="text-[13.5px] font-extrabold">{settings.storeName}</div>
            <div className="text-[11.5px] text-[var(--sub)]">기본 할인율 {settings.discount}% · 이 브라우저에 저장</div>
          </div>
        </div>
      </section>

      <footer className="mt-10 flex flex-col items-center gap-1 border-t border-[var(--line)] pt-6 text-center">
        <div className="text-[11px] font-bold tracking-[0.14em] text-[var(--sub-2)]">EYERECIPE</div>
        <div className="text-[11px] text-[var(--sub-2)]">가격·시뮬레이션은 상담용 참고 자료입니다. 실제 처방과 제품 사양은 검안 결과와 제조사 자료를 따릅니다.</div>
      </footer>
    </div>
  )
}
