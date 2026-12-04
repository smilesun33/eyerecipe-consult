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
    brand: '트랜지션스 Gen S · 포토퓨전 X',
    title: '변색렌즈',
    lead: '자외선 강도와 컬러를 바꾸면 실내 투명에서 한낮 선글라스까지 이어집니다.',
    scene: '한낮의 거리',
    image: 'images/sunny-street.jpg',
    chips: ['UV 0~85%', '그레이·브라운·그린', '실내 복귀'],
    priceQuery: { brand: 'zeiss', kind: 'function' },
  },
  {
    id: 'surface',
    no: '04',
    brand: '구면 · 비구면 · 양면비구면',
    title: '표면 설계',
    lead: '같은 도수에서 가장자리 왜곡, 눈이 작아 보이는 정도, 렌즈 두께가 어떻게 달라지는지 봅니다.',
    scene: '건물 라인 · 정면 인물 · 단면',
    image: 'images/lines.jpg',
    chips: ['주변부 왜곡', '눈 크기', '두께 mm'],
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
    brand: '청광 · 근적외선 차단',
    title: '빛 차단',
    lead: '모니터의 청광과 난방기·햇빛의 근적외선을 어디까지 막는지 파장으로 확인합니다.',
    scene: '밤의 모니터 작업',
    image: 'images/phone-night.jpg',
    chips: ['청광 415~455nm', 'NIR 780nm+', '눈가 열감'],
    priceQuery: { kind: 'function' },
  },
  {
    id: 'myopia',
    no: '08',
    brand: 'HOYA · Essilor · ZEISS',
    title: '근시억제',
    lead: '일반 단초점과 근시억제 렌즈의 주변부 초점 차이를 눈 단면으로 비교합니다.',
    scene: '교실 · 책상',
    image: 'images/face-glasses-43.jpg',
    chips: ['D.I.M.S.', 'H.A.L.T.', 'C.A.R.E.'],
    priceQuery: { kind: 'myopia' },
  },
]

export function guideIndex(id: string): number {
  return GUIDES.findIndex((g) => g.id === id)
}
