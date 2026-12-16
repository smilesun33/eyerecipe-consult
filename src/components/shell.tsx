import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { Icon, Btn } from '../ui'
import { useLocalState } from '../lib/hooks'
import { PenCanvas, type PenMode } from './PenLayer'
import { fmtPower } from '../lib/consult'
import type { RxState } from '../lib/consult'

/* --------------------------------- 펜 상태 -------------------------------- */

type PenStore = {
  mode: PenMode
  setMode: (m: PenMode) => void
}

const PenCtx = createContext<PenStore>({ mode: 'off', setMode: () => {} })

export function PenProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<PenMode>('off')
  return (
    <PenCtx.Provider value={{ mode, setMode }}>
      {children}
      <PenCanvas mode={mode} />
    </PenCtx.Provider>
  )
}

export function usePen() {
  return useContext(PenCtx)
}

export function clearPen() {
  window.dispatchEvent(new Event('er:pen-clear'))
}

/* -------------------------------- 좌하단 툴 ------------------------------- */

export function FloatingTools({ go }: { go: (p: string) => void }) {
  const { mode, setMode } = usePen()
  return (
    <div className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-2.5">
      <button
        onClick={() => go('#/library')}
        className="focus-ring grid h-11 w-11 place-items-center rounded-full bg-[var(--brand)] text-white shadow-[0_10px_24px_-8px_rgba(0,114,239,.7)] transition-transform hover:-translate-y-0.5"
        title="보관함"
      >
        <Icon name="book" size={20} />
      </button>
      <div className="flex items-center gap-1.5 rounded-full bg-white/95 px-1.5 py-1.5 shadow-[0_12px_28px_-14px_rgba(16,20,28,.5)] backdrop-blur">
        <button
          onClick={() => setMode(mode === 'pen' ? 'off' : 'pen')}
          className="focus-ring grid h-9 w-9 place-items-center rounded-full transition-colors"
          style={{ background: mode === 'pen' ? '#fdecea' : '#f1f3f6', color: mode === 'pen' ? '#d0342c' : '#6b7280' }}
          title="빨간펜 주석"
        >
          <Icon name="edit" size={17} />
        </button>
        <button
          onClick={() => {
            clearPen()
            setMode('off')
          }}
          className="focus-ring grid h-9 w-9 place-items-center rounded-full bg-[#f1f3f6] text-[#6b7280] transition-colors hover:bg-[#e7eaee]"
          title="펜 지우기"
        >
          <Icon name="trash" size={16} />
        </button>
        <button
          onClick={() => go('#/library')}
          className="focus-ring grid h-9 w-9 place-items-center rounded-full bg-[#f1f3f6] text-[#6b7280] transition-colors hover:bg-[#e7eaee]"
          title="보관함"
        >
          <Icon name="grid" size={16} />
        </button>
      </div>
      {mode === 'pen' && (
        <div className="ml-1 rounded-full bg-[#d0342c] px-3 py-1 text-[11px] font-bold text-white shadow">펜 켜짐 · 지우기로 끕니다</div>
      )}
    </div>
  )
}

/* -------------------------------- 메모 패널 ------------------------------- */

type Memo = { id: string; at: string; text: string }

const today = () =>
  new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })

export function MemoPanel() {
  const [memos, setMemos] = useLocalState<Memo[]>('er.memo.v1', [])
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(true)
  const [writing, setWriting] = useState(false)

  const add = () => {
    const text = draft.trim()
    if (!text) {
      setWriting(false)
      return
    }
    setMemos([{ id: `m${Date.now()}`, at: new Date().toISOString(), text }, ...memos].slice(0, 40))
    setDraft('')
    setWriting(false)
  }

  return (
    <section className="rounded-[18px] border border-[var(--line)] bg-white/95 shadow-[0_14px_40px_-28px_rgba(16,20,28,.55)]">
      <header className="flex items-center justify-between px-4 pb-2 pt-3.5">
        <div className="flex items-center gap-2 text-[14px] font-extrabold tracking-tight">
          <Icon name="edit" size={16} className="text-[var(--brand)]" />
          아이레시피 메모
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setWriting((v) => !v)}
            className="focus-ring rounded-[10px] bg-[#eef4fe] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--brand)] hover:bg-[#e2ecfd]"
          >
            {writing ? '닫기' : '편집'}
          </button>
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? '접기' : '펼치기'}
            className="focus-ring grid h-7 w-7 place-items-center rounded-full bg-[#f1f3f6] text-[var(--sub)]"
          >
            <Icon name={open ? 'up' : 'down'} size={14} />
          </button>
        </div>
      </header>
      <div className="px-4 pb-3 text-[11.5px] text-[var(--sub-2)]">{today()}</div>

      {writing && (
        <div className="px-4 pb-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={2}
            placeholder="오늘 매장 공지·쿠폰·손님 메모"
            className="w-full resize-none rounded-[12px] border border-[var(--line-2)] bg-[#fafbfc] px-3 py-2 text-[12.5px] leading-relaxed outline-none focus:border-[var(--brand-2)] focus:ring-4 focus:ring-[rgba(0,114,239,.10)]"
          />
          <div className="mt-1.5 flex justify-end">
            <Btn size="sm" onClick={add}>
              메모 저장
            </Btn>
          </div>
        </div>
      )}

      {open && (
        <div className="border-t border-[var(--line)]">
          {memos.length === 0 ? (
            <>
              <div className="flex items-center justify-between px-4 py-2.5 text-[12px] text-[var(--sub)]">
                <span>매장 공지 · 쿠폰 · 메모</span>
                <span className="mono text-[var(--sub-2)]">0</span>
              </div>
              <div className="px-4 pb-2.5 text-[11.5px] text-[var(--sub-2)]">오늘 매장 메모가 없어요.</div>
              <div className="flex items-center justify-between border-t border-[var(--line)] px-4 py-2.5 text-[12px] text-[var(--sub)]">
                <span>아이레시피 이벤트</span>
                <span className="mono text-[var(--sub-2)]">0</span>
              </div>
              <div className="px-4 pb-3 text-[11.5px] text-[var(--sub-2)]">진행 중인 이벤트가 없어요.</div>
            </>
          ) : (
            <ul className="max-h-[190px] overflow-y-auto">
              {memos.map((m) => (
                <li key={m.id} className="flex items-start gap-2 border-b border-[var(--line)] px-4 py-2.5 last:border-0">
                  <span className="mt-[3px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                  <div className="min-w-0 flex-1">
                    <div className="whitespace-pre-wrap break-words text-[12.5px] leading-snug text-[var(--ink-2)]">{m.text}</div>
                    <div className="mt-0.5 text-[10.5px] text-[var(--sub-2)]">
                      {new Date(m.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                  <button
                    onClick={() => setMemos(memos.filter((x) => x.id !== m.id))}
                    aria-label="메모 지우기"
                    className="focus-ring mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[var(--sub-2)] hover:bg-[#f1f3f6]"
                  >
                    <Icon name="close" size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            onClick={() => setWriting(true)}
            className="focus-ring flex w-full items-center gap-2 border-t border-[var(--line)] px-4 py-3 text-[12.5px] font-bold text-[var(--brand)] hover:bg-[#f7faff]"
          >
            <Icon name="plus" size={14} /> 새 메모 쓰기
          </button>
        </div>
      )}
    </section>
  )
}

/* -------------------------------- 우측 레일 ------------------------------- */

export type RailAction = { key: string; label: string; icon: string; onClick: () => void; on?: boolean }

export function ToolRail({ actions, onCollapse }: { actions: RailAction[]; onCollapse?: () => void }) {
  return (
    <aside className="sticky top-[76px] hidden w-[104px] shrink-0 flex-col gap-1.5 lg:flex">
      <div className="mb-1 rounded-[14px] border border-[#cfe0f7] bg-[#eef4fe] py-2 text-center text-[11.5px] font-extrabold text-[var(--brand)]">카드형</div>
      {actions.map((a) => (
        <button
          key={a.key}
          onClick={a.onClick}
          className="focus-ring rounded-[12px] border bg-white px-1 py-2.5 text-[11.5px] font-bold leading-tight text-[#33415c] shadow-[0_2px_6px_rgba(16,20,28,.04)] transition-colors hover:border-[#b9d4f6] hover:bg-[#f7faff]"
          style={{ borderColor: a.on ? '#8dbcf5' : 'var(--line-2)' }}
        >
          {a.label}
        </button>
      ))}
      {onCollapse && (
        <button onClick={onCollapse} className="focus-ring mt-auto rounded-[12px] border border-[var(--line-2)] bg-white py-2.5 text-[11px] font-bold text-[var(--sub)]">
          접기
        </button>
      )}
    </aside>
  )
}

/* -------------------------------- 상담 헤더 ------------------------------- */

export function RxHeader({ rx, go }: { rx: RxState; go: (p: string) => void }) {
  const chip = (side: 'R' | 'L', v: number | null, lead: boolean) => (
    <div className="flex items-center gap-1.5 rounded-full bg-[#f1f4f8] px-2.5 py-1">
      <span className={`grid h-5 w-5 place-items-center rounded-full text-[10px] font-extrabold ${lead ? 'bg-[var(--brand)] text-white' : 'bg-white text-[var(--sub)]'}`}>{side}</span>
      <span className="mono text-[12.5px] font-bold text-[var(--ink-2)]">{v == null ? '—' : fmtPower(v)}</span>
      {lead && <span className="rounded-full bg-white px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--brand)]">우세안</span>}
    </div>
  )
  const r = rx.cur.r.sph
  const l = rx.cur.l.sph
  const lead = Math.abs(r ?? 0) >= Math.abs(l ?? 0) ? 'R' : 'L'
  return (
    <div className="flex items-center gap-2">
      <div className="hidden items-center gap-1.5 sm:flex">
        {chip('R', r, lead === 'R')}
        {chip('L', l, lead === 'L')}
      </div>
      <button
        onClick={() => go('#/consult')}
        className="focus-ring ml-auto inline-flex items-center gap-1 rounded-full border border-[var(--line-2)] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[var(--sub)] hover:bg-[#f7faff]"
      >
        처방 분석 <Icon name="right" size={12} />
      </button>
    </div>
  )
}

/* -------------------------------- 할인 모달 ------------------------------- */

export function DiscountModal({
  open,
  onClose,
  value,
  onChange,
}: {
  open: boolean
  onClose: () => void
  value: number
  onChange: (v: number) => void
}) {
  const PRESETS = [0, 10, 20, 30, 40, 50]
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center p-4" data-swipe-guard>
      <div className="absolute inset-0 bg-[#0b1220]/35 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative z-10 w-full max-w-[420px] rounded-[20px] bg-white p-5 shadow-[0_30px_80px_-30px_rgba(10,20,40,.5)]">
        <div className="flex items-center justify-between">
          <div className="text-[15px] font-extrabold">가격표 할인율</div>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-[#f1f3f6] text-[var(--sub)]" aria-label="닫기">
            <Icon name="close" size={15} />
          </button>
        </div>
        <p className="mt-1.5 text-[11.5px] leading-relaxed text-[var(--sub)]">
          정상가에 이 할인율을 적용해 매장가를 보여 줍니다. 개별 칸의 금액은 눌러서 직접 고칠 수 있고, 그 값이 우선합니다.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {PRESETS.map((p) => (
            <button
              key={p}
              onClick={() => onChange(p)}
              className="focus-ring rounded-[12px] border py-2.5 text-[13px] font-bold transition-colors"
              style={{
                borderColor: value === p ? 'var(--brand)' : 'var(--line-2)',
                background: value === p ? '#eef4fe' : '#fff',
                color: value === p ? 'var(--brand)' : 'var(--ink-2)',
              }}
            >
              {p}%
            </button>
          ))}
        </div>
        <div className="mt-4 flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={50}
            step={1}
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            className="rng w-full"
            aria-label="할인율"
          />
          <span className="mono w-12 text-right text-[14px] font-extrabold text-[var(--brand)]">{value}%</span>
        </div>
      </div>
    </div>
  )
}

/* -------------------------------- 페이지 헤드 ------------------------------ */

export function PageHead({
  title,
  sub,
  right,
  onBack,
}: {
  title: React.ReactNode
  sub?: React.ReactNode
  right?: React.ReactNode
  onBack?: () => void
}) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        {onBack && (
          <button onClick={onBack} className="focus-ring mb-1 inline-flex items-center gap-1 text-[11.5px] font-bold text-[var(--sub)] hover:text-[var(--brand)]">
            <Icon name="left" size={13} /> 이전 화면
          </button>
        )}
        <h1 className="text-[22px] font-extrabold leading-tight tracking-tight sm:text-[26px]">{title}</h1>
        {sub && <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--sub)]">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

/** 화면 우측 상단의 '메인으로' */
export function HomeLink({ go }: { go: (p: string) => void }) {
  return (
    <button
      onClick={() => go('#/')}
      className="focus-ring inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--sub)] hover:bg-white"
    >
      <Icon name="home" size={14} /> 메인으로
    </button>
  )
}

/** 상담 화면에서 자주 쓰는 좌측 레일(상담종료/렌즈선택/…) */
export function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(t)
  }, [])
  return now
}

export function ConsultationChrome({
  rx,
  go,
  children,
  sub,
}: {
  rx: RxState
  go: (p: string) => void
  children?: React.ReactNode
  /** 헤더 아래 한 줄 — 좁은 화면에서도 숨기지 않고 보여 줍니다. */
  sub?: React.ReactNode
}) {
  const head = useMemo(() => <RxHeader rx={rx} go={go} />, [rx, go])
  return (
    <div className="sticky top-0 z-30 border-b border-[var(--line)] bg-white/92 backdrop-blur">
      <div className="mx-auto flex max-w-[1560px] items-center gap-3 px-3 py-2.5 sm:px-5">
        {head}
        {children}
      </div>
      {sub && <div className="mx-auto max-w-[1560px] px-3 pb-2 sm:px-5">{sub}</div>}
    </div>
  )
}
