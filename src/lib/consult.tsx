import { createContext, useCallback, useContext, useMemo } from 'react'
import { useLocalState } from './hooks'

/** 도수 한쪽. 값은 D 단위 숫자, 없으면 null. */
export type RxEye = {
  sph: number | null
  cyl: number | null
  axis: number | null
  add: number | null
  prism: number | null
}

export type RxTest = {
  pd: number | null
  oh: number | null
  tilt: number | null
  face: number | null
  vd: number | null
}

export type RxState = {
  /** 이전 안경을 맞춘 시기 */
  when: string
  prev: { r: RxEye; l: RxEye }
  cur: { r: RxEye; l: RxEye }
  test: RxTest
  /** 상담 시각 (이 화면을 연 때) */
  at: string
}

export const EMPTY_EYE: RxEye = { sph: null, cyl: null, axis: null, add: null, prism: null }
export const EMPTY_TEST: RxTest = { pd: null, oh: null, tilt: null, face: null, vd: null }

export const EMPTY_RX: RxState = {
  when: '',
  prev: { r: { ...EMPTY_EYE }, l: { ...EMPTY_EYE } },
  cur: { r: { ...EMPTY_EYE }, l: { ...EMPTY_EYE } },
  test: { ...EMPTY_TEST },
  at: '',
}

/** '125' → -1.25, '+150' → +1.50, '-0.75' → -0.75, '0' → 0 */
export function parsePower(text: string): number | null {
  const t = text.trim().replace(/[dD＋]/g, '+').replace(/[−–—]/g, '-')
  if (!t) return null
  const sign = t.startsWith('+') ? 1 : -1
  const body = t.replace(/^[+-]/, '').replace(/[^0-9.]/g, '')
  if (!body) return null
  let v: number
  if (body.includes('.')) v = Number(body)
  else if (body.length <= 1) v = Number(body)
  else if (body.length === 3) v = Number(`${body[0]}.${body.slice(1)}`)
  else if (body.length === 4) v = Number(`${body.slice(0, 2)}.${body.slice(2)}`)
  else v = Number(body)
  if (!Number.isFinite(v)) return null
  if (v === 0) return 0
  return sign * v
}

export function fmtPower(n: number | null): string {
  if (n == null) return ''
  if (n === 0) return '0.00'
  const sign = n > 0 ? '+' : '-'
  return `${sign}${Math.abs(n).toFixed(2)}`
}

export function fmtAxis(n: number | null): string {
  if (n == null) return ''
  return String(Math.round(n))
}

export function parseAxis(text: string): number | null {
  const n = Number(text.replace(/[^0-9]/g, ''))
  if (!Number.isFinite(n)) return null
  return Math.min(180, Math.round(n))
}

export function stepPower(n: number | null, dir: 1 | -1, base = 0): number {
  const cur = n ?? base
  return Math.round((cur + dir * 0.25) * 100) / 100
}

/* ------------------------------ 눈 상태 분석 ------------------------------ */

export type EyeStage = { step: number; label: string; tone: 'good' | 'mild' | 'mid' | 'high' | 'max' }

export const STAGES: EyeStage[] = [
  { step: 1, label: '정상 범위', tone: 'good' },
  { step: 2, label: '경도', tone: 'mild' },
  { step: 3, label: '중등도', tone: 'mid' },
  { step: 4, label: '고도', tone: 'high' },
  { step: 5, label: '초고도', tone: 'max' },
]

export function stageOf(sph: number | null): EyeStage {
  const v = Math.abs(sph ?? 0)
  if (v < 1) return STAGES[0]
  if (v < 3) return STAGES[1]
  if (v < 6) return STAGES[2]
  if (v < 9) return STAGES[3]
  return STAGES[4]
}

export function eyeKind(sph: number | null, cyl: number | null): string {
  const s = sph ?? 0
  const c = Math.abs(cyl ?? 0)
  if (Math.abs(s) < 0.25 && c < 0.25) return '정시'
  if (s > 0.25) return c >= 0.75 ? '원시성 난시' : '원시'
  return c >= 0.75 ? '근시성 난시' : '근시'
}

export function astigLabel(cyl: number | null): string {
  const c = Math.abs(cyl ?? 0)
  if (c < 0.75) return '거의 없음'
  if (c < 2) return '경도 난시'
  if (c < 4) return '중등도 난시'
  return '고도 난시'
}

/** 두 눈 중 더 나쁜 쪽 기준 상담용 한 줄 */
export function summaryLine(rx: RxState): string {
  const r = rx.cur.r.sph ?? 0
  const l = rx.cur.l.sph ?? 0
  const worst = Math.abs(r) >= Math.abs(l) ? r : l
  const add = rx.cur.r.add ?? rx.cur.l.add
  const parts = [eyeKind(worst, rx.cur.r.cyl)]
  if (add != null && add > 0) parts.push(`ADD ${fmtPower(add)}`)
  return `${parts.join(' · ')} · ${stageOf(worst).label}`
}

/* --------------------------------- 상태 ---------------------------------- */

type ConsultStore = {
  rx: RxState
  setRx: (next: RxState) => void
  patchEye: (side: 'r' | 'l', patch: Partial<RxEye>, which?: 'cur' | 'prev') => void
  patchTest: (patch: Partial<RxTest>) => void
  copyRtoL: () => void
  reset: () => void
  /** 상담 중 고른 렌즈 */
  picked: { productId: string; index: number; total: number; label: string } | null
  setPicked: (p: ConsultStore['picked']) => void
}

const Ctx = createContext<ConsultStore | null>(null)

export function ConsultProvider({ children }: { children: React.ReactNode }) {
  const [rx, setRx] = useLocalState<RxState>('er.rx.v2', EMPTY_RX)
  const [picked, setPicked] = useLocalState<ConsultStore['picked']>('er.picked.v1', null)

  const patchEye = useCallback(
    (side: 'r' | 'l', patch: Partial<RxEye>, which: 'cur' | 'prev' = 'cur') => {
      setRx({
        ...rx,
        [which]: { ...rx[which], [side]: { ...rx[which][side], ...patch } },
      })
    },
    [rx, setRx],
  )

  const value = useMemo<ConsultStore>(
    () => ({
      rx,
      setRx,
      patchEye,
      patchTest: (patch) => setRx({ ...rx, test: { ...rx.test, ...patch } }),
      copyRtoL: () => setRx({ ...rx, cur: { r: { ...rx.cur.r }, l: { ...rx.cur.r } } }),
      reset: () => setRx({ ...EMPTY_RX, at: new Date().toISOString() }),
      picked,
      setPicked,
    }),
    [rx, setRx, patchEye, picked, setPicked],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useConsult(): ConsultStore {
  const v = useContext(Ctx)
  if (!v) throw new Error('ConsultProvider missing')
  return v
}
