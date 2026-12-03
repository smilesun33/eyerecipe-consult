import { useMemo, useState } from 'react'
import { asset } from '../lib/asset'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { Range, Seg, Stat, Tag } from '../components/ui'

type Dist = { key: string; label: string; cm: number; file: string; note: string }
const DISTS: Dist[] = [
  { key: 'drive', label: '운전 · 간판', cm: 500, file: 'images/drive-night.jpg', note: '원거리 구역' },
  { key: 'pc', label: '컴퓨터', cm: 70, file: 'images/office-night.jpg', note: '중간거리 구역' },
  { key: 'phone', label: '스마트폰', cm: 35, file: 'images/phone-night.jpg', note: '근거리 구역' },
]

function bands(add: number) {
  const nearMax = 45 + (2.5 - add) * 10
  const midMin = nearMax + 8
  const midMax = 200 - (add - 1) * 45
  return { nearMax, midMin, midMax }
}

function zoneFor(cm: number, add: number): { zone: 'near' | 'mid' | 'far' | 'gap'; blur: number } {
  const { nearMax, midMin, midMax } = bands(add)
  if (cm >= 200) return { zone: 'far', blur: 0 }
  if (cm <= nearMax) return { zone: 'near', blur: 0 }
  if (cm >= midMin && cm <= midMax) return { zone: 'mid', blur: 0 }
  const gaps = [Math.abs(cm - nearMax), Math.abs(cm - midMin), Math.abs(cm - midMax)]
  const g = Math.min(...gaps)
  return { zone: 'gap', blur: Math.min(5.5, 0.5 + g * 0.06) }
}

const LOG = (cm: number) => Math.log10(cm)
const pctFor = (cm: number) => ((LOG(cm) - LOG(25)) / (LOG(600) - LOG(25))) * 100

export default function ProgressiveLens({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const [add, setAdd] = useState(2)
  const [dist, setDist] = useState(70)
  const [pick, setPick] = useState<string | null>('pc')

  const z = zoneFor(dist, add)
  const band = bands(add)
  const conf = useMemo(() => {
    if (dist < 60) return DISTS[2]
    if (dist < 200) return DISTS[1]
    return DISTS[0]
  }, [dist])

  const zoneLabel = z.zone === 'far' ? '원거리' : z.zone === 'mid' ? '중간거리' : z.zone === 'near' ? '근거리' : '구역 사이(흐림)'

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“한 장의 렌즈 안에 먼 곳·중간·가까운 곳을 보는 구역이 나뉘어 있습니다.”',
            '“볼 때마다 눈이 구역을 옮겨 가며 초점을 맞추는 구조예요. 고개를 들고 내리는 게 아니라 눈만 움직이는 게 핵심입니다.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['40대 후반부터 가까운 글씨가 침침한 분', '안경을 두 개 쓰기 번거로운 분', '운전과 독서를 함께 하는 분'],
        },
        {
          title: '확인 포인트',
          lines: [
            '가입도(ADD)가 높을수록 가까운 곳은 편해지지만 중간거리 시야는 좁아집니다.',
            '처음 1~2주는 구역 경계에 적응 기간이 필요하다고 안내해 주세요.',
          ],
        },
      ]}
    >
      <div className="grid gap-3 lg:grid-cols-[1.55fr_1fr]">
        <div className="card overflow-hidden">
          <div className="media-stage !rounded-none" style={{ aspectRatio: '16 / 9' }}>
            <img
              src={asset(conf.file)}
              alt=""
              className="absolute inset-0 h-full w-full object-cover transition-[filter] duration-300"
              style={{ filter: `blur(${z.blur}px)`, transform: z.blur > 0 ? 'scale(1.02)' : undefined }}
              draggable={false}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
            <div className="absolute left-3 top-3 flex items-center gap-2">
              <span className="rounded-md bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
                {dist >= 100 ? `${(dist / 100).toFixed(1)}m` : `${Math.round(dist)}cm`}
              </span>
              <span className="rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#14181c]">
                {zoneLabel} 구역
              </span>
            </div>
            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
              <div className="text-[11.5px] font-medium text-white/85">{conf.note} · {conf.label}</div>
              <div className="rounded-full bg-black/50 px-3 py-1 text-[11px] font-semibold text-white/90 backdrop-blur">
                {z.zone === 'gap' ? '구역 사이 — 흐리게 보임' : '선명하게 보임'}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 divide-x divide-[var(--line)] border-t border-[var(--line)]">
            <div className="px-3 py-3">
              <div className="text-[11px] font-semibold text-[var(--sub-2)]">근거리</div>
              <div className="tabular text-[13px] font-bold">28 – {Math.round(band.nearMax)}cm</div>
            </div>
            <div className="px-3 py-3">
              <div className="text-[11px] font-semibold text-[var(--sub-2)]">중간거리</div>
              <div className="tabular text-[13px] font-bold">{Math.round(band.midMin)} – {Math.round(band.midMax)}cm</div>
            </div>
            <div className="px-3 py-3">
              <div className="text-[11px] font-semibold text-[var(--sub-2)]">원거리</div>
              <div className="tabular text-[13px] font-bold">2m – ∞</div>
            </div>
          </div>
        </div>

        <div className="card flex flex-col p-4 md:p-5">
          <div className="flex items-center justify-between">
            <div className="text-[12px] font-bold">렌즈 구역</div>
            <Tag tone="brass">ADD +{add.toFixed(2)}</Tag>
          </div>
          <ZoneDiagram add={add} zone={z.zone} />
          <p className="mt-2 text-center text-[11px] leading-relaxed text-[var(--sub-2)]">
            고개가 아니라 눈을 굴려 구역을 옮깁니다
          </p>
          <div className="mt-auto grid grid-cols-2 gap-3 border-t border-[var(--line)] pt-3">
            <Stat label="중간거리 시야 폭" value={Math.round(band.midMax - band.midMin)} unit="cm" />
            <Stat label="가까운 곳" value={Math.round(band.nearMax)} unit="cm까지" />
          </div>
        </div>
      </div>

      <div className="card mt-3 p-4 md:p-5">
        <div className="grid gap-5 md:grid-cols-[1fr_1fr]">
          <div>
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-[12.5px] font-semibold text-[var(--sub)]">보는 거리</span>
              <span className="tabular text-[13px] font-bold">{dist >= 100 ? `${(dist / 100).toFixed(1)}m` : `${Math.round(dist)}cm`}</span>
            </div>
            <input
              type="range"
              className="rng"
              min={Math.log10(30)}
              max={Math.log10(500)}
              step={0.005}
              value={Math.log10(dist)}
              aria-label="보는 거리"
              onChange={(e) => {
                setDist(Math.pow(10, Number(e.target.value)))
                setPick(null)
              }}
            />
            <div className="mt-1 flex gap-1.5">
              {DISTS.map((d) => (
                <button
                  key={d.key}
                  onClick={() => {
                    setDist(d.cm)
                    setPick(d.key)
                  }}
                  className={
                    'flex-1 rounded-lg border px-2 py-1.5 text-[11.5px] font-semibold transition-colors ' +
                    (pick === d.key
                      ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                      : 'border-[var(--line)] text-[var(--sub)] hover:border-[var(--line-strong)]')
                  }
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Range
              label="가입도(ADD)"
              value={add}
              min={1}
              max={2.5}
              step={0.25}
              onChange={setAdd}
              display={`+${add.toFixed(2)}`}
              minLabel="+1.00"
              maxLabel="+2.50"
            />
            <div className="mt-2 text-[11.5px] leading-relaxed text-[var(--sub-2)]">
              가입도를 올리면 가까운 곳은 편해지고, 컴퓨터 정도 거리의 시야 폭은 줄어듭니다.
            </div>
          </div>
        </div>

        <BandChart add={add} dist={dist} />
      </div>
    </ModuleFrame>
  )
}

function BandChart({ add, dist }: { add: number; dist: number }) {
  const { nearMax, midMin, midMax } = bands(add)
  const x0 = pctFor(28)
  const x1 = pctFor(nearMax)
  const x2 = pctFor(midMin)
  const x3 = pctFor(midMax)
  const x4 = 100
  const xFar = pctFor(200)
  const mx = Math.max(0, Math.min(100, pctFor(dist)))
  const ticks = [30, 50, 70, 100, 200, 300, 500]
  return (
    <div className="mt-4">
      <svg viewBox="0 0 100 18" preserveAspectRatio="none" className="h-[26px] w-full">
        <rect x={x0} y="4" width={Math.max(0, x1 - x0)} height="10" rx="2" fill="var(--brass)" opacity="0.45" />
        <rect x={x2} y="4" width={Math.max(0, x3 - x2)} height="10" rx="2" fill="var(--accent)" opacity="0.55" />
        <rect x={x3} y="4" width={Math.max(0, xFar - x3)} height="10" rx="2" fill="var(--ink)" opacity="0.08" />
        <rect x={xFar} y="4" width={Math.max(0, x4 - xFar)} height="10" rx="2" fill="var(--ink)" opacity="0.3" />
        <line x1={mx} y1="0" x2={mx} y2="18" stroke="var(--ink)" strokeWidth="0.7" />
        <circle cx={mx} cy="9" r="2.2" fill="var(--ink)" />
      </svg>
      <div className="relative mt-1 h-4 text-[10px] text-[var(--sub-2)]">
        {ticks.map((t) => (
          <span key={t} className="absolute -translate-x-1/2 tabular" style={{ left: `${pctFor(t)}%` }}>
            {t >= 100 ? `${t / 100}m` : `${t}cm`}
          </span>
        ))}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[10.5px] text-[var(--sub)]">
        <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-[2px] bg-[var(--brass)] opacity-60" />근거리</span>
        <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-[2px] bg-[var(--accent)] opacity-70" />중간거리</span>
        <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-[2px] bg-[var(--ink)] opacity-40" />원거리</span>
      </div>
    </div>
  )
}

function ZoneDiagram({ add, zone }: { add: number; zone: string }) {
  const farH = 96
  const midH = 54 - (add - 1) * 9
  const nearH = 220 - farH - midH
  const highlight = zone === 'far' ? 'far' : zone === 'mid' ? 'mid' : zone === 'near' ? 'near' : ''
  return (
    <svg viewBox="0 0 200 250" className="mx-auto mt-2 w-full max-w-[190px]" aria-label="다초점 렌즈 구역">
      <defs>
        <clipPath id="lensClip">
          <path d="M100 8 C152 8 180 42 180 100 L180 190 C180 228 148 242 100 242 C52 242 20 228 20 190 L20 100 C20 42 48 8 100 8 Z" />
        </clipPath>
      </defs>
      <path
        d="M100 8 C152 8 180 42 180 100 L180 190 C180 228 148 242 100 242 C52 242 20 228 20 190 L20 100 C20 42 48 8 100 8 Z"
        fill="var(--surface-2)"
        stroke="var(--line-strong)"
        strokeWidth="1.4"
      />
      <g clipPath="url(#lensClip)">
        <rect x="20" y="8" width="160" height={farH} fill="var(--ink)" opacity={highlight === 'far' ? 0.16 : 0.07} />
        <rect x="20" y={8 + farH} width="160" height={midH} fill="var(--accent)" opacity={highlight === 'mid' ? 0.34 : 0.16} />
        <rect x="20" y={8 + farH + midH} width="160" height={nearH} fill="var(--brass)" opacity={highlight === 'near' ? 0.5 : 0.25} />
        {/* corridor */}
        <path
          d={`M78 ${8 + farH - 6} L122 ${8 + farH - 6} L${104} ${8 + farH + midH + nearH * 0.45} L${96} ${8 + farH + midH + nearH * 0.45} Z`}
          fill="none"
          stroke="var(--surface)"
          strokeWidth="1.4"
          strokeDasharray="4 3"
          opacity="0.8"
        />
      </g>
      <text x="100" y={8 + farH / 2 + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">원거리</text>
      <text x="100" y={8 + farH + midH / 2 + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">중간</text>
      <text x="100" y={8 + farH + midH + nearH / 2 + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--ink)">근거리</text>
      <line x1="164" y1={8 + farH} x2="188" y2={8 + farH} stroke="var(--line-strong)" strokeWidth="1" />
      <line x1="164" y1={8 + farH + midH} x2="188" y2={8 + farH + midH} stroke="var(--line-strong)" strokeWidth="1" />
      <text x="12" y="18" fontSize="8" fill="var(--sub-2)">위</text>
      <text x="12" y="238" fontSize="8" fill="var(--sub-2)">아래</text>
    </svg>
  )
}
