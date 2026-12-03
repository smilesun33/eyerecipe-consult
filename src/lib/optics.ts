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
const THIN_FACTOR: Record<Design, number> = { spherical: 1, aspheric: 0.93, double: 0.86 }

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
