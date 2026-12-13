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
    id: 'drive',
    no: '01',
    brand: '드라이브',
    title: '주·야간 대비감도',
    lead: '낮·밤·비 오는 날, 같은 장면에서 경계가 얼마나 살아나는지 비교합니다.',
    scene: '낮 / 밤 / 비 오는 날',
    image: 'images/drive-day-kr.jpg',
    chips: ['대비감도', '역광', '노면 난반사'],
    priceQuery: { kind: 'single' },
  },
  {
    id: 'photochromic',
    no: '02',
    brand: '니콘 · 트랜지션스 GEN S',
    title: '변색렌즈',
    lead: '한낮에는 선글라스만큼 짙어지고, 실내에서는 2분 이내 투명으로. 기본 3색·스타일 5색을 4단계 농도로 함께 봅니다.',
    scene: '한낮의 거리',
    image: 'images/photo-main.jpg',
    chips: ['2분 내 투명', '8가지 컬러', '루비 NEW'],
    priceQuery: { brand: 'nikon', kind: 'function' },
  },
  {
    id: 'surface',
    no: '03',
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
    no: '04',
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
    no: '05',
    brand: '오피스 렌즈',
    title: '오피스 · Room / Near',
    lead: '모니터에 맞춘 설계로 목을 젖히지 않고, 실내 거리 전체를 편하게 봅니다.',
    scene: '밝은 회의실 · 노트북',
    image: 'images/office-room.jpg',
    chips: ['2m 노트북', '3m 테이블', '4m 회의실'],
    priceQuery: { kind: 'office' },
  },
  {
    id: 'blue',
    no: '06',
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
    no: '07',
    brand: '근적외선 · 레드킷',
    title: '근적외선렌즈',
    lead: '햇빛·난방기·할로겐 조명의 근적외선(780nm 이상)이 눈가에 남기는 열감을 막습니다. 색감은 그대로 두고 열부하만 줄입니다.',
    scene: '햇빛 아래 인물 · 눈가 열감',
    image: 'images/portrait.jpg',
    chips: ['NIR 780nm+', '눈가 열감', '색감 그대로', '건조감 완화'],
    priceQuery: { kind: 'function' },
  },
  {
    id: 'polar',
    no: '08',
    brand: '편광 · Polarized',
    title: '편광렌즈',
    lead: '수면 난반사를 걷어 물속 물고기 떼와 바닥 윤곽이 드러납니다. 렌즈 창을 끌어 차이를 확인합니다.',
    scene: '물속 물고기 떼',
    image: 'images/polar-fish.jpg',
    chips: ['수면 반사 제거', '물속이 보임', '낚시·골프'],
    priceQuery: { kind: 'function' },
  },
  {
    id: 'myopia',
    no: '09',
    brand: '바리락스 · 스텔리스트',
    title: '근시억제',
    lead: '일반 단초점과 근시억제 렌즈의 주변부 초점 차이를 눈 단면으로 비교합니다.',
    scene: '교실 · 책상',
    image: 'images/myopia-halt-hero.jpg',
    chips: ['H.A.L.T.', '1,021 마이크로렌즈', '2년 71% 억제'],
    priceQuery: { kind: 'myopia' },
  },
  {
    id: 'guardian',
    no: '10',
    brand: '가디언 · 야간운전 전용',
    title: '가디언렌즈',
    lead: '마주 오는 LED 전조등의 번짐을 잠재우고, 젖은 노면의 차선을 더 멀리 읽습니다. 야간운전에 맞춘 전용 설계입니다.',
    scene: '비 오는 밤, 왕복 4차로',
    image: 'images/drive-night.jpg',
    chips: ['야간 전용', '글레어 억제', '차선 인지'],
    priceQuery: { kind: 'single' },
  },
]

export function guideIndex(id: string): number {
  return GUIDES.findIndex((g) => g.id === id)
}
