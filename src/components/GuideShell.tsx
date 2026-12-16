import React from 'react'
import { Icon } from '../ui'
import { GUIDES, guideIndex } from '../data/guides'
import { useLineRoute } from '../lib/useLineRoute'
import { gradeBy, lineByName, priceAt, wonFull } from '../data/matrix'

export type NoteCard = { title: string; body: string; tone?: 'brand' | 'gold' }

export function GuideShell({
  id,
  scene,
  controls,
  extra,
  notes,
  facts,
  footnote,
  go,
  priceHref,
  priceLabel,
}: {
  id: string
  scene: React.ReactNode
  controls?: React.ReactNode
  extra?: React.ReactNode
  notes: NoteCard[]
  facts?: { label: string; value: string }[]
  footnote?: string
  go: (path: string) => void
  /** 없으면 가격표로 보내지 않고 이 화면 안내 카드만 보여 줍니다. */
  priceHref?: string
  priceLabel?: string
}) {
  const idx = guideIndex(id)
  const g = GUIDES[idx]
  const prev = GUIDES[idx - 1]
  const next = GUIDES[idx + 1]
  const { lineName, preset, params } = useLineRoute()
  const lineInfo = lineByName(lineName)
  // 가격표에서 누른 굴절률이 주소에 실려 오면 그 값을 우선합니다(preset은 기본값).
  const queryIndex = Number(params.get('index'))
  const shownIndex = Number.isFinite(queryIndex) && queryIndex > 0 ? queryIndex : preset?.index ?? 0
  const price = priceAt(lineInfo, shownIndex)

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-10 pt-4 md:px-7 md:pt-6">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => go('#/guides')} className="focus-ring flex items-center gap-1.5 rounded-lg text-[12.5px] font-bold text-[var(--sub)] hover:text-[var(--ink)]">
          <Icon name="left" size={16} /> 렌즈 시뮬레이션
        </button>
        <div className="flex items-center gap-1.5">
          {prev && (
            <button onClick={() => go(`#/guide/${prev.id}`)} className="focus-ring flex h-8 items-center gap-1 rounded-full border border-[var(--line-2)] bg-white px-3 text-[11.5px] font-bold text-[var(--sub)] hover:text-[var(--ink)]">
              <Icon name="left" size={13} /> {prev.title}
            </button>
          )}
          {next && (
            <button onClick={() => go(`#/guide/${next.id}`)} className="focus-ring flex h-8 items-center gap-1 rounded-full border border-[var(--line-2)] bg-white px-3 text-[11.5px] font-bold text-[var(--sub)] hover:text-[var(--ink)]">
              {next.title} <Icon name="right" size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_318px] lg:gap-7">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="tag tag-blue">{g.brand}</span>
            <span className="text-[11px] font-bold tracking-[0.12em] text-[var(--sub-2)]">SIMULATION {g.no}</span>
          </div>
          <h1 className="h1">{g.title}</h1>
          <p className="lead mt-2 max-w-[640px]">{g.lead}</p>

          {/* 매트릭스에서 누른 품목 — 이 화면이 어느 렌즈로 열렸는지와 강조 한 줄 */}
          {preset && (
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[12px] border border-[#b9d4f6] bg-[#f2f7ff] px-3 py-2">
              <span className="tag tag-blue shrink-0">{lineName ?? preset.name}</span>
              {lineInfo && <span className="shrink-0 text-[10.5px] font-extrabold text-[var(--sub)]">{lineInfo.brandName}</span>}
              <span className="mono shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold text-[var(--brand-ink)]">
                {preset.cat === 'func-myopia' ? '근시억제' : gradeBy(preset.grade).label} · {shownIndex.toFixed(2)}
                {preset.add ? ` · ADD +${preset.add.toFixed(2)}` : ''}
              </span>
              {price != null && (
                <span className="mono shrink-0 rounded-full bg-[#fff4e2] px-2 py-0.5 text-[10px] font-extrabold text-[#8a5a12]">{wonFull(price)}</span>
              )}
              <span className="min-w-0 flex-1 text-[11.5px] font-semibold leading-snug text-[#1b3d73]">{preset.note}</span>
            </div>
          )}

          <div className="mt-4">{scene}</div>
          {controls && <div className="mt-3 rounded-[16px] border border-[var(--line)] bg-white p-4 md:p-5">{controls}</div>}
          {extra && <div className="mt-3">{extra}</div>}
          {footnote && <div className="mt-3 text-[11px] leading-relaxed text-[var(--sub-2)]">{footnote}</div>}
        </div>

        <aside className="grid gap-3">
          {facts && facts.length > 0 && (
            <div className="card grid grid-cols-3 gap-2 p-4">
              {facts.map((f) => (
                <div key={f.label} className="min-w-0">
                  <div className="text-[10.5px] font-bold text-[var(--sub-2)]">{f.label}</div>
                  <div className="mono mt-1 truncate text-[14px] font-extrabold text-[var(--ink)]">{f.value}</div>
                </div>
              ))}
            </div>
          )}

          {notes.map((n, i) => (
            <div key={i} className="card p-4">
              <div className="flex items-center gap-2">
                <span
                  className="grid h-6 w-6 place-items-center rounded-full text-[11px] font-extrabold"
                  style={{
                    background: n.tone === 'gold' ? 'var(--gold-soft)' : 'var(--brand-soft)',
                    color: n.tone === 'gold' ? 'var(--gold)' : 'var(--brand)',
                  }}
                >
                  <Icon name={n.tone === 'gold' ? 'sparkle' : 'check'} size={13} />
                </span>
                <div className="text-[13px] font-bold">{n.title}</div>
              </div>
              <p className="mt-1.5 text-[12px] leading-[1.6] text-[var(--sub)]">{n.body}</p>
            </div>
          ))}

          {priceHref ? (
            <button
              onClick={() => go(priceHref)}
              className="focus-ring card card-hover flex items-center justify-between gap-3 p-4 text-left"
            >
              <div>
                <div className="text-[10.5px] font-bold tracking-[0.08em] text-[var(--sub-2)]">PRICE</div>
                <div className="mt-0.5 text-[13.5px] font-extrabold">{priceLabel ?? '이 설계의 렌즈 가격 보기'}</div>
                <div className="mt-0.5 text-[11.5px] text-[var(--sub)]">브랜드별 권장가 · 매장가</div>
              </div>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--brand)] text-white">
                <Icon name="right" size={16} />
              </span>
            </button>
          ) : (
            <div className="card p-4">
              <div className="text-[10.5px] font-bold tracking-[0.08em] text-[var(--sub-2)]">PRICE</div>
              <div className="mt-0.5 text-[13.5px] font-extrabold">{priceLabel ?? '제품·가격은 이 화면에서 안내합니다'}</div>
              <div className="mt-0.5 text-[11.5px] text-[var(--sub)]">카탈로그 기준 권장소비자가</div>
            </div>
          )}

          <div className="rounded-[14px] bg-[#eef1f5] p-3.5 text-[11px] leading-relaxed text-[var(--sub)]">
            시뮬레이션은 렌즈 효과를 이해하기 위한 근사치입니다. 실제 처방·제품 사양은 검안 결과와 제조사 자료를 따릅니다.
          </div>
        </aside>
      </div>
    </div>
  )
}
