/**
 * 디지털 카탈로그 — 2종 나란히 비교에 쓰는 라인업 사전.
 *
 * 가격은 여기 적지 않고 `lenses.ts`의 실제 품목(basicColumns · PRODUCTS)을 그대로 참조합니다.
 * 그래야 2종 비교 화면에서 금액을 눌러 고친 값이 가격표·견적과 같은 저장값으로 이어집니다.
 */

import {
  BASIC_GROUPS,
  BRAND_LIST_PRODUCTS,
  PRODUCTS,
  basicColumnProduct,
  basicColumns,
  brandBy,
  visualOf,
  type BasicGroup,
  type BrandKey,
  type Kind,
  type Product,
  type VisualKey,
} from './lenses'

export type CatId = 'basic' | 'double' | 'function' | 'progressive' | 'special' | 'myopia'

export type CmpBadge = { icon: string; title: string; body: string }

export type CmpLine = {
  id: string
  cat: CatId
  /** 브랜드 표기 (니콘 · 바리락스 · 아사히라이트 · 토니폼 · 매장 기본) */
  brand: string
  name: string
  /** 카드 헤더의 한 줄 (예: '합리적 가격과 고품질의 만남') */
  slogan: string
  desc: string
  kind: Kind
  design: string
  visual: VisualKey
  /** 시야 썸네일 배경 사진 */
  hero: string
  /** 성능 게이지 5개 (0~100) — GAUGE_LABELS 순서 */
  gauge: number[]
  badges: CmpBadge[]
  /** 매장 기본 단가표 라인 */
  groupKey?: string
  /** 브랜드 가격표 품목 라인 */
  brandKey?: BrandKey
  priceName?: string
  /** 같은 굴절률에 설계가 둘일 때 고를 열 (예: 1.60asp) */
  preferCols?: string[]
  /** 가격 데이터가 없어 상담으로 두는 품목 */
  manual?: boolean
}

/** 카테고리별 5대 성능 지표 이름 */
export const GAUGE_LABELS: Record<CatId, string[]> = {
  progressive: ['원거리 시야', '중간거리 시야', '근거리 시야', '울렁임 감소', '시선 전환'],
  basic: ['얇기·외관', '중심 선명도', '가벼움', '눈 피로 감소', '주변부 왜곡 억제'],
  double: ['얇기', '눈이 작아 보이지 않음', '가장자리 선명도', '주변부 왜곡 억제', '적응 속도'],
  function: ['중간거리 시야', '근거리 편안함', '원거리 대응', '눈 피로 감소', '시야 넓이'],
  special: ['낮 대비감도', '야간 눈부심 억제', '자외선·청광 차단', '색 재현', '실내 사용성'],
  myopia: ['근시 진행 억제', '주변부 초점 제어', '착용 편안함', '도수 대응', '야외 활동'],
}

export const CAT_META: Record<CatId, { title: string; sub: string }> = {
  basic: { title: '기본렌즈 · 단초점', sub: '굴절률별 매장 단가와 중심 선명도를 나란히' },
  double: { title: '양면비구면', sub: '두께·주변부 왜곡·눈 크기를 설계별로 나란히' },
  function: { title: '기능성렌즈', sub: '오피스와 피로완화를 사용 거리로 나란히' },
  progressive: { title: '누진다초점', sub: '원·중·근거리 시야폭과 적응을 등급별로 나란히' },
  special: { title: '특수렌즈', sub: '드라이브·변색·편광·근적외선·가디언을 나란히' },
  myopia: { title: '근시억제렌즈', sub: '진행 억제 설계와 도수 대응을 나란히' },
}

const bd = (icon: string, title: string, body: string): CmpBadge => ({ icon, title, body })

const NIKON = '니콘'
const VARILUX = '바리락스'
const ASAHI = '아사히라이트'
const TONI = '토니폼'
const STORE = '매장 기본'

/* 시야 썸네일 배경 — 같은 카테고리 안에서는 같은 사진을 써서 차이만 보이게 합니다. */
const HERO_FAR = 'images/skyline.jpg'
const HERO_ROOM = 'images/office-room.jpg'
const HERO_EYE = 'images/corridor.jpg'

/* ------------------------------- 누진다초점 ------------------------------- */

const PROGRESSIVE: CmpLine[] = [
  /* ---- 니콘 8라인 ---- */
  {
    id: 'p-nk-entry',
    cat: 'progressive',
    brand: NIKON,
    name: '프레지오 엔트리',
    slogan: '첫 누진, 부담 없이 시작하는 소프트 설계',
    desc: '부드러운 소프트 디자인으로 첫 누진에 적응하기 좋은 입문 라인입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive1',
    hero: HERO_FAR,
    gauge: [88, 74, 72, 76, 72],
    badges: [bd('layers', '소프트 디자인', '초기 노안의 첫 누진에 맞춘 완만한 통로'), bd('target', '누진대 10/12/14mm', '안경테 크기에 맞춰 세 가지로 선택'), bd('clock', '적응 3~7일', '통로가 짧아 첫 적응 부담이 적습니다')],
    brandKey: 'nikon',
    priceName: '프레지오 엔트리',
  },
  {
    id: 'p-nk-first',
    cat: 'progressive',
    brand: NIKON,
    name: '프레지오 퍼스트',
    slogan: '운전이 잦은 분의 좌우 시선 이동에 맞춘 설계',
    desc: '수평 방향 움직임을 최적화해 차선을 훑을 때 흔들림이 적습니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [90, 78, 80, 88, 90],
    badges: [bd('car', '수평 시선 최적화', '좌우로 훑는 운전 시야에 맞춘 설계'), bd('target', '울렁임 억제', '곁눈질 시 흔들림을 줄였습니다'), bd('layers', '원용부 넓음', '먼 거리 판단이 중요한 운전에 유리')],
    brandKey: 'nikon',
    priceName: '프레지오 퍼스트',
  },
  {
    id: 'p-nk-move',
    cat: 'progressive',
    brand: NIKON,
    name: '프레지오 무브 INF',
    slogan: '얼굴과 안경테에 맞춘 뷰핏 개인맞춤',
    desc: '주변 시선이 많은 운전자와 다양한 프레임에 맞춰 설계를 조정합니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [92, 86, 88, 86, 88],
    badges: [bd('user', '뷰핏 테크놀로지', '안면각·경사각·정점간거리 반영'), bd('layers', '프레임 대응', '큰 테·커브 테도 설계로 흡수'), bd('target', '누진대 10/12/14mm', '쓰던 테에 맞춰 통로 길이 선택')],
    brandKey: 'nikon',
    priceName: '프레지오 무브 INF',
  },
  {
    id: 'p-nk-adv',
    cat: 'progressive',
    brand: NIKON,
    name: '프레지오 어드밴스 Z',
    slogan: '모니터·스마트폰이 많은 하루에 맞춘 중·근거리',
    desc: '디지털 기기 사용이 많은 고객의 중간거리 시야를 넓게 잡았습니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [90, 92, 84, 80, 86],
    badges: [bd('monitor', '중간거리 강화', '노트북·모니터 거리를 넓게'), bd('target', '빠른 초점 이동', '화면과 서류를 오가기 편합니다'), bd('layers', '프리폼 설계', '도수와 착용 위치를 함께 계산')],
    brandKey: 'nikon',
    priceName: '프레지오 어드밴스 Z',
  },
  {
    id: 'p-nk-wide',
    cat: 'progressive',
    brand: NIKON,
    name: '프레지오 와이드 Z',
    slogan: '원용과 중간부를 가장 넓게 쓰는 설계',
    desc: '높은 가입도에서도 원거리와 중간거리 시야가 좁아지지 않게 잡았습니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [96, 88, 82, 84, 84],
    badges: [bd('eye', '넓은 원용부', '먼 곳을 보는 면적이 넓습니다'), bd('target', '높은 ADD 대응', '가입도가 높아도 시야가 남습니다'), bd('layers', '주변부 수차 정리', '가장자리 흔들림을 눌렀습니다')],
    brandKey: 'nikon',
    priceName: '프레지오 와이드 Z',
  },
  {
    id: 'p-nk-power',
    cat: 'progressive',
    brand: NIKON,
    name: '프레지오 파워 Z',
    slogan: '울렁임에 예민한 고객을 위한 안정 설계',
    desc: '가입도 2.00 이상, 시야 왜곡에 민감한 고객에게 맞춘 상위 설계입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [94, 90, 88, 96, 92],
    badges: [bd('shield', '하단 수차 집중', '중·근용 주변부 흔들림을 줄였습니다'), bd('car', '골프·라이딩', '몸을 움직여도 시야가 안정적'), bd('target', '가입도 2.00+', '높은 가입도에서도 넓게')],
    brandKey: 'nikon',
    priceName: '프레지오 파워 Z',
  },
  {
    id: 'p-nk-master',
    cat: 'progressive',
    brand: NIKON,
    name: '씨맥스 마스터 Z',
    slogan: '양안시로 프리즘 부담까지 줄인 설계',
    desc: '고도수·고난시에서 양안시 기술로 피로 없이 넓은 시야를 만듭니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [96, 92, 90, 94, 94],
    badges: [bd('eye', '양안시 설계', '두 눈의 시선 차이를 함께 계산'), bd('layers', '프리즘 최소화', '고난시·부등시에서 편합니다'), bd('user', '큰 테·커브 지정', '자유로운 옵션으로 맞춤')],
    brandKey: 'nikon',
    priceName: '씨맥스 마스터 Z',
  },
  {
    id: 'p-nk-ultimate',
    cat: 'progressive',
    brand: NIKON,
    name: '씨맥스 얼티밋 Z',
    slogan: '시각 민감도까지 반영한 최상위 개인맞춤',
    desc: '대비감도·시습관·밝기 반응까지 반영해 개인 최적 시야를 만듭니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [98, 96, 94, 97, 97],
    badges: [bd('sparkle', '개인 맞춤 최적화', '시각 민감도와 시습관을 반영'), bd('eye', '대비감도 반영', '밝기 변화에 예민한 고객에'), bd('layers', '4D 설계', '도수 불균형·큰 프레임 대응')],
    brandKey: 'nikon',
    priceName: '씨맥스 얼티밋 Z',
  },

  /* ---- 바리락스 ---- */
  {
    id: 'p-vx-classic',
    cat: 'progressive',
    brand: VARILUX,
    name: '리버티 클래식',
    slogan: '첫 누진도 편안하게, 합리적인 시작',
    desc: '넓은 근거리와 매끄러운 시선 이동으로 적응이 쉬운 기본 라인입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive1',
    hero: HERO_FAR,
    gauge: [86, 76, 88, 78, 76],
    badges: [bd('book', '넓은 근거리', '독서·스마트폰이 편합니다'), bd('target', '누진대 11/14mm', '계단 없이 이어지는 시선 이동'), bd('clock', '적응 부담 적음', '첫 누진 고객에게')],
    brandKey: 'essilor',
    priceName: '리버티 클래식',
  },
  {
    id: 'p-vx-liberty',
    cat: 'progressive',
    brand: VARILUX,
    name: '리버티 3.0',
    slogan: '선명한 초점과 매끄러운 시선 이동',
    desc: '근거리가 넓고 초점이 선명해 일상 사용에 균형이 좋습니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [88, 80, 92, 82, 84],
    badges: [bd('target', '선명한 초점', '근거리 글씨가 또렷합니다'), bd('layers', '누진대 11/14mm', '테 크기에 맞춰 선택'), bd('book', '근거리 넓음', '서류·독서 비중이 높은 분께')],
    brandKey: 'essilor',
    priceName: '리버티 3.0',
  },
  {
    id: 'p-vx-liberty-fit',
    cat: 'progressive',
    brand: VARILUX,
    name: '리버티 3.0 Fit',
    slogan: '리버티 설계를 내 얼굴에 맞춰',
    desc: '개인맞춤으로 누진대와 시야를 착용자에 맞춰 조정합니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [90, 84, 94, 86, 88],
    badges: [bd('user', '개인맞춤', '안면 구조와 착용 위치 반영'), bd('layers', '누진대 11~14mm', '0.1mm 단위 조정'), bd('book', '근거리 강화', '가까운 작업이 많은 분께')],
    brandKey: 'essilor',
    priceName: '리버티 3.0 Fit',
  },
  {
    id: 'p-vx-comfort',
    cat: 'progressive',
    brand: VARILUX,
    name: '컴포트 맥스',
    slogan: '울렁임 적고 목·어깨가 편한 자세',
    desc: '누진 적응이 어려웠던 고객도 편하게 쓰도록 자세와 머리 움직임을 반영했습니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [90, 86, 90, 92, 88],
    badges: [bd('user', '자연스러운 자세', '목을 젖히지 않아도 됩니다'), bd('moon', '야간 대비감도', '밤 운전 경계가 살아납니다'), bd('target', '적응 실패 경험', '누진이 어려웠던 고객에게')],
    brandKey: 'essilor',
    priceName: '컴포트 맥스',
  },
  {
    id: 'p-vx-comfort-fit',
    cat: 'progressive',
    brand: VARILUX,
    name: '컴포트 맥스 Fit',
    slogan: '편한 자세 설계에 개인맞춤을 더하면',
    desc: '컴포트 설계에 개인맞춤을 더해 착용자 시야를 한 번 더 다듬습니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [92, 88, 92, 94, 90],
    badges: [bd('user', '개인맞춤 설계', '착용 위치·안면각 반영'), bd('target', '누진대 11~14mm', '테에 맞춰 조정'), bd('moon', '야간 대비감도', '밤에도 편안한 시야')],
    brandKey: 'essilor',
    priceName: '컴포트 맥스 Fit',
  },
  {
    id: 'p-vx-physio',
    cat: 'progressive',
    brand: VARILUX,
    name: '피지오 익스텐시',
    slogan: '동공 반응까지 반영한 선명도',
    desc: '피지오 3.0 대비 대비감과 선명도가 18% 올라간 설계입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [92, 90, 94, 90, 92],
    badges: [bd('eye', '동공 반응 반영', '밝기에 따라 달라지는 동공 크기 계산'), bd('target', '선명도 +18%', '피지오 3.0 대비'), bd('layers', '누진대 11/14mm', '안정적인 시선 이동')],
    brandKey: 'essilor',
    priceName: '바리락스 피지오 익스텐시',
  },
  {
    id: 'p-vx-physio-track',
    cat: 'progressive',
    brand: VARILUX,
    name: '피지오 익스텐시 Track',
    slogan: '가까운 거리를 가장 넓게 쓰는 설계',
    desc: '근거리 시습관(NVB)을 적용해 근용 시야를 25% 넓혔습니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [88, 88, 99, 90, 94],
    badges: [bd('book', '근용 +25%', '독서·스마트폰 시야 확장'), bd('eye', 'NVB 시습관', '가까운 거리 보는 습관 반영'), bd('target', '대비감 강화', '인쇄물·화면이 또렷')],
    brandKey: 'essilor',
    priceName: '바리락스 피지오 익스텐시 Track',
  },
  {
    id: 'p-vx-xr',
    cat: 'progressive',
    brand: VARILUX,
    name: 'Varilux XR Design',
    slogan: 'X 시리즈보다 49% 넓어진 선명 시야',
    desc: '광대역 비전 볼륨 설계로 원·중·근거리 선명 영역을 크게 넓혔습니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [96, 94, 92, 94, 96],
    badges: [bd('sparkle', '광대역 비전 볼륨', '세 거리 선명 영역을 함께 확장'), bd('target', '누진대 11/14mm', '테에 맞춘 선택'), bd('clock', '첫날 적응', '적응 기간을 줄인 설계')],
    brandKey: 'essilor',
    priceName: 'Varilux XR Design',
  },
  {
    id: 'p-vx-xr-fit',
    cat: 'progressive',
    brand: VARILUX,
    name: 'Varilux XR Fit',
    slogan: 'XR 설계를 개인 시습관에 맞춰',
    desc: '개인맞춤으로 누진대와 시야를 착용자 습관에 맞춰 조정합니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [97, 95, 94, 95, 97],
    badges: [bd('user', '개인맞춤', '시습관·안면 구조 반영'), bd('layers', '누진대 11~15mm', '0.1mm 단위 조정'), bd('sparkle', '선명 시야 확장', 'XR 설계 기반')],
    brandKey: 'essilor',
    priceName: 'Varilux XR Fit',
  },
  {
    id: 'p-vx-xr-pro',
    cat: 'progressive',
    brand: VARILUX,
    name: 'Varilux XR PRO',
    slogan: '아이코드·우위안·NVB를 모두 담은 4D',
    desc: '개인 맞춤 요소를 모두 반영한 최상위 설계입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [98, 97, 97, 97, 98],
    badges: [bd('sparkle', '4D 개인맞춤', '아이코드 + 우위안 + NVB'), bd('eye', '우위안 반영', '주로 쓰는 눈을 기준으로 최적화'), bd('book', '근거리 시습관', '가까운 작업까지 맞춤')],
    brandKey: 'essilor',
    priceName: 'Varilux XR PRO',
  },

  /* ---- 아사히라이트 ---- */
  {
    id: 'p-as-bowell',
    cat: 'progressive',
    brand: ASAHI,
    name: '보웰',
    slogan: '원·근거리 밸런스를 다시 맞춘 입문 누진',
    desc: '기존 원용 누진이 불편했던 고객을 위한 내면 비구면 누진입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive1',
    hero: HERO_FAR,
    gauge: [88, 78, 84, 82, 80],
    badges: [bd('layers', '내면 비구면', '원·근거리 밸런스 설계'), bd('target', '누진대 9~15mm', '테에 맞춰 선택'), bd('book', '근거리 보강', '독서·서류가 편합니다')],
    brandKey: 'asahi',
    priceName: '보웰',
  },
  {
    id: 'p-as-lucen',
    cat: 'progressive',
    brand: ASAHI,
    name: '루쎈 프로',
    slogan: '시습관을 반영한 다목적 프리미엄',
    desc: '일상 사용을 기준으로 시습관을 반영한 다목적 누진입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [90, 84, 88, 86, 86],
    badges: [bd('eye', '시습관 반영', '평소 보는 방식을 설계에 반영'), bd('layers', '내면 프리폼', '도수와 착용 위치를 함께 계산'), bd('target', '누진대 9~15mm', '테 크기별 선택')],
    brandKey: 'asahi',
    priceName: '루쎈 프로',
  },
  {
    id: 'p-as-mobile',
    cat: 'progressive',
    brand: ASAHI,
    name: '모바일 프로',
    slogan: '넓은 원용부와 편안한 중근용',
    desc: '넓은 원거리와 편안한 중간·근거리 시야를 함께 원하는 고객용입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [94, 92, 86, 86, 88],
    badges: [bd('eye', '넓은 원용부', '먼 곳 시야가 넓습니다'), bd('monitor', '중근용 편안함', '모니터·서류 전환이 부드럽습니다'), bd('user', '개인 맞춤', '내면 프리폼 설계')],
    brandKey: 'asahi',
    priceName: '모바일 프로',
  },
  {
    id: 'p-as-zenith',
    cat: 'progressive',
    brand: ASAHI,
    name: '다스 제니스 프로',
    slogan: '양면 설계로 넓게 쓰는 프리미엄',
    desc: '100% 개인 맞춤 양면 설계로 시야를 넓힌 프리미엄 라인입니다.',
    kind: 'progressive',
    design: '양면',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [96, 92, 92, 92, 92],
    badges: [bd('layers', '양면 디자인', '앞뒤를 함께 설계해 왜곡을 줄임'), bd('user', '100% 개인 맞춤', '착용자 기준으로 계산'), bd('eye', '넓은 시야', '세 거리 모두 여유')],
    brandKey: 'asahi',
    priceName: '다스 제니스 프로',
  },
  {
    id: 'p-as-glanz',
    cat: 'progressive',
    brand: ASAHI,
    name: '다스 글란츠 프로',
    slogan: '시습관을 반영한 하이엔드 양면',
    desc: '시습관을 정밀하게 반영해 가장 편안한 시야를 만드는 상위 라인입니다.',
    kind: 'progressive',
    design: '양면',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [97, 93, 94, 94, 94],
    badges: [bd('eye', '시습관 정밀 반영', '보는 습관을 설계에 이식'), bd('layers', '하이엔드 양면', '앞뒤 설계로 주변부 정리'), bd('sparkle', '선명도', '고도수에서도 안정')],
    brandKey: 'asahi',
    priceName: '다스 글란츠 프로',
  },
  {
    id: 'p-as-royal',
    cat: 'progressive',
    brand: ASAHI,
    name: '다스 로얄 프로',
    slogan: '라이프스타일까지 반영한 최상위',
    desc: '생활 방식까지 설계에 반영한 아사히라이트 최상위 누진입니다.',
    kind: 'progressive',
    design: '양면',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [98, 95, 96, 96, 96],
    badges: [bd('sparkle', '라이프스타일 설계', '직업·취미까지 반영'), bd('layers', '최상위 양면', '가장 넓은 시야'), bd('user', '100% 맞춤', '개인 전용 설계')],
    brandKey: 'asahi',
    priceName: '다스 로얄 프로',
  },

  /* ---- 토니폼 ---- */
  {
    id: 'p-tf-s1',
    cat: 'progressive',
    brand: TONI,
    name: '슈퍼토니 S1',
    slogan: '처음 쓰는 누진, 가장 합리적인 시작',
    desc: '첫 누진 고객을 위한 기본 설계입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive1',
    hero: HERO_FAR,
    gauge: [80, 68, 72, 72, 70],
    badges: [bd('layers', '마킹 ST1', '누진대 11/13/15mm'), bd('clock', '적응 우선', '완만한 통로 설계'), bd('target', '가격 대비 균형', '입문 상담에 적합')],
    brandKey: 'toniform',
    priceName: '슈퍼토니 S1',
  },
  {
    id: 'p-tf-s3',
    cat: 'progressive',
    brand: TONI,
    name: '슈퍼토니 S3',
    slogan: '사무와 일상 사이의 균형',
    desc: '입문에서 한 단계 올라와 사무 사용까지 커버하는 설계입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [84, 74, 78, 78, 76],
    badges: [bd('layers', '마킹 ST3', '누진대 9/11/13/15mm'), bd('monitor', '사무 대응', '모니터 거리 보강'), bd('target', '균형형 설계', '일상과 사무를 함께')],
    brandKey: 'toniform',
    priceName: '슈퍼토니 S3',
  },
  {
    id: 'p-tf-s5',
    cat: 'progressive',
    brand: TONI,
    name: '슈퍼토니 S5',
    slogan: '서류와 독서가 많은 하루',
    desc: '근거리와 중간거리를 고르게 쓰는 설계입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [86, 80, 84, 82, 82],
    badges: [bd('book', '독서·서류', '근거리 시야를 넓게'), bd('layers', '마킹 ST5', '누진대 9~15mm'), bd('monitor', '중간거리 보강', '화면과 서류 전환')],
    brandKey: 'toniform',
    priceName: '슈퍼토니 S5',
  },
  {
    id: 'p-tf-s7',
    cat: 'progressive',
    brand: TONI,
    name: '슈퍼토니 S7',
    slogan: '선명함을 한 단계 올린 상위 설계',
    desc: '주변부 수차를 줄여 선명한 시야를 주는 상위 라인입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [88, 84, 88, 86, 86],
    badges: [bd('target', '주변부 정리', '가장자리 흐림 감소'), bd('layers', '마킹 ST7', '누진대 9~15mm'), bd('sparkle', '선명도 강화', '고객 체감이 큰 단계')],
    brandKey: 'toniform',
    priceName: '슈퍼토니 S7',
  },
  {
    id: 'p-tf-s9',
    cat: 'progressive',
    brand: TONI,
    name: '슈퍼토니 S9',
    slogan: '토니폼 프리폼의 정점',
    desc: '가장 넓은 시야와 안정된 적응을 목표로 한 프리미엄 설계입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [90, 88, 90, 90, 90],
    badges: [bd('sparkle', '프리미엄 설계', '넓은 시야와 안정된 적응'), bd('layers', '마킹 ST9', '누진대 9~15mm'), bd('eye', '주변부 수차 제어', '곁눈질이 편합니다')],
    brandKey: 'toniform',
    priceName: '슈퍼토니 S9',
  },
  {
    id: 'p-tf-duo',
    cat: 'progressive',
    brand: TONI,
    name: '듀오슬림',
    slogan: '양면 설계로 더 얇고 넓게',
    desc: '양면 설계(DAS)로 두께를 줄이면서 시야를 넓힌 라인입니다.',
    kind: 'progressive',
    design: '양면',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [92, 88, 90, 92, 92],
    badges: [bd('layers', '양면 설계 DAS', '앞뒤를 함께 설계'), bd('ruler', '두께 감소', '고도수에서 유리'), bd('target', '넓은 시야', '양면으로 왜곡 정리')],
    brandKey: 'toniform',
    priceName: '듀오슬림',
  },

  /* ---- 매장 기본 누진 ---- */
  {
    id: 'p-basic-1',
    cat: 'progressive',
    brand: STORE,
    name: '누진 입문',
    slogan: '첫 다초점, 적응이 빠른 소프트 설계',
    desc: '매장 기본 단가로 바로 견적하는 입문 누진입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive1',
    hero: HERO_FAR,
    gauge: [80, 66, 70, 72, 70],
    badges: [bd('clock', '적응 우선', '통로가 짧은 소프트 설계'), bd('layers', '원·중·근 3존', '기본 구조를 그대로'), bd('target', '매장 단가', '코팅·가공 포함')],
    groupKey: 'prog1',
  },
  {
    id: 'p-basic-2',
    cat: 'progressive',
    brand: STORE,
    name: '누진 중급',
    slogan: '중간거리를 보강한 균형 설계',
    desc: '모니터와 서류 사용이 많은 고객에게 맞춘 중급 누진입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive2',
    hero: HERO_FAR,
    gauge: [84, 84, 84, 78, 80],
    badges: [bd('monitor', '중간거리 보강', '40~70cm 시야 확보'), bd('layers', '원·중·근 3존', '일상 사용 균형'), bd('target', '매장 단가', '코팅·가공 포함')],
    groupKey: 'prog2',
  },
  {
    id: 'p-basic-3',
    cat: 'progressive',
    brand: STORE,
    name: '누진 프리미엄',
    slogan: '개인맞춤으로 가장 넓은 시야폭',
    desc: '시야폭을 가장 넓게 가져간 매장 프리미엄 누진입니다.',
    kind: 'progressive',
    design: '프리폼',
    visual: 'progressive3',
    hero: HERO_FAR,
    gauge: [92, 90, 90, 88, 90],
    badges: [bd('sparkle', '개인맞춤 설계', '시야폭 최대'), bd('target', '적응 실패 경험', '운전·골프까지 대응'), bd('layers', '매장 단가', '코팅·가공 포함')],
    groupKey: 'prog3',
  },
]

/* -------------------------------- 양면비구면 -------------------------------- */

const DOUBLE: CmpLine[] = [
  {
    id: 'd-kr',
    cat: 'double',
    brand: STORE,
    name: '국산 양면비구면',
    slogan: '앞뒤를 모두 깎아 두께부터 줄인 기본',
    desc: '앞뒤를 비구면으로 다듬어 두께와 가장자리 왜곡을 줄인 국산 라인입니다.',
    kind: 'single',
    design: '양면비구면',
    visual: 'double',
    hero: HERO_FAR,
    gauge: [80, 78, 82, 78, 80],
    badges: [bd('layers', '양면 비구면', '앞면·뒷면을 함께 설계'), bd('ruler', '두께 감소', '고도수에서 차이가 큽니다'), bd('clock', '주문 가공 2~3일', '전 품목 주문 가공')],
    groupKey: 'kr-dbl',
  },
  {
    id: 'd-as',
    cat: 'double',
    brand: STORE,
    name: '아사히 프리미엄 양면',
    slogan: '프리미엄 소재의 양면비구면',
    desc: '아사히 프리미엄 소재에 양면 설계를 더한 라인입니다.',
    kind: 'single',
    design: '양면비구면',
    visual: 'double',
    hero: HERO_FAR,
    gauge: [88, 84, 88, 84, 86],
    badges: [bd('layers', '아사히 프리미엄 소재', '투명도와 코팅이 한 단계 위'), bd('ruler', '얇고 선명', '고도수에서도 균형'), bd('target', '국산 양면에서 업그레이드', '체감 차이가 큽니다')],
    groupKey: 'asahi-dbl',
  },
  {
    id: 'd-myopsi',
    cat: 'double',
    brand: NIKON,
    name: '마이옵시',
    slogan: '눈이 작아 보이는 정도까지 줄인 양면',
    desc: '니콘 마이옵시 — 두께와 눈 크기, 가장자리 왜곡을 함께 잡습니다.',
    kind: 'single',
    design: '양면비구면',
    visual: 'double',
    hero: HERO_FAR,
    gauge: [92, 94, 92, 90, 90],
    badges: [bd('user', '미용 우수성', '눈이 작아 보이는 현상 최소'), bd('ruler', '극강의 얇기', '같은 굴절률에서도 얇습니다'), bd('clock', '빠른 적응', '어지러움이 적습니다')],
    groupKey: 'myopsi',
  },
  {
    id: 'd-inf',
    cat: 'double',
    brand: NIKON,
    name: '씨맥스 INF',
    slogan: '8축 개인맞춤으로 만든 단초점',
    desc: '개인 시각 민감도와 착용 위치를 반영한 프리미엄 맞춤 단초점입니다.',
    kind: 'single',
    design: '프리폼',
    visual: 'freeform',
    hero: HERO_FAR,
    gauge: [96, 94, 96, 94, 92],
    badges: [bd('user', '8축 개인맞춤', '시각 민감도·착용 위치 반영'), bd('layers', '베이스 커브 B2~B8', '큰 테·선글라스 대응'), bd('ruler', '-16.00 대응', '고도근시까지 커버')],
    groupKey: 'seemax-inf',
  },
  {
    id: 'd-as-mono',
    cat: 'double',
    brand: ASAHI,
    name: '모노비전 프로',
    slogan: '주변부 흐림을 줄인 내면 프리폼',
    desc: '점 가공 수차 제어로 주변부 흐림을 최소화한 개인맞춤 단초점입니다.',
    kind: 'single',
    design: '프리폼',
    visual: 'freeform',
    hero: HERO_FAR,
    gauge: [92, 88, 94, 88, 90],
    badges: [bd('target', '점 가공 수차제어', '주변부 흐림 최소화'), bd('user', '100% 개인 맞춤', '내면 프리폼 설계'), bd('layers', '편광·변색 선택', '옵션 확장 가능')],
    brandKey: 'asahi',
    priceName: '모노비전 프로',
  },
  {
    id: 'd-as-mono-pro',
    cat: 'double',
    brand: ASAHI,
    name: '다스 모노비전 프로',
    slogan: '양면복합 설계의 최상위 단초점',
    desc: '양면복합 설계로 주변부 흐림을 가장 적게 만든 프리미엄 단초점입니다.',
    kind: 'single',
    design: '양면비구면',
    visual: 'double',
    hero: HERO_FAR,
    gauge: [98, 96, 98, 96, 94],
    badges: [bd('layers', '양면복합 설계', '앞뒤를 모두 개인 맞춤'), bd('sparkle', '최상위 프리미엄', '선명도 우선 고객에게'), bd('user', '미용 우수성', '얼굴선이 꺾이지 않습니다')],
    brandKey: 'asahi',
    priceName: '다스 모노비전 프로',
  },
  {
    id: 'd-tf-das',
    cat: 'double',
    brand: TONI,
    name: '슈퍼토니 싱글핏 DAS',
    slogan: '수차제어·적응력·편안함 100% 평가',
    desc: '양면비구면 싱글렌즈로 수차제어와 적응력을 끌어올린 라인입니다.',
    kind: 'single',
    design: '양면비구면',
    visual: 'double',
    hero: HERO_FAR,
    gauge: [86, 84, 90, 86, 86],
    badges: [bd('layers', '양면 DAS 설계', '수차제어·적응력 평가 100'), bd('ruler', '1.60~1.74', '고도수 슬림'), bd('target', '가격 대비', '프리미엄 설계를 합리적으로')],
    brandKey: 'toniform',
    priceName: '슈퍼토니 싱글핏 DAS',
  },
  {
    id: 'd-nk-nl',
    cat: 'double',
    brand: NIKON,
    name: 'NL 양면비구면 RX',
    slogan: '큰 테·선글라스 도수까지 양면 설계',
    desc: '니콘 NL 양면비구면 — 큰 프레임과 선글라스 도수에 맞춘 양면 설계입니다.',
    kind: 'single',
    design: '양면비구면',
    visual: 'double',
    hero: HERO_FAR,
    gauge: [94, 92, 92, 90, 88],
    badges: [bd('layers', 'SEE+UV RX', '양면비구면 설계'), bd('user', '큰 테 대응', '선글라스 도수도 가능'), bd('ruler', '1.60~1.74', '태국 주문 8~9일')],
    brandKey: 'nikon',
    priceName: 'NL 양면비구면 RX',
  },
]

/* --------------------------------- 기본렌즈 --------------------------------- */

const BASIC: CmpLine[] = [
  {
    id: 'b-kr',
    cat: 'basic',
    brand: STORE,
    name: '국산 단초점',
    slogan: '합리적 가격과 고품질의 만남',
    desc: '가장 기본이 되는 국산 단초점. 1.50부터 1.74까지 한 가격표로 정리했습니다.',
    kind: 'single',
    design: '비구면',
    visual: 'aspheric',
    hero: HERO_FAR,
    gauge: [62, 70, 72, 66, 60],
    badges: [bd('layers', '구면 · 비구면', '1.50 구면부터 1.74 비구면까지'), bd('clock', '여벌 재고', '1.56·1.60은 당일 가공'), bd('shield', '초발수 코팅', '자외선 99.9% 차단')],
    groupKey: 'kr',
  },
  {
    id: 'b-as',
    cat: 'basic',
    brand: ASAHI,
    name: '아사히 프리미엄 단초점',
    slogan: '투명도와 코팅이 한 단계 위',
    desc: '아사히 프리미엄 소재의 단초점. 국산에서 올라오는 첫 업그레이드입니다.',
    kind: 'single',
    design: '비구면',
    visual: 'aspheric',
    hero: HERO_FAR,
    gauge: [70, 80, 78, 74, 70],
    badges: [bd('layers', 'UV3G 카탈로그', '1.50~1.74 전 굴절률'), bd('shield', '⊙ 포그마킹', '아사히 인증 표시'), bd('sparkle', '프리미엄 소재', '투명도와 코팅이 우수')],
    groupKey: 'asahi',
    preferCols: ['1.50', '1.56', '1.60asp', '1.67', '1.74'],
  },
  {
    id: 'b-photo',
    cat: 'basic',
    brand: STORE,
    name: '기본 변색',
    slogan: '실내는 투명, 야외는 짙게',
    desc: '국산(ARION) 변색. 실내에서는 투명하고 야외에서는 짙어집니다.',
    kind: 'function',
    design: '비구면',
    visual: 'photochromic',
    hero: 'images/sunny-street.jpg',
    gauge: [66, 72, 70, 74, 64],
    badges: [bd('sun', 'POTI 5컬러', '그레이·브라운·핑크·퍼플·블루'), bd('shield', '자외선 100%', '실내 투명 · 야외 짙게'), bd('target', '가격 우선', '기본 변색 상담에')],
    groupKey: 'photo',
  },
  {
    id: 'b-photo-as',
    cat: 'basic',
    brand: ASAHI,
    name: '아사히 변색',
    slogan: '틴트 9컬러부터 스핀코팅 청광까지',
    desc: '아사히 프리미엄 소재의 변색. 컬러 선택 폭이 넓습니다.',
    kind: 'function',
    design: '비구면',
    visual: 'photochromic',
    hero: 'images/sunny-street.jpg',
    gauge: [74, 80, 76, 78, 72],
    badges: [bd('sun', '틴트 9컬러', 'TT7 SP 틴트 컬러 선택'), bd('monitor', '스핀코팅 청광', 'RS9 SP 청광 변색'), bd('shield', '자외선 100%', '선실크 선글라스 옵션')],
    groupKey: 'photo-asahi',
  },
]

/* -------------------------------- 기능성렌즈 -------------------------------- */

const FUNCTION: CmpLine[] = [
  {
    id: 'f-home',
    cat: 'function',
    brand: NIKON,
    name: '홈&오피스 프로',
    slogan: '실내 거리 전체를 편하게',
    desc: '실내·오피스 환경에 최적화된 넓은 시야. 3m·2m·1m 중 주로 쓰는 거리를 고릅니다.',
    kind: 'office',
    design: '프리폼',
    visual: 'office',
    hero: HERO_ROOM,
    gauge: [92, 84, 70, 84, 88],
    badges: [bd('monitor', '타입 3m/2m/1m', '주로 보는 거리를 선택'), bd('layers', '누진대 20/22mm', '실내 전용 설계'), bd('user', '회의·서류', '실내 업무가 많은 고객')],
    groupKey: 'home-office-pro',
  },
  {
    id: 'f-soltes-pro',
    cat: 'function',
    brand: NIKON,
    name: '솔테스 와이드 프로',
    slogan: '데스크 작업에 가장 넓은 근거리',
    desc: '데스크 환경에 맞춘 넓은 근거리 시야. 네오보다 36% 넓습니다.',
    kind: 'office',
    design: '프리폼',
    visual: 'office',
    hero: HERO_ROOM,
    gauge: [86, 96, 40, 82, 90],
    badges: [bd('monitor', '시야 +36%', '솔테스 와이드 네오 대비'), bd('book', '타입 1~4', '2m 이내 근거리 최적'), bd('user', '바느질·공예·네일', '손끝 작업에도')],
    groupKey: 'soltes-pro',
  },
  {
    id: 'f-soltes-neo',
    cat: 'function',
    brand: NIKON,
    name: '솔테스 와이드 네오',
    slogan: '여벌이면 12만원, 3~4일',
    desc: '데스크 환경 근거리에 맞춘 실속형 오피스 렌즈입니다.',
    kind: 'office',
    design: '프리폼',
    visual: 'office',
    hero: HERO_ROOM,
    gauge: [84, 92, 36, 78, 84],
    badges: [bd('monitor', '타입 1·2', '근용도수 +1.00~+3.00'), bd('clock', '여벌 3~4일', '빠른 납기'), bd('target', '실속형', '두 번째 안경으로')],
    groupKey: 'soltes-neo',
  },
  {
    id: 'f-office-basic',
    cat: 'function',
    brand: STORE,
    name: '오피스 (기본)',
    slogan: '모니터 전용, 목을 젖히지 않고',
    desc: '사무실·모니터 전용 기본 오피스 렌즈입니다. 운전·원거리에는 쓰지 않습니다.',
    kind: 'office',
    design: '프리폼',
    visual: 'office',
    hero: HERO_ROOM,
    gauge: [74, 84, 30, 70, 76],
    badges: [bd('monitor', '모니터 60cm~1m', '실내 전용 설계'), bd('layers', '누진대 20mm', '중간·근거리 중심'), bd('info', '실내 전용', '운전·원거리 불가 안내')],
    groupKey: 'office',
  },
  {
    id: 'f-as-office',
    cat: 'function',
    brand: ASAHI,
    name: '오피스 프로',
    slogan: '세 가지 타입의 내면 프리폼 오피스',
    desc: '고객의 일상에 맞춰 명시거리를 고르는 프리미엄 오피스 렌즈입니다.',
    kind: 'office',
    design: '프리폼',
    visual: 'office',
    hero: HERO_ROOM,
    gauge: [90, 94, 34, 88, 90],
    badges: [bd('monitor', '명시거리 1~4m', '세 타입 중 선택'), bd('layers', '내면 프리폼', '누진대 12mm'), bd('user', '인셋 조정', '2.5mm 기본(0~4)')],
    brandKey: 'asahi',
    priceName: '오피스 프로',
  },
  {
    id: 'f-as-das-office',
    cat: 'function',
    brand: ASAHI,
    name: '다스 오피스 프로',
    slogan: '양면복합형 최고급 오피스',
    desc: '더 넓은 중·근용 범위로 실내 활동이 많은 고객을 위한 최고급 오피스입니다.',
    kind: 'office',
    design: '프리폼',
    visual: 'office',
    hero: HERO_ROOM,
    gauge: [94, 96, 38, 90, 94],
    badges: [bd('layers', '양면복합 설계', '중·근용 범위 확장'), bd('sparkle', '최고급 오피스', '넓은 시야 우선'), bd('monitor', '명시거리 1~4m', 'ADD 0.75~3.50')],
    brandKey: 'asahi',
    priceName: '다스 오피스 프로',
  },
  {
    id: 'f-vx-immersia',
    cat: 'function',
    brand: VARILUX,
    name: '바리락스 이머시아',
    slogan: '실내 전용, 근거리가 76% 넓게',
    desc: '대화·작업·스마트폰 세 거리를 기준으로 설계한 실내 전용 누진입니다.',
    kind: 'office',
    design: '프리폼',
    visual: 'office',
    hero: HERO_ROOM,
    gauge: [90, 96, 30, 86, 92],
    badges: [bd('book', '근거리 +76%', '일반 누진 대비'), bd('layers', '누진대 9mm', 'Mid(~1.5m)/Room(~3m)'), bd('eye', '동공 크기 반영', 'W.A.V.E 2.0 설계')],
    brandKey: 'essilor',
    priceName: '바리락스 이머시아',
  },
  {
    id: 'f-tf-office',
    cat: 'function',
    brand: TONI,
    name: '슈퍼토니 오피스핏',
    slogan: '명시거리를 고르는 직장인 실내 렌즈',
    desc: '가입도별 명시거리(1.3m/2m/4m)를 고를 수 있는 실내 근무용 렌즈입니다.',
    kind: 'office',
    design: '프리폼',
    visual: 'office',
    hero: HERO_ROOM,
    gauge: [84, 94, 30, 86, 86],
    badges: [bd('monitor', '명시거리 1.3/2/4m', '근무 환경에 맞춰 선택'), bd('layers', '마킹 SO', '누진대 12mm'), bd('clock', '적응 평가 100', '편안함 100 평가')],
    brandKey: 'toniform',
    priceName: '슈퍼토니 오피스핏',
  },
  {
    id: 'f-relax-plus',
    cat: 'function',
    brand: NIKON,
    name: '릴랙씨 네오 플러스',
    slogan: '트윈 존 + 9축 수차 제어',
    desc: '조절 완화와 넓은 시야를 함께 주는 기능성 단초점입니다.',
    kind: 'single',
    design: '양면비구면',
    visual: 'freeform',
    hero: HERO_ROOM,
    gauge: [88, 94, 88, 94, 90],
    badges: [bd('eye', '트윈 존', '클리어존 + 릴랙스존'), bd('layers', '9축 수차 제어', '고도수·복잡한 도수에'), bd('monitor', '최대 편차 1.75', '사무 업무가 많은 고객')],
    groupKey: 'relaxsee-plus',
  },
  {
    id: 'f-relax-neo',
    cat: 'function',
    brand: NIKON,
    name: '릴랙씨 네오',
    slogan: '가까운 곳을 오래 봐도 편하게',
    desc: '모양체근 긴장을 완화해 장시간 근거리 사용의 피로를 줄입니다.',
    kind: 'single',
    design: '양면비구면',
    visual: 'freeform',
    hero: HERO_ROOM,
    gauge: [86, 92, 86, 92, 88],
    badges: [bd('eye', '조절 완화', '모양체근 긴장을 덜어 줌'), bd('layers', '개인맞춤', '최대 편차 0.75~1.75'), bd('clock', '편안한 근거리', '오후의 눈 피로')],
    groupKey: 'relaxsee-neo',
  },
  {
    id: 'f-bluv',
    cat: 'function',
    brand: NIKON,
    name: 'BLUV PLUS',
    slogan: '양면 자외선 차단 + 블루라이트',
    desc: '스크린 부스터로 근용 시야를 8% 넓힌 눈보호 기능성 단초점입니다.',
    kind: 'single',
    design: '비구면',
    visual: 'blue',
    hero: HERO_ROOM,
    gauge: [84, 88, 84, 86, 84],
    badges: [bd('shield', 'E-SPF 25', '양면 자외선 차단'), bd('sparkle', '블루라이트 34.5%', '380~500nm 평균 차단'), bd('monitor', '근용 +8%', '스크린 부스터 설계')],
    groupKey: 'bluv-plus',
  },
  {
    id: 'f-eyezen-start',
    cat: 'function',
    brand: VARILUX,
    name: '아이젠 스타트',
    slogan: 'DualOptim 설계의 기능성 단초점',
    desc: '멀리와 스마트폰 시선을 함께 계산해 주변부 울렁임을 줄였습니다.',
    kind: 'single',
    design: '프리폼',
    visual: 'freeform',
    hero: HERO_ROOM,
    gauge: [82, 86, 88, 82, 86],
    badges: [bd('eye', 'DualOptim', '두 거리 시선을 함께 계산'), bd('layers', 'RX 개인맞춤', '1.50~1.74'), bd('target', '전 연령', '피로도를 낮춘 설계')],
    brandKey: 'essilor',
    priceName: '아이젠 스타트',
  },
  {
    id: 'f-eyezen-boost',
    cat: 'function',
    brand: VARILUX,
    name: '아이젠 부스트',
    slogan: '하단에 미세 도수를 더한 피로완화',
    desc: 'Eyezen Focus로 조절 부담을 낮춘 18~45세 피로완화 렌즈입니다.',
    kind: 'single',
    design: '프리폼',
    visual: 'freeform',
    hero: HERO_ROOM,
    gauge: [84, 92, 86, 90, 88],
    badges: [bd('eye', 'Eyezen Focus', '하단 미세 도수 4단계'), bd('layers', '도수변화 0.40~1.10', '연령대별 선택'), bd('clock', '18~45세', '스마트폰·PC 사용자')],
    brandKey: 'essilor',
    priceName: '아이젠 부스트',
  },
  {
    id: 'f-as-elife',
    cat: 'function',
    brand: ASAHI,
    name: '이라이프 프로',
    slogan: '눈의 피로를 덜어 주는 개인맞춤',
    desc: '초기 중년안 고객의 불편함을 덜어 주는 피로 감소 렌즈입니다.',
    kind: 'function',
    design: '프리폼',
    visual: 'freeform',
    hero: HERO_ROOM,
    gauge: [86, 94, 86, 92, 88],
    badges: [bd('eye', '피로 감소 설계', 'ADD +0.50~+1.50'), bd('layers', '누진대 9~15mm', '테에 맞춰 선택'), bd('user', '개인맞춤', '시습관 반영')],
    brandKey: 'asahi',
    priceName: '이라이프 프로',
  },
  {
    id: 'f-as-das-elife',
    cat: 'function',
    brand: ASAHI,
    name: '다스 이라이프 프로',
    slogan: '양면 개인맞춤 최고급 피로 감소',
    desc: '양면 개인맞춤으로 피로 감소를 최고급으로 끌어올린 라인입니다.',
    kind: 'function',
    design: '프리폼',
    visual: 'freeform',
    hero: HERO_ROOM,
    gauge: [90, 96, 88, 94, 92],
    badges: [bd('layers', '양면 개인맞춤', '앞뒤를 함께 설계'), bd('eye', '고위수차 반영', '정밀한 피로 감소'), bd('sparkle', '최고급형', '민감한 고객에게')],
    brandKey: 'asahi',
    priceName: '다스 이라이프 프로',
  },
  {
    id: 'f-tf-relax',
    cat: 'function',
    brand: TONI,
    name: '슈퍼토니 릴렉스핏',
    slogan: '초보 누진과 근거리 피로를 함께',
    desc: '초보 누진 착용자와 근거리 작업 피로를 덜어 주는 렌즈입니다.',
    kind: 'function',
    design: '프리폼',
    visual: 'freeform',
    hero: HERO_ROOM,
    gauge: [82, 90, 88, 88, 84],
    badges: [bd('eye', '가입도 A+0.75/1.00', '근거리 부담 완화'), bd('layers', '마킹 SR', '누진대 14mm'), bd('clock', '적응력 95', '편안함 95 평가')],
    brandKey: 'toniform',
    priceName: '슈퍼토니 릴렉스핏',
  },
]

/* -------------------------------- 특수렌즈 -------------------------------- */

const SPECIAL: CmpLine[] = [
  {
    id: 's-drive',
    cat: 'special',
    brand: ASAHI,
    name: '드라이브 · Smart All MPD',
    slogan: '낮과 밤, 운전 눈부심을 함께',
    desc: 'HEV 영역까지 차단해 PC·모바일·운전을 한 장으로 쓰는 청광차단 렌즈입니다.',
    kind: 'function',
    design: '비구면',
    visual: 'drive',
    hero: 'images/drive-day-kr.jpg',
    gauge: [80, 82, 76, 88, 80],
    badges: [bd('car', '주·야간 겸용', '운전 시 자외선·눈부심 차단'), bd('monitor', 'PC·모바일', 'HEV 영역까지 차단'), bd('shield', 'MR-8 · 포그마킹', '아사히 인증 표시')],
    brandKey: 'asahi',
    priceName: 'Smart All MPD 청광차단+',
  },
  {
    id: 's-photo-as',
    cat: 'special',
    brand: ASAHI,
    name: '변색 · 아사히',
    slogan: '야외는 짙게, 실내는 투명하게',
    desc: '틴트 9컬러부터 스핀코팅 청광 변색까지 고를 수 있습니다.',
    kind: 'function',
    design: '비구면',
    visual: 'photochromic',
    hero: 'images/sunny-street.jpg',
    gauge: [78, 70, 88, 84, 54],
    badges: [bd('sun', '틴트 9컬러', 'TT7 SP 컬러 선택'), bd('monitor', '스핀코팅 청광', 'RS9 SP 청광 변색'), bd('shield', 'UV 100%', '실내 투명 · 야외 짙게')],
    groupKey: 'photo-asahi',
  },
  {
    id: 's-photo',
    cat: 'special',
    brand: STORE,
    name: '변색 · 기본',
    slogan: '가장 합리적인 변색 상담',
    desc: '국산(ARION) 변색으로 실내 투명·야외 짙게를 기본으로 챙깁니다.',
    kind: 'function',
    design: '비구면',
    visual: 'photochromic',
    hero: 'images/sunny-street.jpg',
    gauge: [72, 66, 82, 80, 58],
    badges: [bd('sun', 'POTI 5컬러', '그레이·브라운·핑크·퍼플·블루'), bd('target', 'PHOTO 청광', '1.56 12만'), bd('shield', 'UV 100%', '실내 투명 · 야외 짙게')],
    groupKey: 'photo',
  },
  {
    id: 's-polar',
    cat: 'special',
    brand: STORE,
    name: '편광',
    slogan: '수면 반사를 걷어 물속을 보여 줍니다',
    desc: '눈부심과 난반사를 걷어내는 편광. 낚시·골프·운전에 씁니다.',
    kind: 'function',
    design: '비구면',
    visual: 'drive',
    hero: 'images/polar-fish.jpg',
    gauge: [92, 90, 70, 96, 40],
    badges: [bd('drop', '수면 반사 제거', '물속 윤곽이 드러남'), bd('car', '운전 눈부심', '노면 난반사 감소'), bd('info', '가격 상담', '굴절률·착색에 따라 달라집니다')],
    manual: true,
  },
  {
    id: 's-nir',
    cat: 'special',
    brand: STORE,
    name: '근적외선 차단',
    slogan: '가시광은 그대로, 열부하만 막습니다',
    desc: '780nm 이상 근적외선과 열을 막아 망막 부담을 줄입니다.',
    kind: 'function',
    design: '비구면',
    visual: 'nir',
    hero: 'images/portrait.jpg',
    gauge: [76, 70, 90, 86, 86],
    badges: [bd('shield', 'NIR 780nm+', '근적외선·열 차단'), bd('eye', '눈가 열감', '색감은 그대로'), bd('info', '황반·백내장 예방', '예방 관점 설명')],
    groupKey: 'nir',
  },
  {
    id: 's-guardian',
    cat: 'special',
    brand: STORE,
    name: '가디언',
    slogan: '야간운전 전용, 전조등 번짐 억제',
    desc: '마주 오는 LED 전조등 번짐을 줄이고 차선을 더 멀리 읽는 야간 전용 렌즈입니다.',
    kind: 'function',
    design: '비구면',
    visual: 'night',
    hero: 'images/drive-night.jpg',
    gauge: [82, 96, 74, 88, 78],
    badges: [bd('moon', '야간 전용', '낮 대비감도보다 밤 집중'), bd('car', '번짐 -62%', '전조등 글레어 억제'), bd('info', '가격 상담', '매장 단가로 안내')],
    manual: true,
  },
]

/* -------------------------------- 근시억제 -------------------------------- */

const MYOPIA: CmpLine[] = [
  {
    id: 'm-stellest',
    cat: 'myopia',
    brand: VARILUX,
    name: '스텔리스트',
    slogan: '2년 평균 71% 근시 진행 억제',
    desc: '중심 단초점 + 1,021개 마이크로렌즈로 주변부를 망막 앞에 맺히게 합니다.',
    kind: 'myopia',
    design: '',
    visual: 'myopia',
    hero: HERO_EYE,
    gauge: [92, 94, 88, 90, 86],
    badges: [bd('target', 'H.A.L.T.', '11개 링 근시억제존'), bd('sparkle', '1,021 마이크로렌즈', '고도화 비구면 설계'), bd('shield', 'FDA 승인', '2년 평균 71% 억제')],
    brandKey: 'essilor',
    priceName: '스텔리스트',
  },
  {
    id: 'm-prevencia',
    cat: 'myopia',
    brand: VARILUX,
    name: '스텔리스트 프리벤시아',
    slogan: '근시억제 + 블루 바이올렛 차단',
    desc: 'Light Scan으로 UV와 블루 바이올렛을 걸러 주는 근시억제 렌즈입니다.',
    kind: 'myopia',
    design: '',
    visual: 'myopia',
    hero: HERO_EYE,
    gauge: [90, 92, 90, 90, 88],
    badges: [bd('eye', 'Light Scan', 'E-SPF 35 UV 차단'), bd('shield', '400~455nm 필터', '필요한 가시광은 통과'), bd('user', '직경 70/65/60/55', '얼굴·테에 맞춰 선택')],
    brandKey: 'essilor',
    priceName: '스텔리스트 프리벤시아',
  },
]

export const COMPARE_LINES: CmpLine[] = [...BASIC, ...DOUBLE, ...FUNCTION, ...PROGRESSIVE, ...SPECIAL, ...MYOPIA]

/* ------------------------------- 가격 해석 ------------------------------- */

export type CmpPrice = {
  index: number
  /** 이 칸의 실제 품목 (없으면 상담 칸) */
  product?: Product
  /** 권장소비자가 (net이면 null) */
  base: number | null
  /** 이미 매장 단가(할인 없음) */
  net?: boolean
  /** 수기 상담 품목의 저장 키 */
  manualId?: string
  /** 굴절률 아래 부가 옵션 안내 (예: '고난시 +20,000') */
  addon?: string
}

const groupOf = (key: string): BasicGroup | undefined => BASIC_GROUPS.find((g) => g.key === key)

/** 라인업 하나의 굴절률별 가격 (1.74 → 1.50 순) */
export function linePrices(line: CmpLine): CmpPrice[] {
  if (line.manual) {
    return [1.74, 1.67, 1.6, 1.56, 1.5].map((i) => ({ index: i, base: null, manualId: `m:cmp-${line.id}-${i}` }))
  }

  if (line.groupKey) {
    const g = groupOf(line.groupKey)
    if (!g) return []
    const cols = basicColumns(g)
    const byIndex = new Map<number, CmpPrice>()
    for (const c of cols) {
      const prefer = line.preferCols?.includes(c.key)
      const existing = byIndex.get(c.index)
      const p = basicColumnProduct(g.key, c.key)
      if (!p) continue
      if (existing && !prefer) continue
      byIndex.set(c.index, { index: c.index, product: p, base: p.price, net: true, addon: c.addon })
    }
    return [...byIndex.values()].sort((a, b) => b.index - a.index)
  }

  if (line.brandKey && line.priceName) {
    const items = PRODUCTS.filter((p) => p.brand === line.brandKey && p.name === line.priceName)
    const byIndex = new Map<number, Product>()
    for (const p of items) if (!byIndex.has(p.index)) byIndex.set(p.index, p)
    return [...byIndex.entries()]
      .map(([index, p]) => ({ index, product: p, base: p.price, net: p.net }))
      .sort((a, b) => b.index - a.index)
  }

  return []
}

/* --------------------------- 브랜드 가격표에서 열 때 --------------------------- */

const KIND_TO_CAT: Record<Kind, CatId> = {
  single: 'basic',
  progressive: 'progressive',
  office: 'function',
  function: 'function',
  myopia: 'myopia',
}

/** 브랜드·종류로 비교 후보를 만들 때, 손으로 적지 않은 라인업은 자동으로 채웁니다. */
function autoLine(p: Product): CmpLine {
  const cat = KIND_TO_CAT[p.kind]
  const design = p.design === 'double' ? '양면비구면' : p.design === 'spherical' ? '구면' : p.design === 'aspheric' ? '비구면' : p.design === 'freeform' ? '프리폼' : ''
  // 가격대와 설계로 성능을 추정합니다(상담용 근사값).
  const cheap = (p.price ?? 300_000) < 300_000
  const mid = (p.price ?? 300_000) < 700_000
  const base = cheap ? 76 : mid ? 84 : 92
  const designBonus = p.design === 'double' ? 4 : p.design === 'freeform' ? 2 : 0
  const g = [base, base + designBonus, base - 4, base + (cheap ? 0 : 4), base]
  return {
    id: `auto-${p.brand}-${p.name}-${p.index}`.replace(/\s+/g, ''),
    cat,
    brand: brandBy(p.brand).name,
    name: p.name,
    slogan: p.tags.slice(0, 2).join(' · ') || '가격표 등록 품목',
    desc: '',
    kind: p.kind,
    design,
    visual: visualOf(p),
    hero: HERO_FAR,
    gauge: g,
    badges: [
      bd('layers', design || '설계', '가격표에 등록된 사양 그대로'),
      bd('target', `1.${String(Math.round(p.index * 100)).padStart(2, '0')}`, '이 굴절률 기준 매장가'),
      bd('info', '안경사 메모', '상담 모드에서는 표시되지 않습니다'),
    ],
    brandKey: p.brand,
    priceName: p.name,
  }
}

/** 브랜드 가격표(brand·kind)에서 쓸 비교 후보 — 손으로 적은 라인업 우선, 나머지는 자동 생성 */
export function brandCompareLines(brand?: BrandKey | 'all', kind?: Kind | 'all'): CmpLine[] {
  const hand = COMPARE_LINES.filter((l) => l.brandKey && (brand == null || brand === 'all' || l.brandKey === brand) && (kind == null || kind === 'all' || l.kind === kind))
  const seen = new Set(hand.map((l) => `${l.brandKey}|${l.priceName}`))
  const auto: CmpLine[] = []
  const seenAuto = new Set<string>()
  for (const p of BRAND_LIST_PRODUCTS) {
    if (brand && brand !== 'all' && p.brand !== brand) continue
    if (kind && kind !== 'all' && p.kind !== kind) continue
    const k = `${p.brand}|${p.name}`
    if (seen.has(k) || seenAuto.has(k)) continue
    seenAuto.add(k)
    auto.push(autoLine(p))
  }
  return [...hand, ...auto]
}

/** 카테고리별 후보 */
export function compareLines(cat: CatId): CmpLine[] {
  return COMPARE_LINES.filter((l) => l.cat === cat)
}

/** 라인업의 대표 가격(중간 굴절률 기준) — 기본 선택과 정렬에 씁니다. */
export function linePrice(line: CmpLine): number {
  const prices = linePrices(line)
    .map((p) => p.base)
    .filter((n): n is number => n != null)
  if (!prices.length) return 0
  return prices[Math.floor(prices.length / 2)]
}

/** 기본값 — 대표 상위 · 중위 라인업 2종 */
export function defaultPair(lines: CmpLine[]): [string, string] {
  if (lines.length === 0) return ['', '']
  if (lines.length === 1) return [lines[0].id, lines[0].id]
  const sorted = [...lines].sort((a, b) => linePrice(b) - linePrice(a))
  const top = sorted[0]
  const mid = sorted[Math.min(sorted.length - 1, Math.max(1, Math.floor(sorted.length / 2)))]
  return [top.id, mid.id === top.id ? sorted[1].id : mid.id]
}
