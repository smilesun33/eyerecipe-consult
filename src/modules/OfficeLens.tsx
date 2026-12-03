import { useMemo, useState } from 'react'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { Range, Seg, Stat, Tag } from '../components/ui'

type Setup = 'dual' | 'stacked' | 'docs'
const SETUPS: { key: Setup; label: string }[] = [
  { key: 'dual', label: '듀얼 모니터' },
  { key: 'stacked', label: '위·아래 모니터' },
  { key: 'docs', label: '서류 작업' },
]

function angles(setup: Setup, dist: number) {
  const baseProg = 2 + 900 / dist
  const baseOffice = 1 + 350 / dist
  const mod = {
    dual: { prog: 1.18, office: 1.02, turn: [14, 5] },
    stacked: { prog: 1.1, office: 1.06, turn: [4, 3] },
    docs: { prog: 1.12, office: 1.16, turn: [2, 2] },
  }[setup]
  const prog = Math.round(baseProg * mod.prog)
  const office = Math.round(baseOffice * mod.office)
  return { prog, office, turnProg: mod.turn[0], turnOffice: mod.turn[1] }
}

export default function OfficeLens({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const [setup, setSetup] = useState<Setup>('dual')
  const [dist, setDist] = useState(70)
  const a = useMemo(() => angles(setup, dist), [setup, dist])

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“다초점은 먼 곳까지 한 장으로 보는 대신, 컴퓨터를 볼 때는 시선이 렌즈 아래쪽을 지나서 고개가 조금 내려가요.”',
            '“오피스 렌즈는 그 중간거리를 넓게 만들어, 목을 세운 채로 화면을 보게 해 줍니다.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['하루 4시간 이상 모니터 작업', '목·어깨가 자주 뭉치는 분', '듀얼 모니터·노트북을 함께 쓰는 분'],
        },
        {
          title: '꼭 짚어 주세요',
          lines: [
            '오피스 렌즈는 설계에 따라 원거리(2~4m 이상)가 흐려 운전에는 부적합합니다.',
            '사무용으로 한 쌍, 외출·운전용으로 다초점이나 단초점을 함께 쓰는 조합이 일반적입니다.',
          ],
        },
      ]}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <CompareCard
          title="다초점 렌즈"
          tag="먼 곳까지 한 장"
          angle={a.prog}
          turn={a.turnProg}
          setup={setup}
          dist={dist}
          tone="brass"
        />
        <CompareCard
          title="오피스 렌즈"
          tag="중간거리 넓게"
          angle={a.office}
          turn={a.turnOffice}
          setup={setup}
          dist={dist}
          tone="accent"
        />
      </div>

      <div className="card mt-3 p-4 md:p-5">
        <div className="grid gap-5 md:grid-cols-[1fr_1fr]">
          <div>
            <div className="mb-2 text-[12.5px] font-semibold text-[var(--sub)]">작업 환경</div>
            <Seg ariaLabel="작업 환경" value={setup} onChange={setSetup} options={SETUPS.map((s) => ({ value: s.key, label: s.label }))} />
          </div>
          <Range
            label="모니터 거리"
            value={dist}
            min={50}
            max={90}
            step={5}
            onChange={setDist}
            display={`${dist}cm`}
            minLabel="50cm (가까이)"
            maxLabel="90cm (멀리)"
          />
        </div>

        <div className="mt-5 border-t border-[var(--line)] pt-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12.5px] font-semibold text-[var(--sub)]">명시거리 가이드</span>
            <span className="text-[11px] text-[var(--sub-2)]">현재 {dist}cm</span>
          </div>
          <DistanceGuide dist={dist} setup={setup} />
        </div>
      </div>
    </ModuleFrame>
  )
}

function CompareCard({
  title,
  tag,
  angle,
  turn,
  setup,
  dist,
  tone,
}: {
  title: string
  tag: string
  angle: number
  turn: number
  setup: Setup
  dist: number
  tone: 'brass' | 'accent'
}) {
  return (
    <div className="card p-4 md:p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="title-md">{title}</div>
          <div className="mt-0.5 text-[11.5px] text-[var(--sub)]">{tag}</div>
        </div>
        <Tag tone={tone}>{angle}° 목 꺾임</Tag>
      </div>

      <Posture angle={angle} setup={setup} dist={dist} office={tone === 'accent'} />

      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-3">
        <Stat label="목 꺾임(굴곡)" value={angle} unit="°" hint={angle > 12 ? '어깨가 굳기 쉬운 각도' : '편안한 범위'} />
        <Stat label="좌우로 돌리는 각도" value={turn} unit="°" hint={turn > 8 ? '측면 모니터 확인' : '거의 정면'} />
      </div>
    </div>
  )
}

function Posture({ angle, setup, dist, office }: { angle: number; setup: Setup; dist: number; office: boolean }) {
  const tilt = angle * 0.9
  const rad = (tilt * Math.PI) / 180
  const nx = 72
  const ny = 80
  const hx = 78
  const hy = 58
  const ex = nx + (hx + 10 - nx) * Math.cos(rad) - (hy - 2 - ny) * Math.sin(rad)
  const ey = ny + (hx + 10 - nx) * Math.sin(rad) + (hy - 2 - ny) * Math.cos(rad)
  const px = 150 + (dist - 70) * 0.7
  const target = setup === 'docs' ? { x: 150, y: 110 } : setup === 'stacked' ? { x: px + 24, y: 92 } : { x: px + 24, y: 88 }
  const accent = office ? 'var(--accent)' : 'var(--brass)'

  return (
    <svg viewBox="0 0 240 150" className="mt-2 w-full" aria-label={`${office ? '오피스' : '다초점'} 착용 시 자세`}>
      {/* chair */}
      <rect x="34" y="56" width="12" height="50" rx="5" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
      <rect x="34" y="102" width="68" height="8" rx="4" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
      <path d="M40 110v28M94 110v28" stroke="var(--line-strong)" strokeWidth="1.6" />
      {/* desk */}
      <path d="M118 116h114" stroke="var(--line-strong)" strokeWidth="2" />
      <path d="M132 116v32M222 116v32" stroke="var(--line-strong)" strokeWidth="1.4" />
      {/* monitors */}
      {setup === 'stacked' ? (
        <>
          <rect x={px} y="50" width="52" height="30" rx="2.5" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
          <rect x={px} y="84" width="52" height="30" rx="2.5" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
          <path d={`M${px + 22} 114v8h8v-8`} fill="none" stroke="var(--line-strong)" strokeWidth="1.2" />
        </>
      ) : setup === 'dual' ? (
        <>
          <rect x={px} y="66" width="48" height="38" rx="2.5" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
          <rect x={px + 50} y="72" width="14" height="32" rx="2" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1" opacity="0.75" />
          <path d={`M${px + 20} 104v10h8v-10`} fill="none" stroke="var(--line-strong)" strokeWidth="1.2" />
        </>
      ) : (
        <>
          <rect x={px + 6} y="66" width="48" height="38" rx="2.5" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
          <rect x="126" y="106" width="46" height="8" rx="1.5" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1" />
          <path d={`M${px + 26} 104v8h8v-8`} fill="none" stroke="var(--line-strong)" strokeWidth="1.2" />
        </>
      )}

      {/* torso */}
      <path d="M64 105 L82 105 L78 78 L66 78 Z" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
      <path d="M54 104 q12 -5 26 0" fill="none" stroke="var(--line-strong)" strokeWidth="1.2" />

      {/* head (rotates at the neck) */}
      <g transform={`rotate(${tilt} ${nx} ${ny})`}>
        <path d={`M${nx - 1} ${ny} L${hx - 3} ${hy + 11}`} stroke="var(--line-strong)" strokeWidth="6.5" strokeLinecap="round" />
        <circle cx={hx} cy={hy} r="12.5" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="1.3" />
        <path d={`M${hx - 11} ${hy - 4} A 12.5 12.5 0 0 1 ${hx + 5} ${hy - 11} A 13 13 0 0 0 ${hx - 11} ${hy - 4} Z`} fill="var(--ink)" opacity="0.45" />
        <circle cx={hx + 5} cy={hy - 1} r="1.7" fill="var(--ink)" />
      </g>

      {/* gaze */}
      <line x1={ex} y1={ey} x2={target.x} y2={target.y} stroke={accent} strokeWidth="1.4" strokeDasharray="5 4" />
      <circle cx={ex} cy={ey} r="2.2" fill={accent} />

      {/* neck angle arc */}
      <path
        d={`M ${nx} ${ny - 24} A 24 24 0 0 1 ${nx + 24 * Math.sin(rad)} ${ny - 24 * Math.cos(rad)}`}
        fill="none"
        stroke="var(--sub-2)"
        strokeWidth="1"
      />
      <text x={hx + 12} y={hy - 18} fontSize="9" fontWeight="600" fill="var(--sub)" textAnchor="middle">
        {angle}°
      </text>
    </svg>
  )
}

function DistanceGuide({ dist, setup }: { dist: number; setup: Setup }) {
  const x = (cm: number) => ((Math.log10(cm) - Math.log10(30)) / (Math.log10(400) - Math.log10(30))) * 100
  const ticks = [30, 50, 70, 100, 200, 400]

  const Track = ({ children }: { children: React.ReactNode }) => (
    <div className="relative h-[9px] flex-1 overflow-hidden rounded-full bg-[var(--surface)] border border-[var(--line)]">
      {children}
      <span className="absolute top-0 h-full w-px bg-[var(--ink)]/70" style={{ left: `${x(dist)}%` }} />
    </div>
  )

  return (
    <div>
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span className="w-[52px] shrink-0 text-[10.5px] font-semibold text-[var(--accent)]">오피스</span>
          <Track>
            <span className="absolute top-0 h-full rounded-full bg-[var(--accent)] opacity-70" style={{ left: `${x(40)}%`, width: `${x(120) - x(40)}%` }} />
            <span className="absolute top-0 h-full rounded-full bg-[var(--accent)] opacity-25" style={{ left: `${x(120)}%`, width: `${x(400) - x(120)}%` }} />
          </Track>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-[52px] shrink-0 text-[10.5px] font-semibold text-[var(--brass)]">다초점</span>
          <Track>
            <span className="absolute top-0 h-full rounded-full bg-[var(--brass)] opacity-55" style={{ left: `${x(30)}%`, width: `${x(400) - x(30)}%` }} />
          </Track>
        </div>
      </div>

      <div className="mt-1 flex gap-2">
        <span className="w-[52px] shrink-0" />
        <div className="relative h-4 flex-1 text-[9.5px] text-[var(--sub-2)]">
          {ticks.map((t) => (
            <span key={t} className="absolute -translate-x-1/2 tabular" style={{ left: `${x(t)}%` }}>
              {t >= 100 ? `${t / 100}m` : `${t}cm`}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-1.5 text-[11px] leading-relaxed text-[var(--sub)]">
        오피스 렌즈는 40–120cm가 가장 편하고, 설계에 따라 2~4m까지 확장됩니다. 다초점은 30cm부터 먼 곳까지 한 장으로 봅니다.
      </div>
      <div className="mt-1 text-[11px] leading-relaxed text-[var(--sub-2)]">
        {setup === 'docs'
          ? '서류를 볼 때는 렌즈 아래쪽(근거리)을 쓰므로 고개를 더 숙이게 됩니다.'
          : '모니터를 멀리 둘수록, 오피스 렌즈의 중간거리 설계가 유리합니다.'}
      </div>
    </div>
  )
}
