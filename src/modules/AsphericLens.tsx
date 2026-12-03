import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useImage } from '../lib/hooks'
import {
  distort,
  drawCover,
  drawGrid,
  LensRegion,
  lensMinify,
  lensSheen,
  makeCanvas,
  peripheralSoften,
} from '../lib/imaging'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { SplitStage } from '../components/SplitStage'
import { Icon, Seg, Stat } from '../components/ui'
import {
  CENTER_T,
  Design,
  DESIGN_LABEL,
  H_BLANK,
  INDICES,
  edgeThickness,
  eyeShrink,
  fieldOfView,
  lensWeight,
  minifyStrength,
  sagAt,
  surfaces,
  thicknessAt,
} from '../lib/optics'

const W = 1200
const H = 900

type Scene = 'face' | 'grid' | 'lines'

const SCENES: { key: Scene; label: string; file?: string }[] = [
  { key: 'face', label: '인물', file: 'images/face-glasses-43.jpg' },
  { key: 'grid', label: '격자' },
  { key: 'lines', label: '풍경', file: 'images/lines.jpg' },
]

const DESIGNS: Design[] = ['spherical', 'aspheric', 'double']

/** Lens openings in the frontal portrait (normalised), measured on the photo. */
const REGIONS: LensRegion[] = [
  { cx: 0.352, cy: 0.492, rx: 0.118, ry: 0.118 },
  { cx: 0.645, cy: 0.492, rx: 0.12, ry: 0.118 },
]

/** Zoom window on the wearer's right eye, for the "eye size" inset. */
const EYE = { cx: 0.66, cy: 0.445, rx: 0.088, ry: 0.064 }

const K: Record<Design, number> = { spherical: 0.32, aspheric: 0.12, double: 0.045 }
const BLUR: Record<Design, number> = { spherical: 15, aspheric: 6, double: 1.4 }

const POWERS = [2, 5, 8]

function baseCanvas(scene: Scene, img: HTMLImageElement | null): HTMLCanvasElement | null {
  const { c, ctx } = makeCanvas(W, H)
  if (scene === 'grid') {
    drawGrid(ctx, W, H, 64, '#f4f1ea', '#cfc7b7')
    return c
  }
  if (!img) return null
  drawCover(ctx, img, W, H, 'contrast(1.02) saturate(1.02)')
  return c
}

/** Distortion + peripheral softening for the grid / landscape scenes. */
function warp(base: HTMLCanvasElement, design: Design, power: number): HTMLCanvasElement {
  const k = K[design] * (power / 8)
  const ar = W / H
  const rmax = Math.hypot(ar / 2, 0.5)
  const warped = distort(base, W, H, (u, v) => {
    const dx = (u - 0.5) * ar
    const dy = v - 0.5
    const r = Math.sqrt(dx * dx + dy * dy) / rmax
    const f = 1 + k * Math.pow(r, 2)
    return [0.5 + (u - 0.5) * f, 0.5 + (v - 0.5) * f]
  })
  if (BLUR[design] < 1.2) return warped
  const out = makeCanvas(W, H)
  out.ctx.drawImage(warped, 0, 0)
  out.ctx.drawImage(peripheralSoften(warped, BLUR[design] * (power / 8) + 0.6, 0.38), 0, 0)
  const vg = out.ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.75)
  vg.addColorStop(0, 'rgba(8,10,14,0)')
  vg.addColorStop(1, `rgba(8,10,14,${0.05 + k * 0.5})`)
  out.ctx.fillStyle = vg
  out.ctx.fillRect(0, 0, W, H)
  return out.c
}

/** What an observer sees on the face: each lens compresses what is behind it. */
function faceThrough(base: HTMLCanvasElement, design: Design, power: number, index: number): HTMLCanvasElement {
  const k = minifyStrength(design, power, index)
  const warped = lensMinify(base, REGIONS, k)
  const out = makeCanvas(W, H)
  out.ctx.drawImage(warped, 0, 0)
  for (const g of REGIONS) {
    lensSheen(out.ctx, W, H, g, 0.06)
  }
  return out.c
}

export default function AsphericLens({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const [scene, setScene] = useState<Scene>('face')
  const [a, setA] = useState<Design>('spherical')
  const [b, setB] = useState<Design>('aspheric')
  const [power, setPower] = useState(8)
  const [index, setIndex] = useState<number>(1.6)
  const img = useImage(asset(SCENES.find((s) => s.key === scene)?.file ?? 'images/face-glasses-43.jpg'))
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)
  const zARef = useRef<HTMLCanvasElement>(null)
  const zBRef = useRef<HTMLCanvasElement>(null)

  const base = useMemo(() => baseCanvas(scene, img), [scene, img])

  useEffect(() => {
    if (!base) return
    const ca = aRef.current
    const cb = bRef.current
    if (!ca || !cb) return
    for (const c of [ca, cb]) {
      c.width = W
      c.height = H
    }
    // 좌·우 모두 같은 사진(base)에서 그린다
    const ra = scene === 'face' ? faceThrough(base, a, power, index) : warp(base, a, power)
    const rb = scene === 'face' ? faceThrough(base, b, power, index) : warp(base, b, power)
    ca.getContext('2d')!.drawImage(ra, 0, 0)
    cb.getContext('2d')!.drawImage(rb, 0, 0)

    const za = zARef.current
    const zb = zBRef.current
    if (za && zb && scene === 'face') {
      const ZW = 520
      const ZH = Math.round((ZW * EYE.ry) / EYE.rx)
      for (const [c, src] of [
        [za, ra],
        [zb, rb],
      ] as [HTMLCanvasElement, HTMLCanvasElement][]) {
        c.width = ZW
        c.height = ZH
        const sx = (EYE.cx - EYE.rx) * W
        const sy = (EYE.cy - EYE.ry) * H
        const sw = EYE.rx * 2 * W
        const sh = EYE.ry * 2 * H
        c.getContext('2d')!.drawImage(src, sx, sy, sw, sh, 0, 0, ZW, ZH)
      }
    }
  }, [base, a, b, power, index, scene])

  const ta = edgeThickness(a, power, index)
  const tb = edgeThickness(b, power, index)
  const wa = lensWeight(a, power, index)
  const wb = lensWeight(b, power, index)
  const ea = eyeShrink(a, power, index)
  const eb = eyeShrink(b, power, index)
  const same = a === b

  const presets: { label: string; a: Design; b: Design }[] = [
    { label: '구면 ↔ 비구면', a: 'spherical', b: 'aspheric' },
    { label: '구면 ↔ 양면비구면', a: 'spherical', b: 'double' },
    { label: '비구면 ↔ 양면비구면', a: 'aspheric', b: 'double' },
  ]

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      keyLine="도수가 높을수록 눈이 작아 보이는 건, 렌즈가 상을 안쪽으로 당기기 때문입니다. 양면비구면은 그 당김을 덜어냅니다."
      summary={{
        point: '같은 도수에서 눈이 덜 작아 보이고, 얼굴선이 덜 꺾입니다.',
        who: '−4.00D 이상 · 두께와 눈 크기가 신경 쓰이는 분',
        caution: '두께·무게는 70mm 블랭크 기준 예시값',
      }}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“도수가 높으면 렌즈가 빛을 안쪽으로 꺾으면서, 렌즈 너머의 눈과 얼굴선이 실제보다 작게 보여요.”',
            '“설계를 바꾸면 같은 도수에서도 눈이 작아 보이는 정도와 얼굴선이 꺾이는 느낌이 덜해집니다.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['-4.00D 이상 고도근시', '얇은 프레임·큰 안경테를 쓰는 분', '거울 볼 때 눈이 작아 보이는 게 신경 쓰이는 분'],
        },
        {
          title: '확인 포인트',
          lines: [
            '니콘 마이옵씨(양면비구면) 기준: 같은 도수·굴절률의 구면 대비 가장자리 두께 최대 16% 얇게, 무게 약 11% 가볍게, 눈이 작아 보이는 현상과 주변부 왜곡을 줄인 설계.',
            '다만 렌즈만으로 눈 크기 차이는 크지 않습니다. 프레임 폭을 줄이고 정점거리를 가깝게 하는 것이 더 크게 작용합니다.',
            '표시된 두께·무게는 70mm 원형 블랭크·중심두께 1.15mm 기준 예시 값입니다.',
          ],
        },
      ]}
    >
      <SplitStage
        aspect={W / H}
        before={<canvas ref={aRef} className="h-full w-full" style={{ display: 'block' }} />}
        after={<canvas ref={bRef} className="h-full w-full" style={{ display: 'block' }} />}
        beforeLabel={DESIGN_LABEL[a]}
        afterLabel={DESIGN_LABEL[b]}
        focusHint="같은 사진에서 눈 크기와 얼굴선을 비교하세요"
        footnote={
          scene === 'face'
            ? `같은 인물·같은 구도 · −${power.toFixed(2)}D · 굴절률 ${index.toFixed(2)} · 렌즈 효과만 다름`
            : `같은 장면 · −${power.toFixed(2)}D · 가장자리 왜곡과 시야 폭을 비교`
        }
      />

      <div className="card mt-4 p-4 md:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-[12.5px] font-semibold text-[var(--sub)]">빠른 비교</span>
          {presets.map((p) => {
            const on = a === p.a && b === p.b
            return (
              <button
                key={p.label}
                onClick={() => {
                  setA(p.a)
                  setB(p.b)
                }}
                className={
                  'rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition-colors ' +
                  (on
                    ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                    : 'border-[var(--line-strong)] text-[var(--sub)] hover:border-[var(--ink)] hover:text-[var(--ink)]')
                }
              >
                {p.label}
              </button>
            )
          })}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">왼쪽 (일반 쪽) 렌즈</div>
            <Seg
              ariaLabel="왼쪽 렌즈 설계"
              value={a}
              onChange={setA}
              options={DESIGNS.map((d) => ({ value: d, label: DESIGN_LABEL[d] }))}
            />
          </div>
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">오른쪽 (비교) 렌즈</div>
            <Seg
              ariaLabel="오른쪽 렌즈 설계"
              value={b}
              onChange={setB}
              options={DESIGNS.map((d) => ({ value: d, label: DESIGN_LABEL[d] }))}
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 border-t border-[var(--line)] pt-4 md:grid-cols-3">
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">장면</div>
            <Seg
              ariaLabel="장면"
              value={scene}
              onChange={setScene}
              options={SCENES.map((s) => ({ value: s.key, label: s.label }))}
            />
          </div>
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">도수</div>
            <Seg
              ariaLabel="도수"
              value={power}
              onChange={setPower}
              options={POWERS.map((p) => ({ value: p, label: `−${p.toFixed(2)}` }))}
            />
          </div>
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">굴절률</div>
            <Seg
              className="seg-tight"
              ariaLabel="굴절률"
              value={index}
              onChange={setIndex}
              options={INDICES.map((n) => ({ value: n as number, label: n.toFixed(2) }))}
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-4 sm:grid-cols-4">
          <Stat label={`${DESIGN_LABEL[a]} 가장자리`} value={ta.toFixed(1)} unit="mm" hint={`무게 ${wa.toFixed(1)}g`} />
          <Stat
            label={`${DESIGN_LABEL[b]} 가장자리`}
            value={tb.toFixed(1)}
            unit="mm"
            hint={`무게 ${wb.toFixed(1)}g · ${tb < ta ? `−${Math.round(((ta - tb) / ta) * 100)}%` : '같음'}`}
          />
          <Stat label="편안한 시야 폭" value={`${fieldOfView(a, power)} / ${fieldOfView(b, power)}`} unit="%" hint="왼쪽 / 오른쪽" />
          <Stat
            label="눈이 작아 보이는 정도"
            value={scene === 'face' ? `${ea} / ${eb}` : '–'}
            unit="%"
            hint="시뮬레이션"
          />
        </div>
        {same && (
          <div className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--brass-soft)] px-3 py-2 text-[11.5px] font-semibold text-[var(--ink)]">
            <Icon name="info" size={14} />
            좌우에 같은 설계를 골랐습니다. 한쪽을 바꾸면 차이가 보입니다.
          </div>
        )}
      </div>

      {scene === 'face' && (
        <div className="card mt-3 p-4 md:p-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[12.5px] font-bold">눈 확대 비교</div>
              <p className="mt-0.5 text-[11.5px] text-[var(--sub)]">같은 눈을 같은 배율로 확대했습니다. 크기 차이만 보세요.</p>
            </div>
            <span className="text-[11px] text-[var(--sub-2)]">−{power.toFixed(2)}D · {index.toFixed(2)}</span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              { key: 'a', label: `${DESIGN_LABEL[a]} · 눈 −${ea}%`, ref: zARef },
              { key: 'b', label: `${DESIGN_LABEL[b]} · 눈 −${eb}%`, ref: zBRef },
            ].map((z) => (
              <div key={z.key} className="overflow-hidden rounded-xl border border-[var(--line)]">
                <canvas ref={z.ref} className="block h-auto w-full" />
                <div className="flex items-center justify-between border-t border-[var(--line)] bg-[var(--surface-2)] px-3 py-2 text-[11.5px] font-semibold">
                  <span>{z.label}</span>
                  <span className="text-[var(--sub-2)]">같은 배율</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card mt-3 p-4 md:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[12.5px] font-bold">렌즈 단면 · 두께</div>
            <p className="mt-0.5 text-[11.5px] text-[var(--sub)]">
              70mm 원형 블랭크 단면입니다. 세로는 보기 쉽게 과장했습니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-semibold">
            <span className="flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-[2px] bg-[var(--brass)]" />
              {DESIGN_LABEL[a]} {ta.toFixed(1)}mm
            </span>
            <span className="flex items-center gap-1.5">
              <i className="h-2.5 w-2.5 rounded-[2px] bg-[var(--accent)]" />
              {DESIGN_LABEL[b]} {tb.toFixed(1)}mm
            </span>
          </div>
        </div>

        <LensSection a={a} b={b} power={power} index={index} />

        <div className="mt-3 overflow-hidden rounded-xl border border-[var(--line)]">
          <table className="w-full text-left text-[11.5px]">
            <thead className="bg-[var(--surface-2)] text-[var(--sub)]">
              <tr>
                <th className="px-3 py-2 font-semibold">굴절률</th>
                <th className="px-3 py-2 font-semibold">{DESIGN_LABEL[a]}</th>
                <th className="px-3 py-2 font-semibold">{DESIGN_LABEL[b]}</th>
                <th className="px-3 py-2 font-semibold">차이</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {INDICES.map((n) => {
                const x = edgeThickness(a, power, n)
                const y = edgeThickness(b, power, n)
                const on = Math.abs(n - index) < 0.001
                return (
                  <tr
                    key={n}
                    className={on ? 'bg-[var(--accent-soft)] font-semibold' : ''}
                    onClick={() => setIndex(n as number)}
                    style={{ cursor: 'pointer' }}
                  >
                    <td className="px-3 py-2 tabular">{n.toFixed(2)}</td>
                    <td className="px-3 py-2 tabular">{x.toFixed(1)}mm</td>
                    <td className="px-3 py-2 tabular">{y.toFixed(1)}mm</td>
                    <td className="px-3 py-2 tabular text-[var(--sub)]">
                      {x === y ? '–' : `${y < x ? '−' : '+'}${Math.abs(y - x).toFixed(1)}mm`}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-[var(--sub-2)]">
          굴절률을 올리면 같은 도수에서도 가장자리가 얇아집니다. 표의 행을 눌러 바로 비교해 보세요. (예시 계산값)
        </p>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        {DESIGNS.map((d) => {
          const t = edgeThickness(d, power, index)
          const onA = d === a
          const onB = d === b
          return (
            <div
              key={d}
              className={
                'card-flat px-3 py-3 ' + (onA || onB ? '!border-[var(--ink)] shadow-[0_0_0_1px_var(--ink)]' : '')
              }
            >
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-bold">{DESIGN_LABEL[d]}</span>
                <span className="flex gap-1">
                  {onA && <span className="rounded bg-[var(--brass-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--brass)]">왼쪽</span>}
                  {onB && <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">오른쪽</span>}
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="tabular text-[19px] font-bold leading-none">{t.toFixed(1)}</span>
                <span className="text-[11px] font-semibold text-[var(--sub)]">mm</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full bg-[var(--brass)]"
                  style={{ width: `${Math.min(100, (t / Math.max(ta, tb, 1)) * 100)}%` }}
                />
              </div>
              <div className="mt-1.5 text-[10.5px] text-[var(--sub-2)]">
                {d === 'spherical' ? '기본 설계 · 두께·왜곡 큼' : d === 'aspheric' ? '앞면 비구면 · 균형형' : '앞면 비구면 + 뒤면 아토릭'}
              </div>
            </div>
          )
        })}
      </div>
    </ModuleFrame>
  )
}

function LensSection({ a, b, power, index }: { a: Design; b: Design; power: number; index: number }) {
  const SX = 5.2
  const SY = 22
  const width = 2 * H_BLANK * SX
  const left = 58
  const top = 16
  const maxT = Math.max(edgeThickness(a, power, index), edgeThickness(b, power, index), 6)
  const height = maxT * SY + 78
  const vbW = width + left + 84
  const pts = (d: Design) => {
    const out: string[] = []
    for (let x = -H_BLANK; x <= H_BLANK; x += 1) {
      const front = sagAt(surfaces(d, power).front, index, Math.abs(x))
      const y = front * SY
      out.push(`${left + (x + H_BLANK) * SX},${top + y}`)
    }
    return out.join(' ')
  }
  const backPts = (d: Design) => {
    const out: string[] = []
    for (let x = -H_BLANK; x <= H_BLANK; x += 1) {
      const y = thicknessAt(d, power, index, Math.abs(x)) * SY
      out.push(`${left + (x + H_BLANK) * SX},${top + y}`)
    }
    return out.join(' ')
  }
  const body = (d: Design, color: string, fill: string) => (
    <g>
      <polygon points={`${pts(d)} ${backPts(d).split(' ').reverse().join(' ')}`} fill={fill} stroke={color} strokeWidth="1.4" />
      <polyline points={pts(d)} fill="none" stroke={color} strokeWidth="1.6" />
      <polyline points={backPts(d)} fill="none" stroke={color} strokeWidth="1.6" />
    </g>
  )

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-1">
      <svg viewBox={`0 0 ${vbW} ${height + 24}`} className="w-full">
        {/* centre axis */}
        <line
          x1={left + H_BLANK * SX}
          y1={4}
          x2={left + H_BLANK * SX}
          y2={height + 12}
          stroke="var(--line-strong)"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        {a === b ? body(a, 'var(--ink)', 'rgba(20,24,28,0.10)') : (
          <>
            {body(a, 'var(--brass)', 'rgba(169,127,69,0.16)')}
            {body(b, 'var(--accent)', 'rgba(14,92,75,0.14)')}
          </>
        )}

        {/* centre thickness */}
        <line x1={left + H_BLANK * SX - 34} y1={top} x2={left + H_BLANK * SX - 34} y2={top + CENTER_T * SY} stroke="var(--sub)" strokeWidth="1" />
        <text x={left + H_BLANK * SX - 38} y={top + CENTER_T * SY + 3} fontSize="9" fill="var(--sub)" textAnchor="end">
          중심 1.15
        </text>

        {/* edge dimensions */}
        {[a, b].map((d, i) => {
          const t = edgeThickness(d, power, index)
          const x = left + 2 * H_BLANK * SX + 8 + i * 16
          const color = i === 0 ? 'var(--brass)' : 'var(--accent)'
          return (
            <g key={i}>
              <line x1={x} y1={top} x2={x} y2={top + t * SY} stroke={color} strokeWidth="1" strokeDasharray={i === 0 ? '3 2' : undefined} />
              <circle cx={x} cy={top} r="2.2" fill={color} />
              <circle cx={x} cy={top + t * SY} r="2.2" fill={color} />
            </g>
          )
        })}
        <text x={left + 2 * H_BLANK * SX + 8} y={top - 6} fontSize="9" fill="var(--sub-2)">
          가장자리
        </text>

        <text x={left} y={height + 8} fontSize="9" fill="var(--sub-2)">
          ← 70mm 블랭크 →
        </text>
        <text x={left + width} y={height + 8} fontSize="9" fill="var(--sub-2)" textAnchor="end">
          단면 두께(mm) · 세로 과장
        </text>
      </svg>
    </div>
  )
}
