import { useState } from 'react'
import { CATEGORIES } from '../data/categories'
import { GUIDES } from '../data/guides'
import { QUICK } from '../lib/markings'
import { useStore } from '../lib/store'
import { asset } from '../lib/asset'
import { Icon } from '../ui'

/**
 * 첫 화면 — 6대 카테고리만 크게 보여 주는 클릭형 홈.
 * 카테고리를 고르면 그 렌즈의 라인업·가격·비교샷 화면으로 바로 들어갑니다.
 * 숨김마킹 검색은 한 줄로 줄여 아래에 두었습니다(기존 동선 유지).
 */
export default function Home({ go }: { go: (p: string) => void }) {
  const { consults } = useStore()
  const [mark, setMark] = useState('')

  /** 숨김마킹 검색 — 코드·브랜드를 들고 검색 탭으로 넘깁니다. */
  const openMarkings = (code?: string) => {
    const q = (code ?? mark).trim()
    go(q ? `#/markings?q=${encodeURIComponent(q)}` : '#/markings')
  }

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-8 pt-6 md:px-7 md:pt-8">
      {/* 제목 */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="eyebrow flex items-center gap-2">
            <span className="h-1 w-1 rounded-full bg-[var(--brand)]" /> EYERECIPE · LENS CONSULTATION
          </div>
          <h1 className="h1 mt-2">렌즈 6가지, 눌러서 바로 설명</h1>
          <p className="lead mt-2 max-w-[640px]">
            카테고리를 고르면 라인업·가격·비교샷이 한 화면에서 이어집니다. 아이패드에서 손님과 함께 보세요.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => go('#/consult')} className="btn btn-primary focus-ring">
            <Icon name="user" size={16} /> 상담 시작
          </button>
          {consults.length > 0 && (
            <button onClick={() => go('#/consult')} className="btn btn-ghost focus-ring">
              <Icon name="clock" size={15} /> 최근 상담 {consults.length}건
            </button>
          )}
        </div>
      </div>

      {/* 6대 카테고리 — 태블릿에서 3×2 */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="home-categories">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => go(c.href)}
            data-category={c.id}
            className="card card-hover focus-ring group flex items-center gap-3.5 p-3.5 text-left"
          >
            <span className="relative h-[66px] w-[66px] shrink-0 overflow-hidden rounded-[14px] bg-[var(--media)]">
              <img
                src={asset(c.image)}
                alt=""
                loading="eager"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.05]"
              />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="mono text-[10.5px] font-extrabold text-[var(--brand)]">{c.no}</span>
                <span className="text-[15.5px] font-extrabold tracking-tight">{c.title}</span>
              </span>
              <span className="mt-0.5 line-clamp-2 text-[11.5px] font-semibold leading-snug text-[var(--sub)]">
                {c.items.join(' · ')}
              </span>
              <span className="mt-1 block truncate text-[10.5px] text-[var(--sub-2)]">{c.tagline}</span>
            </span>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--brand-soft)] text-[var(--brand)] transition-colors group-hover:bg-[var(--brand)] group-hover:text-white">
              <Icon name="right" size={15} />
            </span>
          </button>
        ))}
      </div>

      {/* 숨김마킹 검색 — 한 줄 위젯 */}
      <section className="card mt-4 p-3.5 md:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="flex shrink-0 items-center gap-2.5 lg:w-[232px]">
            <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-[var(--brand-soft)] text-[var(--brand)]">
              <Icon name="search" size={17} />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-extrabold">렌즈 숨김마킹 검색</div>
              <div className="text-[10.5px] font-semibold text-[var(--sub-2)]">국내 20개 브랜드 · 음각 코드로 확인</div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              openMarkings()
            }}
            className="flex min-w-0 flex-1 gap-2"
          >
            <div className="relative min-w-0 flex-1">
              <Icon
                name="search"
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sub-2)]"
              />
              <input
                value={mark}
                onChange={(e) => setMark(e.target.value)}
                placeholder="마킹 코드 · 브랜드 (예: I274, HOYA)"
                aria-label="숨김마킹 코드 또는 브랜드"
                className="h-11 w-full rounded-[12px] border border-[var(--line-2)] bg-white pl-10 pr-3 text-[13px] font-medium outline-none focus:border-[var(--brand-2)] focus:ring-4 focus:ring-[rgba(31,78,140,.08)]"
              />
            </div>
            <button type="submit" className="btn btn-primary focus-ring h-11 shrink-0 px-4 text-[13px]">
              마킹 찾기 <Icon name="right" size={14} />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK.slice(0, 3).map((c) => {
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
            <button
              onClick={() => openMarkings()}
              className="focus-ring flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-[var(--brand)] hover:bg-[var(--brand-soft)]"
            >
              전체 보기 <Icon name="right" size={12} />
            </button>
          </div>
        </div>
      </section>

      {/* 바로가기 */}
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {[
          { label: '브랜드 가격표', desc: '니콘 · 바리락스 · 아사히라이트 · 토니폼', icon: 'chart', href: '#/prices?tab=brand' },
          { label: '렌즈 시뮬레이션', desc: `비교샷 ${GUIDES.length}종 한 번에`, icon: 'layers', href: '#/guides' },
          { label: '매장 기본 단가표', desc: '변색 · 누진 · 오피스 포함', icon: 'grid', href: '#/prices?tab=basic' },
        ].map((q) => (
          <button
            key={q.label}
            onClick={() => go(q.href)}
            className="focus-ring flex items-center gap-2.5 rounded-[14px] border border-[var(--line)] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[var(--line-2)]"
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f1f2f4] text-[var(--sub)]">
              <Icon name={q.icon} size={15} />
            </span>
            <span className="min-w-0">
              <span className="block text-[12.5px] font-extrabold">{q.label}</span>
              <span className="block truncate text-[10.5px] text-[var(--sub-2)]">{q.desc}</span>
            </span>
          </button>
        ))}
      </div>

      <footer className="mt-8 flex flex-col items-center gap-1 border-t border-[var(--line)] pt-5 text-center">
        <div className="text-[11px] font-bold tracking-[0.14em] text-[var(--sub-2)]">EYERECIPE</div>
        <div className="text-[11px] leading-relaxed text-[var(--sub-2)]">
          가격·시뮬레이션은 상담용 참고 자료입니다. 실제 처방과 제품 사양은 검안 결과와 제조사 자료를 따릅니다.
        </div>
      </footer>
    </div>
  )
}
