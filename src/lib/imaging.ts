/**
 * Lens look simulation on top of real photographs.
 * Everything here is illustrative: it approximates how a lens coating/design
 * changes what the eye receives (glare spread, veiling light, blue transmission,
 * peripheral distortion). It is not a photometric measurement.
 */

export type Ctx = CanvasRenderingContext2D

export function makeCanvas(w: number, h: number): { c: HTMLCanvasElement; ctx: Ctx } {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w))
  c.height = Math.max(1, Math.round(h))
  const ctx = c.getContext('2d', { willReadFrequently: true }) as Ctx
  return { c, ctx }
}

export function fitCover(iw: number, ih: number, W: number, H: number) {
  const s = Math.max(W / iw, H / ih)
  const dw = iw * s
  const dh = ih * s
  return { dx: (W - dw) / 2, dy: (H - dh) / 2, dw, dh }
}

export function drawCover(ctx: Ctx, img: CanvasImageSource, W: number, H: number, filter = 'none') {
  const iw = (img as HTMLImageElement).naturalWidth || (img as HTMLCanvasElement).width
  const ih = (img as HTMLImageElement).naturalHeight || (img as HTMLCanvasElement).height
  const { dx, dy, dw, dh } = fitCover(iw, ih, W, H)
  ctx.save()
  ctx.filter = filter
  ctx.drawImage(img, dx, dy, dw, dh)
  ctx.restore()
}

/** Multiply each channel of a canvas; used for blue-light transmission changes. */
export function tint(src: HTMLCanvasElement, mul: [number, number, number], add = 0): HTMLCanvasElement {
  const w = src.width
  const h = src.height
  const { c, ctx } = makeCanvas(w, h)
  ctx.drawImage(src, 0, 0)
  const data = ctx.getImageData(0, 0, w, h)
  const d = data.data
  const [mr, mg, mb] = mul
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.min(255, d[i] * mr + add)
    d[i + 1] = Math.min(255, d[i + 1] * mg + add)
    d[i + 2] = Math.min(255, d[i + 2] * mb + add)
  }
  ctx.putImageData(data, 0, 0)
  return c
}

/** Bright-pass blur used as lens bloom / halation. */
export function bloom(
  src: HTMLCanvasElement,
  W: number,
  H: number,
  opts: { threshold?: number; radius?: number; strength?: number; tintRGB?: string; sw?: number } = {},
): HTMLCanvasElement {
  const { threshold = 0.7, radius = 18, strength = 0.9, tintRGB = '255,246,228', sw = 360 } = opts
  const scale = sw / W
  const w = Math.max(2, Math.round(W * scale))
  const h = Math.max(2, Math.round(H * scale))
  const small = makeCanvas(w, h)
  small.ctx.drawImage(src, 0, 0, w, h)
  const data = small.ctx.getImageData(0, 0, w, h)
  const d = data.data
  const [tr, tg, tb] = tintRGB.split(',').map(Number)
  for (let i = 0; i < d.length; i += 4) {
    const lum = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255
    let a = (lum - threshold) / (1 - threshold)
    if (a <= 0) {
      d[i + 3] = 0
      continue
    }
    a = Math.pow(Math.min(1, a), 1.3)
    d[i] = tr
    d[i + 1] = tg
    d[i + 2] = tb
    d[i + 3] = Math.round(255 * a * strength)
  }
  small.ctx.putImageData(data, 0, 0)

  const blurred = makeCanvas(W, H)
  blurred.ctx.filter = `blur(${Math.max(1, radius)}px)`
  blurred.ctx.drawImage(small.c, 0, 0, W, H)
  blurred.ctx.filter = 'none'
  return blurred.c
}

export function screen(ctx: Ctx, layer: HTMLCanvasElement, alpha = 1) {
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = alpha
  ctx.drawImage(layer, 0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.restore()
}

/** Even wash of stray light (veiling glare) that lifts the blacks. */
export function veil(ctx: Ctx, W: number, H: number, alpha: number, color = '226,232,240') {
  if (alpha <= 0) return
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.fillStyle = `rgba(${color},${alpha})`
  ctx.fillRect(0, 0, W, H)
  ctx.restore()
}

/** A light source bloated by scatter: core disc + soft halo + optional rays. */
export function flare(
  ctx: Ctx,
  cx: number,
  cy: number,
  radius: number,
  opts: { strength?: number; color?: string; rays?: number; rayLen?: number } = {},
) {
  const { strength = 1, color = '255,248,232', rays = 6, rayLen = 3.2 } = opts
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
  g.addColorStop(0, `rgba(${color},${0.9 * strength})`)
  g.addColorStop(0.18, `rgba(${color},${0.55 * strength})`)
  g.addColorStop(0.45, `rgba(${color},${0.18 * strength})`)
  g.addColorStop(1, `rgba(${color},0)`)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fill()

  if (rays > 0) {
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + 0.18
      const len = radius * rayLen * (0.75 + 0.25 * Math.sin(i * 2.1))
      const halfW = radius * 0.075
      const ex = cx + Math.cos(a) * len
      const ey = cy + Math.sin(a) * len
      const px = Math.cos(a + Math.PI / 2) * halfW
      const py = Math.sin(a + Math.PI / 2) * halfW
      const lg = ctx.createLinearGradient(cx, cy, ex, ey)
      lg.addColorStop(0, `rgba(${color},${0.5 * strength})`)
      lg.addColorStop(0.35, `rgba(${color},${0.16 * strength})`)
      lg.addColorStop(1, `rgba(${color},0)`)
      ctx.fillStyle = lg
      ctx.beginPath()
      ctx.moveTo(cx + px, cy + py)
      ctx.lineTo(cx - px, cy - py)
      ctx.lineTo(ex, ey)
      ctx.closePath()
      ctx.fill()
    }
  }
  ctx.restore()
}

export type LightSpot = { x: number; y: number; r: number; s: number; rays?: number; color?: string }

export type ScenePreset = {
  contrast?: number
  saturate?: number
  brightness?: number
  tintMul?: [number, number, number]
  tintAdd?: number
  bloomThreshold?: number
  bloomRadius?: number
  bloomStrength?: number
  bloomSw?: number
  bloomTint?: string
  veiling?: number
  veilingColor?: string
  lights?: LightSpot[]
  warmWash?: number
  sharpen?: Sharpen
  soften?: { amount: number; radius?: number }
  gamma?: number
}

export type Sharpen = { amount: number; radius?: number }

/** Lifts (gamma > 1) or deepens (gamma < 1) the tone curve — used to open up dark road detail. */
export function gammaCurve(src: HTMLCanvasElement, gamma: number): HTMLCanvasElement {
  if (Math.abs(gamma - 1) < 0.01) return src
  const W = src.width
  const H = src.height
  const out = makeCanvas(W, H)
  out.ctx.drawImage(src, 0, 0)
  const img = out.ctx.getImageData(0, 0, W, H)
  const d = img.data
  const lut = new Uint8ClampedArray(256)
  for (let i = 0; i < 256; i++) lut[i] = Math.round(255 * Math.pow(i / 255, 1 / gamma))
  for (let i = 0; i < d.length; i += 4) {
    d[i] = lut[d[i]]
    d[i + 1] = lut[d[i + 1]]
    d[i + 2] = lut[d[i + 2]]
  }
  out.ctx.putImageData(img, 0, 0)
  return out.c
}

/** Mixes a blurred copy back over the frame — how scattered light lifts and smears detail. */
export function soften(src: HTMLCanvasElement, amount = 0.3, radius = 1.6): HTMLCanvasElement {
  if (amount <= 0) return src
  const W = src.width
  const H = src.height
  const out = makeCanvas(W, H)
  out.ctx.drawImage(src, 0, 0)
  const blurred = makeCanvas(W, H)
  blurred.ctx.filter = `blur(${Math.max(0.4, radius)}px)`
  blurred.ctx.drawImage(src, 0, 0)
  blurred.ctx.filter = 'none'
  out.ctx.save()
  out.ctx.globalAlpha = Math.min(1, amount)
  out.ctx.drawImage(blurred.c, 0, 0)
  out.ctx.restore()
  return out.c
}

/** Local-contrast (unsharp mask) pass: makes edges and lettering read crisper. */
export function unsharp(src: HTMLCanvasElement, amount = 0.5, radius = 1.6): HTMLCanvasElement {
  if (amount <= 0) return src
  const W = src.width
  const H = src.height
  const blurred = makeCanvas(W, H)
  blurred.ctx.filter = `blur(${Math.max(0.4, radius)}px)`
  blurred.ctx.drawImage(src, 0, 0)
  blurred.ctx.filter = 'none'
  const out = makeCanvas(W, H)
  out.ctx.drawImage(src, 0, 0)
  const o = out.ctx.getImageData(0, 0, W, H)
  const b = blurred.ctx.getImageData(0, 0, W, H).data
  const d = o.data
  for (let i = 0; i < d.length; i += 4) {
    d[i] = clamp8(d[i] + amount * (d[i] - b[i]))
    d[i + 1] = clamp8(d[i + 1] + amount * (d[i + 1] - b[i + 1]))
    d[i + 2] = clamp8(d[i + 2] + amount * (d[i + 2] - b[i + 2]))
  }
  out.ctx.putImageData(o, 0, 0)
  return out.c
}

function clamp8(v: number) {
  return v < 0 ? 0 : v > 255 ? 255 : v
}

/**
 * One photographic base for a whole comparison.
 * Both sides of a split are derived from this single canvas, so the two halves
 * always share the exact same framing, scale and pixel positions.
 */
export function lensBase(img: CanvasImageSource, W: number, H: number): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(W, H)
  drawCover(ctx, img, W, H)
  return c
}

/** Applies a lens look to a private copy of the shared base. */
export function applyLens(base: HTMLCanvasElement, p: ScenePreset): HTMLCanvasElement {
  const W = base.width
  const H = base.height
  const {
    contrast = 1,
    saturate = 1,
    brightness = 1,
    tintMul,
    tintAdd = 0,
    bloomThreshold = 0.72,
    bloomRadius = 16,
    bloomStrength = 0.8,
    bloomSw = 380,
    bloomTint = '255,246,228',
    veiling = 0,
    veilingColor = '226,232,240',
    lights = [],
    warmWash = 0,
    sharpen,
    soften: softenOpt,
    gamma = 1,
  } = p

  const { c, ctx } = makeCanvas(W, H)
  ctx.filter = `contrast(${contrast}) saturate(${saturate}) brightness(${brightness})`
  ctx.drawImage(base, 0, 0)
  ctx.filter = 'none'

  if (tintMul) {
    const t = tint(c, tintMul, tintAdd)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(t, 0, 0)
  }

  if (gamma !== 1) {
    const t = gammaCurve(c, gamma)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(t, 0, 0)
  }

  if (sharpen && sharpen.amount > 0) {
    const t = unsharp(c, sharpen.amount, sharpen.radius ?? 1.6)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(t, 0, 0)
  }

  if (softenOpt && softenOpt.amount > 0) {
    const t = soften(c, softenOpt.amount, softenOpt.radius ?? 1.6)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(t, 0, 0)
  }

  if (bloomStrength > 0) {
    const b = bloom(c, W, H, {
      threshold: bloomThreshold,
      radius: bloomRadius,
      strength: bloomStrength,
      tintRGB: bloomTint,
      sw: bloomSw,
    })
    screen(ctx, b, 0.9)
  }

  for (const l of lights) {
    flare(ctx, l.x * W, l.y * H, l.r * W, {
      strength: l.s,
      rays: l.rays ?? 0,
      color: l.color ?? '255,248,232',
    })
  }

  if (warmWash > 0) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.fillStyle = `rgba(255,196,120,${warmWash})`
    ctx.fillRect(0, 0, W, H)
    ctx.restore()
  }

  veil(ctx, W, H, veiling, veilingColor)
  return c
}

export function renderLensScene(ctx: Ctx, img: CanvasImageSource, W: number, H: number, p: ScenePreset) {
  const base = lensBase(img, W, H)
  const out = applyLens(base, p)
  ctx.clearRect(0, 0, W, H)
  ctx.drawImage(out, 0, 0)
}

/**
 * Renders the two halves of a Before/After comparison from ONE base image.
 * The only difference between the halves is the lens preset.
 */
export function renderLensPair(
  ctxA: Ctx,
  ctxB: Ctx,
  img: CanvasImageSource,
  W: number,
  H: number,
  a: ScenePreset,
  b: ScenePreset,
) {
  const base = lensBase(img, W, H)
  const outA = applyLens(base, a)
  const outB = applyLens(base, b)
  for (const [ctx, src] of [
    [ctxA, outA],
    [ctxB, outB],
  ] as [Ctx, HTMLCanvasElement][]) {
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(src, 0, 0)
  }
}

/** Mean luminance of a horizontal band (0–1 of the height) — e.g. the road area. */
export function bandLuma(c: HTMLCanvasElement, y0: number, y1: number): number {
  const sw = 160
  const sh = Math.max(4, Math.round((c.height / c.width) * sw))
  const s = makeCanvas(sw, sh)
  s.ctx.drawImage(c, 0, 0, sw, sh)
  const top = Math.max(0, Math.round(sh * y0))
  const bottom = Math.min(sh, Math.round(sh * y1))
  const d = s.ctx.getImageData(0, top, sw, Math.max(1, bottom - top)).data
  let sum = 0
  let n = 0
  for (let i = 0; i < d.length; i += 4) {
    sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    n++
  }
  return n ? sum / n : 0
}

/** Mean luminance 0–255 of a rendered frame. */
export function meanLuma(c: HTMLCanvasElement): number {
  const s = makeCanvas(160, Math.max(1, Math.round((c.height / c.width) * 160)))
  s.ctx.drawImage(c, 0, 0, s.c.width, s.c.height)
  const d = s.ctx.getImageData(0, 0, s.c.width, s.c.height).data
  let sum = 0
  let n = 0
  for (let i = 0; i < d.length; i += 4) {
    sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    n++
  }
  return n ? sum / n : 0
}

/** Blue share of a frame (%), used to read how much blue light dominates. */
export function blueShare(c: HTMLCanvasElement): number {
  const s = makeCanvas(200, Math.max(1, Math.round((c.height / c.width) * 200)))
  s.ctx.drawImage(c, 0, 0, s.c.width, s.c.height)
  const d = s.ctx.getImageData(0, 0, s.c.width, s.c.height).data
  let b = 0
  let t = 0
  for (let i = 0; i < d.length; i += 4) {
    b += d[i + 2]
    t += d[i] + d[i + 1] + d[i + 2]
  }
  return t ? (b / t) * 100 : 0
}

/**
 * Blue haze around bright areas (how much a highlight bleeds blue).
 * Reads only the pixels near white and compares blue with the red/green average.
 */
export function blueHalo(c: HTMLCanvasElement): number {
  const s = makeCanvas(200, Math.max(1, Math.round((c.height / c.width) * 200)))
  s.ctx.drawImage(c, 0, 0, s.c.width, s.c.height)
  const d = s.ctx.getImageData(0, 0, s.c.width, s.c.height).data
  let sum = 0
  let n = 0
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    if (lum < 140) continue
    sum += d[i + 2] - (d[i] + d[i + 1]) / 2
    n++
  }
  return n ? Math.max(0, sum / n) : 0
}

/** Mean local gradient — a simple read on how much edge detail survives the glare. */
export function clarityIndex(c: HTMLCanvasElement): number {
  const sw = 240
  const sh = Math.max(2, Math.round((c.height / c.width) * sw))
  const s = makeCanvas(sw, sh)
  s.ctx.drawImage(c, 0, 0, sw, sh)
  const d = s.ctx.getImageData(0, 0, sw, sh).data
  const lum = new Float32Array(sw * sh)
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    lum[p] = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
  }
  let sum = 0
  let n = 0
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const p = y * sw + x
      const gx = lum[p + 1] - lum[p - 1]
      const gy = lum[p + sw] - lum[p - sw]
      sum += Math.sqrt(gx * gx + gy * gy)
      n++
    }
  }
  return n ? sum / n : 0
}

/** Standard deviation of luminance — a simple, honest read on how much contrast survives. */
export function contrastIndex(c: HTMLCanvasElement): number {
  const { ctx } = makeCanvas(1, 1)
  const sw = 220
  const sh = Math.max(1, Math.round((c.height / c.width) * sw))
  const s = makeCanvas(sw, sh)
  s.ctx.drawImage(c, 0, 0, sw, sh)
  const d = s.ctx.getImageData(0, 0, sw, sh).data
  let n = 0
  let sum = 0
  let sum2 = 0
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    sum += l
    sum2 += l * l
    n++
  }
  void ctx
  const mean = sum / n
  return Math.sqrt(Math.max(0, sum2 / n - mean * mean))
}

/**
 * Distorts a canvas by inverse-mapping each destination pixel.
 * map(u, v) returns the source position in normalized coordinates.
 */
export function distort(
  src: HTMLCanvasElement,
  W: number,
  H: number,
  map: (u: number, v: number) => [number, number],
): HTMLCanvasElement {
  const s = makeCanvas(W, H)
  s.ctx.drawImage(src, 0, 0, W, H)
  const srcData = s.ctx.getImageData(0, 0, W, H).data
  const out = makeCanvas(W, H)
  const outData = out.ctx.createImageData(W, H)
  const o = outData.data
  const sw = W
  const sh = H

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1)
    for (let x = 0; x < W; x++) {
      const u = x / (W - 1)
      const [su, sv] = map(u, v)
      let sx = su * (sw - 1)
      let sy = sv * (sh - 1)
      sx = sx < 0 ? 0 : sx > sw - 1 ? sw - 1 : sx
      sy = sy < 0 ? 0 : sy > sh - 1 ? sh - 1 : sy
      const x0 = sx | 0
      const y0 = sy | 0
      const x1 = x0 + 1 < sw ? x0 + 1 : x0
      const y1 = y0 + 1 < sh ? y0 + 1 : y0
      const fx = sx - x0
      const fy = sy - y0
      const i00 = (y0 * sw + x0) * 4
      const i10 = (y0 * sw + x1) * 4
      const i01 = (y1 * sw + x0) * 4
      const i11 = (y1 * sw + x1) * 4
      const oi = (y * W + x) * 4
      const w00 = (1 - fx) * (1 - fy)
      const w10 = fx * (1 - fy)
      const w01 = (1 - fx) * fy
      const w11 = fx * fy
      o[oi] = srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11
      o[oi + 1] = srcData[i00 + 1] * w00 + srcData[i10 + 1] * w10 + srcData[i01 + 1] * w01 + srcData[i11 + 1] * w11
      o[oi + 2] = srcData[i00 + 2] * w00 + srcData[i10 + 2] * w10 + srcData[i01 + 2] * w01 + srcData[i11 + 2] * w11
      o[oi + 3] = 255
    }
  }
  out.ctx.putImageData(outData, 0, 0)
  return out.c
}

export type LensRegion = { cx: number; cy: number; rx: number; ry: number }

/**
 * What an observer sees through a minus lens: the eye and cheek inside the frame
 * are compressed toward the lens centre (they look smaller) while the rim stays
 * anchored, which is why the face line appears to step in at the frame edge.
 * k is the compression strength at mid radius; 0 changes nothing.
 */
export function lensMinify(src: HTMLCanvasElement, regions: LensRegion[], k: number): HTMLCanvasElement {
  if (regions.length === 0 || k <= 0.001) return src
  const W = src.width
  const H = src.height
  const SAMPLE = 0.96 // keep the sampled area just inside the frame rim, so the rim is not copied inward
  return distort(src, W, H, (u, v) => {
    for (const g of regions) {
      const dx = (u - g.cx) / g.rx
      const dy = (v - g.cy) / g.ry
      const r = Math.sqrt(dx * dx + dy * dy)
      if (r >= 1) continue
      // smooth falloff over the outer band so the lens edge shows no crease
      const t = Math.min(1, Math.max(0, (1 - r) / 0.3))
      const w = t * t * (3 - 2 * t)
      const src_r = Math.min(1, r * (1 + k * w))
      const f = (src_r / (r || 1)) * SAMPLE
      return [g.cx + dx * f * g.rx, g.cy + dy * f * g.ry]
    }
    return [u, v]
  })
}

/** Soft inner shadow along the frame rim — the lens edge in a real photo. */
export function lensRim(ctx: Ctx, W: number, H: number, region: LensRegion, alpha = 0.12) {
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(region.cx * W, region.cy * H, region.rx * W, region.ry * H, 0, 0, Math.PI * 2)
  ctx.strokeStyle = `rgba(22,26,32,${alpha})`
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

/** Soft diagonal reflection on a lens surface, so the frame reads as glass. */
export function lensSheen(ctx: Ctx, W: number, H: number, region: LensRegion, alpha = 0.1) {
  if (alpha <= 0) return
  const cx = region.cx * W
  const cy = region.cy * H
  const rx = region.rx * W
  const ry = region.ry * H
  ctx.save()
  ctx.beginPath()
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
  ctx.clip()
  const g = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx * 0.6, cy + ry)
  g.addColorStop(0, `rgba(255,255,255,0)`)
  g.addColorStop(0.42, `rgba(255,255,255,${alpha})`)
  g.addColorStop(0.58, `rgba(255,255,255,${alpha * 0.35})`)
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2)
  ctx.restore()
}

/** Draws a blurred copy of the canvas, faded out toward the centre (peripheral softness). */
export function peripheralSoften(src: HTMLCanvasElement, radiusPx: number, inner = 0.34) {
  const W = src.width
  const H = src.height
  const R = Math.min(W, H)
  const blurLayer = makeCanvas(W, H)
  blurLayer.ctx.filter = `blur(${radiusPx}px)`
  blurLayer.ctx.drawImage(src, 0, 0)
  blurLayer.ctx.filter = 'none'
  const mask = makeCanvas(W, H)
  const g = mask.ctx.createRadialGradient(W / 2, H / 2, R * inner, W / 2, H / 2, R * 0.8)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(0.55, 'rgba(0,0,0,0.3)')
  g.addColorStop(1, 'rgba(0,0,0,1)')
  mask.ctx.fillStyle = g
  mask.ctx.fillRect(0, 0, W, H)
  blurLayer.ctx.globalCompositeOperation = 'destination-in'
  blurLayer.ctx.drawImage(mask.c, 0, 0)
  return blurLayer.c
}

export function drawGrid(ctx: Ctx, W: number, H: number, step = 48, bg = '#e8e3d8', line = '#b9b0a0') {
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  let i = 0
  for (let x = 0; x <= W; x += step, i++) {
    ctx.strokeStyle = i % 5 === 0 ? '#7d7464' : line
    ctx.lineWidth = i % 5 === 0 ? 1.6 : 1
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, H)
    ctx.stroke()
  }
  let j = 0
  for (let y = 0; y <= H; y += step, j++) {
    ctx.strokeStyle = j % 5 === 0 ? '#7d7464' : line
    ctx.lineWidth = j % 5 === 0 ? 1.6 : 1
    ctx.beginPath()
    ctx.moveTo(0, y + 0.5)
    ctx.lineTo(W, y + 0.5)
    ctx.stroke()
  }
  // outer frame: a straight reference line that reveals edge distortion
  ctx.strokeStyle = '#3a352c'
  ctx.lineWidth = 2
  ctx.strokeRect(10, 10, W - 20, H - 20)
  ctx.strokeStyle = '#b3261e'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(W / 2, 0)
  ctx.lineTo(W / 2, H)
  ctx.moveTo(0, H / 2)
  ctx.lineTo(W, H / 2)
  ctx.stroke()
}
