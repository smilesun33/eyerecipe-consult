export type ModuleMeta = {
  id: string
  no: string
  title: string
  short: string
  subtitle: string
  icon: string
  group: 'A' | 'B'
  tags: string[]
}

export const MODULES: ModuleMeta[] = [
  {
    id: 'drive',
    no: '01',
    title: '드라이브 렌즈',
    short: '야간 운전 빛번짐',
    subtitle: '야간·우천 도로에서 전조등과 신호등의 번짐을 줄이고, 차선과 노면의 경계를 살립니다.',
    icon: 'car',
    group: 'A',
    tags: ['야간운전', '빛번짐', '대비'],
  },
  {
    id: 'guardian',
    no: '02',
    title: '가디언 렌즈',
    short: '청광·눈부심',
    subtitle: '스마트폰·모니터의 청광과 눈부심을 낮춰, 오래 봐도 편안한 시야를 만듭니다.',
    icon: 'monitor',
    group: 'A',
    tags: ['모니터', '청광', '눈피로'],
  },
  {
    id: 'aspheric',
    no: '03',
    title: '구면 · 비구면 · 양면비구면',
    short: '주변부 왜곡·두께',
    subtitle: '도수가 높을수록 커지는 주변부 왜곡과 렌즈 두께를 설계별로 비교합니다.',
    icon: 'layers',
    group: 'A',
    tags: ['왜곡', '두께', '고도수'],
  },
  {
    id: 'nir',
    no: '04',
    title: '근적외선(NIR) 차단 렌즈',
    short: '열선·안구 보호',
    subtitle: '강한 햇빛의 근적외선 열이 눈과 눈가에 닿는 양을 줄이는 원리를 보여줍니다.',
    icon: 'sun',
    group: 'A',
    tags: ['자외선', '근적외선', '야외'],
  },
  {
    id: 'progressive',
    no: '05',
    title: '다초점 렌즈',
    short: '원·중·근거리 시야',
    subtitle: '한 장의 렌즈 안에서 원거리·중간거리·근거리를 오가는 구조를 거리별로 체험합니다.',
    icon: 'eye',
    group: 'B',
    tags: ['노안', '누진', 'ADD'],
  },
  {
    id: 'office',
    no: '06',
    title: '오피스 렌즈 vs 다초점',
    short: '사무실 자세',
    subtitle: '모니터를 오래 보는 사무 환경에서 목의 꺾임과 자세가 어떻게 달라지는지 비교합니다.',
    icon: 'monitor',
    group: 'B',
    tags: ['오피스', '자세', '명시거리'],
  },
  {
    id: 'grades',
    no: '07',
    title: '다초점 등급 · 설계',
    short: '가장자리 왜곡',
    subtitle: '보급형·표준형·개인맞춤형 설계에서 편안하게 쓸 수 있는 시야 폭의 차이를 봅니다.',
    icon: 'layers',
    group: 'B',
    tags: ['등급', '설계', '시야 폭'],
  },
  {
    id: 'prism',
    no: '08',
    title: '특수가공 · 프리즘',
    short: '복시·프레임 가공',
    subtitle: '사위·복시를 한 개의 상으로 합치는 프리즘과, 프레임 형태별 렌즈 가공을 안내합니다.',
    icon: 'glasses',
    group: 'B',
    tags: ['프리즘', '복시', '가공'],
  },
]

export const moduleById = (id: string) => MODULES.find((m) => m.id === id)

/** Lens recommendation rules used by the consultation home. */
export type EnvKey = 'night' | 'office' | 'outdoor' | 'allrange'
export type ConcernKey = 'glare' | 'fatigue' | 'thickness' | 'near'

export const ENVS: { key: EnvKey; label: string; hint: string; icon: string }[] = [
  { key: 'night', label: '야간 운전', hint: '밤·비 오는 날 차량 운전', icon: 'car' },
  { key: 'office', label: '사무실 · 모니터', hint: '하루 대부분 화면 작업', icon: 'monitor' },
  { key: 'outdoor', label: '야외 · 자외선', hint: '햇빛 아래 야외 활동', icon: 'sun' },
  { key: 'allrange', label: '원·근거리 모두', hint: '먼 곳과 가까운 곳을 함께', icon: 'eye' },
]

export const CONCERNS: { key: ConcernKey; label: string; hint: string; icon: string }[] = [
  { key: 'glare', label: '빛번짐', hint: '전조등·조명이 번져 보임', icon: 'sun' },
  { key: 'fatigue', label: '눈 피로', hint: '화면을 보면 금방 지침', icon: 'phone' },
  { key: 'thickness', label: '렌즈 두께 · 왜곡', hint: '옆에서 두껍고 가장자리가 휘어 보임', icon: 'layers' },
  { key: 'near', label: '근거리 침침함', hint: '가까운 글씨가 잘 안 보임', icon: 'doc' },
]

export type Recommendation = {
  moduleId: string
  name: string
  reason: string
  tags: string[]
  score: number
}

export function recommend(envs: EnvKey[], concerns: ConcernKey[]): Recommendation[] {
  const s: Record<string, number> = { drive: 0, guardian: 0, aspheric: 1.5, nir: 0, progressive: 0, office: 0, grades: 0, prism: 0 }
  const why: Record<string, string[]> = { drive: [], guardian: [], aspheric: [], nir: [], progressive: [], office: [], grades: [], prism: [] }

  for (const e of envs) {
    if (e === 'night') {
      s.drive += 4
      why.drive.push('야간 운전 환경')
      s.guardian += 1
      why.guardian.push('야간 화면·조명 대비')
    }
    if (e === 'office') {
      s.guardian += 3.5
      why.guardian.push('하루 종일 모니터')
      s.office += 2.5
      why.office.push('사무실 명시거리')
      s.progressive += 1
    }
    if (e === 'outdoor') {
      s.nir += 3.5
      why.nir.push('강한 햇빛·야외')
      s.guardian += 2
      why.guardian.push('자외선·눈부심')
    }
    if (e === 'allrange') {
      s.progressive += 4
      why.progressive.push('원·근거리를 함께')
      s.grades += 1.5
      why.grades.push('하루 종일 쓰는 렌즈')
      s.office += 1
    }
  }

  for (const c of concerns) {
    if (c === 'glare') {
      s.drive += 3
      why.drive.push('빛번짐 호소')
      s.guardian += 1.5
      why.guardian.push('눈부심 완화')
      s.nir += 0.5
    }
    if (c === 'fatigue') {
      s.guardian += 3
      why.guardian.push('화면 피로')
      s.office += 1.5
      why.office.push('중간거리 편안함')
      s.progressive += 0.5
    }
    if (c === 'thickness') {
      s.aspheric += 4
      why.aspheric.push('두께·주변부 왜곡')
    }
    if (c === 'near') {
      s.progressive += 3.5
      why.progressive.push('근거리 침침함')
      s.office += 2
      why.office.push('가까운 작업 중심')
      s.grades += 1.5
      why.grades.push('누진 설계 등급')
    }
  }

  if (envs.length === 0 && concerns.length === 0) {
    return []
  }

  const meta: Record<string, { name: string; tags: string[] }> = {
    drive: { name: '드라이브 렌즈', tags: ['야간운전', '빛번짐'] },
    guardian: { name: '가디언 렌즈', tags: ['청광', '눈부심'] },
    aspheric: { name: '양면비구면 렌즈', tags: ['두께', '왜곡'] },
    nir: { name: '근적외선 차단 렌즈', tags: ['자외선', '열선'] },
    progressive: { name: '다초점 렌즈', tags: ['원·근거리', '노안'] },
    office: { name: '오피스 렌즈', tags: ['사무실', '중간거리'] },
    grades: { name: '다초점 개인맞춤 설계', tags: ['설계 등급', '시야 폭'] },
    prism: { name: '프리즘 렌즈', tags: ['사위·복시'] },
  }

  return Object.keys(s)
    .filter((k) => s[k] > 0)
    .sort((a, b) => s[b] - s[a])
    .slice(0, 3)
    .map((k) => ({
      moduleId: k,
      name: meta[k].name,
      tags: meta[k].tags,
      score: s[k],
      reason: Array.from(new Set(why[k])).slice(0, 2).join(' · ') || '기본 권장',
    }))
}
