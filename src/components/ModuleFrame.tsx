import React from 'react'
import { MODULES, ModuleMeta } from '../lib/modules'
import { Icon } from './ui'

function Strip({ activeId, go }: { activeId: string; go: (p: string) => void }) {
  return (
    <div className="sticky top-[56px] z-20 -mx-4 mb-1 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] px-4 backdrop-blur-xl md:top-[64px] md:-mx-8 md:px-8">
      <div className="no-scrollbar mx-auto flex max-w-[1240px] items-center gap-1.5 overflow-x-auto py-2.5">
        <button
          onClick={() => go('#/')}
          className="mr-1 flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold text-[var(--sub)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
        >
          <Icon name="left" size={14} />
          상담 홈
        </button>
        {MODULES.map((m) => (
          <button
            key={m.id}
            onClick={() => go(`#/sim/${m.id}`)}
            aria-current={m.id === activeId ? 'page' : undefined}
            className={
              'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-[12.5px] font-semibold transition-colors ' +
              (m.id === activeId
                ? 'bg-[var(--ink)] text-[var(--bg)]'
                : 'text-[var(--sub)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]')
            }
          >
            <span className="tabular text-[10.5px] opacity-60">{m.no}</span>
            {m.short}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ModuleFrame({
  meta,
  go,
  notes,
  children,
}: {
  meta: ModuleMeta
  go: (p: string) => void
  notes: { title: string; lines: string[] }[]
  children: React.ReactNode
}) {
  const idx = MODULES.findIndex((m) => m.id === meta.id)
  const prev = MODULES[(idx - 1 + MODULES.length) % MODULES.length]
  const next = MODULES[(idx + 1) % MODULES.length]

  return (
    <div className="fade-up">
      <Strip activeId={meta.id} go={go} />
      <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 pt-5 md:px-8 md:pt-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="eyebrow">
                LENS {meta.no} · {meta.group === 'A' ? '기능성 · 설계' : '다초점 · 가공'}
              </span>
              <span className="h-px w-6 bg-[var(--line-strong)]" />
              <span className="text-[11.5px] font-semibold text-[var(--sub-2)]">{meta.tags.join(' · ')}</span>
            </div>
            <h1 className="title-lg mt-1.5">{meta.title}</h1>
            <p className="body-sub mt-1.5 max-w-2xl">{meta.subtitle}</p>
          </div>
          <div className="hidden items-center gap-2 md:flex">
            <button className="btn btn-quiet !min-h-[38px] !px-3" onClick={() => go(`#/sim/${prev.id}`)}>
              <Icon name="left" size={15} />
              <span className="text-[12.5px]">{prev.short}</span>
            </button>
            <button className="btn btn-quiet !min-h-[38px] !px-3" onClick={() => go(`#/sim/${next.id}`)}>
              <span className="text-[12.5px]">{next.short}</span>
              <Icon name="right" size={15} />
            </button>
          </div>
        </div>

        <div className="mt-5">{children}</div>

        <details className="group mt-6 rounded-2xl border border-[var(--line)] bg-[var(--surface)]">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 md:px-5">
            <span className="flex items-center gap-2 text-[13.5px] font-semibold">
              <Icon name="doc" size={16} className="text-[var(--sub)]" />
              안경사 상담 노트
            </span>
            <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--sub-2)]">
              손님께 설명할 때
              <Icon name="down" size={15} className="transition-transform group-open:rotate-180" />
            </span>
          </summary>
          <div className="grid gap-4 border-t border-[var(--line)] px-4 py-4 md:grid-cols-3 md:px-5 md:py-5">
            {notes.map((n) => (
              <div key={n.title}>
                <div className="text-[12px] font-bold text-[var(--ink)]">{n.title}</div>
                <ul className="mt-1.5 space-y-1.5">
                  {n.lines.map((l) => (
                    <li key={l} className="flex gap-1.5 text-[12.5px] leading-relaxed text-[var(--sub)]">
                      <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[var(--brass)]" />
                      <span>{l}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>

        <div className="mt-4 flex items-center justify-between gap-3 md:hidden">
          <button className="btn flex-1 !justify-start !px-3" onClick={() => go(`#/sim/${prev.id}`)}>
            <Icon name="left" size={16} />
            <span className="text-[12.5px]">{prev.short}</span>
          </button>
          <button className="btn flex-1 !justify-end !px-3" onClick={() => go(`#/sim/${next.id}`)}>
            <span className="text-[12.5px]">{next.short}</span>
            <Icon name="right" size={16} />
          </button>
        </div>

        <div className="mt-8 hidden items-center justify-between border-t border-[var(--line)] pt-4 text-[11.5px] text-[var(--sub-2)] md:flex">
          <span>EyeRecipe · 아이레시피 렌즈 상담 솔루션</span>
          <span>화면의 시뮬레이션은 원리를 설명하기 위한 예시 이미지입니다.</span>
        </div>
      </div>
    </div>
  )
}
