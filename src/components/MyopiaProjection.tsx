import { useMemo, useState } from 'react'

/**
 * 소아 근시억제 17세 예상 도수 시뮬레이터.
 * 17세에 성장이 멈춘다는 전제로, 지금 나이·현재 도수에서 17세 도수를 계산합니다.
 * 성장 배수는 7세 -0.50D 시작 시 미처방 -5.88D / 처방 -2.65D, 8세 -5.18D / -2.37D,
 * 13세 -2.42D / -1.27D, 15세 -1.48D / -0.89D가 되도록 잡은 기준값을 선형 보간합니다.
 */
const U_RATIO: Record<number, number> = { 6: 12.8, 7: 11.76, 8: 10.36, 9: 9.2, 10: 8.1, 11: 7.1, 12: 6.2, 13: 4.84, 14: 3.9, 15: 2.96, 16: 1.8, 17: 1 }
const T_RATIO: Record<number, number> = { 6: 5.9, 7: 5.3, 8: 4.74, 9: 4.3, 10: 3.9, 11: 3.3, 12: 2.9, 13: 2.54, 14: 2.15, 15: 1.78, 16: 1.3, 17: 1 }

const interp = (table: Record<number, number>, age: number) => {
  const a = Math.max(6, Math.min(16, age))
  const lo = Math.floor(a)
  const hi = Math.min(17, lo + 1)
  const t = a - lo
  return table[lo] * (1 - t) + table[hi] * t
}

const W = 520
const H = 240
const PAD = { l: 44, r: 14, t: 16, b: 26 }
const Y_MAX = 8 // 0 ~ -8.00D
const X_MIN = 6
const X_MAX = 17

const xOf = (age: number) => PAD.l + ((age - X_MIN) / (X_MAX - X_MIN)) * (W - PAD.l - PAD.r)
const yOf = (d: number) => PAD.t + (Math.min(Y_MAX, Math.abs(d)) / Y_MAX) * (H - PAD.t - PAD.b)

export default function MyopiaProjection() {
  const [age, setAge] = useState(7)
  const [rx, setRx] = useState(0.5)

  const data = useMemo(() => {
    const uFinal = -rx * interp(U_RATIO, age) // 17세 미처방
    const tFinal = -rx * interp(T_RATIO, age) // 17세 처방
    const span = 17 - age
    const curve = (final: number) =>
      Array.from({ length: 24 }, (_, i) => {
        const a = age + (span * i) / 23
        const u = span === 0 ? 1 : (a - age) / span
        const eased = 1 - Math.pow(1 - u, 1.45)
        return { age: a, d: -rx + (final + rx) * eased }
      })
    return { uFinal, tFinal, u: curve(uFinal), t: curve(tFinal) }
  }, [age, rx])

  const band = (curve: { age: number; d: number }[], spread: number) =>
    curve.map((p) => `${xOf(p.age)},${yOf(p.d + spread)}`).concat(
      [...curve].reverse().map((p) => `${xOf(p.age)},${yOf(p.d - spread)}`),
    ).join(' ')

  const line = (curve: { age: number; d: number }[]) => curve.map((p) => `${xOf(p.age)},${yOf(p.d)}`).join(' ')
  const inhibit = Math.round((1 - Math.abs(data.tFinal) / Math.abs(data.uFinal)) * 100)

  return (
    <div className="rounded-[16px] border border-[var(--line)] bg-white p-3.5 sm:p-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="text-[10px] font-extrabold tracking-[0.14em] text-[var(--sub-2)]">MYOPIA CONTROL SIMULATOR</div>
          <div className="mt-0.5 text-[15px] font-extrabold tracking-tight">17세 예상 도수</div>
        </div>
        <div className="text-[10.5px] font-semibold text-[var(--sub-2)]">성장이 멈추는 17세까지</div>
      </div>

      <div className="mt-2.5 grid gap-3 lg:grid-cols-[1fr_180px]">
        <div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="나이별 예상 도수 그래프">
            {[0, -2, -4, -6, -8].map((d) => (
              <g key={d}>
                <line x1={PAD.l} y1={yOf(d)} x2={W - PAD.r} y2={yOf(d)} stroke="#e7eaef" strokeWidth="1" />
                <text x={PAD.l - 6} y={yOf(d) + 3.5} fontSize="9.5" textAnchor="end" fill="#8b94a1" fontWeight="700">
                  {d === 0 ? '0.00' : `${d.toFixed(2)}D`}
                </text>
              </g>
            ))}
            {Array.from({ length: X_MAX - X_MIN + 1 }, (_, i) => X_MIN + i).filter((a) => a % 2 === 1 || a === 17).map((a) => (
              <text key={a} x={xOf(a)} y={H - 8} fontSize="9.5" textAnchor="middle" fill="#8b94a1" fontWeight="700">
                {a}
              </text>
            ))}
            <polygon points={band(data.u, 0.28)} fill="#ef4444" opacity="0.14" />
            <polygon points={band(data.t, 0.2)} fill="#16a34a" opacity="0.16" />
            <polyline points={line(data.u)} fill="none" stroke="#ef4444" strokeWidth="2.4" strokeLinecap="round" />
            <polyline points={line(data.t)} fill="none" stroke="#16a34a" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx={xOf(age)} cy={yOf(-rx)} r="4" fill="#111827" />
            <text x={xOf(age) + 7} y={yOf(-rx) - 6} fontSize="9.5" fontWeight="800" fill="#111827">
              지금 {rx.toFixed(2)}D
            </text>
            <text x={xOf(17) - 4} y={yOf(data.uFinal) - 6} fontSize="9.5" fontWeight="800" fill="#ef4444" textAnchor="end">
              {data.uFinal.toFixed(2)}D
            </text>
            <text x={xOf(17) - 4} y={yOf(data.tFinal) - 6} fontSize="9.5" fontWeight="800" fill="#16a34a" textAnchor="end">
              {data.tFinal.toFixed(2)}D
            </text>
          </svg>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] font-bold text-[var(--sub)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#ef4444]" /> 미처방
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#16a34a]" /> 근시억제렌즈 처방 (2년 임상 평균 67% 억제)
            </span>
          </div>
        </div>

        <div className="grid gap-1.5 content-start">
          <div className="rounded-[10px] bg-[#fef2f2] px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold text-[#b91c1c]">미처방</div>
            <div className="mono text-[17px] font-extrabold leading-tight text-[#b91c1c]">{data.uFinal.toFixed(2)}D</div>
          </div>
          <div className="rounded-[10px] bg-[#f0fdf4] px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold text-[#15803d]">근시억제 처방</div>
            <div className="mono text-[17px] font-extrabold leading-tight text-[#15803d]">{data.tFinal.toFixed(2)}D</div>
          </div>
          <div className="rounded-[10px] bg-[var(--card-2)] px-2.5 py-2">
            <div className="text-[9.5px] font-extrabold text-[var(--sub-2)]">억제 효과</div>
            <div className="mono text-[17px] font-extrabold leading-tight text-[var(--ink)]">{inhibit}%</div>
          </div>
        </div>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <label className="block">
          <span className="flex items-baseline justify-between text-[10.5px] font-extrabold text-[var(--sub)]">
            아이 현재 나이 <b className="mono text-[12px] text-[var(--brand)]">{age}세</b>
          </span>
          <input
            type="range"
            min={6}
            max={16}
            step={1}
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            className="mt-1 w-full accent-[var(--brand)]"
            aria-label="아이 현재 나이"
          />
        </label>
        <label className="block">
          <span className="flex items-baseline justify-between text-[10.5px] font-extrabold text-[var(--sub)]">
            현재 도수 <b className="mono text-[12px] text-[var(--brand)]">-{rx.toFixed(2)}D</b>
          </span>
          <input
            type="range"
            min={0.5}
            max={5}
            step={0.25}
            value={rx}
            onChange={(e) => setRx(Number(e.target.value))}
            className="mt-1 w-full accent-[var(--brand)]"
            aria-label="현재 도수"
          />
        </label>
      </div>
      <p className="mt-1.5 text-[9.5px] leading-relaxed text-[var(--sub-2)]">
        * 에실로 스텔리스트 공식: 매일 12시간 이상 착용·2년 임상 평균 67% 억제(미국 6~12세 2년 임상은 71%). 이 그래프는 그 억제율을 참고한 예상 곡선이며, 실제 진행은 유전·근거리 사용 시간·조도·착용 시간에 따라 달라집니다.
      </p>
    </div>
  )
}
