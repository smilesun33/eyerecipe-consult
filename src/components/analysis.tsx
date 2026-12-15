import { STAGES, type EyeStage } from '../lib/consult'

const TONE: Record<string, string> = {
  good: '#22a06b',
  mild: '#4bb543',
  mid: '#e0a80f',
  high: '#e8734a',
  max: '#d9483b',
}

/** 근시·원시 진행 5단계 막대 — 지금 어느 단계인지 한눈에. */
export function StageLegend({ stage, compact = false }: { stage: EyeStage; compact?: boolean }) {
  return (
    <div className={compact ? 'mt-1' : 'mt-2'}>
      <div className="flex gap-[3px]">
        {STAGES.map((s) => {
          const on = s.step <= stage.step
          return (
            <span
              key={s.step}
              className="h-[6px] flex-1 rounded-full"
              style={{ background: on ? TONE[s.tone] : '#e7eaee' }}
              title={s.label}
            />
          )
        })}
      </div>
      <div className="mt-1 flex justify-between text-[9.5px] font-semibold text-[var(--sub-2)]">
        {STAGES.map((s) => (
          <span
            key={s.step}
            className={s.step === 1 ? 'text-transparent' : ''}
            style={{ color: s.step === stage.step ? 'var(--ink-2)' : undefined, fontWeight: s.step === stage.step ? 800 : 600 }}
          >
            {s.step === 1 ? '정상' : s.label}
          </span>
        ))}
      </div>
    </div>
  )
}

/** 설계 등급 3지표(시야 범위·적응 속도·왜곡 억제) 막대 */
export function PerfTriple({ values, labels }: { values: [number, number, number]; labels: string[] }) {
  return (
    <div className="space-y-1">
      {values.map((v, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-[52px] shrink-0 text-[10px] font-semibold text-[var(--sub-2)]">{labels[i]}</span>
          <span className="h-[6px] flex-1 overflow-hidden rounded-full bg-[#e9edf2]">
            <span className="block h-full rounded-full" style={{ width: `${v}%`, background: 'linear-gradient(90deg,#2f6ab5,#0a6ad6)' }} />
          </span>
          <span className="mono w-6 text-right text-[10px] font-bold text-[#33415c]">{v}</span>
        </div>
      ))}
    </div>
  )
}
