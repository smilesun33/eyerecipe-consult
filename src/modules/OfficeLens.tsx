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
  const nx = 68
  const ny = 80
  const hx = 74
  const hy = 60
  const ex = nx + (hx + 8 - nx) * Math.cos(rad) - (hy - 2 - ny) * Math.sin(rad)
  const ey = ny + (hx + 8 - nx) * Math.sin(rad) + (hy - 2 - ny) * Math.cos(rad)
  const px = 150 + (dist - 70) * 0.7
  const target = setup === 'docs' ? { x: 146, y: 112 } : setup === 'stacked' ? { x: px + 24, y: 92 } : { x: px + 24, y: 88 }
  const accent = office ? 'var(--accent)' : 'var(--brass)'

  return (
    <svg viewBox="0 0 240 150" className="mt-2 w-full" aria-label={`${office ? '오피스' : '다초점'} 착용 시 자세`}>
      {/* chair */}
      <rect x="28" y="56" width="12" height="52" rx="5" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
      <rect x="30" y="102" width="66" height="8" rx="4" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
      <path d="M40 110v30M86 110v30" stroke="var(--line-strong)" strokeWidth="1.4" />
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
          <rect x="124" y="106" width="46" height="8" rx="1.5" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1" />
          <path d={`M${px + 26} 104v8h8v-8`} fill="none" stroke="var(--line-strong)" strokeWidth="1.2" />
        </>
      )}

      {/* torso */}
      <path d="M62 104 L80 104 L76 80 L64 80 Z" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
      <path d="M50 106 q14 -6 28 0" fill="none" stroke="var(--line-strong)" strokeWidth="1.2" />

      {/* head (rotates at the neck) */}
      <g transform={`rotate(${tilt} ${nx} ${ny})`}>
        <path d={`M${nx - 2} ${ny} L${hx - 2} ${hy + 12}`} stroke="var(--line-strong)" strokeWidth="6" strokeLinecap="round" />
        <circle cx={hx} cy={hy} r="13" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="1.3" />
        <path d={`M${hx - 12} ${hy - 3} A 13 13 0 0 1 ${hx + 6} ${hy - 12} A 14 14 0 0 0 ${hx - 12} ${hy - 3} Z`} fill="var(--ink)" opacity="0.5" />
        <circle cx={hx + 6} cy={hy - 1} r="1.7" fill="var(--ink)" />
        <path d={`M${hx + 15} ${hy - 12} q 3 12 0 23`} fill="none" stroke="var(--brass)" strokeWidth="1.6" opacity="0.9" />
      </g>

      {/* gaze */}
      <line x1={ex} y1={ey} x2={target.x} y2={target.y} stroke={accent} strokeWidth="1.5" strokeDasharray="5 4" />
      <circle cx={ex} cy={ey} r="2.4" fill={accent} />

      {/* neck angle arc */}
      <path
        d={`M ${nx} ${ny - 24} A 24 24 0 0 1 ${nx + 24 * Math.sin(rad)} ${ny - 24 * Math.cos(rad)}`}
        fill="none"
        stroke="var(--sub-2)"
        strokeWidth="1"
      />
      <text x={nx - 6} y={ny - 27} fontSize="8.5" fill="var(--sub)" textAnchor="end">
        {angle}°
      </text>
    </svg>
  )
}

function DistanceGuide({ dist, setup }: { dist: number; setup: Setup }) {
  const x = (cm: number) => ((Math.log10(cm) - Math.log10(30)) / (Math.log10(400) - Math.log10(30))) * 100
  return (
    <div>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="h-[54px] w-full" aria-hidden="true">
        <rect x={x(40)} y="3" width={x(120) - x(40)} height="9" rx="2" fill="var(--accent)" opacity="0.5" />
        <rect x={x(120)} y="3" width={x(400) - x(120)} height="9" rx="2" fill="var(--accent)" opacity="0.2" />
        <text x={x(40) + 1} y="10" fontSize="3.6" fill="var(--ink)">오피스 (40–120cm)</text>
        <text x={x(120) + 1} y="18" fontSize="3.4" fill="var(--sub)">최대 2~4m 설계</text>

        <rect x={x(30)} y="20" width={x(40) - x(30)} height="8" rx="2" fill="var(--brass)" opacity="0.35" />
        <rect x={x(40)} y="20" width={100 - x(40)} height="8" rx="2" fill="var(--brass)" opacity="0.55" />
        <text x={x(30) + 1} y="27" fontSize="3.4" fill="var(--ink)">다초점 (30cm–∞)</text>
        <line x1={x(dist)} y1="0" x2={x(dist)} y2="30" stroke="var(--ink)" strokeWidth="0.5" />
      </svg>
      <div className="relative mt-0.5 h-4 text-[10px] text-[var(--sub-2)]">
        {[30, 50, 70, 100, 200, 400].map((t) => (
          <span key={t} className="absolute -translate-x-1/2 tabular" style={{ left: `${x(t)}%` }}>
            {t >= 100 ? `${t / 100}m` : `${t}cm`}
          </span>
        ))}
      </div>
      <div className="mt-1 text-[11px] text-[var(--sub)]">
        {setup === 'docs'
          ? '서류를 볼 때는 렌즈 아래쪽(근거리)을 쓰므로 고개를 더 숙이게 됩니다.'
          : '모니터를 멀리 둘수록, 오피스 렌즈의 중간거리 설계가 유리합니다.'}
      </div>
    </div>
  )
}
