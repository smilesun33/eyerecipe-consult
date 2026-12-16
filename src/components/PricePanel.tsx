import { useEffect, useMemo, useState } from 'react'
import {
  OPT_KEYS,
  OPT_LABEL,
  expertRoute,
  gradeBy,
  manwon,
  optionValue,
  tierOfLine,
  wonFull,
  type MatrixLine,
  type OptKey,
} from '../data/matrix'
import { discounted } from '../lib/priceEdit'
import { useStore } from '../lib/store'
import { Btn, Icon } from '../ui'
import { Heatmap, LensGlyph } from './vision'

type Side = 'both' | 'right' | 'left'

const SIDE_LABEL: Record<Side, string> = { both: '양쪽', right: '오른쪽만', left: '왼쪽만' }

const OPT_HINT: Record<OptKey, string> = {
  blue: '모니터·형광등의 청색광을 덜어 냅니다',
  tint: '색을 넣어 선글라스처럼 씁니다',
  photo: '야외에서 짙어지고 실내에서 투명해집니다',
  polar: '노면·수면 반사를 없앱니다',
  mirror: '거울 코팅으로 눈부심을 막습니다',
  prism: '사시·복시 처방을 더합니다',
}

export function PricePanel({
  line,
  index,
  open,
  onClose,
  onPick,
  go,
  catKey,
}: {
  line: MatrixLine | null
  index: number
  open: boolean
  onClose: () => void
  onPick: (label: string, total: number) => void
  go: (p: string) => void
  /** 지금 보고 있는 카테고리 — '전문가 모드'로 어느 시뮬레이션을 열지 정합니다 */
  catKey?: string
}) {
  const { settings, overrides, setPrice } = useStore()
  const [idx, setIdx] = useState(index)
  const [picked, setPicked] = useState<OptKey[]>([])
  const [side, setSide] = useState<Side>('both')
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!open) return
    setIdx(index)
    setPicked([])
    setSide('both')
    setEditing(false)
  }, [open, index, line?.id])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  const cell = line?.indices.find((i) => i.index === idx) ?? line?.indices[0]
  const base = cell?.price ?? 0
  const override = cell ? overrides[cell.product.id] : undefined
  const sale = override ?? discounted(base, settings.discount) ?? base

  const optionRows = useMemo(() => {
    if (!line) return []
    return OPT_KEYS.map((key) => ({ key, value: optionValue(line.options, key, idx) }))
  }, [line, idx])

  const added = optionRows.reduce((s, o) => s + (picked.includes(o.key) && typeof o.value === 'number' ? o.value : 0), 0)
  const pair = sale + added
  const total = side === 'both' ? pair : Math.round(pair / 2 / 1000) * 1000

  if (!open || !line) return null
  const grade = gradeBy(line.grade)
  const expertHref = expertRoute(catKey, line, idx)

  const toggle = (key: OptKey) => setPicked((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))

  return (
    <div className="fixed inset-0 z-[75] flex items-stretch justify-center bg-[#0b1220]/40 p-0 sm:p-4" data-swipe-guard>
      <div className="relative flex h-full w-full max-w-[1180px] flex-col overflow-hidden bg-white shadow-[0_40px_100px_-40px_rgba(10,20,40,.65)] sm:h-auto sm:max-h-[94svh] sm:flex-row sm:rounded-[22px]">
        {/* 왼쪽 — 렌즈 미리보기 */}
        <div className="relative hidden flex-1 flex-col bg-[#f7f9fc] p-5 sm:flex">
          <div className="flex items-center justify-between">
            <div className="mono text-[12px] font-bold text-[var(--sub)]">
              {line.name} · {idx.toFixed(2)}
            </div>
            <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-white text-[var(--sub)] shadow-sm sm:hidden" aria-label="닫기">
              <Icon name="close" size={15} />
            </button>
          </div>

          <div className="mt-3 flex flex-1 flex-col items-center justify-center">
            <div className="relative">
              <div className="absolute inset-0 -z-10 grid place-items-center">
                <Heatmap grade={line.grade} sph={-1.25} size={260} />
              </div>
              <LensGlyph marking={line.marking} label={`panel-${line.id}`} size={280} />
            </div>
            <div className="mt-2 text-[20px] font-extrabold tracking-tight text-[#1a2b45]">{grade.label}</div>
            <div className="mt-1 max-w-[320px] text-center text-[11.5px] leading-relaxed text-[var(--sub)]">{grade.desc}</div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => go('#/thickness')}
              className="focus-ring flex items-center gap-2 rounded-[12px] border border-[var(--line-2)] bg-white px-3 py-2.5 text-left text-[12px] font-bold text-[#33415c] hover:border-[#b9d4f6]"
            >
              <Icon name="layers" size={16} className="text-[var(--brand)]" /> 3D 두께 가이드
            </button>
            <button
              onClick={() => go(expertHref)}
              className="focus-ring flex items-center gap-2 rounded-[12px] border border-[var(--line-2)] bg-white px-3 py-2.5 text-left text-[12px] font-bold text-[#33415c] hover:border-[#b9d4f6]"
            >
              <Icon name="eye" size={16} className="text-[var(--brand)]" /> 전문가 모드
            </button>
          </div>
        </div>

        {/* 오른쪽 — 옵션 */}
        <div className="flex w-full flex-col overflow-y-auto border-l border-[var(--line)] sm:w-[392px]">
          <div className="flex items-start justify-between gap-2 border-b border-[var(--line)] px-5 pb-3 pt-4">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[var(--sub)]">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--gold)' }} />
                {line.brandName}
                <span className="text-[var(--sub-2)]">· {line.grade === 'custom' ? '개인맞춤' : grade.label}</span>
              </div>
              <h2 className="mt-0.5 truncate text-[21px] font-extrabold tracking-tight text-[#0f1e33]">
                {line.name} {idx.toFixed(2)}
              </h2>
            </div>
            <button onClick={onClose} className="hidden h-8 w-8 shrink-0 place-items-center rounded-full bg-[#f1f3f6] text-[var(--sub)] sm:grid" aria-label="닫기">
              <Icon name="close" size={15} />
            </button>
          </div>

          <div className="space-y-4 px-5 py-4">
            {/* 굴절률 */}
            <div>
              <div className="mb-1.5 text-[11px] font-extrabold text-[var(--sub)]">굴절률</div>
              <div className="flex gap-1.5">
                {line.indices.map((i) => {
                  const ov = overrides[i.product.id]
                  const v = ov ?? discounted(i.price, settings.discount) ?? i.price
                  const on = i.index === idx
                  return (
                    <button
                      key={i.index}
                      onClick={() => {
                        setIdx(i.index)
                        setPicked([])
                      }}
                      className="focus-ring flex-1 rounded-[11px] border px-1 py-2 text-center transition-colors"
                      style={{ borderColor: on ? 'var(--brand)' : 'var(--line-2)', background: on ? '#eef4fe' : '#fff' }}
                    >
                      <div className="mono text-[13px] font-extrabold" style={{ color: on ? 'var(--brand)' : '#33415c' }}>
                        {i.index.toFixed(2)}
                      </div>
                      <div className="mono text-[10.5px] text-[var(--sub-2)]">{manwon(v)}</div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 옵션 */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-[11px] font-extrabold text-[var(--sub)]">코팅 · 옵션</span>
                <span className="text-[10.5px] text-[var(--sub-2)]">추가금은 카탈로그 기준</span>
              </div>
              <ul className="space-y-1.5">
                {optionRows.map(({ key, value }) => {
                  const off = value === 'no' || value == null
                  const ask = value === 'ask'
                  const on = picked.includes(key)
                  return (
                    <li key={key}>
                      <button
                        disabled={off}
                        onClick={() => toggle(key)}
                        className="focus-ring flex w-full items-center gap-2.5 rounded-[11px] border px-3 py-2 text-left transition-colors disabled:opacity-45"
                        style={{ borderColor: on ? 'var(--brand)' : 'var(--line-2)', background: on ? '#f2f7ff' : '#fff' }}
                        title={OPT_HINT[key]}
                      >
                        <span
                          className="grid h-4 w-4 shrink-0 place-items-center rounded-[5px] border"
                          style={{ borderColor: on ? 'var(--brand)' : '#c6ccd6', background: on ? 'var(--brand)' : '#fff', color: '#fff' }}
                        >
                          {on && <Icon name="check" size={11} strokeWidth={2.6} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="text-[12.5px] font-bold text-[#22314a]">{OPT_LABEL[key]}</span>
                          <span className="ml-1.5 text-[10.5px] text-[var(--sub-2)]">{OPT_HINT[key]}</span>
                        </span>
                        <span className="mono shrink-0 text-[11.5px] font-bold" style={{ color: typeof value === 'number' ? '#1b3d73' : 'var(--sub-2)' }}>
                          {typeof value === 'number' ? `+${manwon(value)}` : value === 'no' ? '적용 불가' : value === 'ask' ? '상담' : '–'}
                        </span>
                      </button>
                      {ask && <div className="mt-0.5 pl-7 text-[10px] text-[var(--sub-2)]">이 굴절률은 금액이 카탈로그에 없어 상담으로 표시합니다.</div>}
                    </li>
                  )
                })}
              </ul>
            </div>

            {/* 좌우 */}
            <div>
              <div className="mb-1.5 text-[11px] font-extrabold text-[var(--sub)]">적용</div>
              <div className="flex gap-1.5">
                {(['both', 'right', 'left'] as Side[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSide(s)}
                    className="focus-ring flex-1 rounded-[10px] border py-2 text-[12px] font-bold transition-colors"
                    style={{ borderColor: side === s ? 'var(--brand)' : 'var(--line-2)', background: side === s ? '#eef4fe' : '#fff', color: side === s ? 'var(--brand)' : '#4a5567' }}
                  >
                    {SIDE_LABEL[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* 가격 */}
            <div className="rounded-[12px] bg-[#f7f9fc] px-3.5 py-3">
              <div className="flex items-center justify-between text-[11.5px] text-[var(--sub)]">
                <span>소비자가격</span>
                {editing ? (
                  <span className="flex items-center gap-1">
                    <input
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      inputMode="numeric"
                      className="mono h-7 w-[92px] rounded-[7px] border border-[var(--line-2)] px-2 text-right text-[12px] outline-none"
                      autoFocus
                    />
                    <button
                      onClick={() => {
                        const n = Number(draft.replace(/[^0-9]/g, ''))
                        if (n > 0) setPrice(cell!.product.id, n)
                        setEditing(false)
                      }}
                      className="rounded-[7px] bg-[var(--brand)] px-2 py-1 text-[11px] font-bold text-white"
                    >
                      저장
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      setDraft(String(sale))
                      setEditing(true)
                    }}
                    className="inline-flex items-center gap-1 rounded-[7px] px-1.5 py-0.5 text-[11px] font-bold text-[var(--brand)] hover:bg-[#eaf3ff]"
                  >
                    <Icon name="edit" size={11} /> 수정
                  </button>
                )}
              </div>
              {settings.discount > 0 && override == null && (
                <div className="mt-0.5 flex items-center justify-between text-[10.5px] text-[var(--sub-2)]">
                  <span>정상가 {wonFull(base)}</span>
                  <span>할인 {settings.discount}%</span>
                </div>
              )}
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-[11px] font-semibold text-[var(--sub)]">{side === 'both' ? '한 쌍' : '한 쪽'}</span>
                <span className="mono text-[26px] font-extrabold leading-none text-[#0f1e33]">{wonFull(total)}</span>
              </div>
              {added > 0 && (
                <div className="mt-1 text-right text-[10.5px] text-[var(--sub-2)]">렌즈 {manwon(sale)} + 옵션 {manwon(added)}</div>
              )}
            </div>
          </div>

          <div className="mt-auto border-t border-[var(--line)] px-5 py-3">
            <Btn
              className="w-full justify-center py-3 text-[14px]"
              onClick={() => {
                onPick(
                  `${line.brandName} ${line.name} ${idx.toFixed(2)}${picked.length ? ` · ${picked.map((k) => OPT_LABEL[k]).join('·')}` : ''}`,
                  total,
                )
                onClose()
              }}
            >
              이 렌즈로 선택하기
            </Btn>
            <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-[var(--sub)]">
              <button className="hover:text-[var(--brand)]" onClick={() => go(expertHref)}>
                전문가 모드
              </button>
              <button className="hover:text-[var(--brand)]" onClick={onClose}>
                닫기
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
