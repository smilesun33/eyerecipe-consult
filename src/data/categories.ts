/**
 * 홈 화면의 6대 렌즈 카테고리와, 카테고리 안에서 쓰는 목록 데이터.
 *
 * 매장에서 손님 앞에 앉았을 때 "어떤 렌즈를 설명할지"를 먼저 고르는 구조입니다.
 * 카테고리를 누르면 그 렌즈의 라인업·가격·비교샷 화면으로 바로 들어갑니다.
 */

export type CategoryId = 'basic' | 'double' | 'function' | 'progressive' | 'special' | 'myopia'

export type Category = {
  id: CategoryId
  /** 홈 카드 왼쪽 위 번호 */
  no: string
  title: string
  en: string
  /** 카드에 한 줄로 보이는 품목 */
  items: string[]
  /** 카드 아래 설명 한 줄 */
  tagline: string
  icon: string
  image: string
  /** 카드 클릭 경로 */
  href: string
}

export const CATEGORIES: Category[] = [
  {
    id: 'basic',
    no: '01',
    title: '기본렌즈',
    en: 'BASIC SINGLE VISION',
    items: ['국산 단초점', '아사히 프리미엄', '1.50~1.74'],
    tagline: '굴절률별 매장 단가를 한 장에',
    icon: 'glasses',
    image: 'images/face-glasses-43.jpg',
    href: '#/lens/basic',
  },
  {
    id: 'double',
    no: '02',
    title: '양면비구면',
    en: 'DOUBLE ASPHERIC',
    items: ['국산 양면', '아사히 양면', '니콘 마이옵시', '씨맥스 INF'],
    tagline: '두께·눈 크기 비교샷으로 설명',
    icon: 'layers',
    image: 'images/lines.jpg',
    href: '#/lens/double',
  },
  {
    id: 'function',
    no: '03',
    title: '기능성렌즈',
    en: 'OFFICE · RELAX',
    items: ['오피스', '피로완화', '니콘·바리락스·아사히라이트'],
    tagline: '브랜드별로 골라 설명하기 쉽게',
    icon: 'monitor',
    image: 'images/office-room.jpg',
    href: '#/lens/function',
  },
  {
    id: 'progressive',
    no: '04',
    title: '누진다초점',
    en: 'PROGRESSIVE',
    items: ['니콘', '아사히라이트', '토니폼'],
    tagline: '가격순 배열 · 첫 누진 상담',
    icon: 'target',
    image: 'images/progressive-scene.jpg',
    href: '#/lens/progressive',
  },
  {
    id: 'special',
    no: '05',
    title: '특수렌즈',
    en: 'SPECIALTY',
    items: ['드라이브', '변색', '편광', '근적외선', '가디언'],
    tagline: '비교샷으로 바로 보여주기',
    icon: 'sparkle',
    image: 'images/photo-main.jpg',
    href: '#/lens/special',
  },
  {
    id: 'myopia',
    no: '06',
    title: '근시억제렌즈',
    en: 'MYOPIA CONTROL',
    items: ['스텔리스트', '프리벤시아'],
    tagline: '원리 비교샷 · 정찰가',
    icon: 'eye',
    image: 'images/myopia-halt-hero.jpg',
    href: '#/guide/myopia',
  },
]

export function categoryById(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id)
}

/* ------------------------------ 특수렌즈 5종 ------------------------------ */

export type SpecialItem = {
  id: string
  title: string
  scene: string
  desc: string
  chips: string[]
  image: string
  icon: string
  /** 비교샷(가이드) 경로 */
  href: string
  /** 가격 화면 경로 */
  priceHref: string
  priceLabel: string
}

export const SPECIAL_ITEMS: SpecialItem[] = [
  {
    id: 'drive',
    title: '드라이브렌즈',
    scene: '주·야간 대비감도',
    desc: '낮·밤·비 오는 날, 노면과 차선 경계가 얼마나 살아나는지 같은 장면으로 비교합니다.',
    chips: ['대비감도', '역광', '노면 난반사'],
    image: 'images/drive-day-kr.jpg',
    icon: 'car',
    href: '#/guide/drive',
    priceHref: '#/prices?tab=basic',
    priceLabel: '단초점 단가표',
  },
  {
    id: 'photochromic',
    title: '변색렌즈',
    scene: '한낮의 거리',
    desc: '한낮에는 선글라스만큼 짙어지고 실내에서는 투명으로. 트랜지션스 GEN S 기준으로 보여줍니다.',
    chips: ['2분 내 투명', '8가지 컬러', '루비 NEW'],
    image: 'images/photo-main.jpg',
    icon: 'sun',
    href: '#/guide/photochromic',
    priceHref: '#/prices?tab=basic',
    priceLabel: '변색 단가표',
  },
  {
    id: 'polar',
    title: '편광렌즈',
    scene: '물속 물고기 떼',
    desc: '수면 난반사를 걷어 물속 윤곽이 드러납니다. 렌즈 창을 끌어 차이를 확인합니다.',
    chips: ['수면 반사 제거', '물속이 보임', '낚시·골프'],
    image: 'images/polar-fish.jpg',
    icon: 'drop',
    href: '#/guide/polar',
    priceHref: '#/prices?tab=brand&kind=function',
    priceLabel: '편광 가격',
  },
  {
    id: 'nir',
    title: '근적외선렌즈',
    scene: '햇빛 아래 인물',
    desc: '햇빛·난방기·할로겐의 근적외선(780nm 이상) 열부하를 막고 눈가 열감을 줄입니다.',
    chips: ['NIR 780nm+', '유해광선 차단', '쿨링'],
    image: 'images/portrait.jpg',
    icon: 'shield',
    href: '#/guide/nir',
    priceHref: '#/prices?tab=basic',
    priceLabel: '근적외선 단가',
  },
  {
    id: 'guardian',
    title: '가디언렌즈',
    scene: '비 오는 밤, 왕복 4차로',
    desc: '야간운전 전용. 마주 오는 LED 전조등의 번짐을 잠재우고 차선을 더 멀리 읽습니다.',
    chips: ['야간 전용', '글레어 억제', '차선 인지'],
    image: 'images/drive-night.jpg',
    icon: 'moon',
    href: '#/guide/guardian',
    priceHref: '#/prices?tab=basic',
    priceLabel: '단초점 단가표',
  },
]

/* ------------------------------ 누진다초점 3사 ------------------------------ */

export type ProgressiveBrand = {
  key: 'nikon' | 'barilux' | 'asahi' | 'toniform'
  name: string
  /** 라인업 데이터가 준비됐는지 — false면 '카탈로그 사진 준비 중' 틀을 보여 줍니다 */
  ready: boolean
  note: string
}

export const PROGRESSIVE_BRANDS: ProgressiveBrand[] = [
  {
    key: 'nikon',
    name: '니콘',
    ready: true,
    note: '프레지오·씨맥스 8라인을 입문 → 프리미엄 가격순으로 배열했습니다.',
  },
  {
    key: 'barilux',
    name: '바리락스',
    ready: true,
    note: '리버티 → 컴포트 맥스 → 피지오 익스텐시 → Varilux XR 순서로 가격순 배열했습니다.',
  },
  {
    key: 'asahi',
    name: '아사히라이트',
    ready: true,
    note: '보웰 → 루쎈 프로 → 모바일 프로 → 다스 제니스 → 다스 글란츠 → 다스 로얄 순서(가격 오름차순)입니다.',
  },
  {
    key: 'toniform',
    name: '토니폼',
    ready: true,
    note: 'S1 → S3 → S5 → S7 → S9 → 듀오슬림 순서(가격 오름차순)입니다.',
  },
]

/** 홈·카테고리에서 함께 쓰는 매장 기본 단가표 전체 경로 */
export const FULL_PRICE_PATH = '#/prices?tab=basic'
