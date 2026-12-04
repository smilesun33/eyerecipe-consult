import type { VisualKey } from '../data/lenses'
import { asset } from '../lib/asset'

/**
 * 가격표 카드의 썸네일.
 * 장면이 중요한 렌즈(야간운전·변색·청광·오피스)는 매장 사진을 쓰고,
 * 설계가 중요한 렌즈(구면·비구면·양면·누진·근적외선)는 같은 톤의 도해로 그립니다.
 * 두 방식 모두 어두운 스테이지 위에 얹어 카드 그리드에서 한 덩어리로 보이게 합니다.
 */

const PHOTOS: Partial<Record<VisualKey, { src: string; alt: string; wash: string }>> = {
  night: { src: 'images/drive-night.jpg', alt: '비 오는 밤 도로를 운전하는 시야', wash: 'from-[#071019]/55 via-[#071019]/10' },
  drive: { src: 'images/drive-day-kr.jpg', alt: '낮 도로를 운전하는 시야', wash: 'from-[#071019]/45 via-transparent' },
  blue: { src: 'images/phone-night.jpg', alt: '어두운 방에서 보는 스마트폰 화면', wash: 'from-[#0b2a5e]/55 via-[#0b2a5e]/10' },
  photochromic: { src: 'images/sunny-street.jpg', alt: '한낮 햇빛이 강한 거리', wash: 'from-[#2a1a06]/45 via-transparent' },
  office: { src: 'images/office-night.jpg', alt: '모니터와 서류가 있는 사무실 책상', wash: 'from-[#071019]/50 via-transparent' },
}

const VB = { w: 320, h: 180 }

function Stage({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox={`0 0 ${VB.w} ${VB.h}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="lv-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0d1a2b" />
          <stop offset="55%" stopColor="#16283f" />
          <stop offset="100%" stopColor="#0a121e" />
        </linearGradient>
        <radialGradient id="lv-glow" cx="50%" cy="46%" r="52%">
          <stop offset="0%" stopColor="rgba(126,180,255,.30)" />
          <stop offset="100%" stopColor="rgba(126,180,255,0)" />
        </radialGradient>
        <linearGradient id="lv-lens" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgba(214,235,255,.42)" />
          <stop offset="100%" stopColor="rgba(150,196,246,.18)" />
        </linearGradient>
        <linearGradient id="lv-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(96,160,240,.38)" />
          <stop offset="100%" stopColor="rgba(96,160,240,.10)" />
        </linearGradient>
      </defs>
      <rect width={VB.w} height={VB.h} fill="url(#lv-bg)" />
      <rect width={VB.w} height={VB.h} fill="url(#lv-glow)" />
      {children}
    </svg>
  )
}

const RAY = 'rgba(226,240,255,.66)'
const RAY_DIM = 'rgba(226,240,255,.30)'
const LENS_STROKE = 'rgba(214,238,255,.92)'
const TEXT = 'rgba(226,238,251,.72)'
const FONT = 10

function Label({ x, y, children, anchor = 'middle', size = FONT, fill = TEXT }: { x: number; y: number; children: string; anchor?: 'start' | 'middle' | 'end'; size?: number; fill?: string }) {
  return (
    <text x={x} y={y} fontSize={size} fontWeight={700} fill={fill} textAnchor={anchor} style={{ letterSpacing: '-0.02em' }}>
      {children}
    </text>
  )
}

/** 구면 — 가장자리로 갈수록 초점이 퍼집니다. */
function Spherical() {
  return (
    <Stage>
      {[58, 90, 122].map((y) => (
        <line key={y} x1={12} y1={y} x2={100} y2={y} stroke={y === 90 ? RAY : RAY_DIM} strokeWidth={1.4} />
      ))}
      <path d="M118,34 C88,66 88,114 118,146 L152,146 C182,114 182,66 152,34 Z" fill="url(#lv-lens)" stroke={LENS_STROKE} strokeWidth={1.6} />
      <line x1={166} y1={58} x2={244} y2={72} stroke={RAY_DIM} strokeWidth={1.4} />
      <line x1={166} y1={122} x2={244} y2={108} stroke={RAY_DIM} strokeWidth={1.4} />
      <line x1={166} y1={90} x2={248} y2={90} stroke={RAY} strokeWidth={1.6} />
      <circle cx={248} cy={90} r={13} fill="none" stroke="rgba(255,196,120,.55)" strokeWidth={1.2} strokeDasharray="3 3" />
      <Label x={248} y={118} fill="rgba(255,196,120,.85)">
        초점 번짐
      </Label>
      <Label x={135} y={166}>
        가장자리로 갈수록 상이 퍼짐
      </Label>
    </Stage>
  )
}

/** 비구면 — 가장자리 곡률을 다듬어 한 점으로 모읍니다. */
function Aspheric() {
  return (
    <Stage>
      {[58, 90, 122].map((y) => (
        <line key={y} x1={12} y1={y} x2={104} y2={y} stroke={RAY} strokeWidth={1.2} />
      ))}
      <path d="M120,34 C108,62 108,118 120,146 L146,146 C158,118 158,62 146,34 Z" fill="url(#lv-lens)" stroke={LENS_STROKE} strokeWidth={1.6} />
      <path d="M120,34 C104,64 104,116 120,146" fill="none" stroke="rgba(255,255,255,.28)" strokeWidth={1} strokeDasharray="3 4" />
      <line x1={158} y1={58} x2={250} y2={88} stroke={RAY} strokeWidth={1.2} />
      <line x1={158} y1={122} x2={250} y2={92} stroke={RAY} strokeWidth={1.2} />
      <line x1={158} y1={90} x2={250} y2={90} stroke={RAY} strokeWidth={1.6} />
      <circle cx={250} cy={90} r={4.4} fill="#8fd6bd" />
      <circle cx={250} cy={90} r={11} fill="none" stroke="rgba(143,214,189,.35)" strokeWidth={1} />
      <Label x={250} y={116} fill="rgba(143,214,189,.9)">
        또렷한 초점
      </Label>
      <Label x={135} y={166}>
        가장자리까지 선명
      </Label>
    </Stage>
  )
}

/** 양면비구면 — 안팎 곡면으로 두께와 눈 크기를 잡습니다. */
function DoubleAspheric() {
  return (
    <Stage>
      <path d="M116,32 C84,64 84,116 116,148 L156,148 C188,116 188,64 156,32 Z" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth={1} strokeDasharray="4 4" />
      <path d="M124,34 C112,64 112,116 124,146 L146,146 C158,116 158,64 146,34 Z" fill="url(#lv-lens)" stroke={LENS_STROKE} strokeWidth={1.6} />
      <path d="M132,34 C122,64 122,116 132,146" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth={1} strokeDasharray="3 3" />
      <path d="M138,34 C148,64 148,116 138,146" fill="none" stroke="rgba(255,255,255,.5)" strokeWidth={1} strokeDasharray="3 3" />
      <Label x={100} y={78} anchor="end">
        바깥 곡면
      </Label>
      <Label x={176} y={112} anchor="start">
        안쪽 곡면
      </Label>
      <line x1={190} y1={60} x2={262} y2={74} stroke={RAY} strokeWidth={1.4} />
      <line x1={190} y1={120} x2={262} y2={106} stroke={RAY} strokeWidth={1.4} />
      <circle cx={266} cy={90} r={4} fill="#8fd6bd" />
      <Label x={252} y={64} anchor="middle" fill="rgba(255,255,255,.55)">
        두께 ↓
      </Label>
      <Label x={252} y={132} anchor="middle" fill="rgba(255,255,255,.55)">
        눈 크기 유지
      </Label>
      <Label x={135} y={168}>
        안팎을 모두 비구면 설계
      </Label>
    </Stage>
  )
}

/** 누진 — 원·중·근거리 존의 폭이 등급마다 달라집니다. */
function Progressive({ tier }: { tier: 1 | 2 | 3 }) {
  const midW = [78, 96, 112][tier - 1]
  const nearW = [64, 82, 96][tier - 1]
  const cx = 160
  return (
    <Stage>
      <rect x={92} y={16} width={136} height={148} rx={26} fill="rgba(255,255,255,.06)" stroke="rgba(226,240,255,.72)" strokeWidth={1.5} />
      <rect x={100} y={24} width={120} height={42} rx={10} fill="url(#lv-far)" />
      <rect x={cx - midW / 2} y={72} width={midW} height={26} rx={8} fill="rgba(126,180,255,.30)" />
      <rect x={cx - nearW / 2} y={104} width={nearW} height={42} rx={12} fill="rgba(126,180,255,.48)" />
      <Label x={cx} y={50} fill="rgba(255,255,255,.9)" size={11}>
        원거리
      </Label>
      <Label x={cx} y={89} fill="rgba(255,255,255,.9)">
        중간
      </Label>
      <Label x={cx} y={130} fill="rgba(255,255,255,.95)">
        근거리
      </Label>
      <line x1={238} y1={88} x2={268} y2={88} stroke="rgba(255,255,255,.35)" strokeWidth={1} />
      <Label x={276} y={92} anchor="start" fill="rgba(255,255,255,.55)">
        시야 통로
      </Label>
      <Label x={160} y={176}>
        {tier === 1 ? '적응이 빠른 기본 통로' : tier === 2 ? '중간거리 보강' : '가장 넓은 시야폭'}
      </Label>
    </Stage>
  )
}

/** 오피스 — 원거리 존 없이 실내 거리만 씁니다. */
function Office() {
  const cx = 160
  return (
    <Stage>
      <rect x={92} y={16} width={136} height={148} rx={26} fill="rgba(255,255,255,.05)" stroke="rgba(226,240,255,.72)" strokeWidth={1.5} />
      <rect x={100} y={24} width={120} height={40} rx={10} fill="none" stroke="rgba(255,255,255,.22)" strokeWidth={1} strokeDasharray="4 4" />
      <Label x={cx} y={48} fill="rgba(255,255,255,.34)">
        원거리 없음
      </Label>
      <rect x={cx - 56} y={72} width={112} height={30} rx={9} fill="rgba(126,180,255,.34)" />
      <rect x={cx - 48} y={108} width={96} height={42} rx={12} fill="rgba(126,180,255,.48)" />
      <Label x={cx} y={92} fill="rgba(255,255,255,.92)">
        중간 1~4m
      </Label>
      <Label x={cx} y={134} fill="rgba(255,255,255,.95)">
        근거리 60cm
      </Label>
      <Label x={160} y={176}>
        모니터·서류에 맞춘 실내 전용
      </Label>
    </Stage>
  )
}

/** 근적외선 — 가시광은 통과, 780nm 이상은 렌즈에서 막습니다. */
function Nir() {
  return (
    <Stage>
      <circle cx={30} cy={40} r={9} fill="rgba(255,196,120,.85)" />
      {[60, 90, 120].map((y) => (
        <line key={y} x1={12} y1={y + 30} x2={286} y2={y + 30} stroke={RAY_DIM} strokeWidth={1.2} />
      ))}
      <path d="M128,34 C100,66 100,116 128,148 L156,148 C184,116 184,66 156,34 Z" fill="url(#lv-lens)" stroke={LENS_STROKE} strokeWidth={1.6} />
      <line x1={60} y1={36} x2={122} y2={78} stroke="rgba(255,120,120,.85)" strokeWidth={1.4} strokeDasharray="4 3" />
      <line x1={60} y1={56} x2={118} y2={96} stroke="rgba(255,120,120,.7)" strokeWidth={1.4} strokeDasharray="4 3" />
      <circle cx={122} cy={80} r={4} fill="rgba(255,110,110,.9)" />
      <circle cx={116} cy={98} r={3.4} fill="rgba(255,110,110,.75)" />
      <Label x={152} y={96} fill="rgba(255,140,140,.95)" size={11}>
        780nm+ 차단
      </Label>
      <Label x={160} y={172}>
        가시광은 그대로, 열·근적외선만 막음
      </Label>
    </Stage>
  )
}

/** 근시억제 — 중심은 선명, 주변부는 탈초점 마이크로 렌즈. */
function Myopia() {
  const dots: { x: number; y: number; r: number }[] = []
  const rings = [40, 52, 64]
  rings.forEach((radius, ri) => {
    const n = 12 + ri * 6
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ri * 0.2
      const x = 160 + Math.cos(a) * radius
      const y = 92 + Math.sin(a) * radius * 0.92
      if (Math.abs(x - 160) < 76 && y > 20 && y < 160) dots.push({ x, y, r: ri === 2 ? 3.4 : 4 })
    }
  })
  return (
    <Stage>
      <defs>
        <clipPath id="lv-myo-clip">
          <rect x={84} y={16} width={152} height={152} rx={34} />
        </clipPath>
      </defs>
      <rect x={84} y={16} width={152} height={152} rx={34} fill="rgba(255,255,255,.05)" stroke="rgba(226,240,255,.72)" strokeWidth={1.5} />
      <g clipPath="url(#lv-myo-clip)">
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="rgba(143,214,189,.5)" stroke="rgba(190,240,222,.7)" strokeWidth={0.6} />
        ))}
      </g>
      <circle cx={160} cy={92} r={25} fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.8)" strokeWidth={1.4} />
      <Label x={160} y={96} fill="rgba(255,255,255,.95)">
        선명
      </Label>
      <line x1={24} y1={92} x2={74} y2={92} stroke={RAY} strokeWidth={1.2} />
      <Label x={160} y={182} fill="rgba(143,214,189,.92)">
        주변부 = 근시성 탈초점
      </Label>
    </Stage>
  )
}

function Freeform() {
  const rings = [
    { rx: 62, ry: 68, cx: 160, cy: 90 },
    { rx: 50, ry: 55, cx: 156, cy: 88 },
    { rx: 38, ry: 42, cx: 163, cy: 92 },
    { rx: 26, ry: 29, cx: 159, cy: 90 },
    { rx: 14, ry: 16, cx: 161, cy: 91 },
  ]
  return (
    <Stage>
      <rect x={88} y={16} width={144} height={150} rx={30} fill="rgba(255,255,255,.06)" stroke="rgba(226,240,255,.72)" strokeWidth={1.5} />
      {rings.map((r, i) => (
        <ellipse
          key={i}
          cx={r.cx}
          cy={r.cy}
          rx={r.rx}
          ry={r.ry}
          fill="none"
          stroke={`rgba(126,180,255,${0.18 + i * 0.13})`}
          strokeWidth={1.4}
        />
      ))}
      <circle cx={160} cy={91} r={3.4} fill="rgba(143,214,189,.9)" />
      <Label x={160} y={178}>
        자유곡면 설계
      </Label>
    </Stage>
  )
}

const DIAGRAMS: Record<string, () => JSX.Element> = {
  spherical: Spherical,
  aspheric: Aspheric,
  double: DoubleAspheric,
  progressive1: () => <Progressive tier={1} />,
  progressive2: () => <Progressive tier={2} />,
  progressive3: () => <Progressive tier={3} />,
  office: Office,
  nir: Nir,
  myopia: Myopia,
  freeform: Freeform,
}

export function LensVisual({
  visual,
  label,
  className = '',
  rounded = 'rounded-[14px]',
}: {
  visual: VisualKey
  label?: string
  className?: string
  rounded?: string
}) {
  const photo = PHOTOS[visual]
  const Diagram = DIAGRAMS[visual]
  return (
    <div className={`relative overflow-hidden bg-[#0d1a2b] ${rounded} ${className}`}>
      {photo ? (
        <>
          <img src={asset(photo.src)} alt={photo.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
          <div className={`absolute inset-0 bg-gradient-to-t ${photo.wash} to-transparent`} />
          {visual === 'blue' && <div className="absolute inset-0 bg-[#2f6ab5]/20 mix-blend-screen" />}
        </>
      ) : Diagram ? (
        <Diagram />
      ) : (
        <Freeform />
      )}
      {label && (
        <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[10.5px] font-bold text-white/95 backdrop-blur">
          {label}
        </span>
      )}
    </div>
  )
}
