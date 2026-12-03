import { useEffect, useMemo, useRef, useState } from 'react'
import { asset } from '../lib/asset'
import { useImage } from '../lib/hooks'
import { applyLens, lensBase, makeCanvas, meanLuma, renderLensPair, ScenePreset, tint } from '../lib/imaging'
import { ModuleMeta } from '../lib/modules'
import { ModuleFrame } from '../components/ModuleFrame'
import { SplitStage } from '../components/SplitStage'
import { Icon, Seg, Stat } from '../components/ui'

const W = 1280
const H = 720

type Env = 'indoor' | 'cloudy' | 'shade' | 'noon'

const ENVS: {
  key: Env
  label: string
  uv: string
  density: number
  glare: number
  file: string
  caption: string
}[] = [
  {
    key: 'indoor',
    label: '실내',
    uv: '자외선 0%',
    density: 0,
    glare: 0.12,
    file: 'images/indoor-day.jpg',
    caption: '실내 · 자외선이 없으면 렌즈는 다시 투명해집니다',
  },
  {
    key: 'cloudy',
    label: '흐린 날',
    uv: '자외선 30%',
    density: 0.32,
    glare: 0.42,
    file: 'images/sunny-street.jpg',
    caption: '흐린 날 야외 · 은은하게 물드는 정도',
  },
  {
    key: 'shade',
    label: '그늘·차양',
    uv: '자외선 55%',
    density: 0.55,
    glare: 0.62,
    file: 'images/sunny-street.jpg',
    caption: '건물 그늘·차양 아래 · 중간 농도',
  },
  {
    key: 'noon',
    label: '맑은 한낮',
    uv: '자외선 85%',
    density: 0.85,
    glare: 1,
    file: 'images/sunny-street.jpg',
    caption: '맑은 한낮 직사광 · 가장 진하게 물드는 상태',
  },
]

type Tint = 'gray' | 'brown' | 'green'

const TINTS: { key: Tint; label: string; swatch: string; mul: [number, number, number]; note: string }[] = [
  { key: 'gray', label: '그레이', swatch: '#7c8288', mul: [0.5, 0.52, 0.55], note: '색 왜곡이 가장 적음 · 사진·운전' },
  { key: 'brown', label: '브라운', swatch: '#7d5a3a', mul: [0.56, 0.45, 0.33], note: '따뜻하고 대비가 살아남 · 흐린 날' },
  { key: 'green', label: '그린', swatch: '#4f6b52', mul: [0.42, 0.53, 0.42], note: '눈이 편안한 느낌 · 장시간 야외' },
]

function clipRatio(c: HTMLCanvasElement): number {
  const s = makeCanvas(200, Math.max(1, Math.round((c.height / c.width) * 200)))
  s.ctx.drawImage(c, 0, 0, s.c.width, s.c.height)
  const d = s.ctx.getImageData(0, 0, s.c.width, s.c.height).data
  let n = 0
  let hot = 0
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]
    if (l > 243) hot++
    n++
  }
  return n ? hot / n : 0
}

export default function PhotochromicLens({ meta, go }: { meta: ModuleMeta; go: (p: string) => void }) {
  const [env, setEnv] = useState<Env>('noon')
  const [tone, setTone] = useState<Tint>('gray')
  const conf = ENVS.find((e) => e.key === env)!
  const color = TINTS.find((t) => t.key === tone)!
  const img = useImage(asset(conf.file))
  const aRef = useRef<HTMLCanvasElement>(null)
  const bRef = useRef<HTMLCanvasElement>(null)
  const [m, setM] = useState({ transmit: 0, glare: 0, clipA: 0, clipB: 0 })

  const p = useMemo(() => {
    const g = conf.glare
    // 일반 투명 렌즈: 강한 햇빛이 그대로 들어와 하이라이트가 타 버리고 눈이 부심
    const clear: ScenePreset = {
      brightness: 1.04 + 0.04 * g,
      contrast: 0.9 + 0.04 * (1 - g),
      saturate: 1.04,
      bloomThreshold: 0.5,
      bloomRadius: 26 + 10 * g,
      bloomStrength: 1.0 * (0.35 + 0.65 * g),
      bloomTint: '255,247,232',
      veiling: 0.02 + 0.1 * g,
      veilingColor: '255,246,230',
      warmWash: 0.04 * g,
      lights:
        g > 0.2
          ? [
              { x: 0.47, y: 0.06, r: 0.3 + 0.1 * g, s: 0.5 * g, rays: 6, color: '255,244,214' },
              { x: 0.52, y: 0.32, r: 0.12, s: 0.25 * g, rays: 0, color: '255,236,200' },
            ]
          : [],
    }

    // 변색 렌즈: 농도만큼 빛을 걸러 눈부심을 낮추고, 대비는 유지
    const photo: ScenePreset = {
      brightness: 1.02,
      contrast: 1.08,
      saturate: 0.99,
      bloomThreshold: 0.9,
      bloomRadius: 8,
      bloomStrength: 0.18 + 0.3 * (1 - conf.density),
      bloomTint: '255,250,238',
      veiling: 0.004,
      lights:
        g > 0.2
          ? [{ x: 0.47, y: 0.06, r: 0.16, s: 0.1 * g * (1 - conf.density), rays: 3, color: '255,246,220' }]
          : [],
    } as ScenePreset

    return { clear, photo }
  }, [conf])

  useEffect(() => {
    if (!img) return
    const a = aRef.current
    const b = bRef.current
    if (!a || !b) return
    for (const c of [a, b]) {
      c.width = W
      c.height = H
    }
    // 같은 사진 한 장에서 두 렌즈를 만든 뒤, 변색 렌즈 쪽에만 착색을 입힌다
    const base = lensBase(img, W, H)
    const clearC = applyLens(base, p.clear)
    const d = conf.density
    // 자외선이 없으면 두 렌즈는 같다 — 실내에서는 좌우가 똑같이 투명하다
    let photoC = clearC
    if (d > 0.01) {
      photoC = applyLens(base, p.photo)
      const [r, gg, bb] = color.mul
      photoC = tint(photoC, [1 - d * (1 - r), 1 - d * (1 - gg), 1 - d * (1 - bb)], 0)
    }
    a.getContext('2d')!.drawImage(clearC, 0, 0)
    b.getContext('2d')!.drawImage(photoC, 0, 0)
    setM({
      transmit: meanLuma(photoC) / Math.max(0.001, meanLuma(clearC)),
      glare: 1 - clipRatio(photoC) / Math.max(0.0001, clipRatio(clearC) || 0.0001),
      clipA: clipRatio(clearC) * 100,
      clipB: clipRatio(photoC) * 100,
    })
  }, [img, p, conf, color])

  return (
    <ModuleFrame
      meta={meta}
      go={go}
      keyLine="실내에서는 그냥 안경, 문을 나서면 25초 만에 선글라스. 들어오면 2분 이내로 다시 투명해집니다."
      summary={{
        point: '자외선을 받으면 스스로 진해지는 렌즈 — 선글라스 대신 한 켤레.',
        who: '낮 야외·운전이 잦고 선글라스 챙기기가 번거로운 분',
        caution: '고온·차 안에서는 착색이 약해짐',
      }}
      notes={[
        {
          title: '고객에게 이렇게',
          lines: [
            '“자외선을 받으면 렌즈 안의 색소가 스스로 진해져, 선글라스를 따로 챙기지 않아도 눈부심이 줄어요.”',
            '“실내로 들어오면 자외선이 없어지니까 다시 투명하게 돌아옵니다.”',
          ],
        },
        {
          title: '이런 분께 권합니다',
          lines: ['낮에 야외 활동·운전이 잦은 분', '선글라스를 따로 챙기기 번거로운 분', '실내·실외를 자주 오가는 분'],
        },
        {
          title: '제품 사양으로 말하면',
          lines: [
            '트랜지션스 Gen S 기준: 자외선 노출 25초에 선글라스(카테고리 3) 농도, 실내 복귀는 2분 이내.',
            '자외선 100% 차단, 블루바이올렛 실외 최대 85%·실내 최대 32% 필터. 8가지 컬러 라인업.',
            '온도가 높거나 자외선 차단 유리 너머(차 안)에서는 농도가 낮아집니다.',
          ],
        },
        {
          title: '꼭 짚어 주세요',
          lines: [
            '변색은 온도에 영향을 받습니다. 여름철 뜨거운 차 안·한여름에는 진해지는 정도가 조금 약해질 수 있습니다.',
            '자외선 차단 유리를 쓴 차 안에서는 변색이 약합니다. 운전용은 전용 변색 제품으로 안내해 주세요.',
          ],
        },
      ]}
    >
      <SplitStage
        before={<canvas ref={aRef} className="h-full w-full" style={{ display: 'block' }} />}
        after={<canvas ref={bRef} className="h-full w-full" style={{ display: 'block' }} />}
        beforeLabel="일반 투명 렌즈"
        afterLabel={`변색 렌즈 · ${color.label}`}
        focusHint="좌우로 밀어 눈부심과 시야 편안함을 비교하세요"
        footnote={`${conf.caption} · 같은 사진에서 렌즈 효과만 바꿔 비교`}
      />

      <div className="card mt-4 p-4 md:p-5">
        <div className="grid gap-5 md:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4">
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[12.5px] font-semibold text-[var(--sub)]">자외선 환경</span>
                <span className="text-[11.5px] text-[var(--sub-2)]">{conf.uv} · 착색 {Math.round(conf.density * 100)}%</span>
              </div>
              <Seg
                ariaLabel="자외선 환경"
                value={env}
                onChange={setEnv}
                options={ENVS.map((e) => ({ value: e.key, label: e.label }))}
              />
            </div>
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-[12.5px] font-semibold text-[var(--sub)]">변색 컬러</span>
                <span className="text-[11.5px] text-[var(--sub-2)]">{color.note}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {TINTS.map((t) => {
                  const on = t.key === tone
                  return (
                    <button
                      key={t.key}
                      onClick={() => setTone(t.key)}
                      aria-pressed={on}
                      className={
                        'flex items-center gap-2 rounded-xl border px-3 py-2 text-[12.5px] font-semibold transition-colors ' +
                        (on
                          ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]'
                          : 'border-[var(--line-strong)] text-[var(--sub)] hover:border-[var(--ink)] hover:text-[var(--ink)]')
                      }
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/10"
                        style={{ background: t.swatch }}
                      />
                      {t.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-x-6 gap-y-3 border-t border-[var(--line)] pt-4 md:flex-col md:items-start md:border-l md:border-t-0 md:pl-5 md:pt-0">
            <Stat
              label="빛 투과율"
              value={m.transmit ? Math.round(m.transmit * 100) : '–'}
              unit={m.transmit ? '%' : undefined}
              hint="일반 렌즈 = 100%"
            />
            <Stat
              label="눈부심 영역"
              value={m.transmit ? m.clipB.toFixed(1) : '–'}
              unit={m.transmit ? '%' : undefined}
              hint={m.transmit ? `일반 렌즈 ${m.clipA.toFixed(1)}%` : '타 버린 밝은 영역'}
            />
            <div className="min-w-[150px] flex-1 md:w-full">
              <div className="mb-1 flex justify-between text-[11.5px] font-semibold text-[var(--sub-2)]">
                <span>착색 농도</span>
                <span className="tabular">{Math.round(conf.density * 100)}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full border border-[var(--line)] bg-[var(--surface-2)]">
                <div
                  className="h-full rounded-full transition-[width] duration-300"
                  style={{ width: `${conf.density * 100}%`, background: color.swatch }}
                />
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-[var(--surface-2)] px-3.5 py-2.5 text-[11.5px] leading-relaxed text-[var(--sub)]">
          <Icon name="info" size={14} className="mt-[2px] shrink-0 opacity-70" />
          <span>
            실내를 고르면 착색이 0%가 되어 좌우가 똑같이 투명해집니다. 그래서 “실내에서는 그냥 안경, 밖에 나가면 선글라스”를 한 번에
            보여 줄 수 있습니다. <span className="text-[var(--sub-2)]">(사양 예: 트랜지션스 Gen S — 25초 변색 / 2분 이내 탈색 / 자외선 100% 차단)</span>
          </span>
        </div>
      </div>
    </ModuleFrame>
  )
}
