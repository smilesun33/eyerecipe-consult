/**
 * Simplified finished-lens model used by the surface-design comparison.
 *
 * Edge thickness follows the real geometry (thin-lens surface powers, sagitta
 * over a 70mm round blank, 1.15mm centre thickness) and is then scaled by the
 * design factor: a bi-aspheric design lands around 14% thinner than a plain
 * spherical lens of the same power and index, which is the range lens makers
 * publish for double-aspheric products.
 *
 * All numbers are illustrative helpers for consultation, not a lab measurement.
 */

export const INDICES = [1.5, 1.56, 1.6, 1.67, 1.74] as const
export type Index = (typeof INDICES)[number]
export type Design = 'spherical' | 'aspheric' | 'double'

export const DESIGN_LABEL: Record<Design, string> = {
  spherical: '구면',
  aspheric: '비구면',
  double: '양면비구면',
}

export const H_BLANK = 35 // mm, semi-diameter of a 70mm round blank
export const CENTER_T = 1.15 // mm

/** Flatter front curves are how aspheric designs are built. */
const FRONT_FACTOR: Record<Design, number> = { spherical: 1, aspheric: 0.85, double: 0.72 }
/** Edge relief from free-form / atoric back surfaces. */
const THIN_FACTOR: Record<Design, number> = { spherical: 1, aspheric: 0.96, double: 0.9 }

export type Surfaces = { front: number; back: number }

/** Front base curve (D) chosen for the power, then split into front/back powers. */
export function surfaces(design: Design, power: number): Surfaces {
  const p = -Math.abs(power)
  const base = Math.min(4.5, Math.max(2.2, 1.5 + 0.52 * Math.abs(power)))
  const front = base * FRONT_FACTOR[design]
  return { front, back: p - front }
}

/** Sagitta (mm) of a surface of power d at semi-diameter x (mm). */
export function sagAt(d: number, n: number, x: number): number {
  const R = (1000 * (n - 1)) / Math.max(0.2, Math.abs(d))
  const h = Math.min(Math.abs(x), R * 0.98)
  return R - Math.sqrt(Math.max(0, R * R - h * h))
}

/** Edge thickness (mm) of the finished lens at the blank edge. */
export function edgeThickness(design: Design, power: number, n: number): number {
  const { front, back } = surfaces(design, power)
  const raw = CENTER_T + sagAt(back, n, H_BLANK) - sagAt(front, n, H_BLANK)
  return Math.round(Math.max(1.4, raw * THIN_FACTOR[design]) * 10) / 10
}

/** Thickness (mm) at radius x, used by the cross-section drawing. */
export function thicknessAt(design: Design, power: number, n: number, x: number): number {
  const { front, back } = surfaces(design, power)
  const raw = CENTER_T + sagAt(back, n, x) - sagAt(front, n, x)
  return Math.max(0.9, raw * THIN_FACTOR[design])
}

export function lensWeight(design: Design, power: number, n: number): number {
  const te = edgeThickness(design, power, n)
  const area = Math.PI * 25 * 25 // mm², finished 50mm lens
  const avg = ((CENTER_T + te) / 2) * 0.55
  const density = n <= 1.56 ? 1.2 : n <= 1.6 ? 1.22 : n <= 1.67 ? 1.35 : 1.4
  return Math.round(((area * avg) / 1000) * density * 10) / 10
}

/** Comfortable field of view (%) for a design at a given power. */
export function fieldOfView(design: Design, power: number): number {
  const drop = design === 'spherical' ? 9 : design === 'aspheric' ? 4.2 : 1.6
  return Math.max(38, Math.round(100 - drop * Math.abs(power)))
}

/** Lens compression strength for the face simulation (0 = no change). */
export function minifyStrength(design: Design, power: number, n: number): number {
  const f = design === 'spherical' ? 1 : design === 'aspheric' ? 0.62 : 0.38
  const indexRelief = 1 - (n - 1.5) * 0.18 // flatter surfaces on higher index bend less
  return 0.022 * Math.abs(power) * f * indexRelief
}

/** How much smaller the eye reads through this lens (%, simulation). */
export function eyeShrink(design: Design, power: number, n: number): number {
  return Math.round(minifyStrength(design, power, n) * 100 * 0.82)
}

/* ------------------------------------------------------------------------
 * 전문가 모드 시뮬레이션용 요약 — 설계 등급 × 굴절률 × 도수.
 * 같은 계산을 렌즈 원 그림과 하단 상태 배지가 함께 씀으로써, 상담사가 화면에서
 * 보는 것과 숫자가 어곶나지 않게 합니다. 모두 상담용 근사치입니다.
 * ---------------------------------------------------------------------- */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** 설계 등급별 선명 시야 반경 (렌즈 반지름 = 100%) */
const GRADE_SHARP: Record<string, number> = {
  spherical: 0.45,
  aspheric: 0.65,
  double: 0.82,
  custom: 0.93,
}

/** 설계 등급별 가장자리 왜곡 강도 */
const GRADE_DISTORT: Record<string, number> = {
  spherical: 0.9,
  aspheric: 0.62,
  double: 0.42,
  custom: 0.16,
}

/** 도수 세기 — −6.00D 를 1.0 으로 보는 대략값 */
export function powerFactor(sph: number, cyl: number): number {
  return Math.min(1.45, Math.abs(sph) / 6 + Math.abs(cyl) / 10)
}

/** 굴절률 품질 — 1.50 = 1.18(나쁨), 1.74 = 0.73(깨끗함) */
export function indexQuality(index: number): number {
  const t = clamp((index - 1.5) / 0.24, 0, 1)
  return 1.18 - 0.45 * t
}

export type ViewOptics = {
  /** 선명하게 보이는 시야의 반경 비율 (0.34 ~ 0.96) */
  sharp: number
  /** 주변부 왜곡·색수차 강도 (0 ~ 1.7) */
  distort: number
  /** 예상 가장자리 두께(mm) */
  edgeMm: number
  /** 테두리 베벨/반사광 두께감 (0 ~ 1) */
  bevel: number
  /** 주변부 블러 (px, 반지름 150px 기준) */
  blur: number
  /** 이중상·색수차 어긋남 (px, 반지름 150px 기준) */
  ghost: number
  /** 주변부 확대(핀쿠션) 정도 */
  warp: number
}

const asDesign = (grade: string): Design =>
  grade === 'spherical' ? 'spherical' : grade === 'aspheric' ? 'aspheric' : 'double'

export function opticsOf(index: number, grade: string, sph: number, cyl: number): ViewOptics {
  const p = powerFactor(sph, cyl)
  const thin = clamp((index - 1.5) / 0.24, 0, 1)
  const q = indexQuality(index)
  const gradeDistort = GRADE_DISTORT[grade] ?? 0.9

  const sharp = clamp(GRADE_SHARP[grade] ?? 0.45, 0.34, 0.96)
  const distort = clamp(gradeDistort * (1 + p * 0.9) * q, 0, 1.7)
  const power = Math.abs(sph) + Math.abs(cyl) * 0.4
  const edgeMm = edgeThickness(asDesign(grade), power, index)
  const bevel = clamp((edgeMm - 1.4) / 5.2, 0, 1)

  return {
    sharp,
    distort,
    edgeMm,
    bevel,
    blur: 1.2 + distort * 3.4,
    ghost: 0.25 + p * 1.4 * (1 - thin * 0.5) * (gradeDistort / 0.9),
    warp: 0.008 + distort * 0.018,
  }
}

export function distortLabel(distort: number): string {
  if (distort < 0.32) return '거의 없음'
  if (distort < 0.62) return '적음'
  if (distort < 1.0) return '보통'
  if (distort < 1.35) return '많음'
  return '매우 많음'
}

export function sharpPercent(sharp: number): number {
  return Math.round(sharp * 100)
}
