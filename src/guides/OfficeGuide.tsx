import { useState } from 'react'
import { SceneCanvas, SplitStage } from '../components/Scene'
import { GuideShell } from '../components/GuideShell'
import { applyLens, lensBase, makeCanvas } from '../lib/imaging'
import { Seg } from '../ui'
import { asset } from '../lib/asset'

type Mode = 'room' | 'near'

export default function OfficeGuide({ go }: { go: (p: string) => void }) {
  const [mode, setMode] = useState<Mode>('room')

  const render = (kind: 'progressive' | Mode) => (ctx: CanvasRenderingContext2D, W: number, H: number, img: HTMLImageElement) => {
    const base = applyLens(lensBase(img, W, H), { contrast: 1.04, saturate: 1.02, brightness: 1.02 })
    ctx.drawImage(base, 0, 0)

    const blur = (strength: number) => {
      const b = makeCanvas(W, H)
      b.ctx.filter = `blur(${Math.max(1, W * strength)}px)`
      b.ctx.drawImage(base, 0, 0)
      b.ctx.filter = 'none'
      return b
    }

    const maskBand = (y0: number, y1: number, feather: number) => {
      const m = makeCanvas(W, H)
      const g = m.ctx.createLinearGradient(0, H * y0, 0, H * y1)
      g.addColorStop(0, 'rgba(0,0,0,0)')
      g.addColorStop(feather, 'rgba(0,0,0,1)')
      g.addColorStop(1 - feather, 'rgba(0,0,0,1)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      m.ctx.fillStyle = g
      m.ctx.fillRect(0, H * y0, W, H * (y1 - y0))
      return m
    }

    if (kind === 'progressive') {
      // 모니터가 중간거리 구역에 걸려 살짝 흐려지고, 목을 젖혀야 맞는 상황
      const b = blur(0.012)
      const m = maskBand(0.3, 0.62, 0.22)
      b.ctx.globalCompositeOperation = 'destination-in'
      b.ctx.drawImage(m.c, 0, 0)
      ctx.globalAlpha = 0.88
      ctx.drawImage(b.c, 0, 0)
      ctx.globalAlpha = 1
    } else if (kind === 'room') {
      // 4m 밖(창가·복도)은 흐리고, 책상 위는 선명
      const b = blur(0.016)
      const m = makeCanvas(W, H)
      const g = m.ctx.createLinearGradient(0, 0, 0, H * 0.42)
      g.addColorStop(0, 'rgba(0,0,0,1)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      m.ctx.fillStyle = g
      m.ctx.fillRect(0, 0, W, H * 0.42)
      b.ctx.globalCompositeOperation = 'destination-in'
      b.ctx.drawImage(m.c, 0, 0)
      ctx.globalAlpha = 0.9
      ctx.drawImage(b.c, 0, 0)
      ctx.globalAlpha = 1
    } else {
      // 1m 안쪽(문서·키보드)만 선명, 그 밖은 흐림
      const b = blur(0.02)
      const m = makeCanvas(W, H)
      const g = m.ctx.createLinearGradient(0, H * 0.5, 0, H * 0.78)
      g.addColorStop(0, 'rgba(0,0,0,1)')
      g.addColorStop(0.4, 'rgba(0,0,0,0.9)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      m.ctx.fillStyle = g
      m.ctx.fillRect(0, 0, W, H)
      b.ctx.globalCompositeOperation = 'destination-in'
      b.ctx.drawImage(m.c, 0, 0)
      ctx.globalAlpha = 0.9
      ctx.drawImage(b.c, 0, 0)
      ctx.globalAlpha = 1
    }

    // distance guides
    const rows = [
      { y: 0.16, label: '4m · 회의실·창가' },
      { y: 0.44, label: '2m · 모니터' },
      { y: 0.72, label: '1m · 문서' },
    ]
    ctx.save()
    ctx.font = `700 ${Math.round(W * 0.0125)}px -apple-system, "Apple SD Gothic Neo", system-ui, sans-serif`
    for (const r of rows) {
      ctx.strokeStyle = 'rgba(255,255,255,.22)'
      ctx.setLineDash([4, 6])
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, H * r.y)
      ctx.lineTo(W, H * r.y)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,.72)'
      ctx.fillText(r.label, W * 0.02, H * r.y - 6)
    }
    ctx.restore()
  }

  return (
    <GuideShell
      id="office"
      go={go}
      scene={
        <div className="relative">
          <SplitStage
            before={<SceneCanvas src={asset('images/office-night.jpg')} render={render('progressive')} version="prog" />}
            after={<SceneCanvas src={asset('images/office-night.jpg')} render={render(mode)} version={mode} />}
            beforeLabel="누진다초점"
            afterLabel={mode === 'room' ? '오피스 Room' : '오피스 Near'}
            footnote={mode === 'room' ? '책상 위 4m까지 한 초점으로, 모니터를 볼 때 목을 젖히지 않습니다.' : '1m 안쪽 문서·키보드에 맞춘 설계. 그 밖은 흐려집니다.'}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
            <div className="mt-2 flex items-center gap-2 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#7dd3fc]" />
              {mode === 'room' ? '모니터·회의실까지 한 켤레' : '문서·독서 전용'}
            </div>
          </div>
          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-col gap-1.5">
            <span className="rounded-full bg-black/60 px-2.5 py-1 text-[10.5px] font-bold text-white backdrop-blur">
              누진 · 모니터 볼 때 목을 15° 젖힘
            </span>
            <span className="rounded-full bg-[var(--brand)] px-2.5 py-1 text-[10.5px] font-bold text-white">
              {mode === 'room' ? '오피스 Room · 자세 그대로' : '오피스 Near · 자세 그대로'}
            </span>
          </div>
        </div>
      }
      controls={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Seg
            value={mode}
            onChange={setMode}
            label="오피스 설계"
            options={[
              { value: 'room', label: 'Room 4m' },
              { value: 'near', label: 'Near 1m' },
            ]}
          />
          <div className="text-[11.5px] leading-relaxed text-[var(--sub)]">
            누진으로 목이 아팠던 분께는 <b className="text-[var(--ink)]">Room</b>, 독서·서류가 많으면 <b className="text-[var(--ink)]">Near</b>.
          </div>
        </div>
      }
      facts={[
        { label: '편한 거리', value: mode === 'room' ? '~4m' : '~1m' },
        { label: '자세', value: '그대로' },
        { label: '실외', value: '부적합' },
      ]}
      notes={[
        {
          title: '오피스 렌즈란',
          body: '원거리 대신 실내 거리(1~4m)에 초점을 넓게 배분한 렌즈입니다. 모니터·회의·서류를 오가며 목을 덜 젖히게 됩니다.',
          tone: 'brand',
        },
        {
          title: '누진과의 차이',
          body: '누진은 먼 곳까지 보지만 중간 구역이 좁아 모니터에서 목을 젖혀야 합니다. 오피스는 그 중간 구역을 크게 넓힌 대신 운전·야외에는 맞지 않습니다.',
        },
        {
          title: '추천 조합',
          body: '실내 업무가 많으면 오피스 + 외출용 단초점, 두 켤레가 가장 편합니다. 한 켤레로 해결하려면 중간거리 확장형 누진을 권합니다.',
          tone: 'gold',
        },
      ]}
      priceHref="#/prices?kind=office"
      priceLabel="오피스 렌즈 가격"
    />
  )
}
