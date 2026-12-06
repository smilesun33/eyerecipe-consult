export type Guide = {
  id: string
  no: string
  brand: string
  title: string
  lead: string
  scene: string
  image: string
  chips: string[]
  priceQuery: { brand?: string; kind?: string }
}

export const GUIDES: Guide[] = [
  {
    id: 'night',
    no: '01',
    brand: '가디언 · 드라이브세이프',
    title: '야간운전',
    lead: '마주 오는 LED 전조등의 번짐을 잠재우고, 노면과 차선을 더 멀리 읽습니다.',
    scene: '비 오는 밤, 왕복 4차로',
    image: 'images/drive-night.jpg',
    chips: ['글레어 억제', '노면 대비', '차선 인지'],
    priceQuery: { brand: 'zeiss', kind: 'single' },
  },
  {
    id: 'drive',
    no: '02',
    brand: '드라이브',
    title: '주·야간 대비감도',
    lead: '낮·밤·비 오는 날, 같은 장면에서 경계가 얼마나 살아나는지 비교합니다.',
    scene: '낮 / 밤 / 비 오는 날',
    image: 'images/drive-day-kr.jpg',
    chips: ['대비감도', '역광', '노면 난반사'],
    priceQuery: { brand: 'zeiss', kind: 'single' },
  },
  {
    id: 'photochromic',
    no: '03',
    brand: '니콘 · 트랜지션스 GEN S',
    title: '변색렌즈',
    lead: '한낮에는 선글라스만큼 짙어지고, 실내에서는 2분 이내 투명으로. 기본 3색·스타일 5색을 4단계 농도로 함께 봅니다.',
    scene: '한낮의 거리',
    image: 'images/sunny-street.jpg',
    chips: ['2분 내 투명', '8가지 컬러', '루비 NEW'],
    priceQuery: { brand: 'zeiss', kind: 'function' },
  },
  {
    id: 'surface',
    no: '04',
    brand: '니콘 · 마이옵시 양면비구면',
    title: '양면비구면렌즈',
    lead: '렌즈 앞뒤를 모두 다듬어 두께와 왜곡을 최소화합니다. 고도근시·고도난시에서 눈이 작아 보이는 정도와 가장자리 선명함이 어떻게 달라지는지 봅니다.',
    scene: '정면 인물 · 건물 라인 · 단면',
    image: 'images/lines.jpg',
    chips: ['최고의 선명도', '극강의 얇기', '미용 우수성', '빠른 적응'],
    priceQuery: { kind: 'single' },
  },
  {
    id: 'progressive',
    no: '05',
    brand: '누진다초점 등급',
    title: '누진 시야폭',
    lead: '입문·중급·프리미엄 설계에서 편하게 보이는 폭과 가장자리 흔들림이 달라집니다.',
    scene: '책상과 모니터',
    image: 'images/office-night.jpg',
    chips: ['원·중·근거리', '가장자리 왜곡', '적응'],
    priceQuery: { kind: 'progressive' },
  },
  {
    id: 'office',
    no: '06',
    brand: '오피스 렌즈',
    title: '오피스 · Room / Near',
    lead: '모니터에 맞춘 설계로 목을 젖히지 않고, 실내 거리 전체를 편하게 봅니다.',
    scene: '저녁 사무실 책상',
    image: 'images/office-night.jpg',
    chips: ['Room 4m', 'Near 1m', '자세'],
    priceQuery: { kind: 'office' },
  },
  {
    id: 'blue',
    no: '07',
    brand: '청광 차단',
    title: '빛 차단',
    lead: '모니터·스마트폰의 청광(415~455nm)과 피로완화 설계를 파장으로 확인합니다.',
    scene: '밤의 모니터 작업',
    image: 'images/phone-night.jpg',
    chips: ['청광 415~455nm', 'BLUV PLUS', '릴랙씨 네오'],
    priceQuery: { kind: 'function' },
  },
  {
    id: 'nir',
    no: '08',
    brand: '토카이 루티나 · 레드킷',
    title: '근적외선렌즈',
    lead: '햇빛·난방기·할로겐 조명의 근적외선(780nm 이상)이 눈가에 남기는 열감을 막습니다. 색감은 그대로 두고 열부하만 줄입니다.',
    scene: '햇빛 아래 인물 · 눈가 열감',
    image: 'images/portrait.jpg',
    chips: ['NIR 780nm+', '눈가 열감', '색감 그대로', '건조감 완화'],
    priceQuery: { kind: 'function' },
  },
  {
    id: 'polar',
    no: '09',
    brand: '편광 · Polarized',
    title: '편광렌즈',
    lead: '수면·노면·설면의 난반사를 걷어 물속과 경계를 또렷하게. 렌즈 창을 끌어 차이를 확인합니다.',
    scene: '수면 위 반사',
    image: 'images/polar-water.jpg',
    chips: ['수면 반사 제거', '대비 +30%', '낚시·골프'],
    priceQuery: { kind: 'function' },
  },
  {
    id: 'myopia',
    no: '10',
    brand: 'HOYA · Essilor · ZEISS',
    title: '근시억제',
    lead: '일반 단초점과 근시억제 렌즈의 주변부 초점 차이를 눈 단면으로 비교합니다.',
    scene: '교실 · 책상',
    image: 'images/myopsee-model.jpg',
    chips: ['D.I.M.S.', 'H.A.L.T.', 'C.A.R.E.'],
    priceQuery: { kind: 'myopia' },
  },
]

export function guideIndex(id: string): number {
  return GUIDES.findIndex((g) => g.id === id)
}
