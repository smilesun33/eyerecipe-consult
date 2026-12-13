import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react'
import { useLocalState } from './hooks'
import { ALL_PRODUCTS, type Product } from '../data/lenses'

export type Settings = {
  storeName: string
  /** 매장 기본 할인율(%) — 권장소비자가에서 이만큼 뺀 값을 매장가로 제안 */
  discount: number
  /** 고객에게 보여주는 상담 모드: 안경사 메모·원가 숨김, 매장가 표시 */
  consultMode: boolean
}

export type QuoteItem = { productId: string; qty: number }

export type ConsultRecord = {
  id: string
  at: string
  customer: string
  answers: Record<string, string[]>
  picks: string[]
}

type Store = {
  settings: Settings
  setSettings: (s: Settings) => void
  /** 품목별 매장가 직접 입력값 */
  overrides: Record<string, number>
  setPrice: (productId: string, price: number | null) => void
  resetPrices: () => void
  quote: QuoteItem[]
  toggleQuote: (productId: string) => void
  clearQuote: () => void
  setQty: (productId: string, qty: number) => void
  inQuote: (productId: string) => boolean
  listPrice: (p: Product) => number | null
  storePrice: (p: Product) => number | null
  consults: ConsultRecord[]
  saveConsult: (r: Omit<ConsultRecord, 'id' | 'at'>) => void
  removeConsult: (id: string) => void
}

const Ctx = createContext<Store | null>(null)

export const DEFAULT_SETTINGS: Settings = {
  storeName: '아이레시피 안경원',
  discount: 0,
  consultMode: false,
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useLocalState<Settings>('er.settings.v3', DEFAULT_SETTINGS)
  const [overrides, setOverrides] = useLocalState<Record<string, number>>('er.prices.v2', {})
  const [quote, setQuote] = useLocalState<QuoteItem[]>('er.quote.v2', [])
  const [consults, setConsults] = useLocalState<ConsultRecord[]>('er.consults.v2', [])

  // 예전에 담아 둔 견적·직접 입력가 중 지금 가격표에 없는 품목(취급을 끝낸 브랜드)은
  // 화면의 개수·합계와 어긋나므로, 이 브라우저 저장값에서 처음 열 때 한 번 걷어냅니다.
  useEffect(() => {
    const ids = new Set(ALL_PRODUCTS.map((p) => p.id))
    const keptQuote = quote.filter((q) => ids.has(q.productId))
    if (keptQuote.length !== quote.length) setQuote(keptQuote)
    const keptOverrides: Record<string, number> = {}
    // 'm:' 로 시작하는 키는 화면에 직접 적힌 카탈로그 가격(수기 편집) 자리입니다.
    for (const [id, price] of Object.entries(overrides)) if (ids.has(id) || id.startsWith('m:')) keptOverrides[id] = price
    if (Object.keys(keptOverrides).length !== Object.keys(overrides).length) setOverrides(keptOverrides)
    // 최초 마운트 시 한 번만 정리합니다.
  }, [])

  const setPrice = useCallback(
    (productId: string, price: number | null) => {
      setOverrides(
        (() => {
          const next = { ...overrides }
          if (price == null) delete next[productId]
          else next[productId] = price
          return next
        })(),
      )
    },
    [overrides, setOverrides],
  )

  /** 권장소비자가. 기본렌즈 단가표는 이미 매장 단가라 권장가가 없습니다. */
  const listPrice = useCallback((p: Product) => (p.net ? null : p.price), [])

  const storePrice = useCallback(
    (p: Product) => {
      if (overrides[p.id] != null) return overrides[p.id]
      if (p.price == null) return null
      // 기본렌즈 단가표의 값은 그대로 매장 판매 단가입니다.
      if (p.net) return p.price
      // 근시억제 렌즈는 정찰 판매가 그대로 (자동 할인 제외).
      if (p.fixed) return p.price
      const raw = p.price * (1 - settings.discount / 100)
      return Math.round(raw / 1000) * 1000
    },
    [overrides, settings.discount],
  )

  const toggleQuote = useCallback(
    (productId: string) => {
      setQuote((() => {
        const exists = quote.some((q) => q.productId === productId)
        if (exists) return quote.filter((q) => q.productId !== productId)
        if (quote.length >= 3) return [...quote.slice(1), { productId, qty: 1 }]
        return [...quote, { productId, qty: 1 }]
      })())
    },
    [quote, setQuote],
  )

  const value = useMemo<Store>(
    () => ({
      settings,
      setSettings,
      overrides,
      setPrice,
      resetPrices: () => setOverrides({}),
      quote,
      toggleQuote,
      clearQuote: () => setQuote([]),
      setQty: (productId, qty) =>
        setQuote(quote.map((q) => (q.productId === productId ? { ...q, qty: Math.max(1, Math.min(9, qty)) } : q))),
      inQuote: (productId) => quote.some((q) => q.productId === productId),
      listPrice,
      storePrice,
      consults,
      saveConsult: (r) =>
        setConsults([
          { ...r, id: `c${Date.now()}`, at: new Date().toISOString() },
          ...consults,
        ].slice(0, 30)),
      removeConsult: (id) => setConsults(consults.filter((c) => c.id !== id)),
    }),
    [settings, setSettings, overrides, setPrice, setOverrides, quote, toggleQuote, setQuote, listPrice, storePrice, consults, setConsults],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const v = useContext(Ctx)
  if (!v) throw new Error('StoreProvider missing')
  return v
}

export function quoteProducts(quote: QuoteItem[]): { product: Product; qty: number }[] {
  return quote
    .map((q) => {
      const product = ALL_PRODUCTS.find((p) => p.id === q.productId)
      return product ? { product, qty: q.qty } : null
    })
    .filter(Boolean) as { product: Product; qty: number }[]
}
