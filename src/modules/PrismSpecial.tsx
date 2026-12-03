import { useState } from 'react'
import { asset } from '../lib/asset'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { Range, Seg, Stat, Tag } from '../components/ui'

type Frame = 'gm' | 'flat' | 'rimless'
const FRAMES: { key: Frame; label: string; sub: string; points: string[] }[] = [
  {
    key: 'gm',
    label: '젠틀몬스터형',
    sub: '두꺼운 아세테이트 프레임',
    points: [
      '렌즈 가장자리가 프레임 홈에 들어가므로, 테두리 두께가 홈 폭보다 두꺼우면 돌출됩니다.',
      '고도수는 앞면 돌출·뒷면 눌림을 확인하고, 필요하면 가장자리 연마를 조정합니다.',
      '두꺼운 테는 렌즈 두께를 가려 주지만, 무게가 늘어 코 받침 조정이 중요합니다.',
    ],
  },
  {
    key: 'flat',
    label: '플랫바',
    sub: '평평한 전면 · 렌즈 분리형',
    points: [
      '전면이 평평해 렌즈 전면 곡률(베이스 커브) 선택 폭이 좁습니다.',
      '렌즈가 앞쪽에 위치해 두께가 옆에서 보이기 쉬워, 고굴절·비구면 설계가 유리합니다.',
      '플랫바 구조는 렌즈를 따로 끼우므로 조립 시 렌즈 방향(코·귀 표시) 확인이 필수입니다.',
    ],
  },
  {
    key: 'rimless',
    label: '무테',
    sub: '구멍 · 나사 고정',
    points: [
      '렌즈에 직접 구멍을 뚫으므로 가장자리 두께와 재질 강도가 중요합니다. 얇은 가장자리는 파손 위험이 있습니다.',
      '충격에 약해 PC(폴리카보네이트) 재질을 권하며, 드릴 홀 위치는 동공 중심에서 충분히 떨어뜨립니다.',
      '무테는 렌즈 두께가 그대로 보이므로, 가공 전 가장자리 두께를 손님께 미리 안내합니다.',
    ],
  },
]

export default function PrismSpecial({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const [tab, setTab] = useState<'prism' | 'frame'>('prism')
  const [prism, setPrism] = useState(0)
  const [frame, setFrame] = useState<Frame>('gm')

  const offset = Math.max(0, 6 - prism) * 8

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“두 눈의 방향이 살짝 어긋나면, 같은 물체가 두 개로 겹쳐 보입니다.”',
            '“프리즘은 그 빛의 방향을 살짝 꺾어, 두 개의 상을 한 자리로 모아 줍니다.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['사물이 겹쳐 보이거나 두 개로 보이는 분', '한쪽 눈을 가리면 편해지는 분', '장시간 작업 후 눈이 쉽게 지치는 분'],
        },
        {
          title: '꼭 짚어 주세요',
          lines: [
            '복시는 원인이 다양합니다. 프리즘 처방 전에 안과 검진을 권하고, 사위량은 정밀 측정으로 결정합니다.',
            '프리즘 도수는 좌·우 눈에 다르게 들어가며, 제작 후에도 적응 확인이 필요합니다.',
          ],
        },
      ]}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <Seg
          ariaLabel="탭"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'prism', label: '프리즘 · 복시' },
            { value: 'frame', label: '특수 가공 · 프레임' },
          ]}
        />
        {tab === 'prism' && <Tag tone="brass">{prism === 0 ? '교정 전' : `${prism}△ 프리즘`}</Tag>}
      </div>

      {tab === 'prism' ? (
        <>
          <div className="media-stage mx-auto w-full" style={{ aspectRatio: '16 / 9', maxWidth: 'min(100%, calc(min(56vh, 620px) * 1.7778))' }}>
            <img src={asset('images/portrait.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />
            <img
              src={asset('images/portrait.jpg')}
              alt=""
              className="absolute inset-0 h-full w-full object-cover transition-[transform,opacity] duration-200"
              style={{
                transform: `translate(${offset}px, ${offset * 0.12}px)`,
                opacity: offset > 2 ? 0.55 : 0,
                mixBlendMode: 'screen',
              }}
              draggable={false}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
            <div className="absolute bottom-3 left-3 flex items-center gap-2">
              <span className="rounded-md bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
                {prism === 0 ? '두 개로 겹쳐 보임' : offset > 2 ? '겹침이 줄어드는 중' : '한 개의 상으로 맺힘'}
              </span>
            </div>
          </div>

          <div className="card mt-4 p-4 md:p-5">
            <div className="grid gap-5 md:grid-cols-[1fr_1fr]">
              <Range
                label="프리즘 도수"
                value={prism}
                min={0}
                max={6}
                step={0.5}
                onChange={setPrism}
                display={`${prism.toFixed(1)} △`}
                minLabel="0 (교정 없음)"
                maxLabel="6△"
              />
              <div className="flex items-center justify-around gap-4 border-t border-[var(--line)] pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0">
                <Stat label="상의 어긋남" value={(offset * 0.5).toFixed(1)} unit="mm(화면)" />
                <Stat label="보이는 상" value={offset > 2 ? 2 : 1} unit="개" />
              </div>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              <button className="btn !min-h-[38px] !px-3 text-[12.5px]" onClick={() => setPrism(0)}>
                교정 전으로
              </button>
              <button className="btn btn-primary !min-h-[38px] !px-3 text-[12.5px]" onClick={() => setPrism(6)}>
                프리즘 적용
              </button>
            </div>
          </div>

          <div className="card mt-3 p-4 md:p-5">
            <div className="text-[12px] font-bold">프리즘은 빛을 어디로 꺾을까</div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--sub)]">
              프리즘은 빛을 <b className="text-[var(--ink)]">밑변(base) 쪽으로</b> 꺾습니다. 안쪽으로 치우친 눈에는 밑변을 코 쪽에 두어, 두 눈이
              같은 방향을 보도록 맞춥니다.
            </p>
            <PrismDiagram />
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {FRAMES.map((f) => {
              const on = f.key === frame
              return (
                <button
                  key={f.key}
                  onClick={() => setFrame(f.key)}
                  className={
                    'card p-4 text-left transition-all ' +
                    (on ? '!border-[var(--ink)] shadow-[0_0_0_1px_var(--ink)]' : 'opacity-85 hover:opacity-100')
                  }
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[13.5px] font-bold">{f.label}</div>
                      <div className="mt-0.5 text-[10.5px] text-[var(--sub-2)]">{f.sub}</div>
                    </div>
                    {on && <span className="mt-0.5 h-2 w-2 rounded-full bg-[var(--accent)]" />}
                  </div>
                  <FrameDiagram kind={f.key} active={on} />
                </button>
              )
            })}
          </div>

          <div className="card mt-3 p-4 md:p-5">
            <div className="flex items-center gap-2">
              <span className="title-md">{FRAMES.find((f) => f.key === frame)!.label}</span>
              <Tag>{FRAMES.find((f) => f.key === frame)!.sub}</Tag>
            </div>
            <ul className="mt-3 space-y-2.5">
              {FRAMES.find((f) => f.key === frame)!.points.map((p) => (
                <li key={p} className="flex gap-2 text-[12.5px] leading-relaxed text-[var(--sub)]">
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[var(--brass)]" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </ModuleFrame>
  )
}

function PrismDiagram() {
  return (
    <svg viewBox="0 0 420 150" className="mt-2 w-full max-w-[520px]" aria-hidden="true">
      {/* eyes */}
      <circle cx="70" cy="95" r="20" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="1.4" />
      <circle cx="70" cy="95" r="7" fill="var(--ink)" opacity="0.55" />
      <circle cx="150" cy="95" r="20" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="1.4" />
      <circle cx="150" cy="95" r="7" fill="var(--ink)" opacity="0.55" />
      <text x="70" y="134" fontSize="9" fill="var(--sub)" textAnchor="middle">왼눈</text>
      <text x="150" y="134" fontSize="9" fill="var(--sub)" textAnchor="middle">오른눈</text>

      {/* prism in front of right eye */}
      <path d="M186 70 L226 70 L206 110 Z" fill="var(--brass)" opacity="0.35" stroke="var(--brass)" strokeWidth="1.2" />
      <text x="206" y="62" fontSize="8" fill="var(--brass)" textAnchor="middle">프리즘</text>

      {/* rays */}
      <line x1="86" y1="95" x2="330" y2="95" stroke="var(--sub-2)" strokeWidth="1.2" strokeDasharray="4 3" />
      <path d="M166 95 L196 84 L330 84" fill="none" stroke="var(--accent)" strokeWidth="1.6" />
      <path d="M330 95 l8 -4 -8 -4" fill="none" stroke="var(--sub-2)" strokeWidth="1.2" />
      <circle cx="330" cy="88" r="4" fill="var(--accent)" />
      <text x="336" y="76" fontSize="9" fill="var(--accent)">한 점으로</text>
      <text x="250" y="112" fontSize="8.5" fill="var(--sub)">밑변 쪽으로 꺾임</text>
      <path d="M206 110 l4 -12" stroke="var(--sub)" strokeWidth="1" />
    </svg>
  )
}

function FrameDiagram({ kind, active }: { kind: Frame; active: boolean }) {
  const stroke = active ? 'var(--ink)' : 'var(--line-strong)'
  return (
    <svg viewBox="0 0 180 96" className="mt-2 w-full" aria-hidden="true">
      {kind === 'gm' && (
        <>
          <rect x="18" y="22" width="26" height="52" rx="8" fill="var(--surface-2)" stroke={stroke} strokeWidth="2" />
          <rect x="44" y="30" width="8" height="36" rx="2" fill="var(--brass)" opacity="0.55" />
          <path d="M52 30 h52 c6 0 6 36 0 36 h-52z" fill="var(--accent-soft)" stroke={stroke} strokeWidth="1.2" opacity="0.9" />
          <path d="M104 22 h34 v52 h-34" fill="none" stroke={stroke} strokeWidth="2" />
          <text x="80" y="16" fontSize="8" fill="var(--sub)" textAnchor="middle">렌즈 홈에 삽입</text>
          <text x="30" y="88" fontSize="8" fill="var(--sub)">테두리 두께</text>
          <text x="118" y="50" fontSize="8" fill="var(--sub)">템플</text>
        </>
      )}
      {kind === 'flat' && (
        <>
          <rect x="14" y="20" width="10" height="56" rx="3" fill="var(--surface-2)" stroke={stroke} strokeWidth="2" />
          <path d="M24 26 h58 c8 0 8 44 0 44 h-58z" fill="var(--accent-soft)" stroke={stroke} strokeWidth="1.2" />
          <path d="M82 22 h30 v52 h-30" fill="none" stroke={stroke} strokeWidth="1.6" />
          <path d="M34 48 h44" stroke="var(--brass)" strokeWidth="1.4" strokeDasharray="3 3" />
          <text x="56" y="16" fontSize="8" fill="var(--sub)" textAnchor="middle">평평한 전면</text>
          <text x="34" y="88" fontSize="8" fill="var(--sub)">곡률 제약</text>
          <text x="96" y="50" fontSize="8" fill="var(--sub)">측면 노출</text>
        </>
      )}
      {kind === 'rimless' && (
        <>
          <path d="M30 28 h44 c10 0 10 40 0 40 h-44z" fill="var(--accent-soft)" stroke={stroke} strokeWidth="1.2" />
          <circle cx="46" cy="38" r="3" fill="none" stroke={stroke} strokeWidth="1.4" />
          <circle cx="46" cy="58" r="3" fill="none" stroke={stroke} strokeWidth="1.4" />
          <path d="M30 30 L14 24M30 66 L14 72" stroke={stroke} strokeWidth="1.4" />
          <circle cx="46" cy="38" r="1" fill="var(--ink)" />
          <circle cx="46" cy="58" r="1" fill="var(--ink)" />
          <text x="74" y="34" fontSize="8" fill="var(--sub)">드릴 홀</text>
          <text x="74" y="60" fontSize="8" fill="var(--sub)">나사 고정</text>
          <text x="82" y="88" fontSize="8" fill="var(--sub)">가장자리 두께 중요</text>
        </>
      )}
    </svg>
  )
}
