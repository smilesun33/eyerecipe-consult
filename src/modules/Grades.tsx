import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useImage } from '../lib/hooks'
import { distort, drawCover, makeCanvas, peripheralSoften } from '../lib/imaging'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { SplitStage } from '../components/SplitStage'
import { Icon, Seg, Stat } from '../components/ui'

const W = 1200
const H = 675

type Grade = 'basic' | 'standard' | 'custom'
const GRADES: { key: Grade; label: string; k: number; blur: number; field: number; edge: number; note: string }[] = [
  { key: 'basic', label: '보급형', k: 0.34, blur: 6.5, field: 55, edge: 32, note: '기본 설계 · 가격 중심' },
  { key: 'standard', label: '표준형', k: 0.18, blur: 3.2, field: 72, edge: 20, note: '가장 많이 쓰는 균형형' },
  { key: 'custom', label: '개인맞춤형', k: 0.07, blur: 1.2, field: 90, edge: 8, note: '착용자 데이터로 최적화' },
]

function render(img: HTMLImageElement, k: number, blur: number): HTMLCanvasElement {
  const { c, ctx } = makeCanvas(W, H)
  drawCover(ctx, img, W, H, 'contrast(1.03) saturate(1.02)')
  const ar = W / H
  const rmax = Math.hypot(ar / 2, 0.5)
  const warped = distort(c, W, H, (u, v) => {
    const dx = (u - 0.5) * ar
    const dy = v - 0.5
    const r = Math.sqrt(dx * dx + dy * dy) / rmax
    const f = 1 + k * Math.pow(r, 1.6)
    return [0.5 + (u - 0.5) * f, 0.5 + (v - 0.5) * f]
  })
  if (blur < 1.5) return warped
  const out = makeCanvas(W, H)
  out.ctx.drawImage(warped, 0, 0)
  out.ctx.drawImage(peripheralSoften(warped, blur, 0.42), 0, 0)
  return out.c
}

export default function Grades({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const img = useImage(asset('images/lines.jpg'))
  const [grade, setGrade] = useState<Grade>('standard')
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)
  const sRef = useRef<HTMLCanvasElement>(null)

  const g = GRADES.find((x) => x.key === grade)!
  const single = grade === 'basic'
  const other = single ? GRADES[1] : g
  const baked = useMemo(() => (img ? { base: render(img, GRADES[0].k, GRADES[0].blur) } : null), [img])

  useEffect(() => {
    if (!img) return
    if (single) {
      const t = sRef.current
      if (!t) return
      t.width = W
      t.height = H
      t.getContext('2d')!.drawImage(render(img, GRADES[0].k, GRADES[0].blur), 0, 0)
      return
    }
    const a = aRef.current
    const b = bRef.current
    if (!a || !b) return
    for (const c of [a, b]) {
      c.width = W
      c.height = H
    }
    a.getContext('2d')!.drawImage(render(img, GRADES[0].k, GRADES[0].blur), 0, 0)
    b.getContext('2d')!.drawImage(render(img, other.k, other.blur), 0, 0)
  }, [img, other, single])

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“같은 누진이라도 설계에 따라 가장자리에서 휘어 보이는 범위가 달라요.”',
            '“옆을 볼 때 고개를 얼마나 돌려야 하는지가 하루의 피로를 결정합니다.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['처음 다초점을 쓰는 분', '얇은 프레임·큰 안경테를 쓰는 분', '컴퓨터와 문서를 오가며 일하는 분'],
        },
        {
          title: '확인 포인트',
          lines: [
            '표시된 시야 폭은 설계 등급 간 차이를 보여주기 위한 상대 지표입니다.',
            '개인맞춤형은 착용 습관·프레임 데이터를 넣어 만드는 방식으로, 주문 시 추가 정보가 필요합니다.',
          ],
        },
      ]}
    >
      {single ? (
        <div className="media-stage mx-auto w-full" style={{ aspectRatio: `${W} / ${H}`, maxWidth: `min(100%, calc(min(46vh, 580px) * ${W / H}))` }}>
          <canvas ref={sRef} className="h-full w-full" style={{ display: 'block' }} />
          <span className="media-tag" style={{ left: 12 }}>보급형 설계</span>
          <span className="media-tag" style={{ right: 12 }}>기준 상태</span>
        </div>
      ) : (
        <SplitStage
          before={<canvas ref={aRef} className="h-full w-full" style={{ display: 'block' }} />}
          after={<canvas ref={bRef} className="h-full w-full" style={{ display: 'block' }} />}
          beforeLabel="보급형"
          afterLabel={g.label}
          focusHint="화면 가장자리의 직선과 글자를 비교하세요"
          footnote="같은 도수·같은 장면 · 가장자리로 갈수록 생기는 휘어짐과 흐림"
        />
      )}

      <div className="card mt-4 p-4 md:p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">누진 설계 등급</div>
            <Seg
              ariaLabel="설계 등급"
              value={grade}
              onChange={setGrade}
              options={GRADES.map((x) => ({ value: x.key, label: x.label }))}
            />
          </div>
          <div className="flex gap-6 border-t border-[var(--line)] pt-4 md:border-l md:border-t-0 md:pl-6 md:pt-0">
            <Stat label="편안한 시야 폭" value={g.field} unit="%" />
            <Stat label="가장자리 왜곡" value={g.edge} unit="% 면적" />
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        {GRADES.map((x) => {
          const on = x.key === grade
          return (
            <button
              key={x.key}
              onClick={() => setGrade(x.key)}
              className={
                'card-flat p-3.5 text-left transition-all ' +
                (on ? '!border-[var(--ink)] shadow-[0_0_0_1px_var(--ink)]' : 'opacity-85 hover:opacity-100')
              }
            >
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-bold">{x.label}</span>
                {on && <Icon name="check" size={14} className="text-[var(--accent)]" />}
              </div>
              <div className="mt-0.5 text-[10.5px] text-[var(--sub-2)]">{x.note}</div>
              <div className="mt-2 flex items-center gap-3">
                <LensMap field={x.field} edge={x.edge} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between text-[10.5px] text-[var(--sub)]">
                    <span>시야 폭</span>
                    <span className="tabular font-semibold text-[var(--ink)]">{x.field}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${x.field}%` }} />
                  </div>
                  <div className="mt-2 flex justify-between text-[10.5px] text-[var(--sub)]">
                    <span>왜곡 면적</span>
                    <span className="tabular font-semibold text-[var(--ink)]">{x.edge}%</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
                    <div className="h-full rounded-full bg-[var(--brass)]" style={{ width: `${x.edge}%` }} />
                  </div>
                </div>
              </div>
            </button>
          )
        })}
      </div>
      <div className="mt-2 text-center text-[11px] text-[var(--sub-2)]">
        표시된 수치는 등급 간 차이를 보여주기 위한 상대 지표입니다.
      </div>
    </ModuleFrame>
  )
}

function LensMap({ field, edge }: { field: number; edge: number }) {
  const r = 8 + (field / 100) * 22
  return (
    <svg viewBox="0 0 64 86" className="w-[54px] shrink-0" aria-hidden="true">
      <defs>
        <clipPath id={`lm${field}`}>
          <rect x="2" y="2" width="60" height="82" rx="26" />
        </clipPath>
      </defs>
      <rect x="2" y="2" width="60" height="82" rx="26" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1" />
      <g clipPath={`url(#lm${field})`}>
        <rect x="2" y="2" width="60" height="82" fill="var(--brass)" opacity={0.1 + edge / 200} />
        <circle cx="32" cy="34" r={r} fill="var(--surface)" opacity="0.9" />
        <circle cx="32" cy="34" r={r} fill="none" stroke="var(--accent)" strokeWidth="1.2" />
        <rect x="27" y="44" width="10" height="30" fill="var(--surface)" opacity="0.65" />
      </g>
      <text x="32" y="80" fontSize="6" fill="var(--sub-2)" textAnchor="middle">누진부</text>
    </svg>
  )
}
