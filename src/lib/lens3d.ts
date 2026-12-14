/**
 * 3D 두께 시뮬레이터가 쓰는 렌즈 두께 모델.
 *
 * optics.ts 의 얇은 렌즈 근사(정점 굴절력 → 사지타 → 가장자리 두께)를 그대로 이어받아,
 * 이제 경선(난시 축)마다 도수가 다른 토릭 렌즈로 계산합니다. 근시(-)는 가운데가 얇고
 * 가장자리가 두꺼우며, 원시(+)는 반대로 가운데가 두껍습니다.
 *
 * 값은 상담용 근사치입니다(70mm 원형 블랭크, 1.15mm 중심 두께 기준).
 */

import { CENTER_T, H_BLANK, sagAt, surfaces, type Design } from './optics'

export type { Design }
export const H_SEMI = H_BLANK // mm — 70mm 블랭크의 반지름

/** 같은 도수에서 설계별로 가장자리를 더 깎는 비율(양면비구면일수록 얇음) */
const THIN_FACTOR: Record<Design, number> = { spherical: 1, aspheric: 0.96, double: 0.9 }
/** 원시 렌즈에서 중심 두께를 줄이는 비율 */
const PLUS_FACTOR: Record<Design, number> = { spherical: 1, aspheric: 0.94, double: 0.87 }

export type LensSpec = {
  /** 구면 / 비구면 / 양면비구면 */
  design: Design
  /** 구면 도수 (D) */
  sph: number
  /** 난시 도수 (D, 0 이하) */
  cyl: number
  /** 난시 축 (deg, 0~180) */
  axis: number
  /** 굴절률 */
  n: number
}

export type Meridian = {
  /** 앞면 굴절력 (D) */
  front: number
  /** 뒷면 굴절력 (D) */
  back: number
  /** 중심 두께 (mm) */
  center: number
  /** 가장자리 깎임 계수 */
  thin: number
}

/** 그 경선의 도수 — 난시는 축에서 90° 떨어진 경선에서 가장 강합니다. */
export function meridianPower(spec: LensSpec, theta: number): number {
  const a = theta - (spec.axis * Math.PI) / 180
  const s = Math.sin(a)
  return spec.sph + spec.cyl * s * s
}

/** 그 경선의 앞·뒷면 굴절력과 중심 두께 */
export function meridianAt(spec: LensSpec, theta: number): Meridian {
  const p = meridianPower(spec, theta)
  if (p <= 0) {
    const s = surfaces(spec.design, p)
    return { front: s.front, back: s.back, center: CENTER_T, thin: THIN_FACTOR[spec.design] }
  }
  // 원시 — 뒷면을 파내고(front = P - back) 가장자리 두께를 1mm로 두어 중심 두께를 정합니다.
  const back = -(2.8 + 0.45 * p)
  const front = p - back
  const raw = 1 - sagAt(back, spec.n, H_SEMI) + sagAt(front, spec.n, H_SEMI)
  return { front, back, center: Math.max(1.3, raw * PLUS_FACTOR[spec.design]), thin: 1 }
}

/** 반지름 r, 경선 θ 에서의 렌즈 두께 (mm) */
export function thicknessAt(spec: LensSpec, theta: number, r: number): number {
  const m = meridianAt(spec, theta)
  const sag = sagAt(m.back, spec.n, Math.abs(r)) - sagAt(m.front, spec.n, Math.abs(r))
  return Math.max(0.8, m.center + sag * m.thin)
}

/** 앞면·뒷면 높이(광축 방향 z, mm) — 앞면 정점이 0, 뒤로 갈수록 커집니다. */
export function surfaceZ(spec: LensSpec, theta: number, r: number): { front: number; back: number } {
  const m = meridianAt(spec, theta)
  const zf = sagAt(m.front, spec.n, Math.abs(r))
  const t = Math.max(0.8, m.center + (sagAt(m.back, spec.n, Math.abs(r)) - zf) * m.thin)
  return { front: zf, back: zf + t }
}

/** 상담에 쓰는 대표 두께 — 근시는 가장자리, 원시는 중심의 최대 두께 */
export function lensReport(spec: LensSpec): { mm: number; kind: 'edge' | 'center' } {
  let edge = 0
  const N = 72
  for (let i = 0; i < N; i++) edge = Math.max(edge, thicknessAt(spec, (i / N) * Math.PI * 2, H_SEMI))
  const center = thicknessAt(spec, 0, 0)
  return edge >= center ? { mm: edge, kind: 'edge' } : { mm: center, kind: 'center' }
}

/** 단면 컷에 쓰는 단면 윤곽 — 수평 경선(θ=0) 기준 */
export function sectionProfile(spec: LensSpec, steps = 96): { x: number; t: number }[] {
  const out: { x: number; t: number }[] = []
  for (let i = 0; i <= steps; i++) {
    const x = -H_SEMI + (2 * H_SEMI * i) / steps
    out.push({ x, t: thicknessAt(spec, x >= 0 ? 0 : Math.PI, Math.abs(x)) })
  }
  return out
}
