import { GUIDES } from '../data/guides'
import { asset } from '../lib/asset'
import { Icon } from '../ui'

export default function Guides({ go }: { go: (p: string) => void }) {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-6 md:px-7 md:py-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">LENS SIMULATION</div>
          <h1 className="h1 mt-1">렌즈 시뮬레이션</h1>
          <p className="lead mt-2 max-w-[620px]">
            특수렌즈 비교샷 {GUIDES.length}종을 같은 사진·같은 구도에서 렌즈 효과만 바꿔 보여줍니다. 손님 앞에서 밀어 보며 설명하세요.
          </p>
        </div>
        <button onClick={() => go('#/consult')} className="btn btn-soft">
          <Icon name="user" size={16} /> 문진으로 추천받기
        </button>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {GUIDES.map((g, i) => (
          <button
            key={g.id}
            onClick={() => go(`#/guide/${g.id}`)}
            className="card card-hover focus-ring group flex h-full w-full flex-col overflow-hidden text-left"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--media)]">
              <img src={asset(g.image)} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-black/20" />
              <div className="absolute left-4 top-3.5 flex items-center gap-2">
                <span className="mono text-[11px] font-extrabold text-white/75">{g.no}</span>
                <span className="rounded-full bg-white/90 px-2.5 py-1 text-[10.5px] font-extrabold text-[#14161a]">{g.brand}</span>
              </div>
              <div className="absolute inset-x-4 bottom-3">
                <div className="text-[24px] font-extrabold tracking-tight text-white">{g.title}</div>
                <div className="text-[11.5px] font-semibold text-white/80">{g.scene}</div>
              </div>
            </div>
            <div className="flex flex-1 items-start justify-between gap-3 p-4">
              <div>
                <p className="text-[12.5px] leading-relaxed text-[var(--sub)]">{g.lead}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {g.chips.map((c) => (
                    <span key={c} className="tag tag-gray">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f1f2f4] text-[var(--sub)] transition-colors group-hover:bg-[var(--brand)] group-hover:text-white">
                <Icon name="right" size={15} />
              </span>
            </div>
            {i === 0 && (
              <div className="border-t border-[var(--line)] bg-[var(--brand-soft)] px-4 py-2.5 text-[11.5px] font-bold text-[var(--brand-ink)]">
                상담 시작 전, 야간운전 고객에게 먼저 보여주면 좋습니다
              </div>
            )}
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-[16px] bg-[#eef1f5] p-4 text-[11.5px] leading-relaxed text-[var(--sub)]">
        모든 비교는 렌즈의 효과를 이해하기 위한 근사 시뮬레이션입니다. 실제 착용감·색·두께는 도수, 안경테, 제조사 사양에 따라 달라집니다.
      </div>
    </div>
  )
}
