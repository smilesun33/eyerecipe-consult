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
    title: '양면비구면 · 두께',
    lead: '굴절률과 설계를 좌우로 바꿔 두께를 비교합니다. 단면 비교에서 오른쪽 렌즈가 몇 % 얇은지 바로 나옵니다.',
    scene: '정면 · 입체 · 단면',
    image: 'images/lines.jpg',
    chips: ['굴절률 1.50~1.74', '정면·입체·단면', 'SPH·CYL·Axis'],
    priceQuery: { kind: 'single' },
  },
  {
    id: 'progressive',
    no: '04',
    brand: '누진다초점 등급',
    title: '누진 · 단초점 시야',
    lead: '안경 왼쪽·오른쪽 렌즈에 각각 등급을 골라, 원거리·중간거리·근거리 시야가 어떻게 달라지는지 나란히 봅니다.',
    scene: '도시 · 노트북 · 스마트폰',
    image: 'images/skyline.jpg',
    chips: ['누진 / 단초점', '블러 · 등고선', 'SPH · ADD'],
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
    lead: '모니터·스마트폰의 청광(브랜드별 380~500nm)과 피로완화 설계를 파장으로 확인합니다.',
    scene: '밤의 모니터 작업',
    image: 'images/phone-night.jpg',
    chips: ['청광 400~455nm', 'BLUV PLUS', '릴랙씨 네오'],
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
    chips: ['H.A.L.T.', '1,021 마이크로렌즈', '12h 착용 2년 67%'],
    priceQuery: { kind: 'myopia' },
  },
  {
    id: 'prism',
    no: '11',
    brand: '프리즘 · Prism',
    title: '프리즘 상 이동',
    lead: '겹쳐 보이는 상을 프리즘 양·방향대로 옮겨 한곳으로 모읍니다. 렌즈 창을 끌어 두 상이 합쳐지는 것을 확인합니다.',
    scene: '시표 · 두 상',
    image: 'images/eye-model.jpg',
    chips: ['Base In·Out·Up·Down', '0~6Δ', '사시·복시'],
    priceQuery: { kind: 'single' },
  },
  {
    id: 'guardian',
    no: '10',
    brand: '가디언 · 야간운전 전용',
    title: '가디언렌즈',
    lead: '마주 오는 LED 전조등의 짧은 파장을 염료로 흡수해 눈부심과 빛번짐을 줄이고, 젖은 노면의 차선을 더 멀리 읽습니다. 낮·밤 겸용 드라이브렌즈와 다른 야간 전용 설계입니다.',
    scene: '야간 왕복도로 · 빗길 · 계기판',
    image: 'images/drive-night.jpg',
    chips: ['야간 전용', 'Y1·Y2·Y3', '1.56·1.60·1.67'],
    priceQuery: { kind: 'function' },
  },
]

export function guideIndex(id: string): number {
  return GUIDES.findIndex((g) => g.id === id)
}
