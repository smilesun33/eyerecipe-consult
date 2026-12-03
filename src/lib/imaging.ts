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
}

export function renderLensScene(
  ctx: Ctx,
  img: CanvasImageSource,
  W: number,
  H: number,
  p: ScenePreset,
) {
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
  } = p

  ctx.clearRect(0, 0, W, H)
  drawCover(ctx, img, W, H, `contrast(${contrast}) saturate(${saturate}) brightness(${brightness})`)

  if (tintMul) {
    const t = tint(ctx.canvas, tintMul, tintAdd)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(t, 0, 0)
  }

  if (bloomStrength > 0) {
    const b = bloom(ctx.canvas, W, H, {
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
