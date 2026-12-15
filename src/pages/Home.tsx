import { astigLabel, eyeKind, fmtPower, stageOf, useConsult } from '../lib/consult'
import { HomeLink, MemoPanel } from '../components/shell'
import { Icon } from '../ui'

const CARDS = [
  {
    key: 'consult',
    label: '상담하기',
    lead: '도수 입력부터 렌즈 선택까지',
    icon: 'user',
    primary: true,
  },
  { key: 'lens', label: '안경렌즈', lead: '브랜드별 가격표·비교', icon: 'glasses' },
  { key: 'catalog', label: '카탈로그', lead: '4사 가격표를 책처럼', icon: 'book' },
  { key: 'library', label: '보관함', lead: '설명 자료·마킹 검색', icon: 'grid' },
]

export default function Home({ go }: { go: (p: string) => void }) {
  const { rx, picked } = useConsult()
  const now = new Date()
  const dateText = now.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })
  const hasRx = rx.cur.r.sph != null || rx.cur.l.sph != null

  const target = (key: string) => {
    if (key === 'consult') go('#/consult')
    if (key === 'lens') go('#/matrix?cat=single-general')
    if (key === 'catalog') go('#/catalog')
    if (key === 'library') go('#/library')
  }

  return (
    <div className="min-h-[100svh] bg-[var(--bg)]">
      <div className="mx-auto flex min-h-[100svh] max-w-[1560px] flex-col px-4 pb-24 pt-4 sm:px-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[12px] font-bold text-[var(--sub)]">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-white shadow-sm">
              <Icon name="eye" size={17} className="text-[var(--brand)]" />
            </span>
            아이레시피
          </div>
          <div className="flex items-center gap-2">
            {picked && (
              <button
                onClick={() => go('#/matrix?cat=single-general')}
                className="hidden items-center gap-1.5 rounded-full border border-[#cfe0f7] bg-[#eef4fe] px-3 py-1.5 text-[11.5px] font-bold text-[var(--brand)] sm:flex"
              >
                <Icon name="check" size={12} /> 선택한 렌즈 · {picked.label}
              </button>
            )}
            <HomeLink go={go} />
          </div>
        </div>

        <div className="mt-4 grid flex-1 gap-5 lg:grid-cols-[330px_minmax(0,1fr)]">
          <div className="flex flex-col gap-4">
            <MemoPanel />

            <div className="mt-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[var(--sub)] shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#22a06b]" />
                {hasRx ? `상담 도수 ${rx.cur.r.sph != null ? '입력됨' : '일부 입력'}` : '상담 준비됨'}
              </div>
              <h1 className="mt-3 text-[34px] font-extrabold leading-[1.12] tracking-[-0.03em] text-[#12161d] sm:text-[40px]">
                방문해 주셔서
                <br />
                감사합니다.
              </h1>
              <p className="mt-3 text-[12.5px] font-semibold text-[var(--sub)]">{dateText}</p>
              {hasRx && (
                <p className="mt-1 text-[12px] text-[var(--sub-2)]">
                  R {rx.cur.r.sph != null ? rx.cur.r.sph.toFixed(2) : '—'} · L {rx.cur.l.sph != null ? rx.cur.l.sph.toFixed(2) : '—'} ·{' '}
                  {stageOf(rx.cur.r.sph ?? rx.cur.l.sph).label}
                </p>
              )}
            </div>

          </div>

          <div>
            <div className="mb-2 text-[11.5px] font-bold text-[var(--sub)]">가격표</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {CARDS.map((c) => (
                <button
                  key={c.key}
                  onClick={() => target(c.key)}
                  className="focus-ring group relative flex aspect-[1/1.02] flex-col justify-between rounded-[18px] p-4 text-left transition-all hover:-translate-y-0.5"
                  style={
                    c.primary
                      ? { background: 'linear-gradient(160deg,#0072ef,#0057c4)', boxShadow: '0 18px 40px -18px rgba(0,114,239,.62)' }
                      : { background: '#fff', border: '1px solid rgba(16,20,28,.06)', boxShadow: '0 10px 30px -24px rgba(16,20,28,.5)' }
                  }
                >
                  <span
                    className="grid h-11 w-11 place-items-center rounded-[13px]"
                    style={c.primary ? { background: 'rgba(255,255,255,.18)', color: '#fff' } : { background: '#f2f4f7', color: '#4a5567' }}
                  >
                    <Icon name={c.icon} size={21} />
                  </span>
                  <span>
                    <span className={`block text-[15.5px] font-extrabold tracking-tight ${c.primary ? 'text-white' : 'text-[#12161d]'}`}>{c.label}</span>
                    <span className={`mt-0.5 block text-[11px] leading-snug ${c.primary ? 'text-white/80' : 'text-[var(--sub-2)]'}`}>{c.lead}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <button
                onClick={() => go('#/matrix?cat=prog-general')}
                className="focus-ring rounded-[16px] border border-[var(--line)] bg-white p-4 text-left transition-colors hover:border-[#b9d4f6]"
              >
                <div className="flex items-center gap-2 text-[12px] font-extrabold text-[#22314a]">
                  <Icon name="layers" size={15} className="text-[var(--brand)]" /> 다초점 비교
                </div>
                <div className="mt-1 text-[11px] leading-relaxed text-[var(--sub)]">니콘·바리락스·아사히·토니폼 누진을 굴절률별로</div>
              </button>
              <button
                onClick={() => go('#/matrix?cat=func-myopia')}
                className="focus-ring rounded-[16px] border border-[var(--line)] bg-white p-4 text-left transition-colors hover:border-[#b9d4f6]"
              >
                <div className="flex items-center gap-2 text-[12px] font-extrabold text-[#22314a]">
                  <Icon name="shield" size={15} className="text-[var(--brand)]" /> 근시억제
                </div>
                <div className="mt-1 text-[11px] leading-relaxed text-[var(--sub)]">스텔리스트·프리벤시아 상담 자료</div>
              </button>
              <button
                onClick={() => go('#/library?tab=marking')}
                className="focus-ring rounded-[16px] border border-[var(--line)] bg-white p-4 text-left transition-colors hover:border-[#b9d4f6]"
              >
                <div className="flex items-center gap-2 text-[12px] font-extrabold text-[#22314a]">
                  <Icon name="search" size={15} className="text-[var(--brand)]" /> 숨김마킹 검색
                </div>
                <div className="mt-1 text-[11px] leading-relaxed text-[var(--sub)]">타 매장에서 맞춘 렌즈 확인</div>
              </button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[16px] border border-[var(--line)] bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-extrabold text-[var(--sub)]">이번 상담 도수</span>
                  <button onClick={() => go('#/consult')} className="focus-ring text-[10.5px] font-bold text-[var(--brand)]">
                    {hasRx ? '수정' : '입력'}
                  </button>
                </div>
                <div className="mono mt-2 flex items-baseline gap-3 text-[17px] font-extrabold tracking-tight text-[#0f1e33]">
                  <span>R {rx.cur.r.sph != null ? fmtPower(rx.cur.r.sph) : '—'}</span>
                  <span className="text-[var(--sub-2)]">/</span>
                  <span>L {rx.cur.l.sph != null ? fmtPower(rx.cur.l.sph) : '—'}</span>
                </div>
                <div className="mt-1 text-[11px] text-[var(--sub)]">
                  {hasRx ? `${eyeKind(rx.cur.r.sph, rx.cur.r.cyl)} · ${astigLabel(rx.cur.r.cyl)}` : '상담을 시작하면 눈 상태 분석까지 이어집니다'}
                </div>
              </div>
              <div className="rounded-[16px] border border-[var(--line)] bg-white p-4">
                <div className="text-[11.5px] font-extrabold text-[var(--sub)]">선택한 렌즈</div>
                {picked ? (
                  <>
                    <div className="mt-2 line-clamp-1 text-[13.5px] font-extrabold text-[#0f1e33]">{picked.label}</div>
                    <div className="mono mt-1 text-[13px] font-bold text-[var(--brand)]">{picked.total.toLocaleString('ko-KR')}원</div>
                  </>
                ) : (
                  <div className="mt-2 text-[11.5px] leading-relaxed text-[var(--sub-2)]">가격표에서 렌즈를 고르면 여기에 남습니다.</div>
                )}
              </div>
            </div>

            <div className="mt-3 rounded-[16px] bg-[#0f2a52] px-5 py-4 text-white">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-extrabold">상담을 시작하면 도수 3단계 → 눈 상태 분석 → 렌즈 선택으로 이어집니다</div>
                  <div className="mt-1 text-[11.5px] text-white/70">상담을 저장해 두면 다음 손님 때 바로 이어서 쓸 수 있습니다.</div>
                </div>
                <button
                  onClick={() => go('#/consult')}
                  className="focus-ring shrink-0 rounded-full bg-white px-4 py-2 text-[12px] font-extrabold text-[#0f2a52] hover:bg-white/90"
                >
                  상담 시작
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
