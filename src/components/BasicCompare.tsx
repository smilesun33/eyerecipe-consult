import { useEffect, useMemo, useState } from 'react'
import {
  DESIGN_LABEL,
  KIND_LABEL,
  basicColumnProduct,
  basicColumns,
  type BasicGroup,
} from '../data/lenses'
import { useStore } from '../lib/store'
import { LensVisual } from './LensVisual'
import { Icon, Btn, Sheet } from '../ui'

/** 카탈로그 사진처럼 금액을 ₩ 기호로 크게 보여 줍니다. */
function money(n: number | null | undefined): string {
  return n == null ? '상담' : `₩${n.toLocaleString('ko-KR')}`
}

/**
 * 기본렌즈 단가표 — 라인업 하나를 골랐을 때 굴절률·설계를 가로로 나란히 놓고
 * 가격·특징·소재·마킹·도수범위를 한눈에 비교하는 카탈로그형 상세표.
 *
 * 표(table)로 그려서 어느 열이든 같은 줄이 정확히 맞고, 좁은 화면에서는
 * 표만 가로로 스크롤됩니다(시트 전체가 좌우 스와이프로 넘어가지 않게 data-swipe-guard 유지).
 * 가격 수정은 이 화면 안에서 바로 합니다(위 수정 줄). 카드 보기의 수정 모달과 같은 저장값을 씁니다.
 */
export function BasicCompare({
  group,
  onClose,
}: {
  group: BasicGroup | null
  onClose: () => void
}) {
  const { settings, storePrice, setPrice, inQuote, toggleQuote } = useStore()
  const [editCol, setEditCol] = useState<string | null>(null)
  const [draft, setDraft] = useState('')

  // 다른 라인업으로 넘어가면 수정 줄을 닫습니다.
  useEffect(() => {
    setEditCol(null)
    setDraft('')
  }, [group?.key])

  const cols = useMemo(() => (group ? basicColumns(group) : []), [group])

  if (!group) return null

  const hasMaterial = cols.some((c) => c.material)
  const markings = new Set(cols.map((c) => c.marking).filter(Boolean) as string[])
  const sharedMarking = markings.size === 1 ? [...markings][0] : null
  const hasPower = cols.some((c) => (c.power?.length ?? 0) > 0)

  const editingProduct = editCol ? basicColumnProduct(group.key, editCol) : undefined
  const editingLabel = editCol ? cols.find((c) => c.key === editCol)?.label : ''

  const startEdit = (colKey: string) => {
    const p = basicColumnProduct(group.key, colKey)
    if (!p) return
    setEditCol(colKey)
    setDraft(String(storePrice(p) ?? p.price ?? ''))
  }

  const saveEdit = () => {
    if (!editingProduct) return
    const n = Number(draft.replace(/[^0-9]/g, ''))
    if (!n) return
    setPrice(editingProduct.id, n)
    setEditCol(null)
  }

  return (
    <Sheet
      open
      onClose={onClose}
      wide
      title={
        <div className="flex flex-wrap items-center gap-2">
          {group.brandLabel && <span className="tag tag-blue">{group.brandLabel}</span>}
          <span>{group.name}</span>
        </div>
      }
      subtitle={
        <span>
          {group.desc}
          <span className="mt-1 block text-[11.5px] text-[var(--sub-2)]">
            굴절률·설계 {cols.length}종 · 가격을 눌러 우리 매장 단가로 고칠 수 있습니다
          </span>
        </span>
      }
    >
      <div data-swipe-guard data-swipe-ignore>
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <span className="tag tag-gray">{KIND_LABEL[group.kind]}</span>
          {DESIGN_LABEL[group.design] && <span className="tag tag-gray">{DESIGN_LABEL[group.design]} 설계</span>}
          {sharedMarking && <span className="tag tag-blue">아사히 인증</span>}
          <span className="ml-auto text-[11px] font-semibold text-[var(--sub-2)]">금액은 코팅·가공·부가세 포함 매장 단가</span>
        </div>

        {editingProduct && (
          <div className="rise mb-2.5 flex flex-wrap items-center gap-2 rounded-[12px] border border-[var(--brand-2)] bg-[var(--brand-soft)] px-3 py-2.5">
            <div className="min-w-0">
              <div className="text-[10.5px] font-bold text-[var(--brand-ink)]/70">매장 단가 수정</div>
              <div className="text-[13px] font-extrabold leading-tight text-[var(--brand-ink)]">
                {group.name} · {editingLabel}
              </div>
            </div>
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              inputMode="numeric"
              aria-label="매장 단가"
              className="mono h-10 w-[132px] rounded-[9px] border border-[var(--line-2)] bg-white px-3 text-right text-[15px] font-extrabold outline-none focus:border-[var(--brand-2)]"
            />
            <Btn size="sm" onClick={saveEdit}>
              저장
            </Btn>
            <Btn variant="ghost" size="sm" onClick={() => setPrice(editingProduct.id, null)}>
              <Icon name="refresh" size={13} /> 기본값
            </Btn>
            <button
              onClick={() => setEditCol(null)}
              className="focus-ring ml-auto rounded-[8px] px-2 py-1 text-[12px] font-bold text-[var(--brand-ink)]/70 hover:text-[var(--brand-ink)]"
            >
              취소
            </button>
          </div>
        )}

        <div className="cmp-scroll thin-scroll">
          <table className="cmp-tbl" style={{ minWidth: 64 + cols.length * 132 }}>
            <thead>
              <tr>
                <th className="cmp-corner" aria-label="항목" />
                {cols.map((c) => {
                  const p = basicColumnProduct(group.key, c.key)
                  const price = p ? storePrice(p) : c.price ?? null
                  return (
                    <th key={c.key} className="cmp-col" scope="col">
                      <div className="cmp-visual">
                        <LensVisual visual={group.visual} className="h-full w-full" rounded="rounded-none" />
                        {c.badge && <span className="cmp-badge">{c.badge}</span>}
                      </div>
                      <div className="cmp-design">
                        {c.label}
                        {c.design && !c.label.includes(c.design) && <span className="cmp-design-sub">{c.design}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => startEdit(c.key)}
                        disabled={!p}
                        className={`cmp-price focus-ring ${editCol === c.key ? 'cmp-price-on' : ''}`}
                        title="매장 단가 수정"
                        data-product={p?.id}
                      >
                        {money(price)}
                      </button>
                      <div className="cmp-addon">{c.addon ?? '\u00A0'}</div>
                    </th>
                  )
                })}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th className="cmp-row" scope="row">
                  특징
                </th>
                {cols.map((c) => (
                  <td key={c.key}>
                    <ul className="cmp-feats">
                      {(c.features ?? []).map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </td>
                ))}
              </tr>

              {hasMaterial && (
                <tr>
                  <th className="cmp-row" scope="row">
                    소재
                  </th>
                  {cols.map((c) => (
                    <td key={c.key} className="cmp-cell cmp-center">
                      {c.material ?? <span className="text-[var(--sub-2)]">—</span>}
                    </td>
                  ))}
                </tr>
              )}

              {(sharedMarking || markings.size > 0) && (
                <tr>
                  <th className="cmp-row" scope="row">
                    인증·마킹
                  </th>
                  {sharedMarking ? (
                    <td colSpan={cols.length} className="cmp-cell cmp-center cmp-shared">
                      {sharedMarking} · 전 굴절률 공통
                    </td>
                  ) : (
                    cols.map((c) => (
                      <td key={c.key} className="cmp-cell cmp-center">
                        {c.marking ?? <span className="text-[var(--sub-2)]">—</span>}
                      </td>
                    ))
                  )}
                </tr>
              )}

              {hasPower && (
                <tr>
                  <th className="cmp-row" scope="row">
                    도수범위
                  </th>
                  {cols.map((c) => (
                    <td key={c.key}>
                      <div className="cmp-power">
                        {(c.power ?? []).length ? (
                          c.power!.map((line) => <span key={line}>{line}</span>)
                        ) : (
                          <span className="text-[var(--sub-2)]">—</span>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              )}

              <tr>
                <th className="cmp-row cmp-row-end" scope="row">
                  담기
                </th>
                {cols.map((c) => {
                  const p = basicColumnProduct(group.key, c.key)
                  const picked = p ? inQuote(p.id) : false
                  return (
                    <td key={c.key} className="cmp-cell cmp-quote">
                      <button
                        type="button"
                        onClick={() => p && toggleQuote(p.id)}
                        disabled={!p}
                        className={`focus-ring flex h-9 w-full items-center justify-center gap-1 rounded-[9px] text-[11.5px] font-extrabold ${
                          picked
                            ? 'bg-[var(--brand)] text-white'
                            : p
                              ? 'bg-[var(--brand-soft)] text-[var(--brand-ink)] hover:bg-[#e3ebf7]'
                              : 'bg-[#f1f2f4] text-[var(--sub-2)]'
                        }`}
                      >
                        <Icon name={picked ? 'check' : 'basket'} size={13} /> {picked ? '담김' : '담기'}
                      </button>
                    </td>
                  )
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {!settings.consultMode && group.extras && group.extras.length > 0 && (
          <div className="mt-3 rounded-[14px] border border-[var(--line)] bg-[var(--card-2)] p-3.5">
            <div className="text-[11px] font-extrabold tracking-[0.04em] text-[var(--sub-2)]">코팅·옵션 안내</div>
            <dl className="mt-1.5 grid gap-x-4 gap-y-1 sm:grid-cols-2">
              {group.extras.map((e) => (
                <div key={e.label} className="flex gap-2 text-[11.5px] leading-snug">
                  <dt className="w-[64px] shrink-0 font-extrabold text-[var(--sub-2)]">{e.label}</dt>
                  <dd className="min-w-0 flex-1 font-semibold text-[var(--sub)]">{e.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div className="mt-3 grid gap-1 text-[11px] leading-relaxed text-[var(--sub-2)]">
          {group.catalog?.note && <p>{group.catalog.note}</p>}
          {!settings.consultMode && <p>안경사 · {group.memo}</p>}
          <p>
            표시한 금액은 코팅·가공·부가세가 포함된 매장 판매 단가입니다. 고친 값은 이 브라우저에만 저장되고,
            설정의 ‘가격 초기화’로 되돌릴 수 있습니다.
          </p>
        </div>
      </div>
    </Sheet>
  )
}
