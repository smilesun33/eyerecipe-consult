export type Brand = {
  name: string
  en: string
  country: string
  distributor: string
  tier: '프리미엄' | '표준' | '실속'
  line: string
  points: string[]
}

export const BRANDS: Brand[] = [
  {
    name: '자이스',
    en: 'ZEISS',
    country: '독일',
    distributor: '한국자이스(ZEISS Vision Korea)',
    tier: '프리미엄',
    line: '스마트라이프 · 프리시전 · 클라렛',
    points: ['광학 정밀도와 적응 편안함으로 정평', 'Z마크 레이저 각인으로 정품 확인', '누진 첫 착용·어지럼 민감한 분께'],
  },
  {
    name: '니콘',
    en: 'Nikon',
    country: '일본',
    distributor: '에실로코리아',
    tier: '프리미엄',
    line: '프레지오 · 씨맥스 · 마이옵씨(양면비구면)',
    points: ['동양인 얼굴·눈 위치에 맞춘 설계', '마이옵씨: 양면비구면으로 두께·눈 축소 완화', '중간거리(모니터) 시야가 부드러움'],
  },
  {
    name: '에실로 · 바리락스',
    en: 'Essilor · Varilux',
    country: '프랑스',
    distributor: '에실로코리아',
    tier: '프리미엄',
    line: '바리락스 컴포트 · XR · 피지오',
    points: ['근거리·중간거리 시야가 선명한 설계', '정품인증서로 정품 확인', '독서·스마트폰 사용이 많은 분께'],
  },
  {
    name: '호야',
    en: 'HOYA',
    country: '일본',
    distributor: '한국호야렌즈',
    tier: '표준',
    line: '마이스타일 V+ · 미스트리 · 라이프스타일',
    points: ['프리미엄급 품질에 합리적인 가격', '중간 시야가 안정적', '예산과 성능의 균형을 원하는 분께'],
  },
  {
    name: '토카이',
    en: 'TOKAI',
    country: '일본',
    distributor: '동해렌즈',
    tier: '표준',
    line: '뉴로셀렉트 · 루티나 · HR/PM',
    points: ['얇고 평평한 비구면 설계에 강점', '고도수에서 두께 부담을 줄이는 선택', '가성비 좋은 고굴절 라인'],
  },
  {
    name: '세이코',
    en: 'SEIKO',
    country: '일본',
    distributor: '수입 유통',
    tier: '표준',
    line: 'SUPERIOR · EMBLEM · SYNERGY',
    points: ['제조사 각인표가 공개되어 판별이 쉬움', '균형 잡힌 누진 설계', '얇은 프레임·고도수에 무난'],
  },
  {
    name: '슈나이더',
    en: 'Schneider',
    country: '독일',
    distributor: '소모비전케어',
    tier: '프리미엄',
    line: '라인스 · 스타라이트 · 오피스 80/150/350',
    points: ['독일 광학 설계, 개인맞춤 라인 강점', '오피스 라인 구성이 세분화', '사무 환경이 뚜렷한 분께'],
  },
  {
    name: '로덴스톡',
    en: 'Rodenstock',
    country: '독일',
    distributor: '소모비전케어',
    tier: '프리미엄',
    line: '프리사인 · 임프레션 · 마이라이프',
    points: ['R 각인으로 정품 확인', '개인맞춤(프리사인) 설계', '고도수·고난시에 안정적'],
  },
  {
    name: '케미렌즈',
    en: 'CHEMI',
    country: '한국',
    distributor: '케미그라스',
    tier: '실속',
    line: '매직폼 · 퍼펙트 UV · 코닥렌즈 유통',
    points: ['입김을 불면 CHEMI 마크가 나타나는 포그마킹', '가격 대비 품질이 좋은 국산', '합리적인 기본 렌즈로 인기'],
  },
  {
    name: '소모 · 닥터소모',
    en: 'SOMO',
    country: '한국',
    distributor: '소모비전케어',
    tier: '실속',
    line: '모던아이 · 드림 · 슈나이더·로덴스톡 유통',
    points: ['국산 실속 라인과 수입 프리미엄을 함께 유통', '매장 재고·납기가 빠른 편', '예비 안경·서브용으로 무난'],
  },
  {
    name: '대명 · 펜탁스',
    en: 'Daemyung · PENTAX',
    country: '한국',
    distributor: '대명광학',
    tier: '실속',
    line: '다가스 HD/DX · 펜탁스 누진',
    points: ['P 각인(펜탁스)으로 확인', '국산 중 보급형 선택지가 넓음', '예산 중심 상담에 적합'],
  },
  {
    name: '다비치 PB',
    en: 'DAVICH Private Brand',
    country: '한국',
    distributor: '다비치안경',
    tier: '실속',
    line: 'MIDAS M · CM제로 · 마이핏9',
    points: ['M마크(다비치 전용 표시)로 구분', '같은 이름이라도 제조사가 여러 곳', '타 매장 렌즈 판별 시 제조사 규칙을 따름'],
  },
]

export type Grade = 'basic' | 'standard' | 'premium' | 'custom'

export const GRADE_LABEL: Record<Grade, string> = {
  basic: '기본형',
  standard: '표준형',
  premium: '고급형',
  custom: '개인맞춤형',
}

export type LensType = {
  key: string
  name: string
  oneLine: string
  who: string
  sim?: { label: string; path: string }
  prices: Partial<Record<Grade, string>>
}

/**
 * Default reference prices: a starting point only.
 * The shop is expected to overwrite these with its own selling prices.
 */
export const LENS_TYPES: LensType[] = [
  {
    key: 'single-sphere',
    name: '단초점 · 구면',
    oneLine: '가장 기본. 값은 착하지만 도수가 높으면 두껍고 가장자리가 휘어 보입니다.',
    who: '도수가 낮고 예산을 아끼고 싶은 분',
    prices: { basic: '3~6만', standard: '6~12만', premium: '12~20만' },
  },
  {
    key: 'single-aspheric',
    name: '단초점 · 비구면',
    oneLine: '가장 많이 나가는 균형형. 같은 도수에서 구면보다 얇고 덜 휘어 보입니다.',
    who: '중간 도수, 두께가 조금 신경 쓰이는 분',
    prices: { basic: '6~10만', standard: '10~18만', premium: '18~28만' },
  },
  {
    key: 'single-bi',
    name: '단초점 · 양면비구면',
    oneLine: '앞뒤를 모두 다듬어 고도수에서 눈이 작아 보이는 정도와 두께를 줄입니다.',
    who: '−4.00D 이상, 눈 크기·두께가 고민인 분',
    sim: { label: '눈 크기·두께 비교', path: '#/sim/aspheric' },
    prices: { basic: '12~18만', standard: '18~30만', premium: '30~45만' },
  },
  {
    key: 'drive',
    name: '드라이브 (주·야간 대비)',
    oneLine: '낮·밤·비 오는 날, 차선과 표지판 경계를 세워 더 멀리 먼저 알아봅니다.',
    who: '운전이 많고 흐린 날·밤길이 불안한 분',
    sim: { label: '대비 비교', path: '#/sim/drive' },
    prices: { basic: '15~25만', standard: '25~35만', premium: '35~50만' },
  },
  {
    key: 'guardian',
    name: '가디언 (야간운전)',
    oneLine: '마주 오는 LED 전조등 번짐을 잠재워, 밤길 노면이 더 멀리 보입니다.',
    who: '밤 운전이 잦고 전조등이 부신 분',
    sim: { label: '야간 비교', path: '#/sim/guardian' },
    prices: { basic: '12~20만', standard: '20~30만', premium: '30~45만' },
  },
  {
    key: 'photochromic',
    name: '변색',
    oneLine: '실내에선 투명, 밖에 나서면 25초 만에 선글라스. 2분 이내로 다시 투명.',
    who: '선글라스를 따로 챙기기 번거로운 분',
    sim: { label: '변색 비교', path: '#/sim/photochromic' },
    prices: { basic: '8~13만', standard: '13~20만', premium: '20~30만' },
  },
  {
    key: 'office',
    name: '오피스',
    oneLine: '모니터 거리에 맞춘 설계. 목을 세운 채로 화면을 봐도 편합니다.',
    who: '하루 4시간 이상 모니터를 보는 분',
    sim: { label: '자세 비교', path: '#/sim/office' },
    prices: { basic: '10~16만', standard: '16~25만', premium: '25~35만' },
  },
  {
    key: 'progressive',
    name: '누진다초점',
    oneLine: '한 장으로 먼 곳부터 책까지. 설계 등급에 따라 편한 시야 폭이 달라집니다.',
    who: '40대 후반부터 가까운 글씨가 침침한 분',
    sim: { label: '등급 비교', path: '#/sim/grades' },
    prices: { basic: '15~25만', standard: '25~40만', premium: '40~60만', custom: '60~90만' },
  },
  {
    key: 'prism',
    name: '프리즘 · 특수가공',
    oneLine: '겹쳐 보이는 상을 한 자리로 모읍니다. 처방·가공 난이도에 따라 별도 견적.',
    who: '물체가 두 개로 보이는 분',
    sim: { label: '프리즘 원리', path: '#/sim/prism' },
    prices: { basic: '별도 견적' },
  },
]
