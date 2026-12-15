import { useEffect, useRef, useState } from 'react'
import { useImage } from '../lib/hooks'
import { applyLens, drawCover, lensBase, makeCanvas } from '../lib/imaging'

/**
 * 안경테 위에 원경·중경·근경을 한 번에 보여 주는 시야 시뮬레이터.
 *
 * - 검은 뿔테 그래픽(테·다리·브리지)은 캔버스에 직접 그립니다.
 * - 왼쪽 렌즈와 오른쪽 렌즈는 각각 다른 등급으로 그려지고, 렌즈 밖은 흐린 배경이 됩니다.
 * - 누진: 원거리(스카이라인) → 중간거리(노트북 글씨) → 근거리(스마트폰 글씨) 통로가 등급마다 넓어집니다.
 * - 단초점: 중심은 선명하고, 가입도가 낮으면 가까운 글씨가 흐려집니다.
 */

export type SimMode = 'prog' | 'single'
export type ViewMode = 'blur' | 'contour'

export type Grade = {
  key: string
  label: string
  /** 중간거리 통로 반폭 (렌즈 폭 대비) */
  halfMid: number
  /** 근거리 통로 반폭 */
  halfNear: number
  /** 주변부 흐림 계수 */
  blur: number
  /** 시야 폭 지수 (%) */
  field: number
  /** 한 줄 설명 */
  note: string
}

/** 누진 등급 — 영상의 '단초점 · 입문 · 실속 · 고급 · 최고급' 구성 */
export const PROG_GRADES: Grade[] = [
  { key: 'single', label: '단초점', halfMid: 0.44, halfNear: 0.44, blur: 0.044, field: 48, note: '누진 없이 한 거리만 선명' },
  { key: 'entry', label: '입문', halfMid: 0.295, halfNear: 0.345, blur: 0.052, field: 62, note: '첫 누진 · 좁은 통로' },
  { key: 'basic', label: '실속', halfMid: 0.325, halfNear: 0.375, blur: 0.041, field: 72, note: '일상 사용 · 균형' },
  { key: 'advanced', label: '고급', halfMid: 0.355, halfNear: 0.405, blur: 0.031, field: 82, note: '넓은 통로 · 빠른 적응' },
  { key: 'premium', label: '최고급', halfMid: 0.385, halfNear: 0.435, blur: 0.022, field: 92, note: '개인맞춤 · 가장 넓게' },
]

/** 단초점 설계 — 같은 도수에서 주변부가 어떻게 달라지는지 */
export const SINGLE_DESIGNS: Grade[] = [
  { key: 'spherical', label: '구면', halfMid: 0.4, halfNear: 0.4, blur: 0.032, field: 60, note: '중심만 선명 · 주변부 왜곡 큼' },
  { key: 'aspheric', label: '비구면', halfMid: 0.46, halfNear: 0.46, blur: 0.019, field: 76, note: '앞면을 다듬어 가장자리 개선' },
  { key: 'double', label: '양면비구면', halfMid: 0.54, halfNear: 0.54, blur: 0.011, field: 90, note: '앞뒤를 모두 다듬어 끝까지 선명' },
]

type Rect = { x: number; y: number; w: number; h: number }

/* ------------------------------ 장면 그리기 ------------------------------ */

/** 렌즈 rect 안에 원경 · 중경(노트북) · 근경(스마트폰) 장면을 그립니다. */
function paintScene(ctx: CanvasRenderingContext2D, r: Rect, img: HTMLImageElement, focus: 'far' | 'near') {
  ctx.save()
  ctx.beginPath()
  ctx.rect(r.x, r.y, r.w, r.h)
  ctx.clip()

  /* --- 원경: 도시 스카이라인 (위 2/3) --- */
  const iw = img.naturalWidth
  const ih = img.naturalHeight
  const s = Math.max(r.w / iw, (r.h * 0.78) / ih)
  ctx.drawImage(img, r.x + (r.w - iw * s) / 2, r.y - r.h * 0.08, iw * s, ih * s)

  // 하늘 밝기
  const sky = ctx.createLinearGradient(0, r.y, 0, r.y + r.h * 0.42)
  sky.addColorStop(0, 'rgba(214,232,246,0.35)')
  sky.addColorStop(1, 'rgba(214,232,246,0)')
  ctx.fillStyle = sky
  ctx.fillRect(r.x, r.y, r.w, r.h * 0.42)

  /* --- 바닥(책상) --- */
  const floorY = r.y + r.h * 0.66
  const floor = ctx.createLinearGradient(0, floorY, 0, r.y + r.h)
  floor.addColorStop(0, 'rgba(28,34,43,0.30)')
  floor.addColorStop(1, 'rgba(16,21,28,0.62)')
  ctx.fillStyle = floor
  ctx.fillRect(r.x, floorY, r.w, r.h - (floorY - r.y))
  // 책상 앞선
  ctx.fillStyle = 'rgba(255,255,255,0.10)'
  ctx.fillRect(r.x, floorY, r.w, Math.max(1, r.h * 0.004))

  /* --- 중경: 노트북 --- */
  const lw = r.w * 0.4
  const lh = lw * 0.6
  const lx = r.x + (r.w - lw) / 2
  const ly = r.y + r.h * 0.215

  // 화면 뒤 그림자
  ctx.save()
  ctx.shadowColor = 'rgba(6,10,16,0.45)'
  ctx.shadowBlur = r.w * 0.03
  ctx.shadowOffsetY = r.w * 0.012
  ctx.fillStyle = '#20262f'
  roundRect(ctx, lx - lw * 0.022, ly - lh * 0.03, lw * 1.044, lh * 1.06, r.w * 0.008)
  ctx.fill()
  ctx.restore()

  // 화면
  const grd = ctx.createLinearGradient(lx, ly, lx + lw, ly + lh)
  grd.addColorStop(0, '#eef4fa')
  grd.addColorStop(1, '#dbe6f2')
  ctx.fillStyle = grd
  ctx.fillRect(lx, ly, lw, lh)
  // 화면 상단 사진 띠 (카탈로그 느낌)
  ctx.save()
  ctx.beginPath()
  ctx.rect(lx, ly, lw, lh * 0.2)
  ctx.clip()
  ctx.drawImage(img, lx, ly - lh * 0.05, lw, lh * 0.42)
  ctx.fillStyle = 'rgba(20,40,70,0.18)'
  ctx.fillRect(lx, ly, lw, lh * 0.2)
  ctx.restore()
  // 화면 헤더 라인
  ctx.fillStyle = '#1f4e8c'
  ctx.fillRect(lx, ly, lw * 0.24, lh * 0.045)

  // 헤드라인 — 중간거리 글씨
  ctx.fillStyle = '#13304d'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const fs = lw * 0.082
  ctx.font = `800 ${fs}px Pretendard, -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
  ctx.fillText('좋은 시야가', lx + lw / 2, ly + lh * 0.42)
  ctx.fillText('더 나은 하루를', lx + lw / 2, ly + lh * 0.42 + fs * 1.16)

  // 본문 회색 줄
  ctx.fillStyle = 'rgba(36,58,84,0.22)'
  const bodyW = [0.54, 0.46, 0.5]
  bodyW.forEach((w, i) => {
    ctx.fillRect(lx + lw * (0.5 - w / 2), ly + lh * (0.67 + i * 0.07), lw * w, lh * 0.026)
  })
  // 버튼
  ctx.fillStyle = '#1f4e8c'
  roundRect(ctx, lx + lw * 0.38, ly + lh * 0.9, lw * 0.24, lh * 0.062, lh * 0.032)
  ctx.fill()

  // 노트북 받침
  ctx.fillStyle = '#171d25'
  ctx.beginPath()
  ctx.moveTo(lx - lw * 0.05, ly + lh * 1.03)
  ctx.lineTo(lx + lw * 1.05, ly + lh * 1.03)
  ctx.lineTo(lx + lw * 1.0, ly + lh * 1.1)
  ctx.lineTo(lx, ly + lh * 1.1)
  ctx.closePath()
  ctx.fill()

  /* --- 근경: 스마트폰 --- */
  const pw = r.w * 0.172
  const ph = pw * 2.04
  const px = r.x + (r.w - pw) / 2
  const py = r.y + r.h * 0.975 - ph
  ctx.save()
  ctx.shadowColor = 'rgba(6,10,16,0.55)'
  ctx.shadowBlur = r.w * 0.024
  ctx.shadowOffsetY = r.w * 0.006
  ctx.fillStyle = '#0f1318'
  roundRect(ctx, px, py, pw, ph, pw * 0.17)
  ctx.fill()
  ctx.restore()
  // 화면
  const pscreen = ctx.createLinearGradient(px, py, px + pw, py + ph)
  pscreen.addColorStop(0, '#dfe9f4')
  pscreen.addColorStop(1, '#c9d8ea')
  ctx.fillStyle = pscreen
  roundRect(ctx, px + pw * 0.05, py + ph * 0.035, pw * 0.9, ph * 0.93, pw * 0.13)
  ctx.fill()
  // 화면 상단 띠 — 흰 화면이 번져 보이지 않게
  ctx.fillStyle = '#1f4e8c'
  roundRect(ctx, px + pw * 0.05, py + ph * 0.035, pw * 0.9, ph * 0.11, pw * 0.1)
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  roundRect(ctx, px + pw * 0.12, py + ph * 0.075, pw * 0.34, ph * 0.018, ph * 0.009)
  ctx.fill()
  // 노치
  ctx.fillStyle = 'rgba(16,24,34,0.22)'
  roundRect(ctx, px + pw * 0.42, py + ph * 0.05, pw * 0.16, pw * 0.05, pw * 0.03)
  ctx.fill()
  // 근거리 판독 — 큰 숫자와 굵은 글씨 줄
  ctx.fillStyle = '#16263a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `800 ${pw * 0.26}px Pretendard, -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
  ctx.fillText('40cm', px + pw / 2, py + ph * 0.17)
  ctx.fillStyle = 'rgba(22,38,58,0.6)'
  ctx.font = `700 ${pw * 0.11}px Pretendard, -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
  ctx.fillText(focus === 'near' ? '가까운 글씨' : '읽어 보세요', px + pw / 2, py + ph * 0.25)
  const bars: [number, number][] = [
    [0.72, 0.34],
    [0.56, 0.42],
    [0.66, 0.5],
    [0.44, 0.58],
  ]
  ctx.fillStyle = 'rgba(36,58,84,0.32)'
  bars.forEach(([w, v]) => {
    roundRect(ctx, px + pw * (0.5 - w / 2), py + ph * v, pw * w, ph * 0.045, ph * 0.022)
    ctx.fill()
  })

  ctx.fillStyle = 'rgba(31,78,140,0.13)'
  roundRect(ctx, px + pw * 0.14, py + ph * 0.78, pw * 0.72, ph * 0.11, pw * 0.06)
  ctx.fill()

  ctx.restore()
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

/** 안경알 모양(팬토) — 위는 각지고 아래는 둥근 사각 */
function lensPath(ctx: CanvasRenderingContext2D, r: Rect) {
  const { x, y, w, h } = r
  const rt = Math.min(w, h) * 0.17
  const rb = Math.min(w, h) * 0.26
  ctx.beginPath()
  ctx.moveTo(x + rt, y)
  ctx.lineTo(x + w - rt, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rt)
  ctx.lineTo(x + w, y + h - rb)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rb, y + h)
  ctx.lineTo(x + rb, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rb)
  ctx.lineTo(x, y + rt)
  ctx.quadraticCurveTo(x, y, x + rt, y)
  ctx.closePath()
}

/** 누진 통로 반폭 — 위(원거리)는 넓고 아래(근거리)로 갈수록 좁아집니다. */
function corridorHalf(v: number, g: Grade, addK: number) {
  // 단초점은 통로 개념이 없습니다 — 가장자리만 흐려집니다.
  if (g.key === 'single') return 0.45
  const sm = (t: number) => t * t * (3 - 2 * t)
  const mid = g.halfMid * (1 - addK * 0.25)
  const near = g.halfNear * (1 - addK * 0.12)
  // 원거리부(넓음) → 누진대(좁음) → 근거리부(다시 넓음) : 모래시계 모양
  if (v < 0.27) return 0.48
  if (v < 0.55) return 0.48 + (mid - 0.48) * sm((v - 0.27) / 0.28)
  if (v < 0.8) return mid + (near - mid) * sm((v - 0.55) / 0.25)
  return near + (0.46 - near) * sm(Math.min(1, (v - 0.8) / 0.2))
}

/* --------------------------------- 렌더러 --------------------------------- */

export type SceneOpt = {
  mode: SimMode
  left: Grade
  right: Grade
  twoUp: boolean
  view: ViewMode
  sph: number
  add: number
  cyl: number
}

export function buildEyewear(opt: SceneOpt) {
  return (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const addK = Math.max(0, Math.min(1, (opt.add - 0.75) / 1.75))

    /* 0. 장면 원본 */
    const scene = makeCanvas(W, H)
    paintScene(scene.ctx, { x: 0, y: 0, w: W, h: H }, img, 'far')

    /* 1. 배경 — 렌즈 밖은 흐리고 어둡게 */
    const back = makeCanvas(W, H)
    back.ctx.filter = `blur(${Math.max(6, W * 0.011)}px) saturate(1.02) brightness(0.92)`
    back.ctx.drawImage(scene.c, 0, 0)
    back.ctx.filter = 'none'
    ctx.drawImage(back.c, 0, 0)
    ctx.save()
    ctx.fillStyle = 'rgba(8,12,18,0.46)'
    ctx.fillRect(0, 0, W, H)
    ctx.restore()

    /* 2. 렌즈 배치 */
    const padX = W * 0.035
    const gap = W * 0.055
    const top = H * 0.085
    const lensH = H * 0.83
    const lensW = (W - padX * 2 - gap) / 2
    const rects: Rect[] = opt.twoUp
      ? [
          { x: padX, y: top, w: lensW, h: lensH },
          { x: padX + lensW + gap, y: top, w: lensW, h: lensH },
        ]
      : [{ x: W * 0.5 - (W * 0.64) / 2, y: top, w: W * 0.64, h: lensH }]

    const grades: Grade[] = opt.twoUp ? [opt.left, opt.right] : [opt.left]

    rects.forEach((r, i) => {
      const g = grades[i]
      const lensScene = makeCanvas(W, H)
      paintScene(lensScene.ctx, r, img, opt.mode === 'single' ? 'near' : 'far')

      const filtered = applyLens(lensScene.c, {
        contrast: 1.08,
        saturate: 1.07,
        brightness: 1,
      })

      // 흐림 강도
      const blurCoef = opt.mode === 'prog' ? g.blur * (1 + addK * 0.75) : g.blur * (1 + Math.abs(opt.sph) * 0.06)
      const blurPx = Math.max(0.8, r.w * blurCoef)

      const blurred = makeCanvas(W, H)
      blurred.ctx.filter = `blur(${blurPx}px) brightness(0.93) saturate(0.94)`
      blurred.ctx.drawImage(filtered, 0, 0)
      blurred.ctx.filter = 'none'

      // 가까운 거리 흐림(단초점) — 가입도가 낮으면 아래쪽 글씨가 흐립니다.
      let nearBlur: HTMLCanvasElement | null = null
      if (opt.mode === 'single') {
        const strength = 1 - addK
        if (strength > 0.02) {
          const nb = makeCanvas(W, H)
          nb.ctx.filter = `blur(${Math.max(0.6, r.w * 0.0085 * strength)}px)`
          nb.ctx.drawImage(filtered, 0, 0)
          nb.ctx.filter = 'none'
          // 아래 40%에만 적용
          nb.ctx.globalCompositeOperation = 'destination-in'
          // 가까운 글씨(스마트폰) 주변만 부드럽게 — 화면 전체를 흐리면 뿌옇게 번집니다.
          nb.ctx.filter = `blur(${Math.max(6, r.w * 0.035)}px)`
          nb.ctx.fillStyle = `rgba(0,0,0,${Math.min(1, strength * 0.8)})`
          const mx = r.x + r.w * 0.34
          const my = r.y + r.h * 0.5
          const mw = r.w * 0.32
          const mh = r.h * 0.5
          nb.ctx.beginPath()
          nb.ctx.moveTo(mx + 18, my)
          nb.ctx.arcTo(mx + mw, my, mx + mw, my + mh, 18)
          nb.ctx.arcTo(mx + mw, my + mh, mx, my + mh, 18)
          nb.ctx.arcTo(mx, my + mh, mx, my, 18)
          nb.ctx.arcTo(mx, my, mx + mw, my, 18)
          nb.ctx.closePath()
          nb.ctx.fill()
          nb.ctx.filter = 'none'
          nearBlur = nb.c
        }
      }

      // 마스크 — 선명하게 남길 영역
      const mask = makeCanvas(W, H)
      const m = mask.ctx
      m.fillStyle = '#fff'
      m.fillRect(0, 0, W, H)
      m.globalCompositeOperation = 'destination-out'

      if (opt.mode === 'prog') {
        m.beginPath()
        const N = 60
        // 왼쪽 가장자리 (위 → 아래)
        for (let k = 0; k <= N; k++) {
          const v = k / N
          const cx = r.x + r.w / 2
          const hw = r.w * corridorHalf(v, g, addK)
          const x = cx - hw
          const y = r.y + v * r.h
          if (k === 0) m.moveTo(x, y)
          else m.lineTo(x, y)
        }
        // 오른쪽 가장자리 (아래 → 위)
        for (let k = N; k >= 0; k--) {
          const v = k / N
          const cx = r.x + r.w / 2
          const hw = r.w * corridorHalf(v, g, addK)
          m.lineTo(cx + hw, r.y + v * r.h)
        }
        m.closePath()
        m.fill()
      } else {
        // 단초점 — 중심 원만 선명
        const cxx = r.x + r.w / 2
        const cyy = r.y + r.h * 0.52
        const rr = Math.min(r.w, r.h) * (0.48 + g.halfMid * 0.4)
        const rg = m.createRadialGradient(cxx, cyy, rr * 0.72, cxx, cyy, rr)
        rg.addColorStop(0, 'rgba(0,0,0,1)')
        rg.addColorStop(1, 'rgba(0,0,0,0)')
        m.fillStyle = rg
        m.beginPath()
        m.arc(cxx, cyy, rr, 0, Math.PI * 2)
        m.fill()
      }

      // 마스크 가장자리를 부드럽게 — 딱 떨어지는 경계 대신 자연스러운 흐림 전환
      const soft = makeCanvas(W, H)
      soft.ctx.filter = `blur(${Math.max(4, r.w * 0.075)}px)`
      soft.ctx.drawImage(mask.c, 0, 0)
      soft.ctx.filter = 'none'

      blurred.ctx.globalCompositeOperation = 'destination-in'
      blurred.ctx.drawImage(soft.c, 0, 0)
      blurred.ctx.globalCompositeOperation = 'source-over'

      /* 3. 렌즈 안쪽 그리기 */
      ctx.save()
      lensPath(ctx, r)
      ctx.clip()
      ctx.drawImage(filtered, 0, 0)
      if (nearBlur) ctx.drawImage(nearBlur, 0, 0)
      ctx.globalAlpha = 1
      ctx.drawImage(blurred.c, 0, 0)
      ctx.globalAlpha = 1

      // 유리 반사
      const sheen = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h)
      sheen.addColorStop(0, 'rgba(255,255,255,0.10)')
      sheen.addColorStop(0.3, 'rgba(255,255,255,0.02)')
      sheen.addColorStop(0.55, 'rgba(255,255,255,0)')
      sheen.addColorStop(1, 'rgba(255,255,255,0.045)')
      ctx.fillStyle = sheen
      ctx.fillRect(r.x, r.y, r.w, r.h)

      // 렌즈 가장자리 안쪽 어두운 테 (유리 두께 느낌)
      const vigR = Math.min(r.w, r.h) * 0.7
      const vig = ctx.createRadialGradient(r.x + r.w / 2, r.y + r.h * 0.5, vigR * 0.8, r.x + r.w / 2, r.y + r.h * 0.5, vigR * 1.35)
      vig.addColorStop(0, 'rgba(8,12,18,0)')
      vig.addColorStop(1, 'rgba(8,12,18,0.2)')
      ctx.fillStyle = vig
      ctx.fillRect(r.x, r.y, r.w, r.h)

      // 거리 존 라벨 — 프레임 안에 알약(칩)으로 얹어 "어디를 보는지"가 한눈에 들어오게
      ctx.save()
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      const fs = Math.max(7, r.w * 0.0235)
      const sub = Math.max(6, r.w * 0.0185)
      const padX = fs * 0.62
      const pillH = fs * 1.95
      ctx.font = `800 ${fs}px Pretendard, -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
      const labels: [string, string, number][] =
        opt.mode === 'prog'
          ? [
              ['원거리', '스카이라인', 0.1],
              ['중간거리', '간판·노트북', 0.4],
              ['근거리', '스마트폰 40cm', 0.855],
            ]
          : [
              ['원거리', '중심', 0.1],
              ['근거리', '스마트폰 40cm', 0.74],
            ]
      labels.forEach(([t, s, v]) => {
        const wMain = ctx.measureText(t).width
        ctx.font = `700 ${sub}px Pretendard, -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
        const wSub = ctx.measureText(`· ${s}`).width
        const gap = fs * 0.9
        const w = padX * 2 + wMain + gap + wSub
        const x = r.x + r.w * 0.045
        const y = r.y + r.h * v
        ctx.shadowColor = 'rgba(0,0,0,0.35)'
        ctx.shadowBlur = 4
        ctx.fillStyle = 'rgba(5,10,18,0.62)'
        roundRect(ctx, x, y - pillH / 2, w, pillH, pillH / 2)
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.font = `800 ${fs}px Pretendard, -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
        ctx.fillStyle = '#ffffff'
        ctx.fillText(t, x + padX, y)
        ctx.font = `700 ${sub}px Pretendard, -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
        ctx.fillStyle = 'rgba(214,229,245,0.9)'
        ctx.fillText(`· ${s}`, x + padX + wMain + gap, y)
      })
      ctx.restore()

      // 등고선 모드 — 주변부 수차 등고선
      if (opt.view === 'contour') {
        ctx.save()
        ctx.lineWidth = Math.max(1, r.w * 0.0026)
        const ccx = r.x + r.w / 2
        for (let n = 1; n <= 4; n++) {
          ctx.beginPath()
          for (let k = 0; k <= 60; k++) {
            const v = k / 60
            const hw = r.w * (corridorHalf(v, g, addK) + n * 0.055)
            const y = r.y + v * r.h
            const x = ccx - hw
            if (k === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          for (let k = 60; k >= 0; k--) {
            const v = k / 60
            const hw = r.w * (corridorHalf(v, g, addK) + n * 0.055)
            ctx.lineTo(ccx + hw, r.y + v * r.h)
          }
          ctx.closePath()
          ctx.strokeStyle = `rgba(255,255,255,${0.62 - n * 0.11})`
          ctx.setLineDash(n % 2 ? [5, 4] : [])
          ctx.stroke()
        }
        ctx.restore()
        // 등고선 라벨
        ctx.save()
        ctx.font = `800 ${Math.max(8, r.w * 0.021)}px Pretendard, system-ui, sans-serif`
        ctx.fillStyle = 'rgba(255,255,255,0.92)'
        ctx.textAlign = 'center'
        ctx.shadowColor = 'rgba(0,0,0,0.6)'
        ctx.shadowBlur = 4
        const lx = r.x + r.w / 2
        ctx.fillText('0.25D', lx, r.y + r.h * 0.4)
        ctx.fillText('0.50D', lx, r.y + r.h * 0.5)
        ctx.fillText('0.75D', lx, r.y + r.h * 0.6)
        ctx.restore()
      }
      ctx.restore()

      /* 4. 테 그리기 */
      const rimW = Math.max(7, W * 0.0155)
      ctx.save()
      // 바깥 그림자
      ctx.shadowColor = 'rgba(0,0,0,0.6)'
      ctx.shadowBlur = W * 0.016
      ctx.shadowOffsetY = W * 0.005
      const rimGrad = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h)
      rimGrad.addColorStop(0, '#2a2e34')
      rimGrad.addColorStop(0.35, '#14171b')
      rimGrad.addColorStop(1, '#07090c')
      ctx.strokeStyle = rimGrad
      ctx.lineWidth = rimW
      lensPath(ctx, r)
      ctx.stroke()
      ctx.restore()

      // 테 안쪽 하이라이트 (아세테이트 광)
      ctx.save()
      ctx.strokeStyle = 'rgba(255,255,255,0.20)'
      ctx.lineWidth = Math.max(1, rimW * 0.14)
      lensPath(ctx, {
        x: r.x + rimW * 0.52,
        y: r.y + rimW * 0.52,
        w: r.w - rimW * 1.04,
        h: r.h - rimW * 1.04,
      })
      ctx.stroke()
      ctx.restore()
    })

    /* 5. 브리지 · 다리 */
    if (opt.twoUp) {
      const l = rects[0]
      const rr = rects[1]
      const y = l.y + l.h * 0.3
      ctx.save()
      ctx.strokeStyle = '#0b0d10'
      ctx.lineWidth = Math.max(7, W * 0.0115)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(l.x + l.w - W * 0.004, y)
      ctx.quadraticCurveTo(W / 2, y - H * 0.05, rr.x + W * 0.004, y)
      ctx.stroke()
      ctx.restore()

      // 엔드피스 — 렌즈 바깥 모서리에서 살짝만 이어집니다.
      ctx.save()
      ctx.strokeStyle = '#0b0d10'
      ctx.lineWidth = Math.max(5, W * 0.0075)
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(l.x - W * 0.002, l.y + l.h * 0.26)
      ctx.lineTo(l.x - W * 0.026, l.y + l.h * 0.215)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(rr.x + rr.w + W * 0.002, rr.y + rr.h * 0.26)
      ctx.lineTo(rr.x + rr.w + W * 0.026, rr.y + rr.h * 0.215)
      ctx.stroke()
      ctx.restore()
    }
  }
}

/* ------------------------------- 컴포넌트 ------------------------------- */

export function EyewearStage({
  src,
  opt,
  className = '',
  aspect = 2.35,
}: {
  src: string
  opt: SceneOpt
  className?: string
  aspect?: number
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const img = useImage(src)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [painted, setPainted] = useState(false)
  const version = JSON.stringify([opt.mode, opt.left.key, opt.right.key, opt.twoUp, opt.view, opt.sph, opt.add, opt.cyl])

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const c = canvas.current
    if (!c || !img || size.w < 2 || size.h < 2) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = Math.round(size.w * dpr)
    c.height = Math.round(size.h * dpr)
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, size.w, size.h)
    try {
      buildEyewear(opt)(ctx, size.w, size.h, img)
      setPainted(true)
    } catch (err) {
      console.error('[eyewear]', err)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [img, size.w, size.h, version])

  return (
    <div ref={wrap} className={`relative w-full overflow-hidden rounded-[16px] bg-[#0a0e13] ${className}`} style={{ aspectRatio: String(aspect) }}>
      <div aria-hidden className="absolute inset-0 grid place-items-center transition-opacity duration-300" style={{ opacity: painted ? 0 : 1 }}>
        <span className="scene-loading-dot" />
      </div>
      <canvas ref={canvas} style={{ width: '100%', height: '100%', display: 'block' }} />
    </div>
  )
}

export { lensBase, drawCover }
