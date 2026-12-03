import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useImage } from '../lib/hooks'
import { distort, drawCover, drawGrid, makeCanvas, peripheralSoften } from '../lib/imaging'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { SplitStage } from '../components/SplitStage'
import { Icon, Seg, Stat } from '../components/ui'

const W = 1000
const H = 750

type Design = 'spherical' | 'aspheric' | 'double'
type Bg = 'grid' | 'face' | 'lines'

const DESIGNS: { key: Design; label: string; en: string }[] = [
  { key: 'spherical', label: '구면', en: 'Sph' },
  { key: 'aspheric', label: '비구면', en: 'Asp' },
  { key: 'double', label: '양면비구면', en: 'Bi-Asp' },
]

const BGS: { key: Bg; label: string; file?: string }[] = [
  { key: 'grid', label: '격자' },
  { key: 'face', label: '인물', file: 'images/portrait.jpg' },
  { key: 'lines', label: '풍경', file: 'images/lines.jpg' },
]

/** distortion strength per design at full power (-8.00D) */
const K: Record<Design, number> = { spherical: 0.32, aspheric: 0.12, double: 0.045 }
const BLUR: Record<Design, number> = { spherical: 15, aspheric: 6, double: 1.4 }
const EDGE_COEF: Record<Design, number> = { spherical: 0.96, aspheric: 0.72, double: 0.57 }

const profile = (d: Design, power: number) => {
  const edge = 1.25 + EDGE_COEF[d] * power
  const weight = 1.5 + edge * 0.5
  return { edge, weight }
}

function buildBase(bg: Bg, img: HTMLImageElement | null): HTMLCanvasElement | null {
  const { c, ctx } = makeCanvas(W, H)
  if (bg === 'grid') {
    drawGrid(ctx, W, H, 56, '#f4f1ea', '#cfc7b7')
  } else if (img) {
    drawCover(ctx, img, W, H, 'contrast(1.02) saturate(1.02)')
  } else {
    ctx.fillStyle = '#e9e5dc'
    ctx.fillRect(0, 0, W, H)
    return null
  }
  return c
}

function warp(base: HTMLCanvasElement, design: Design, power: number, softness: boolean): HTMLCanvasElement {
  const k = K[design] * (power / 8)
  const ar = W / H
  const rmax = Math.hypot(ar / 2, 0.5)
  const map = (u: number, v: number): [number, number] => {
    const dx = (u - 0.5) * ar
    const dy = v - 0.5
    const r = Math.sqrt(dx * dx + dy * dy) / rmax
    const f = 1 + k * Math.pow(r, 2)
    return [0.5 + (u - 0.5) * f, 0.5 + (v - 0.5) * f]
  }
  const warped = distort(base, W, H, map)
  if (!softness || BLUR[design] < 1.2) return warped

  const { c, ctx } = makeCanvas(W, H)
  ctx.drawImage(warped, 0, 0)
  const soft = peripheralSoften(warped, BLUR[design] * (power / 8) + 0.6, 0.38)
  ctx.drawImage(soft, 0, 0)

  // faint edge darkening: narrows the comfortable field
  const vg = ctx.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.75)
  vg.addColorStop(0, 'rgba(8,10,14,0)')
  vg.addColorStop(1, `rgba(8,10,14,${0.05 + k * 0.5})`)
  ctx.fillStyle = vg
  ctx.fillRect(0, 0, W, H)
  return c
}

export default function AsphericLens({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const [design, setDesign] = useState<Design>('aspheric')
  const [power, setPower] = useState(5)
  const [bg, setBg] = useState<Bg>('grid')
  const baseImg = useImage(asset(BGS.find((b) => b.key === bg)?.file ?? 'images/portrait.jpg'))
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)
  const singleRef = useRef<HTMLCanvasElement>(null)

  const base = useMemo(() => buildBase(bg, baseImg), [bg, baseImg])
  const single = design === 'spherical'

  useEffect(() => {
    if (!base) return
    const target = single ? singleRef.current : null
    if (single && target) {
      target.width = W
      target.height = H
      const ctx = target.getContext('2d')!
      ctx.drawImage(warp(base, 'spherical', power, true), 0, 0)
      return
    }
    const a = aRef.current
    const b = bRef.current
    if (!a || !b) return
    for (const c of [a, b]) {
      c.width = W
      c.height = H
    }
    a.getContext('2d')!.drawImage(warp(base, 'spherical', power, true), 0, 0)
    const other: Design = design === 'spherical' ? 'aspheric' : design
    b.getContext('2d')!.drawImage(warp(base, other, power, true), 0, 0)
  }, [base, design, power, single])

  const p = profile(design, power)
  const other: Design = design === 'spherical' ? 'aspheric' : design
  const field = Math.round(100 - (design === 'spherical' ? 9 : design === 'aspheric' ? 4.2 : 1.6) * power)

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“도수가 높아질수록 렌즈 가장자리를 통과한 빛이 휘어서, 얼굴선이 꺾이거나 바닥이 들려 보입니다.”',
            '“설계를 바꾸면 같은 도수에서도 가장자리가 덜 휘고, 옆에서 볼 때 두께도 얇아집니다.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['-4.00D 이상 고도수', '렌즈 두께가 신경 쓰이는 분', '고글형·큰 프레임을 쓰는 분'],
        },
        {
          title: '확인 포인트',
          lines: [
            '표시된 두께·무게는 65mm 기준 예시 값입니다. 실제 값은 재질(굴절률)·직경·중심두께에 따라 달라집니다.',
            '양면비구면은 고도수일수록 차이가 분명합니다.',
          ],
        },
      ]}
    >
      {single ? (
        <div
          className="media-stage mx-auto w-full"
          style={{
            aspectRatio: '4 / 3',
            maxWidth: `min(100%, calc(min(46vh, 580px) * ${W / H}))`,
          }}
        >
          <canvas ref={singleRef} className="h-full w-full" style={{ display: 'block' }} />
          <span className="media-tag" style={{ left: 12 }}>
            구면 렌즈 · −{power.toFixed(2)}D
          </span>
          <span className="media-tag" style={{ right: 12 }}>
            기준 상태
          </span>
        </div>
      ) : (
        <SplitStage
          aspect={W / H}
          before={<canvas ref={aRef} className="h-full w-full" style={{ display: 'block' }} />}
          after={<canvas ref={bRef} className="h-full w-full" style={{ display: 'block' }} />}
          beforeLabel={`구면 −${power.toFixed(2)}D`}
          afterLabel={`${DESIGNS.find((d) => d.key === other)!.label} −${power.toFixed(2)}D`}
          focusHint="가장자리로 갈수록 달라지는 모양을 비교하세요"
          footnote="같은 도수·같은 장면에서 가장자리 왜곡과 시야 폭을 비교"
        />
      )}

      <div className="card mt-4 p-4 md:p-5">
        <div className="grid gap-5 md:grid-cols-[1fr_1fr] lg:grid-cols-[1.1fr_1fr_1fr]">
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">렌즈 설계</div>
            <Seg
              ariaLabel="렌즈 설계"
              value={design}
              onChange={setDesign}
              options={DESIGNS.map((d) => ({ value: d.key, label: d.label }))}
            />
          </div>
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">도수</div>
            <Seg
              ariaLabel="도수"
              value={power}
              onChange={setPower}
              options={[
                { value: 2, label: '−2.00' },
                { value: 5, label: '−5.00' },
                { value: 8, label: '−8.00' },
              ]}
            />
          </div>
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">배경</div>
            <Seg
              ariaLabel="배경"
              value={bg}
              onChange={setBg}
              options={BGS.map((b) => ({ value: b.key, label: b.label }))}
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--line)] pt-4">
          <Stat label="가장자리 두께" value={p.edge.toFixed(1)} unit="mm" hint="65mm 기준 예시" />
          <Stat label="렌즈 무게" value={p.weight.toFixed(1)} unit="g" hint="1.60 재질 예시" />
          <Stat label="편안한 시야 폭" value={Math.min(100, field)} unit="%" hint="체감 비교용 지표" />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {DESIGNS.map((d) => {
          const pr = profile(d.key, power)
          const on = d.key === design
          return (
            <button
              key={d.key}
              onClick={() => setDesign(d.key)}
              className={
                'card-flat px-3 py-3 text-left transition-all ' +
                (on ? '!border-[var(--ink)] shadow-[0_0_0_1px_var(--ink)]' : 'opacity-80 hover:opacity-100')
              }
            >
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-bold">{d.label}</span>
                {on && <Icon name="check" size={14} className="text-[var(--accent)]" />}
              </div>
              <LensProfile design={d.key} power={power} />
              <div className="mt-1 flex items-baseline justify-between text-[11px] text-[var(--sub)]">
                <span>가장자리</span>
                <span className="tabular font-semibold text-[var(--ink)]">{pr.edge.toFixed(1)}mm</span>
              </div>
            </button>
          )
        })}
      </div>
    </ModuleFrame>
  )
}

function LensProfile({ design, power }: { design: Design; power: number }) {
  const edge = 1.25 + EDGE_COEF[design] * power
  const half = Math.min(22, 5 + edge * 2.4)
  const front = design === 'spherical' ? 9 : 13
  const back = design === 'double' ? 8 : design === 'aspheric' ? 6 : 10
  const cy = 40
  return (
    <svg viewBox="0 0 120 80" className="mt-1.5 w-full" aria-hidden="true">
      <path
        d={`M28 40 C28 ${40 - 26} 92 ${40 - 26} 92 40 C92 ${40 + 26} 28 ${40 + 26} 28 40 Z`}
        fill="var(--accent-soft)"
        stroke="var(--line-strong)"
        strokeWidth="0.7"
        transform={`translate(0 0)`}
      />
      <path
        d={`M46 ${cy - half} C${46 - front} ${cy - half * 0.7} ${46 - front} ${cy + half * 0.7} 46 ${cy + half}`}
        fill="none"
        stroke="var(--brass)"
        strokeWidth="1.8"
      />
      <path
        d={`M72 ${cy - half} C${72 + back} ${cy - half * 0.7} ${72 + back} ${cy + half * 0.7} 72 ${cy + half}`}
        fill="none"
        stroke="var(--brass)"
        strokeWidth="1.8"
      />
      <path d={`M46 ${cy - half} L72 ${cy - half} M46 ${cy + half} L72 ${cy + half}`} stroke="var(--brass)" strokeWidth="1.4" strokeDasharray="2 2" />
      <path d="M76 40 L112 40" stroke="var(--sub-2)" strokeWidth="0.7" />
      <text x="94" y="37" fontSize="7" fill="var(--sub)" textAnchor="middle">
        {edge.toFixed(1)}mm
      </text>
    </svg>
  )
}
