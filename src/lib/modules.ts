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
    short: '주·야간 대비',
    subtitle: '낮·밤·비 오는 날 모두에서 차선과 표지판의 대비를 살려, 더 멀리 더 빨리 알아보게 합니다.',
    icon: 'car',
    group: 'A',
    tags: ['주·야간', '대비감도', '차선'],
  },
  {
    id: 'guardian',
    no: '02',
    title: '가디언 렌즈',
    short: '야간운전',
    subtitle: '밤길에서 마주 오는 LED 전조등과 가로등의 번짐을 잠재우고, 그 빛에 가려졌던 노면과 차선을 살립니다.',
    icon: 'car',
    group: 'A',
    tags: ['야간운전', 'LED 글레어', '노면'],
  },
  {
    id: 'photochromic',
    no: '03',
    title: '변색 렌즈',
    short: '야외·자외선',
    subtitle: '자외선을 받으면 스스로 진해졌다가 실내에서 다시 투명해집니다. 선글라스를 따로 챙기지 않아도 됩니다.',
    icon: 'sun',
    group: 'A',
    tags: ['변색', '자외선', '야외'],
  },
  {
    id: 'aspheric',
    no: '04',
    title: '구면 · 비구면 · 양면비구면',
    short: '눈 크기·두께',
    subtitle: '도수가 높을수록 커지는 눈 축소·얼굴선 왜곡과 가장자리 두께를 설계별로 비교합니다.',
    icon: 'layers',
    group: 'A',
    tags: ['고도근시', '눈 축소', '두께'],
  },
  {
    id: 'nir',
    no: '05',
    title: '근적외선(NIR) 차단 렌즈',
    short: '열선·쿨링',
    subtitle: '망막·눈가까지 도달하는 근적외선 열선을 렌즈 표면에서 차단해 열감을 줄입니다.',
    icon: 'sun',
    group: 'A',
    tags: ['근적외선', '쿨링', '망막 보호'],
  },
  {
    id: 'progressive',
    no: '06',
    title: '다초점 렌즈',
    short: '원·중·근거리 시야',
    subtitle: '한 장의 렌즈 안에서 원거리·중간거리·근거리를 오가는 구조를 거리별로 체험합니다.',
    icon: 'eye',
    group: 'B',
    tags: ['노안', '누진', 'ADD'],
  },
  {
    id: 'office',
    no: '07',
    title: '오피스 렌즈 vs 다초점',
    short: '사무실 자세',
    subtitle: '모니터를 오래 보는 사무 환경에서 목의 꺾임과 자세가 어떻게 달라지는지 비교합니다.',
    icon: 'monitor',
    group: 'B',
    tags: ['오피스', '자세', '명시거리'],
  },
  {
    id: 'grades',
    no: '08',
    title: '다초점 등급 · 설계',
    short: '가장자리 왜곡',
    subtitle: '보급형·표준형·개인맞춤형 설계에서 편안하게 쓸 수 있는 시야 폭의 차이를 봅니다.',
    icon: 'layers',
    group: 'B',
    tags: ['등급', '설계', '시야 폭'],
  },
  {
    id: 'prism',
    no: '09',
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

const KEYS = ['drive', 'guardian', 'photochromic', 'aspheric', 'nir', 'progressive', 'office', 'grades', 'prism']

export function recommend(envs: EnvKey[], concerns: ConcernKey[]): Recommendation[] {
  const s: Record<string, number> = {}
  const why: Record<string, string[]> = {}
  for (const k of KEYS) {
    s[k] = 0
    why[k] = []
  }

  for (const e of envs) {
    if (e === 'night') {
      s.guardian += 4
      why.guardian.push('야간운전 전용')
      s.drive += 3.5
      why.drive.push('야간 대비감도')
      s.photochromic += 1
      why.photochromic.push('차 안 자외선')
    }
    if (e === 'office') {
      s.office += 3.5
      why.office.push('하루 종일 모니터')
      s.progressive += 1.5
      why.progressive.push('중간거리 시야')
      s.grades += 0.5
    }
    if (e === 'outdoor') {
      s.photochromic += 4
      why.photochromic.push('강한 햇빛·자외선')
      s.nir += 3.5
      why.nir.push('근적외선 열선 차단')
      s.drive += 1
      why.drive.push('주간 대비감도')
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
      s.guardian += 3
      why.guardian.push('야간 눈부심')
      s.drive += 2.5
      why.drive.push('빛번짐·대비')
      s.photochromic += 1.5
      why.photochromic.push('눈부심 억제')
      s.nir += 1
      why.nir.push('열감 완화')
    }
    if (c === 'fatigue') {
      s.office += 3
      why.office.push('화면 보는 자세')
      s.progressive += 1
      s.nir += 0.5
      why.nir.push('야외 열감')
    }
    if (c === 'thickness') {
      s.aspheric += 4
      why.aspheric.push('두께·눈 축소')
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
    drive: { name: '드라이브 렌즈', tags: ['주·야간', '대비감도'] },
    guardian: { name: '가디언 렌즈', tags: ['야간운전', 'LED 글레어'] },
    photochromic: { name: '변색 렌즈', tags: ['자외선', '야외'] },
    aspheric: { name: '양면비구면 렌즈', tags: ['두께', '눈 축소'] },
    nir: { name: '근적외선 차단 렌즈', tags: ['근적외선', '쿨링'] },
    progressive: { name: '다초점 렌즈', tags: ['원·근거리', '노안'] },
    office: { name: '오피스 렌즈', tags: ['사무실', '중간거리'] },
    grades: { name: '다초점 개인맞춤 설계', tags: ['설계 등급', '시야 폭'] },
    prism: { name: '프리즘 렌즈', tags: ['사위·복시'] },
  }

  return KEYS.filter((k) => s[k] >= 1)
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
