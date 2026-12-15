import { useEffect, useMemo, useState } from 'react'
import { GUIDES } from '../data/guides'
import { HomeLink } from '../components/shell'
import { Icon } from '../ui'
import { asset } from '../lib/asset'
import Markings from './Markings'

type Tab = 'all' | 'infographic' | 'guide' | 'marking'

const INFO = [
  { file: 'prog-grades-wide.png', title: '누진 등급별 시야', cat: '다초점', body: '입문·중급·프리미엄 누진의 시야 폭 차이를 한 장으로.' },
  { file: 'office-distance-zones.png', title: '오피스 거리 구역', cat: '오피스', body: '모니터 60cm~1m에 맞춘 구역 배치.' },
  { file: 'office-posture-compare.png', title: '오피스 자세 비교', cat: '오피스', body: '고개를 숙이는 자세와 편한 자세의 차이.' },
  { file: 'functional-single-compare.png', title: '기능성 단초점 비교', cat: '기능성', body: '청광·피로완화·근거리 보조의 차이.' },
  { file: 'lens-thickness-index.png', title: '굴절률별 두께', cat: '단초점', body: '1.50부터 1.74까지 가장자리 두께 비교.' },
  { file: 'monovision-compare.png', title: '모노비전 비교', cat: '단초점', body: '한쪽은 먼 곳, 한쪽은 가까운 곳으로 맞추는 방식.' },
  { file: 'myopia-control-principle.png', title: '근시억제 원리', cat: '근시억제', body: '주변부 초점을 앞에 맺히게 하는 원리.' },
  { file: 'relax-zone-eye.png', title: '피로완화 존', cat: '기능성', body: '가까운 거리 부담을 덜어 주는 존 구조.' },
]

function tabFromHash(): Tab {
  if (window.location.hash.replace(/^#\/?/, '').startsWith('guides')) return 'guide'
  const q = window.location.hash.split('?')[1] ?? ''
  const t = new URLSearchParams(q).get('tab')
  if (t === 'marking' || t === 'infographic' || t === 'guide') return t
  return 'all'
}

export default function Library({ go }: { go: (p: string) => void }) {
  const [tab, setTab] = useState<Tab>(() => tabFromHash())
  const [zoom, setZoom] = useState<string | null>(null)

  useEffect(() => {
    const onHash = () => setTab(tabFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const counts = useMemo(
    () => ({ all: INFO.length + GUIDES.length + 1, infographic: INFO.length, guide: GUIDES.length, marking: 1 }),
    [],
  )

  return (
    <div className="min-h-[100svh] bg-[var(--bg)] pb-24">
      <div className="mx-auto max-w-[1400px] px-3 pt-3 sm:px-5">
        <div className="flex items-center justify-between">
          <button onClick={() => go('#/')} className="focus-ring inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--sub)]">
            <Icon name="left" size={14} /> 메인
          </button>
          <HomeLink go={go} />
        </div>

        <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-[22px] font-extrabold tracking-tight">보관함</h1>
            <p className="mt-0.5 text-[11.5px] text-[var(--sub)]">손님께 보여 줄 설명 자료 · 인포그래픽 · 숨김마킹 검색</p>
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-white p-1 shadow-sm">
            {(
              [
                { key: 'all', label: '전체' },
                { key: 'infographic', label: '인포그래픽' },
                { key: 'guide', label: '시뮬레이션 가이드' },
                { key: 'marking', label: '숨김마킹' },
              ] as { key: Tab; label: string }[]
            ).map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key)
                  window.location.hash = t.key === 'all' ? '#/library' : `#/library?tab=${t.key}`
                }}
                className="focus-ring rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-colors"
                style={{ background: tab === t.key ? 'var(--brand)' : 'transparent', color: tab === t.key ? '#fff' : 'var(--sub)' }}
              >
                {t.label}
                <span className="mono ml-1 text-[10px] opacity-70">{counts[t.key]}</span>
              </button>
            ))}
          </div>
        </div>

        {tab === 'marking' ? (
          <div className="mt-3 rounded-[18px] bg-white p-1 shadow-sm">
            <Markings go={go} />
          </div>
        ) : (
          <>
            {(tab === 'all' || tab === 'infographic') && (
              <section className="mt-4">
                <div className="mb-2 flex items-baseline justify-between">
                  <h2 className="text-[14px] font-extrabold">인포그래픽 <span className="mono text-[11px] font-bold text-[var(--sub-2)]">{INFO.length}</span></h2>
                  <span className="text-[10.5px] text-[var(--sub-2)]">눌러서 크게 보기</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {INFO.map((it) => (
                    <button
                      key={it.file}
                      onClick={() => setZoom(asset(`replacements/${it.file}`))}
                      className="focus-ring group overflow-hidden rounded-[14px] border border-[var(--line)] bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#b9d4f6] hover:shadow-[0_16px_36px_-24px_rgba(0,114,239,.5)]"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#eef1f6]">
                        <img src={asset(`replacements/${it.file}`)} alt={it.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
                        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[9.5px] font-extrabold text-[#285496]">{it.cat}</span>
                      </div>
                      <div className="px-2.5 py-2">
                        <div className="text-[12px] font-extrabold leading-tight text-[#22314a]">{it.title}</div>
                        <div className="mt-0.5 line-clamp-1 text-[10.5px] text-[var(--sub-2)]">{it.body}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {(tab === 'all' || tab === 'guide') && (
              <section className="mt-5">
                <div className="mb-2 flex items-baseline justify-between">
                  <h2 className="text-[14px] font-extrabold">렌즈 시뮬레이션 가이드 <span className="mono text-[11px] font-bold text-[var(--sub-2)]">{GUIDES.length}</span></h2>
                  <span className="text-[10.5px] text-[var(--sub-2)]">장면을 열어 직접 보여 주세요</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
                  {GUIDES.map((g) => (
                    <button
                      key={g.id}
                      onClick={() => go(`#/guide/${g.id}`)}
                      className="focus-ring group overflow-hidden rounded-[14px] border border-[var(--line)] bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#b9d4f6] hover:shadow-[0_16px_36px_-24px_rgba(0,114,239,.5)]"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden bg-[#eef1f6]">
                        <img src={asset(g.image)} alt={g.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" loading="lazy" />
                        <span className="absolute left-2 top-2 rounded-full bg-[#0f2a52]/85 px-2 py-0.5 text-[9.5px] font-extrabold text-white">{g.brand}</span>
                      </div>
                      <div className="px-2.5 py-2">
                        <div className="text-[12px] font-extrabold leading-tight text-[#22314a]">
                          {g.no}. {g.title}
                        </div>
                        <div className="mt-0.5 line-clamp-1 text-[10.5px] text-[var(--sub-2)]">{g.scene}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {zoom && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0b1220]/70 p-4" onClick={() => setZoom(null)}>
          <img src={zoom} alt="인포그래픽 크게 보기" className="max-h-[92svh] max-w-full rounded-[14px] bg-white object-contain shadow-2xl" />
          <button className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-[#22314a]" aria-label="닫기">
            <Icon name="close" size={18} />
          </button>
        </div>
      )}
    </div>
  )
}
