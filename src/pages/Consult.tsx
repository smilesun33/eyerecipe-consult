import { useEffect, useMemo, useState } from 'react'
import {
  EMPTY_RX,
  astigLabel,
  eyeKind,
  fmtPower,
  parseAxis,
  parsePower,
  stageOf,
  summaryLine,
  useConsult,
  type RxEye,
} from '../lib/consult'
import { SplitStage, SceneCanvas } from '../components/Scene'
import { applyLens, lensBase, type ScenePreset } from '../lib/imaging'
import { asset } from '../lib/asset'
import { Btn, Icon, Seg } from '../ui'
import { HomeLink } from '../components/shell'
import { StageLegend } from '../components/analysis'

type Step = 0 | 1 | 2
type View = 'input' | 'analysis' | 'select'
type Field = 'sph' | 'cyl' | 'axis' | 'add'
type Target = { side: 'r' | 'l'; field: Field }

const FIELD_LABEL: Record<Field, string> = { sph: 'SPH', cyl: 'CYL', axis: 'AXIS', add: 'ADD' }
const FIELD_ORDER: Field[] = ['sph', 'cyl', 'axis', 'add']

const WHEN_OPTIONS = ['1년 이내', '1~2년', '2~3년', '3년 이상', '처음 맞춤']

export default function Consult({ go }: { go: (p: string) => void }) {
  const { rx, setRx, patchEye, patchTest, copyRtoL, reset } = useConsult()
  const [step, setStep] = useState<Step>(0)
  const [view, setView] = useState<View>('input')
  const [target, setTarget] = useState<Target>({ side: 'r', field: 'sph' })
  const [buf, setBuf] = useState('')

  useEffect(() => {
    if (!rx.at) setRx({ ...rx, at: new Date().toISOString() })
    // 최초 진입에서만 상담 시각을 남깁니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const eye = (side: 'r' | 'l') => rx.cur[side]
  const valueOf = (t: Target): number | null => eye(t.side)[t.field]

  const commit = (then?: () => void) => {
    if (buf !== '') {
      const v = target.field === 'axis' ? parseAxis(buf) : parsePower(buf)
      patchEye(target.side, { [target.field]: v } as Partial<RxEye>)
    }
    setBuf('')
    then?.()
  }

  const moveNext = () => {
    const i = FIELD_ORDER.indexOf(target.field)
    if (i < FIELD_ORDER.length - 1) setTarget({ ...target, field: FIELD_ORDER[i + 1] })
    else if (target.side === 'r') setTarget({ side: 'l', field: 'sph' })
    else moveNextSide()
  }

  const moveNextSide = () => {
    setStep(2)
  }

  const key = (k: string) => {
    if (k === 'back') {
      setBuf((b) => b.slice(0, -1))
      return
    }
    if (k === 'sign') {
      setBuf((b) => {
        if (b.startsWith('+')) return `-${b.slice(1)}`
        if (b.startsWith('-')) return b.slice(1)
        return b ? `+${b}` : '+'
      })
      return
    }
    if (k === 'next') {
      commit(moveNext)
      return
    }
    if (k === 'down' || k === 'up') {
      const cur = buf !== '' ? parsePower(buf) : valueOf(target)
      const step = k === 'down' ? -0.25 : 0.25
      const next = Math.round(((cur ?? 0) + step) * 100) / 100
      patchEye(target.side, { [target.field]: next } as Partial<RxEye>)
      setBuf('')
      return
    }
    if (/^[0-9]$/.test(k)) {
      setBuf((b) => (b.length >= 5 ? b : b + k))
    }
  }

  const stepTitle = ['이전 안경', '현재 도수', '확인']
  const dateText = new Date().toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit', weekday: 'short' })

  return (
    <div className="min-h-[100svh] bg-[var(--bg)] pb-24">
      <div className="mx-auto max-w-[1320px] px-3 pt-3 sm:px-5">
        <div className="flex items-center justify-between">
          <button onClick={() => go('#/')} className="focus-ring inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--sub)]">
            <Icon name="left" size={14} /> 메인
          </button>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-white px-3 py-1.5 text-[11.5px] font-bold text-[var(--sub)] shadow-sm sm:inline-flex">
              {rx.when ? `이전 안경 ${rx.when}` : '도수 입력 3단계'}
            </span>
            <HomeLink go={go} />
          </div>
        </div>

        {view === 'input' && (
          <div className="mt-3 overflow-hidden rounded-[20px] border border-[var(--line)] bg-white shadow-[0_20px_60px_-40px_rgba(16,20,28,.55)]">
            <header className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 sm:px-6">
              <div className="flex items-center gap-3">
                <h1 className="text-[17px] font-extrabold tracking-tight sm:text-[19px]">도수 정보 입력</h1>
                <span className="hidden items-center gap-1 text-[11.5px] text-[var(--sub)] sm:flex">
                  <Icon name="clock" size={13} /> 오늘 {dateText}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setRx({ ...EMPTY_RX, at: new Date().toISOString() })}
                  className="focus-ring rounded-full border border-[var(--line-2)] px-3 py-1.5 text-[11.5px] font-bold text-[var(--sub)] hover:bg-[#f7f9fc]"
                >
                  새 상담
                </button>
                <button onClick={() => go('#/')} className="grid h-8 w-8 place-items-center rounded-full bg-[#f1f3f6] text-[var(--sub)]" aria-label="닫기">
                  <Icon name="close" size={15} />
                </button>
              </div>
            </header>

            <div className="grid gap-0 lg:grid-cols-[190px_minmax(0,1fr)_250px]">
              {/* 단계 */}
              <ol className="flex gap-2 border-b border-[var(--line)] px-4 py-3 lg:flex-col lg:border-b-0 lg:border-r lg:px-4 lg:py-5">
                {stepTitle.map((t, i) => (
                  <li key={t}>
                    <button
                      onClick={() => setStep(i as Step)}
                      className="focus-ring flex w-full items-center gap-2.5 rounded-[12px] px-2.5 py-2 text-left transition-colors"
                      style={{ background: step === i ? '#f1f5fb' : undefined }}
                    >
                      <span
                        className="mono grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-extrabold"
                        style={{
                          background: step === i ? '#1c2b3f' : '#fff',
                          color: step === i ? '#fff' : 'var(--sub)',
                          border: step === i ? 'none' : '1px solid var(--line-2)',
                        }}
                      >
                        {i + 1}
                      </span>
                      <span className={`text-[13px] ${step === i ? 'font-extrabold text-[#12161d]' : 'font-semibold text-[var(--sub)]'}`}>{t}</span>
                    </button>
                    {i === 0 && step === 0 && <div className="ml-5 mt-0.5 text-[10.5px] text-[var(--sub-2)]">타 매장 · 넘는 중</div>}
                  </li>
                ))}
              </ol>

              {/* 본문 */}
              <div className="min-w-0 px-4 py-4 sm:px-6 sm:py-5">
                {step === 0 && (
                  <div>
                    <div className="text-[12px] font-bold text-[var(--sub)]">지금 쓰는 안경은 언제 맞추셨나요?</div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {WHEN_OPTIONS.map((w) => (
                        <button
                          key={w}
                          onClick={() => setRx({ ...rx, when: w })}
                          className="focus-ring rounded-full border px-3.5 py-2 text-[12.5px] font-bold transition-colors"
                          style={{ borderColor: rx.when === w ? 'var(--brand)' : 'var(--line-2)', background: rx.when === w ? '#eef4fe' : '#fff', color: rx.when === w ? 'var(--brand)' : '#4a5567' }}
                        >
                          {w}
                        </button>
                      ))}
                    </div>

                    <div className="mt-5 text-[12px] font-bold text-[var(--sub)]">이전 안경 도수 (알고 있으면 입력)</div>
                    <div className="mt-2 grid grid-cols-[44px_repeat(4,minmax(0,1fr))] gap-1.5">
                      <div />
                      {FIELD_ORDER.map((f) => (
                        <div key={f} className="text-center text-[10.5px] font-bold text-[var(--sub-2)]">{FIELD_LABEL[f]}</div>
                      ))}
                      {(['r', 'l'] as const).map((side) => (
                        <div key={side} className="contents">
                          <div className="flex items-center gap-1 text-[11.5px] font-bold text-[var(--sub)]">
                            {side === 'r' ? 'R 오른눈' : 'L 왼눈'}
                          </div>
                          {FIELD_ORDER.map((f) => (
                            <PrevField key={f} side={side} field={f} value={rx.prev[side][f]} onChange={(v) => patchEye(side, { [f]: v } as Partial<RxEye>, 'prev')} />
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {step === 1 && (
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-[13px] font-extrabold text-[#12161d]">현재 도수</div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button onClick={copyRtoL} className="focus-ring inline-flex items-center gap-1 rounded-full border border-[var(--line-2)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--sub)] hover:bg-[#f7f9fc]">
                          <Icon name="right" size={12} /> R → L
                        </button>
                        <button
                          onClick={() => setRx({ ...rx, cur: { l: { ...rx.cur.r }, r: { ...rx.cur.r } } })}
                          className="focus-ring rounded-full border border-[var(--line-2)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--sub)] hover:bg-[#f7f9fc]"
                        >
                          양쪽 같음
                        </button>
                        <button
                          onClick={() => setRx({ ...rx, cur: { r: { ...rx.cur.r }, l: { ...rx.cur.r, axis: null } } })}
                          className="focus-ring rounded-full border border-[var(--line-2)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--sub)] hover:bg-[#f7f9fc]"
                        >
                          축만 따로
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-[46px_repeat(4,minmax(0,1fr))] gap-1.5">
                      <div />
                      {FIELD_ORDER.map((f) => (
                        <div key={f} className="text-center text-[10.5px] font-bold text-[var(--sub-2)]">{FIELD_LABEL[f]}</div>
                      ))}
                      {(['r', 'l'] as const).map((side) => (
                        <div key={side} className="contents">
                          <div className="flex flex-col justify-center text-[11.5px] font-bold leading-tight text-[var(--sub)]">
                            {side === 'r' ? 'R 오른눈' : 'L 왼눈'}
                          </div>
                          {FIELD_ORDER.map((f) => {
                            const active = target.side === side && target.field === f
                            const raw = active && buf !== '' ? buf : null
                            const shown =
                              raw != null
                                ? f === 'axis'
                                  ? raw
                                  : fmtPower(parsePower(raw)) || raw
                                : f === 'axis'
                                  ? eye(side)[f] != null
                                    ? String(eye(side)[f])
                                    : ''
                                  : fmtPower(eye(side)[f])
                            return (
                              <button
                                key={f}
                                onClick={() => {
                                  commit()
                                  setTarget({ side, field: f })
                                }}
                                className="focus-ring flex h-11 items-center justify-center rounded-[10px] border bg-[#f7f8fa] text-[14px] font-bold transition-colors"
                                style={{
                                  borderColor: active ? 'var(--brand)' : 'transparent',
                                  boxShadow: active ? '0 0 0 3px rgba(0,114,239,.12)' : undefined,
                                  color: shown ? '#12161d' : 'var(--sub-2)',
                                  background: active ? '#fff' : '#f7f8fa',
                                }}
                              >
                                {shown || <span className="text-[11px] font-semibold">비어 있음</span>}
                              </button>
                            )
                          })}
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex items-center gap-2 text-[10.5px] font-bold text-[var(--sub-2)]">
                      <Icon name="info" size={12} /> 125 처럼 입력하면 -1.25 로 바뀝니다 · 숫자 키패드로 입력하세요
                    </div>

                    <div className="mt-4 text-[11.5px] font-bold text-[var(--sub)]">프리즘 · 시력</div>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      <MiniField label="PRISM R" value={eye('r').prism} onChange={(v) => patchEye('r', { prism: v })} />
                      <MiniField label="PRISM L" value={eye('l').prism} onChange={(v) => patchEye('l', { prism: v })} />
                      <MiniField label="나안 R" value={null} onChange={() => {}} placeholder="-" />
                      <MiniField label="나안 L" value={null} onChange={() => {}} placeholder="-" />
                    </div>

                    <div className="mt-4 text-[11.5px] font-bold text-[var(--sub)]">테 값 (mm)</div>
                    <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                      <MiniField label="PD" value={rx.test.pd} onChange={(v) => patchTest({ pd: v })} placeholder="63.0" />
                      <MiniField label="OH" value={rx.test.oh} onChange={(v) => patchTest({ oh: v })} placeholder="24.0" />
                      <MiniField label="경사각" value={rx.test.tilt} onChange={(v) => patchTest({ tilt: v })} placeholder="8" />
                      <MiniField label="안면각" value={rx.test.face} onChange={(v) => patchTest({ face: v })} placeholder="5" />
                      <MiniField label="정점간거리" value={rx.test.vd} onChange={(v) => patchTest({ vd: v })} placeholder="12.0" />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div>
                    <div className="text-[13px] font-extrabold text-[#12161d]">입력한 도수 확인</div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {(['r', 'l'] as const).map((side) => {
                        const e = eye(side)
                        const st = stageOf(e.sph)
                        return (
                          <div key={side} className="rounded-[14px] border border-[var(--line)] bg-[#fbfcfe] p-3.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[12px] font-extrabold text-[#22314a]">{side === 'r' ? '오른쪽 눈' : '왼쪽 눈'}</span>
                              <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-[var(--brand)]">{eyeKind(e.sph, e.cyl)}</span>
                            </div>
                            <div className="mono mt-2 text-[22px] font-extrabold tracking-tight text-[#0f1e33]">
                              {fmtPower(e.sph) || '—'} <span className="text-[14px] font-bold text-[var(--sub)]">/</span> {fmtPower(e.cyl) || '—'}
                              <span className="text-[14px] font-bold text-[var(--sub)]"> × {e.axis ?? '—'}</span>
                            </div>
                            <div className="mt-1 text-[11px] text-[var(--sub)]">{st.label} · {astigLabel(e.cyl)}</div>
                          </div>
                        )
                      })}
                    </div>
                    <div className="mt-3 rounded-[12px] bg-[#f1f5fb] px-3.5 py-3 text-[12px] font-bold text-[#22314a]">{summaryLine(rx)}</div>
                  </div>
                )}
              </div>

              {/* 키패드 */}
              <div className="border-t border-[var(--line)] px-4 py-4 lg:border-l lg:border-t-0">
                <div className="rounded-[14px] bg-[#f4f6f9] p-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[var(--sub)]">
                    <span>
                      {target.side === 'r' ? 'R 오른눈' : 'L 왼눈'} · {FIELD_LABEL[target.field]}
                    </span>
                    <span className="mono text-[13px] font-extrabold text-[#12161d]">
                      {(buf
                        ? target.field === 'axis'
                          ? buf
                          : fmtPower(parsePower(buf)) || buf
                        : target.field === 'axis'
                          ? valueOf(target) ?? ''
                          : fmtPower(valueOf(target))) || '비어 있음'}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1.5">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'sign', '0', 'next'].map((k) => (
                      <button
                        key={k}
                        onClick={() => key(k)}
                        className="focus-ring grid h-11 place-items-center rounded-[10px] bg-white text-[15px] font-bold text-[#1c2b3f] shadow-sm hover:bg-[#f7f9fc]"
                        style={k === 'next' ? { background: '#dbe9ff', color: '#0057c4' } : undefined}
                      >
                        {k === 'sign' ? '±' : k === 'next' ? <Icon name="right" size={16} /> : k}
                      </button>
                    ))}
                    <button onClick={() => key('down')} className="focus-ring grid h-10 place-items-center rounded-[10px] bg-white text-[12px] font-bold text-[var(--sub)] shadow-sm">
                      −0.25
                    </button>
                    <button onClick={() => key('back')} className="focus-ring grid h-10 place-items-center rounded-[10px] bg-white text-[var(--sub)] shadow-sm">
                      <Icon name="left" size={15} />
                    </button>
                    <button onClick={() => key('up')} className="focus-ring grid h-10 place-items-center rounded-[10px] bg-white text-[12px] font-bold text-[var(--sub)] shadow-sm">
                      +0.25
                    </button>
                  </div>
                </div>
                <div className="mt-2 text-[10.5px] leading-relaxed text-[var(--sub-2)]">
                  칸을 누르면 그 칸에 입력됩니다. ‘다음(→)’은 다음 칸으로 넘어가고, L 까지 끝나면 확인 단계로 갑니다.
                </div>
              </div>
            </div>

            <footer className="flex items-center justify-between border-t border-[var(--line)] px-4 py-3 sm:px-6">
              <Btn variant="ghost" size="sm" onClick={() => (step === 0 ? setStep(0) : setStep((step - 1) as Step))}>
                <Icon name="left" size={13} /> 이전
              </Btn>
              <Btn
                size="sm"
                onClick={() => {
                  commit()
                  if (step < 2) setStep((step + 1) as Step)
                  else setView('analysis')
                }}
              >
                {step < 2 ? '다음' : '눈 상태 분석'} <Icon name="right" size={13} />
              </Btn>
            </footer>
          </div>
        )}

        {view === 'analysis' && <AnalysisView onBack={() => setView('input')} onNext={() => setView('select')} />}

        {view === 'select' && <SelectView go={go} onBack={() => setView('analysis')} />}
      </div>
    </div>
  )
}

/* ------------------------------ 작은 입력칸 ------------------------------ */

function PrevField({ side, field, value, onChange }: { side: 'r' | 'l'; field: Field; value: number | null; onChange: (v: number | null) => void }) {
  const [text, setText] = useState(value != null ? (field === 'axis' ? String(value) : fmtPower(value)) : '')
  useEffect(() => {
    setText(value != null ? (field === 'axis' ? String(value) : fmtPower(value)) : '')
  }, [value, field])
  return (
    <input
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => onChange(field === 'axis' ? parseAxis(text) : parsePower(text))}
      inputMode="text"
      aria-label={`${side} ${field} 이전 도수`}
      className="mono h-9 w-full rounded-[9px] border-none bg-[#f4f6f9] px-1 text-center text-[12.5px] font-bold text-[#12161d] outline-none focus:bg-white focus:ring-2 focus:ring-[rgba(0,114,239,.2)]"
    />
  )
}

function MiniField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: number | null
  onChange: (v: number | null) => void
  placeholder?: string
}) {
  const [text, setText] = useState(value != null ? String(value) : '')
  return (
    <label className="block">
      <span className="text-[10px] font-bold text-[var(--sub-2)]">{label}</span>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => onChange(text.trim() ? Number(text.replace(/[^0-9.]/g, '')) : null)}
        placeholder={placeholder}
        inputMode="decimal"
        className="mono mt-0.5 h-9 w-full rounded-[9px] border border-[var(--line-2)] bg-white px-2 text-[12.5px] font-bold outline-none focus:border-[var(--brand)]"
      />
    </label>
  )
}

/* ------------------------------ 눈 상태 분석 ------------------------------ */

type SceneKey = 'street' | 'night' | 'office'

const SCENES: Record<SceneKey, { src: string; label: string }> = {
  street: { src: 'images/skyline.jpg', label: '길거리' },
  night: { src: 'images/drive-night.jpg', label: '야간 운전' },
  office: { src: 'images/office-room.jpg', label: '사무실' },
}

function AnalysisView({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  const { rx } = useConsult()
  const [scene, setScene] = useState<SceneKey>('street')
  const [side, setSide] = useState<'r' | 'l'>('r')
  const [full, setFull] = useState(false)

  const e = rx.cur[side]
  const st = stageOf(e.sph)
  const power = Math.abs(e.sph ?? 0) + Math.abs(e.cyl ?? 0) * 0.6
  const k = Math.min(1.9, power / 3)

  const before: ScenePreset = {
    veiling: 0.16 + k * 0.16,
    bloomStrength: scene === 'night' ? 1.5 + k : 0.5 + k * 0.5,
    bloomThreshold: 0.6 - k * 0.15,
    soften: { amount: 0.45 + k * 0.4, radius: 2.4 + k * 4.6 },
  } as ScenePreset

  const after: ScenePreset = {
    contrast: 1.12,
    saturate: 1.04,
    sharpen: { amount: 0.45, radius: 1.7 },
    gamma: scene === 'night' ? 1.06 : 1,
  }

  const render = (p: ScenePreset) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const out = applyLens(lensBase(img, W, H), p)
    ctx.drawImage(out, 0, 0, W, H)
  }

  return (
    <div className="mt-3 overflow-hidden rounded-[20px] border border-[var(--line)] bg-white shadow-[0_20px_60px_-40px_rgba(16,20,28,.55)]">
      <header className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 sm:px-6">
        <h2 className="text-[17px] font-extrabold tracking-tight">눈 상태 분석 결과</h2>
        <button onClick={onBack} className="grid h-8 w-8 place-items-center rounded-full bg-[#f1f3f6] text-[var(--sub)]" aria-label="닫기">
          <Icon name="close" size={15} />
        </button>
      </header>

      <div className="grid gap-4 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="rounded-[16px] border border-[var(--line)] p-4">
          <div className="flex items-center justify-between">
            <div className="flex gap-1">
              <span className="rounded-full bg-[#1c2b3f] px-2.5 py-1 text-[11px] font-bold text-white">{eyeKind(rx.cur.r.sph, rx.cur.r.cyl)}</span>
              <span className="rounded-full bg-[#f1f3f6] px-2.5 py-1 text-[11px] font-bold text-[var(--sub)]">{astigLabel(rx.cur.r.cyl)}</span>
            </div>
            <Seg value={side} options={[{ value: 'r', label: '오른눈' }, { value: 'l', label: '왼눈' }]} onChange={setSide} />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {(['r', 'l'] as const).map((s) => {
              const ee = rx.cur[s]
              const ss = stageOf(ee.sph)
              return (
                <div key={s} className="rounded-[12px] bg-[#f7f9fc] p-3">
                  <div className="text-[11.5px] font-bold text-[var(--sub)]">{s === 'r' ? '오른쪽 눈' : '왼쪽 눈'}</div>
                  <div className="mt-1 text-[17px] font-extrabold tracking-tight text-[#12161d]">
                    {eyeKind(ee.sph, ee.cyl)} {ss.step === 1 ? '' : `${ss.step}단계`}
                  </div>
                  <StageLegend stage={ss} />
                  <div className="mono mt-1.5 text-[11px] text-[var(--sub)]">S {fmtPower(ee.sph) || '—'} / C {fmtPower(ee.cyl) || '—'} × {ee.axis ?? '—'}</div>
                </div>
              )
            })}
          </div>

          <div className="mt-4 rounded-[12px] border border-[var(--line)] p-3">
            <div className="flex items-center justify-between text-[11px] font-bold text-[var(--sub)]">
              <span>굴절력 추이</span>
              <span className="text-[var(--sub-2)]">이전 → 현재</span>
            </div>
            <SphereChart side={side} prev={rx.prev[side].sph} cur={rx.cur[side].sph} />
          </div>

          <div className="mt-3 flex items-center gap-3 rounded-[12px] bg-[#fbfcfe] p-2.5">
            <img src={asset('images/myopia-eye.jpg')} alt="근시 안구 단면" className="h-[74px] w-[110px] rounded-[8px] object-cover" />
            <div className="text-[11px] leading-relaxed text-[var(--sub)]">
              {e.sph != null && e.sph < 0
                ? '근시 : 초점이 망막 앞에 맺혀 먼 곳이 흐립니다. 도수가 높을수록 안경 가장자리 왜곡과 두께가 함께 커집니다.'
                : '원시 : 초점이 망막 뒤에 맺혀 가까운 곳이 흐립니다. 가까운 작업에서 눈이 쉽게 피로해집니다.'}
            </div>
          </div>
        </div>

        <div className="rounded-[16px] border border-[var(--line)] p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(SCENES) as SceneKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setScene(key)}
                className="focus-ring rounded-full border px-3 py-1.5 text-[11.5px] font-bold transition-colors"
                style={{ borderColor: scene === key ? 'var(--brand)' : 'var(--line-2)', background: scene === key ? '#eef4fe' : '#fff', color: scene === key ? 'var(--brand)' : '#4a5567' }}
              >
                {SCENES[key].label}
              </button>
            ))}
            <div className="ml-auto flex gap-1">
              <button onClick={() => setSide(side === 'r' ? 'l' : 'r')} className="focus-ring rounded-full border border-[var(--line-2)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--sub)]">
                {side === 'r' ? 'R' : 'L'}
              </button>
              <button onClick={() => setFull((v) => !v)} className="focus-ring rounded-full border border-[var(--line-2)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--sub)]">
                전체 화면
              </button>
            </div>
          </div>

          <div className={full ? 'fixed inset-3 z-[80] overflow-hidden rounded-[18px] bg-[#0b1220] p-2' : 'mt-3'}>
            <SplitStage
              before={<SceneCanvas src={SCENES[scene].src} render={render(before)} version={`b-${scene}-${k}`} />}
              after={<SceneCanvas src={SCENES[scene].src} render={render(after)} version={`a-${scene}`} />}
              beforeLabel="교정 전"
              afterLabel="교정 후"
              aspect={full ? 16 / 10 : 4 / 3}
              maxVh={full ? 78 : 50}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[10.5px] text-[var(--sub-2)]">
            <span>도수 {fmtPower(e.sph) || '—'} 기준 흐림 시뮬레이션 · 좌우로 밀어 비교</span>
            <span>{SCENES[scene].label} · {side === 'r' ? '오른눈' : '왼눈'}</span>
          </div>
        </div>
      </div>

      <footer className="flex items-center justify-between border-t border-[var(--line)] px-4 py-3 sm:px-6">
        <Btn variant="ghost" size="sm" onClick={onBack}>
          <Icon name="left" size={13} /> 다시 입력
        </Btn>
        <div className="flex gap-2">
          <Btn size="sm" onClick={onNext}>
            추천 렌즈 보기 <Icon name="right" size={13} />
          </Btn>
        </div>
      </footer>
    </div>
  )
}

function SphereChart({ side, prev, cur }: { side: 'r' | 'l'; prev: number | null; cur: number | null }) {
  const top = 1
  const bottom = -9
  const toY = (v: number) => 8 + ((top - v) / (top - bottom)) * 58
  return (
    <svg viewBox="0 0 220 78" className="mt-1 w-full" role="img" aria-label={`${side} 구면 도수 추이`}>
      {[-2, -4, -6, -8].map((t) => (
        <g key={t}>
          <line x1="34" x2="212" y1={toY(t)} y2={toY(t)} stroke="#eef1f5" strokeWidth="1" />
          <text x="28" y={toY(t) + 3} textAnchor="end" fontSize="8" fill="#9aa3b0">{t.toFixed(1)}</text>
        </g>
      ))}
      <line x1="34" x2="212" y1={toY(0)} y2={toY(0)} stroke="#dfe4ea" strokeDasharray="3 3" />
      {[prev, cur].map((v, i) => {
        if (v == null) return null
        const x = 78 + i * 92
        return (
          <g key={i}>
            <circle cx={x} cy={toY(v)} r="4.5" fill={i === 1 ? '#0072ef' : '#fff'} stroke="#0072ef" strokeWidth="2" />
            <text x={x} y={toY(v) - 9} textAnchor="middle" fontSize="9" fontWeight="700" fill={i === 1 ? '#0057c4' : '#7b8494'}>
              {v.toFixed(2)}
            </text>
          </g>
        )
      })}
      {prev != null && cur != null && (
        <line x1="78" y1={toY(prev)} x2="170" y2={toY(cur)} stroke="#9dc4f2" strokeWidth="1.6" strokeDasharray="4 3" />
      )}
      <text x="78" y="74" textAnchor="middle" fontSize="8.5" fill="#9aa3b0">이전</text>
      <text x="170" y="74" textAnchor="middle" fontSize="8.5" fill="#9aa3b0">현재</text>
    </svg>
  )
}

/* -------------------------------- 렌즈 선택 ------------------------------- */

function SelectView({ go, onBack }: { go: (p: string) => void; onBack: () => void }) {
  const cards = useMemo(
    () => [
      { key: 'single', label: '단초점', lead: '먼 곳·한 가지 용도', desc: '일반 · 변색 · 착색 · 선글라스 · 주문RX · 프리즘', icon: 'target', cat: 'single-general' },
      { key: 'function', label: '기능성', lead: '근시억제 · 피로완화 · 드라이브 · 오피스', desc: '생활 장면에 맞춘 설계', icon: 'sparkle', cat: 'func-fatigue' },
      { key: 'progressive', label: '다초점', lead: '먼 곳부터 가까운 곳까지 한 쌍', desc: '브랜드별 누진 라인업 비교', icon: 'layers', cat: 'prog-general' },
    ],
    [],
  )
  return (
    <div className="mt-3 overflow-hidden rounded-[20px] border border-[var(--line)] bg-white p-4 shadow-[0_20px_60px_-40px_rgba(16,20,28,.55)] sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[18px] font-extrabold tracking-tight">어떤 렌즈를 찾으시나요?</h2>
          <p className="mt-1 text-[12px] text-[var(--sub)]">상담한 도수를 기준으로 바로 가격표를 비교합니다.</p>
        </div>
        <button onClick={onBack} className="focus-ring text-[11.5px] font-bold text-[var(--sub)] hover:text-[var(--brand)]">눈 상태 분석</button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <button
            key={c.key}
            onClick={() => go(`#/matrix?cat=${c.cat}`)}
            className="focus-ring group flex min-h-[190px] flex-col justify-between rounded-[16px] border border-[var(--line-2)] bg-white p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#8dbcf5] hover:shadow-[0_18px_40px_-26px_rgba(0,114,239,.5)]"
          >
            <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[#eef4fe] text-[var(--brand)]">
              <Icon name={c.icon} size={21} />
            </span>
            <span>
              <span className="block text-[17px] font-extrabold tracking-tight">{c.label}</span>
              <span className="mt-1 block text-[11.5px] leading-relaxed text-[var(--sub)]">{c.lead}</span>
              <span className="mt-1 block text-[10.5px] text-[var(--sub-2)]">{c.desc}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
