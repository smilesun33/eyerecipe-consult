import { asset } from '../lib/asset'

/**
 * 자체 제작 인포그래픽 8종을 넣는 공통 틀 (2026-12-15).
 *
 * 종이 카탈로그를 촬영한 저해상 컷을 모두 걷어내고, 같은 규격(1600×1000 · 16:10)으로 만든
 * 인포그래픽만 쓰도록 컨테이너 비율·여백을 한 곳에서 고정합니다. 원본이 16:10 그대로라
 * object-contain으로 잘리지 않고, 흰 바탕 위에 놓여 화면 어디에서나 같은 인상을 줍니다.
 */
export const INFOGRAPHICS = {
  progGrades: 'images/infographics/prog-grades-wide.png',
  officePosture: 'images/infographics/office-posture-compare.png',
  officeZones: 'images/infographics/office-distance-zones.png',
  functionalSingle: 'images/infographics/functional-single-compare.png',
  myopiaPrinciple: 'images/infographics/myopia-control-principle.png',
  relaxZone: 'images/infographics/relax-zone-eye.png',
  thicknessIndex: 'images/infographics/lens-thickness-index.png',
  monovision: 'images/infographics/monovision-compare.png',
} as const

export type InfographicKey = keyof typeof INFOGRAPHICS

export function Infographic({
  src,
  alt,
  caption,
  note,
  className = '',
  imgClassName = '',
  flush = false,
  maxW = 'max-w-[760px]',
}: {
  /** INFOGRAPHICS의 값 또는 직접 경로 */
  src: string
  alt: string
  caption?: React.ReactNode
  note?: React.ReactNode
  className?: string
  imgClassName?: string
  /** 카드 테두리 없이 놓기 (이미 카드 안에 들어갈 때) */
  flush?: boolean
  /** 가로 최대 폭 — 인포그래픽 한 장이 화면을 다 차지하지 않게 */
  maxW?: string
}) {
  return (
    <figure className={`${flush ? '' : 'card'} mx-auto w-full ${maxW} overflow-hidden ${className}`} data-infographic>
      <div className="bg-white">
        <img
          src={asset(src)}
          alt={alt}
          loading="lazy"
          className={`block aspect-[16/10] w-full object-contain ${imgClassName}`}
        />
      </div>
      {(caption || note) && (
        <figcaption className="border-t border-[var(--line)] p-3 text-[11px] leading-snug text-[var(--sub)]">
          {caption}
          {note && <span className="mt-1 block text-[10.5px] text-[var(--sub-2)]">{note}</span>}
        </figcaption>
      )}
    </figure>
  )
}
