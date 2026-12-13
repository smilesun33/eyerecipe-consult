import { useEffect, useState } from 'react'
import { useStore } from './store'
import { won } from '../data/lenses'
import { Btn, Icon, Modal, TextInput } from '../ui'

/**
 * 화면 어디에 적힌 가격이든 눌러서 매장가(또는 정상가)를 고칠 수 있게 하는 공용 편집기.
 *
 * - 품목 id가 있는 가격은 그 품목의 저장값(er.prices.v2)을 고칩니다.
 * - 카드에 직접 적힌 카탈로그 가격처럼 품목 id가 없는 값은 'm:' 로 시작하는 키로 저장합니다.
 * - 저장값이 있으면 그 값이 최종 표시가가 되고, 없으면 정상가에서 할인율을 적용한 값이 됩니다.
 */

export type PriceMode = 'catalog' | 'store'

export type EditRequest = {
  /** 저장 키 — 품목 id 또는 'm:...' 수기 키 */
  id: string
  /** 정상가(할인 전). 모르면 null */
  base: number | null
  /** 화면에 보여 줄 이름 */
  label: string
  /** catalog: 정상가에서 할인 / store: 이미 매장가라 할인 없음 */
  mode?: PriceMode
}

const EV = 'er:edit-price'

export function requestPriceEdit(req: EditRequest) {
  window.dispatchEvent(new CustomEvent<EditRequest>(EV, { detail: req }))
}

/** 정상가에 할인율을 적용한 값(1,000원 단위 반올림). */
export function discounted(base: number | null, discount: number): number | null {
  if (base == null) return null
  if (!discount) return base
  return Math.round((base * (1 - discount / 100)) / 1000) * 1000
}

export function PriceEditHost() {
  const { settings, overrides, setPrice } = useStore()
  const [req, setReq] = useState<EditRequest | null>(null)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent<EditRequest>).detail
      const cur = overrides[d.id] ?? discounted(d.base, d.mode === 'store' ? 0 : settings.discount)
      setReq(d)
      setDraft(cur != null ? String(cur) : '')
    }
    window.addEventListener(EV, handler)
    return () => window.removeEventListener(EV, handler)
  }, [overrides, settings.discount])

  const close = () => setReq(null)
  const save = () => {
    if (!req) return
    const n = Number(draft.replace(/[^0-9]/g, ''))
    if (!n) return
    setPrice(req.id, n)
    close()
  }

  const mode = req?.mode ?? 'catalog'
  const base = req?.base ?? null
  const sale = discounted(base, mode === 'store' ? 0 : settings.discount)

  return (
    <Modal open={!!req} onClose={close} title="가격 수정">
      {req && (
        <div>
          <div className="text-[11.5px] font-bold text-[var(--sub-2)]">{req.label}</div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {base != null && (
              <span className="text-[12px] text-[var(--sub)]">
                정상가 <b className="mono text-[13px] text-[var(--ink-2)]">{won(base)}</b>
              </span>
            )}
            {mode === 'catalog' && settings.discount > 0 && sale != null && sale !== base && (
              <span className="text-[12px] text-[var(--brand)]">
                할인 {settings.discount}% <b className="mono text-[13px]">{won(sale)}</b>
              </span>
            )}
          </div>
          <div className="mt-4">
            <TextInput value={draft} onChange={setDraft} inputMode="numeric" placeholder="예: 215000" />
            <div className="mt-2 text-[11.5px] leading-snug text-[var(--sub-2)]">
              입력한 값이 이 품목의 매장가로 저장됩니다(이 브라우저에만). 저장하면 할인율 대신 입력값을 씁니다.
            </div>
          </div>
          <div className="mt-5 flex justify-between">
            <Btn
              variant="ghost"
              size="sm"
              onClick={() => {
                setPrice(req.id, null)
                close()
              }}
            >
              <Icon name="refresh" size={14} /> 기본값으로
            </Btn>
            <div className="flex gap-2">
              <Btn variant="ghost" size="sm" onClick={close}>
                취소
              </Btn>
              <Btn size="sm" onClick={save}>
                저장
              </Btn>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

/**
 * 눌러서 고치는 가격 글자.
 * - 할인율이 적용되는 정상가(catalog)면 정상가를 취소선으로 함께 보여 줍니다.
 * - 품목을 넘기면 그 품목의 저장값을 씁니다.
 */
export function PriceText({
  id,
  base,
  mode = 'catalog',
  label = '',
  className = '',
  showBase = true,
  format,
}: {
  id: string
  base: number | null
  mode?: PriceMode
  label?: string
  className?: string
  showBase?: boolean
  /** 좁은 칸에서 짧게 쓸 표기(예: '48만') */
  format?: (n: number) => string
}) {
  const { settings, overrides } = useStore()
  const override = overrides[id]
  const final = override ?? discounted(base, mode === 'store' ? 0 : settings.discount)
  const onEdit = () => requestPriceEdit({ id, base, label, mode })

  if (final == null) {
    return (
      <button type="button" onClick={onEdit} className={`focus-ring rounded underline-offset-2 hover:underline ${className}`} title="눌러서 가격 입력">
        상담
      </button>
    )
  }

  const struck = showBase && mode === 'catalog' && override == null && settings.discount > 0 && base != null && base !== final
  const fmt = format ?? won
  const text = fmt(final)

  return (
    <button
      type="button"
      onClick={onEdit}
      className={`focus-ring inline-flex items-baseline gap-1 rounded underline-offset-2 hover:underline ${className}`}
      title="눌러서 가격 수정"
    >
      {struck && <s className="text-[var(--sub-2)]">{fmt(base as number)}</s>}
      <span>{text}</span>
    </button>
  )
}
