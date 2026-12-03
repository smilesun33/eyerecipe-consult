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
  const px = 152 + (dist - 70) * 0.35
  return (
    <svg viewBox="0 0 230 170" className="mt-3 w-full" aria-label={`${office ? '오피스' : '다초점'} 착용 시 자세`}>
      {/* desk */}
      <line x1="10" y1="148" x2="222" y2="148" stroke="var(--line-strong)" strokeWidth="1.4" />
      {/* monitor(s) */}
      {setup === 'stacked' ? (
        <>
          <rect x={px} y="54" width="58" height="34" rx="3" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
          <rect x={px} y="94" width="58" height="34" rx="3" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
          <rect x={px + 24} y="128" width="10" height="20" fill="var(--line)" />
        </>
      ) : setup === 'dual' ? (
        <>
          <rect x={px} y="74" width="52" height="40" rx="3" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
          <rect x={px + 54} y="80" width="16" height="32" rx="2" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1" opacity="0.8" />
          <rect x={px + 20} y="114" width="10" height="34" fill="var(--line)" />
        </>
      ) : (
        <>
          <rect x={px} y="74" width="52" height="40" rx="3" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1.2" />
          <rect x="118" y="136" width="44" height="12" rx="2" fill="var(--surface-2)" stroke="var(--line-strong)" strokeWidth="1" />
        </>
      )}

      {/* body */}
      <g transform={`rotate(${-angle * 0.55} 62 128)`}>
        <path d="M52 148 L56 112 C57 100 64 94 74 94" stroke="var(--sub-2)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <circle cx="78" cy="76" r="15" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="1.5" />
      </g>
      {/* gaze */}
      <line
        x1="92"
        y1={office ? 82 : 88}
        x2={setup === 'docs' ? 140 : px + 26}
        y2={setup === 'docs' ? 136 : setup === 'stacked' ? 112 : 96}
        stroke={office ? 'var(--accent)' : 'var(--brass)'}
        strokeWidth="1.6"
        strokeDasharray="5 4"
      />
      <circle cx="92" cy={office ? 82 : 88} r="2.4" fill={office ? 'var(--accent)' : 'var(--brass)'} />
      {/* angle arc */}
      <path d={`M62 128 A 18 18 0 0 0 ${62 + 16 * Math.sin((angle * Math.PI) / 180)} ${128 - 16 * Math.cos((angle * Math.PI) / 180)}`} stroke="var(--sub-2)" strokeWidth="1" fill="none" />
      <text x="96" y="126" fontSize="9" fill="var(--sub)" textAnchor="end">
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
