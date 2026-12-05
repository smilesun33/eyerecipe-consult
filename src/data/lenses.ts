/**
 * 국내 안경원에서 실제로 취급하는 주요 렌즈 브랜드의 2025~2026 권장소비자가 정리.
 * 가격은 브랜드 소비자 가격 가이드(2025~2026)와 공개된 매장 가격표를 대조해 넣었고,
 * 값이 확인되지 않은 품목은 price: null 로 두어 상담 중 '문의'로 표시한다.
 * 매장 판매가는 앱 안에서 직접 입력·저장하므로 이 표는 기준값일 뿐이다.
 */

export type BrandKey = 'zeiss' | 'hoya' | 'nikon' | 'essilor' | 'chemi' | 'pentax' | 'tokai' | 'somo' | 'basic'
export type Kind = 'single' | 'progressive' | 'office' | 'function' | 'myopia'
export type Design = 'spherical' | 'aspheric' | 'double' | 'freeform' | ''

/** 카드 썸네일 키 — 사진 또는 설계 도해로 그려집니다. */
export type VisualKey =
  | 'spherical'
  | 'aspheric'
  | 'double'
  | 'progressive1'
  | 'progressive2'
  | 'progressive3'
  | 'blue'
  | 'photochromic'
  | 'office'
  | 'nir'
  | 'night'
  | 'drive'
  | 'freeform'
  | 'myopia'

export type Brand = {
  key: BrandKey
  name: string
  en: string
  country: string
  tier: '프리미엄' | '표준' | '실속'
  line: string
  points: string[]
  source: string
}

export type Product = {
  id: string
  brand: BrandKey
  name: string
  kind: Kind
  design: Design
  index: number
  price: number | null
  /** 안경사용 메모 — 상담 모드에서는 숨김 */
  memo: string
  tags: Tag[]
  source: string
  /** 추천 엔진이 쓰는 장면 적합도 */
  fit: Fit[]
  /** 기본렌즈 단가표: price 가 이미 매장 판매 단가(할인 계산 없음) */
  net?: boolean
  /** 근시억제 렌즈: 브랜드 정찰가 그대로 (자동 할인 제외, 직접 입력은 가능) */
  fixed?: boolean
  /** 카드 썸네일 키 (없으면 종류·특성으로 자동 선택) */
  visual?: VisualKey
  /** 기본렌즈 단가표에서 이 품목이 속한 구성 */
  group?: string
}

export type Tag = '야간운전' | '변색' | '청광' | '사무' | '독서' | '고도수' | '가성비' | '프리미엄' | '입문' | '근시억제' | '어린이'
export type Fit = 'night' | 'monitor' | 'outdoor' | 'near' | 'thin' | 'first' | 'myopia' | 'child'

export const KIND_LABEL: Record<Kind, string> = {
  single: '단초점',
  progressive: '누진다초점',
  office: '오피스',
  function: '기능성',
  myopia: '근시억제',
}

export const DESIGN_LABEL: Record<string, string> = {
  spherical: '구면',
  aspheric: '비구면',
  double: '양면비구면',
  freeform: '프리폼',
  '': '',
}

export const FIT_LABEL: Record<Fit, string> = {
  night: '야간운전',
  monitor: '사무·모니터',
  outdoor: '야외·자외선',
  near: '가까운 글씨',
  thin: '두께·외관',
  first: '첫 누진',
  myopia: '근시 진행',
  child: '성장기 어린이',
}

export const BRANDS: Brand[] = [
  {
    key: 'zeiss',
    name: '자이스',
    en: 'ZEISS',
    country: '독일',
    tier: '프리미엄',
    line: '클리어뷰 · 스마트라이프 · 프리시전 · 드라이브세이프 · 오피스',
    points: ['광학 정밀도와 적응 편안함으로 정평', 'Z 각인·융합마크로 정품 확인', '누진 첫 착용·어지럼 민감한 분께'],
    source: '2026 자이스 소비자 가격 가이드',
  },
  {
    key: 'hoya',
    name: '호야',
    en: 'HOYA',
    country: '일본',
    tier: '표준',
    line: '뉴럭스 · 스텔리파이 · 발란시스KR · 앰플리튜드 · 워크스타일',
    points: ['프리미엄급 품질에 합리적인 가격', '한국인 얼굴·착용 데이터 기반 설계', '예산과 성능의 균형을 원하는 분께'],
    source: 'HOYA 2026 소비자 가격표',
  },
  {
    key: 'nikon',
    name: '니콘',
    en: 'Nikon',
    country: '일본',
    tier: '프리미엄',
    line: 'NL · 내추럴 · 프레지오 Z · 시맥스 Z',
    points: ['동양인 얼굴·눈 위치에 맞춘 설계', '중간거리(모니터) 시야가 부드러움', '고난시·부등시에 강한 편'],
    source: 'Nikon 2026 소비자 가격표',
  },
  {
    key: 'essilor',
    name: '에실로·바리락스',
    en: 'Essilor · Varilux',
    country: '프랑스',
    tier: '프리미엄',
    line: '바리락스 XR · 피지오 익스텐시',
    points: ['누진의 원조, 근거리 시야가 선명', '동공 변화를 반영한 설계(익스텐시)', '독서·스마트폰 사용이 많은 분께'],
    source: 'Varilux 권장소비자가격표 2025 v2',
  },
  {
    key: 'chemi',
    name: '케미',
    en: 'CHEMI',
    country: '한국',
    tier: '실속',
    line: '티타블루 · 레드킷 · CHEM D-FREE',
    points: ['국산 렌즈 중 가장 넓은 매장 재고', '1.74까지 가격이 합리적', '예비 안경·가성비 상담에 적합'],
    source: '케미 국내 소비자가표',
  },
  {
    key: 'pentax',
    name: '대명·펜탁스',
    en: 'PENTAX',
    country: '한국',
    tier: '실속',
    line: 'D.Fit · A.Fit · S.Fit',
    points: ['국산 보급형 선택지가 넓음', 'P 각인으로 정품 확인', '예산 중심 상담에 적합'],
    source: 'PENTAX 단초점 소비자가표',
  },
  {
    key: 'tokai',
    name: '토카이',
    en: 'TOKAI',
    country: '일본',
    tier: '표준',
    line: '루티나 · 뉴로셀렉트 · 1.76',
    points: ['세계 유일 1.76 굴절률 소재', '근적외선·황반 보호 루티나', '초고도근시의 두께 해결'],
    source: 'TOKAI 소비자가표(2023~2025)',
  },
  {
    key: 'somo',
    name: '소모·닥터소모',
    en: 'DR. SOMO',
    country: '한국',
    tier: '표준',
    line: 'SO-Plain · SO-MyOp · SO-WD',
    points: ['국산 프리폼 설계, 납기가 빠름', '등급 구성이 세분화', '가성비 누진 상담에 적합'],
    source: '닥터소모 판매 가격표(공개 매장 기준)',
  },
]

const P = (
  brand: BrandKey,
  name: string,
  kind: Kind,
  design: Design,
  index: number,
  price: number | null,
  memo: string,
  tags: Tag[],
  fit: Fit[],
  source?: string,
): Product => ({
  id: `${brand}-${name}-${index}`.replace(/\s+/g, ''),
  brand,
  name,
  kind,
  design,
  index,
  price,
  memo,
  tags,
  fit,
  source: source ?? (BRANDS.find((b) => b.key === brand)?.source || ''),
})

const Z = '2026 자이스 소비자 가격 가이드'
const H = 'HOYA 2026 소비자 가격표'
const N = 'Nikon 2026 소비자 가격표'
const V = 'Varilux 권장소비자가격표 2025 v2'

export const PRODUCTS: Product[] = [
  /* ------------------------------- ZEISS ------------------------------- */
  P('zeiss', '클리어뷰 여벌', 'single', 'freeform', 1.56, 130_000, '여벌 재고, 당일 가공 가능. 가성비 자이스 입문.', ['가성비', '입문'], ['first'], Z),
  P('zeiss', '클리어뷰 여벌', 'single', 'freeform', 1.6, 200_000, '가장 많이 나가는 자이스 단초점. DPP 기본 코팅.', ['가성비'], ['first'], Z),
  P('zeiss', '클리어뷰 여벌', 'single', 'freeform', 1.67, 330_000, '도수 -4.00 이상이면 1.67 권장.', ['고도수'], ['thin'], Z),
  P('zeiss', '클리어뷰 여벌', 'single', 'freeform', 1.74, 550_000, '초고도근시용. 두께 민감 고객.', ['고도수', '프리미엄'], ['thin'], Z),
  P('zeiss', '클리어뷰 Rx', 'single', 'freeform', 1.6, 350_000, '주문 가공. 난시 -3.00까지 여벌 대응.', ['프리미엄'], ['first'], Z),
  P('zeiss', '클리어뷰 Rx', 'single', 'freeform', 1.67, 450_000, '주문 가공. 고난시에 유리.', ['고도수'], ['thin'], Z),
  P('zeiss', '구면 Rx', 'single', 'spherical', 1.6, 260_000, '구면 설계. 저도수·예산 상담용.', ['가성비'], ['first'], Z),
  P('zeiss', '수퍼브', 'single', 'freeform', 1.6, 450_000, '양면 프리폼. 주변부 선명도 우수.', ['프리미엄'], ['night', 'thin'], Z),
  P('zeiss', '인디비주얼', 'single', 'freeform', 1.6, 590_000, '착용 위치까지 반영한 개인맞춤 단초점.', ['프리미엄'], ['thin'], Z),
  P('zeiss', '스마트라이프 단초점', 'single', 'freeform', 1.6, 500_000, '디지털 기기 사용을 반영한 단초점.', ['청광'], ['monitor'], Z),
  P('zeiss', '드라이브세이프 단초점', 'single', 'freeform', 1.6, 430_000, '야간·악천후 대비감도 특화. 가디언 계열.', ['야간운전'], ['night'], Z),
  P('zeiss', '드라이브세이프 단초점', 'single', 'freeform', 1.67, 550_000, '운전 잦은 고도수 고객.', ['야간운전', '고도수'], ['night', 'thin'], Z),
  P('zeiss', '드라이브세이프 인디비주얼', 'single', 'freeform', 1.6, 560_000, '동공 크기까지 반영한 운전 특화.', ['야간운전', '프리미엄'], ['night'], Z),
  P('zeiss', '라이트2 D', 'progressive', 'freeform', 1.6, 430_000, '누진 입문. 소프트 설계로 적응 빠름.', ['입문'], ['first', 'near'], Z),
  P('zeiss', '라이트2 3D', 'progressive', 'freeform', 1.6, 530_000, '중간거리 보강. 모니터 사용 많으면 이쪽.', ['사무'], ['monitor', 'near'], Z),
  P('zeiss', '라이트2 3Dv', 'progressive', 'freeform', 1.6, 680_000, '중간·근거리 확장. 실내 활동 위주.', ['사무', '독서'], ['monitor', 'near'], Z),
  P('zeiss', '프리시전 클래식', 'progressive', 'freeform', 1.6, 380_000, '자이스 프리미엄 라인 최저 등급.', ['프리미엄'], ['near'], Z),
  P('zeiss', '프리시전 퓨어', 'progressive', 'freeform', 1.6, 630_000, '개인맞춤 시야. 적응 실패 경험자에게.', ['프리미엄'], ['near'], Z),
  P('zeiss', '프리시전 플러스', 'progressive', 'freeform', 1.6, 780_000, '시야폭 확장. 곁눈질 많은 직업.', ['프리미엄'], ['near'], Z),
  P('zeiss', '프리시전 수퍼브', 'progressive', 'freeform', 1.6, 1_000_000, '상위 등급. 넓은 근거리 시야.', ['프리미엄'], ['near'], Z),
  P('zeiss', '스마트라이프 퓨어', 'progressive', 'freeform', 1.6, 800_000, '디지털 습관 반영 누진.', ['사무'], ['monitor', 'near'], Z),
  P('zeiss', '스마트라이프 플러스', 'progressive', 'freeform', 1.6, 1_000_000, '스마트폰·모니터 비중 높은 고객.', ['사무'], ['monitor', 'near'], Z),
  P('zeiss', '스마트라이프 수퍼브', 'progressive', 'freeform', 1.6, 1_220_000, '상위 등급. 넓은 중간 시야.', ['프리미엄'], ['near'], Z),
  P('zeiss', '스마트라이프 인디비주얼3', 'progressive', 'freeform', 1.6, 2_150_000, '최상위 개인맞춤. 가격 저항 큰 품목.', ['프리미엄'], ['near'], Z),
  P('zeiss', '오피스 플러스 Room', 'office', 'freeform', 1.6, 430_000, '실내 4m 중심. 사무실·회의실.', ['사무'], ['monitor'], Z),
  P('zeiss', '오피스 플러스 Near', 'office', 'freeform', 1.6, 350_000, '1m 이내 독서·문서 작업.', ['독서'], ['monitor'], Z),
  P('zeiss', '오피스 수퍼브 Room', 'office', 'freeform', 1.6, 420_000, '상위 오피스. 넓은 중간 시야.', ['사무'], ['monitor'], Z),
  P('zeiss', '오피스 인디비주얼', 'office', 'freeform', 1.6, 640_000, '개인맞춤 오피스.', ['프리미엄'], ['monitor'], Z),
  P('zeiss', '스마트라이프 + 포토퓨전 X', 'function', 'freeform', 1.6, 700_000, '변색 +20만원 합산. 실내외 겸용.', ['변색'], ['outdoor'], Z),
  P('zeiss', '드라이브세이프 + 포토퓨전 X', 'function', 'freeform', 1.6, 630_000, '운전 + 변색. 차량 안에서도 착색.', ['변색', '야간운전'], ['outdoor', 'night'], Z),
  /* --- 근시억제 (C.A.R.E.) --- */
  P('zeiss', '마이오케어 1.50', 'myopia', '', 1.5, 500_000, 'C.A.R.E. 6~9세용(중심부 선명 7mm). 1.50은 예산형.', ['근시억제', '어린이'], ['myopia', 'child'], '2026 자이스 소비자가 · 한국안경신문(2026-01)'),
  P('zeiss', '마이오케어 1.60', 'myopia', '', 1.6, 600_000, 'C.A.R.E. 6~9세용. 1.59·1.60 기준 60만원.', ['근시억제', '어린이'], ['myopia', 'child'], '2026 자이스 소비자가 · 한국안경신문(2026-01)'),
  P('zeiss', '마이오케어 에스 1.50', 'myopia', '', 1.5, 500_000, 'C.A.R.E. 10~12세용(중심부 선명 9mm).', ['근시억제', '어린이'], ['myopia', 'child'], '2026 자이스 소비자가 · 한국안경신문(2026-01)'),
  P('zeiss', '마이오케어 에스 1.60', 'myopia', '', 1.6, 600_000, 'C.A.R.E. 10~12세용. 365 안심케어(12개월 내 1회 교체) 가입 가능.', ['근시억제', '어린이'], ['myopia', 'child'], '2026 자이스 소비자가 · 한국안경신문(2026-01)'),

  /* -------------------------------- HOYA -------------------------------- */
  P('hoya', '뉴럭스 여벌', 'single', 'aspheric', 1.55, 110_000, '비구면 기본. 얇고 무난.', ['가성비'], ['first'], H),
  P('hoya', '뉴럭스 여벌', 'single', 'aspheric', 1.6, 160_000, '가장 많이 나가는 호야 단초점.', ['가성비'], ['first'], H),
  P('hoya', '뉴럭스 여벌', 'single', 'aspheric', 1.67, 230_000, '고도수 가성비.', ['고도수'], ['thin'], H),
  P('hoya', '뉴럭스 여벌', 'single', 'aspheric', 1.74, 430_000, '초고도근시.', ['고도수'], ['thin'], H),
  P('hoya', '뉴럭스 EP 여벌', 'single', 'double', 1.6, 230_000, '양면비구면. 눈 크기 축소 완화.', ['고도수'], ['thin'], H),
  P('hoya', '뉴럭스 EP 여벌', 'single', 'double', 1.67, 300_000, '양면비구면 고도수.', ['고도수'], ['thin'], H),
  P('hoya', '하이럭스 여벌', 'single', 'spherical', 1.6, 100_000, '구면 기본. 예산 최우선.', ['가성비'], ['first'], H),
  P('hoya', '스텔리파이 스탠다드 여벌', 'single', 'spherical', 1.6, 60_000, '보급형. 예비 안경용.', ['가성비', '입문'], ['first'], H),
  P('hoya', '스텔리파이 듀얼 세이프 여벌', 'single', 'aspheric', 1.6, 100_000, '보급형 비구면.', ['가성비'], ['first'], H),
  P('hoya', '앰플리튜드 클래식', 'progressive', 'freeform', 1.6, 290_000, '누진 입문. 가격 부담 없는 첫 다초점.', ['입문'], ['first', 'near'], H),
  P('hoya', '앰플리튜드 맥스', 'progressive', 'freeform', 1.6, 350_000, '초점 전환 개선. 적응 빠른 편.', ['입문'], ['first', 'near'], H),
  P('hoya', '앰플리튜드 플러스', 'progressive', 'freeform', 1.6, 400_000, '근거리 보강. 스마트폰 사용자.', ['사무'], ['near'], H),
  P('hoya', '발란시스', 'progressive', 'freeform', 1.6, 630_000, '균형형 누진. 시야·왜곡 균형.', ['프리미엄'], ['near'], H),
  P('hoya', '발란시스KR', 'progressive', 'freeform', 1.6, 680_000, '한국인 맞춤 설계. 가장 많이 권하는 등급.', ['프리미엄'], ['near'], H),
  P('hoya', '발란시스KR 인디비주얼', 'progressive', 'freeform', 1.6, 750_000, '개인맞춤. 얼굴·착용 반영.', ['프리미엄'], ['near'], H),
  P('hoya', '워크스타일3', 'office', 'freeform', 1.6, 630_000, '중·근거리 최상위. 넓은 사무 시야.', ['사무'], ['monitor'], H),
  P('hoya', '워크스타일 비지니스', 'office', 'freeform', 1.6, 500_000, '2m·4m 사무 중심.', ['사무'], ['monitor'], H),
  P('hoya', '워크스마트룸', 'office', 'freeform', 1.6, 380_000, '회의·실내 이동 중심.', ['사무'], ['monitor'], H),
  P('hoya', '슈퍼리더 B', 'office', 'freeform', 1.6, 280_000, '1.2m 문서·모니터.', ['독서'], ['monitor'], H),
  P('hoya', '슈퍼리더 A', 'office', 'freeform', 1.6, 230_000, '60cm 독서 전용.', ['독서'], ['monitor'], H),
  P('hoya', '뉴럭스 센서티2 여벌', 'function', 'aspheric', 1.6, 300_000, '변색 기본. 실내 투명·야외 착색.', ['변색'], ['outdoor'], H),
  P('hoya', '뉴럭스 센서티2 여벌', 'function', 'aspheric', 1.67, 340_000, '고도수 변색.', ['변색', '고도수'], ['outdoor', 'thin'], H),
  /* --- 근시억제 (D.I.M.S.) --- */
  P('hoya', '마이오스마트', 'myopia', '', 1.59, 520_000, 'D.I.M.S. PC 소재. 8~13세, 1년 6개월~2년 교체. 3단계 진행 시 무상 교체(CRM 등록).', ['근시억제', '어린이'], ['myopia', 'child'], '다비치마켓 표시가(2025) · 한국호야'),
  P('hoya', '마이오스마트 샤멜레온(변색)', 'myopia', '', 1.59, 570_000, '변색 더한 근시억제. 실내외 겸용(+5만원).', ['근시억제', '어린이', '변색'], ['myopia', 'child', 'outdoor'], '다비치마켓 표시가(2025) · 한국호야'),

  /* -------------------------------- NIKON -------------------------------- */
  P('nikon', 'NL AS 비구면', 'single', 'aspheric', 1.6, 330_000, '니콘 기본 비구면.', ['프리미엄'], ['first'], N),
  P('nikon', 'NL AS 비구면', 'single', 'aspheric', 1.67, 450_000, '고도수 비구면.', ['고도수'], ['thin'], N),
  P('nikon', 'NL EP 양면비구면', 'single', 'double', 1.6, 340_000, '양면 설계. 주변부 왜곡 감소.', ['고도수'], ['thin'], N),
  P('nikon', 'NL EP 양면비구면', 'single', 'double', 1.67, 500_000, '양면비구면 고도수.', ['고도수'], ['thin'], N),
  P('nikon', '내추럴', 'single', 'aspheric', 1.6, 180_000, '가성비 니콘. 부드러운 주변부.', ['가성비'], ['first'], N),
  P('nikon', '내추럴', 'single', 'aspheric', 1.67, 250_000, '가성비 고도수.', ['가성비', '고도수'], ['thin'], N),
  P('nikon', '구면', 'single', 'spherical', 1.6, 210_000, '구면 기본.', ['가성비'], ['first'], N),
  P('nikon', '프레지오 어드밴스 Z', 'progressive', 'freeform', 1.6, 500_000, '니콘 누진 입문 등급.', ['입문'], ['first', 'near'], N),
  P('nikon', '프레지오 와이드 Z', 'progressive', 'freeform', 1.6, 650_000, '넓은 원·중간 시야.', ['프리미엄'], ['near'], N),
  P('nikon', '프레지오 파워 Z', 'progressive', 'freeform', 1.6, 850_000, '근거리 시야 강화.', ['독서'], ['near'], N),
  P('nikon', '시맥스 마스터 Z', 'progressive', 'freeform', 1.6, 1_100_000, '고도 난시·부등시에 강함.', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '시맥스 얼티밋 Z', 'progressive', 'freeform', 1.6, 1_500_000, '최상위. 개인맞춤 정밀 설계.', ['프리미엄'], ['near'], N),

  /* -------------------------------- ESSILOR -------------------------------- */
  P('essilor', '바리락스 피지오 익스텐시', 'progressive', 'freeform', 1.6, 650_000, '동공 반응 반영. 가장 무난한 바리락스.', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 KAN', 'progressive', 'freeform', 1.6, 750_000, '한국인 시각 특화 설계.', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Fit', 'progressive', 'freeform', 1.6, 800_000, '개인맞춤 정보 반영.', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Track', 'progressive', 'freeform', 1.6, 900_000, '근거리 시습관 반영.', ['독서'], ['near'], V),
  P('essilor', '바리락스 XR Design', 'progressive', 'freeform', 1.6, 1_000_000, '움직이는 순간 대응.', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 XR Fit', 'progressive', 'freeform', 1.6, 1_350_000, '개인맞춤 광학 성능.', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 XR Track', 'progressive', 'freeform', 1.6, 1_650_000, '근거리 시습관 + 25% 확장.', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 XR PRO', 'progressive', 'freeform', 1.6, 2_000_000, '최상위 4D 개인맞춤.', ['프리미엄'], ['near'], V),
  /* --- 근시억제 (H.A.L.T.) --- */
  P('essilor', '스텔리스트', 'myopia', '', 1.59, 520_000, 'H.A.L.T. 1,021개 비구면 렌즈릿·11링. 8~13세. 적응 90% 3일 이내.', ['근시억제', '어린이'], ['myopia', 'child'], '다비치마켓 표시가(2025) · 에실로코리아'),

  /* --------------------------------- CHEMI --------------------------------- */
  P('chemi', 'UV차단 SP', 'single', 'spherical', 1.56, 30_000, '가장 저렴한 기본 렌즈.', ['가성비', '입문'], ['first'], '케미 국내 소비자가표'),
  P('chemi', 'UV차단 무테/반무테', 'single', 'spherical', 1.6, 50_000, '무테 가공 대응.', ['가성비'], ['first'], '케미 국내 소비자가표'),
  P('chemi', 'ASP 설계', 'single', 'aspheric', 1.56, 40_000, '비구면 보급형.', ['가성비'], ['first'], '케미 국내 소비자가표'),
  P('chemi', 'ASP 설계', 'single', 'aspheric', 1.6, 60_000, '가장 많이 나가는 국산 비구면.', ['가성비'], ['first'], '케미 국내 소비자가표'),
  P('chemi', 'ASP 설계', 'single', 'aspheric', 1.67, 80_000, '국산 고도수.', ['고도수'], ['thin'], '케미 국내 소비자가표'),
  P('chemi', 'ASP 설계', 'single', 'aspheric', 1.74, 150_000, '국산 초고도근시.', ['고도수'], ['thin'], '케미 국내 소비자가표'),
  P('chemi', '티타블루 (청광)', 'single', 'aspheric', 1.6, 70_000, '청광 차단 기본.', ['청광'], ['monitor'], '케미 국내 소비자가표'),
  P('chemi', '티타블루 (청광)', 'single', 'aspheric', 1.67, 120_000, '청광 + 고도수.', ['청광', '고도수'], ['monitor', 'thin'], '케미 국내 소비자가표'),
  P('chemi', '티타블루 (청광)', 'single', 'aspheric', 1.74, 200_000, '청광 + 초고도수.', ['청광', '고도수'], ['thin'], '케미 국내 소비자가표'),
  P('chemi', '티타블루 + ASP', 'single', 'aspheric', 1.6, 90_000, '청광 + 비구면.', ['청광'], ['monitor'], '케미 국내 소비자가표'),
  P('chemi', '티타블루 + ASP', 'single', 'aspheric', 1.67, 230_000, '청광 강화 + 고도수.', ['청광', '고도수'], ['monitor', 'thin'], '케미 국내 소비자가표'),
  P('chemi', '레드킷 (노화방지)', 'single', 'aspheric', 1.6, 100_000, '노화방지 차단. 40대 이후 상담.', ['청광'], ['outdoor'], '케미 국내 소비자가표'),
  P('chemi', '레드킷 (노화방지)', 'single', 'aspheric', 1.67, 150_000, '노화방지 + 고도수.', ['청광', '고도수'], ['outdoor', 'thin'], '케미 국내 소비자가표'),

  /* --------------------------------- PENTAX --------------------------------- */
  P('pentax', 'D.Fit (양면비구면)', 'single', 'double', 1.6, 200_000, '양면비구면 국산. 두께·외관 개선.', ['고도수'], ['thin'], 'PENTAX 단초점 소비자가표'),
  P('pentax', 'D.Fit (양면비구면)', 'single', 'double', 1.67, 280_000, '양면비구면 고도수.', ['고도수'], ['thin'], 'PENTAX 단초점 소비자가표'),
  P('pentax', 'D.Fit (양면비구면)', 'single', 'double', 1.74, 400_000, '양면비구면 초고도수.', ['고도수'], ['thin'], 'PENTAX 단초점 소비자가표'),
  P('pentax', 'A.Fit (비구면)', 'single', 'aspheric', 1.6, 100_000, '가성비 비구면.', ['가성비'], ['first'], 'PENTAX 단초점 소비자가표'),
  P('pentax', 'A.Fit (비구면)', 'single', 'aspheric', 1.67, 120_000, '가성비 고도수.', ['가성비', '고도수'], ['thin'], 'PENTAX 단초점 소비자가표'),
  P('pentax', 'A.Fit (비구면)', 'single', 'aspheric', 1.74, 190_000, '국산 초고도수.', ['고도수'], ['thin'], 'PENTAX 단초점 소비자가표'),
  P('pentax', 'S.Fit (구면)', 'single', 'spherical', 1.6, 80_000, '구면 보급형.', ['가성비', '입문'], ['first'], 'PENTAX 단초점 소비자가표'),
  P('pentax', '펜탁스 마이오케어', 'myopia', 'aspheric', 1.6, null, '내면 비구면 누진대 9mm. COMET 기준 최대 30% 완화. 가격 문의.', ['근시억제', '어린이', '가성비'], ['myopia', 'child'], '대명광학 펜탁스 마이오케어 안내'),

  /* --------------------------------- TOKAI --------------------------------- */
  P('tokai', '루티나 뉴로셀렉트 9X', 'progressive', 'freeform', 1.6, 1_800_000, '토카이 최상급. 루티나 소재 + 뇌과학 설계.', ['프리미엄'], ['near'], 'TOKAI 소비자가표(2023)'),
  P('tokai', '루티나 뉴로셀렉트 7X', 'progressive', 'freeform', 1.6, null, '등급별 가격표 확인 필요.', ['프리미엄'], ['near'], 'TOKAI 소비자가표'),
  P('tokai', 'HR-W 1.76 양면비구면', 'single', 'double', 1.76, null, '세계 유일 1.76. 초고도근시 최종 선택.', ['고도수'], ['thin'], 'TOKAI 소비자가표'),
  P('tokai', '루티나 단초점', 'single', 'aspheric', 1.67, null, '근적외선·황반 보호.', ['청광'], ['outdoor'], 'TOKAI 소비자가표'),

  /* ---------------------------------- SOMO ---------------------------------- */
  P('somo', 'SO-Plain', 'progressive', 'freeform', 1.6, 350_000, '국산 누진 베스트. 30만원대.', ['가성비'], ['near'], '닥터소모 공개 가격표'),
  P('somo', 'SO-MyOp', 'progressive', 'freeform', 1.56, 320_000, '근시 처방 최적화 누진.', ['가성비'], ['near'], '닥터소모 공개 가격표'),
  P('somo', 'SO-MyOp', 'progressive', 'freeform', 1.6, 430_000, '근시 처방 최적화 누진.', ['가성비'], ['near'], '닥터소모 공개 가격표'),
  P('somo', 'SO-MyOp', 'progressive', 'freeform', 1.67, 500_000, '고도수 근시 누진.', ['가성비', '고도수'], ['near', 'thin'], '닥터소모 공개 가격표'),
  P('somo', 'SO-MyOp', 'progressive', 'freeform', 1.74, 670_000, '초고도수 근시 누진.', ['고도수'], ['near', 'thin'], '닥터소모 공개 가격표'),
  P('somo', 'SO-WD 200 PC', 'office', 'freeform', 1.6, null, '모니터 2m 중심 오피스.', ['사무'], ['monitor'], '닥터소모 라인업'),
  P('somo', 'SO-Repose', 'function', 'freeform', 1.6, null, '근거리 어시스트(피로완화).', ['청광'], ['monitor'], '닥터소모 라인업'),
]

// 근시억제 렌즈는 정찰 판매가에 가깝게 운용되므로 기본 할인율을 적용하지 않습니다(품목별 수정은 가능).
PRODUCTS.forEach((p) => {
  if (p.kind === 'myopia') p.fixed = true
})

export const INDICES = [1.5, 1.55, 1.56, 1.57, 1.59, 1.6, 1.67, 1.7, 1.74, 1.76]
export const INDEX_OPTIONS = [1.5, 1.56, 1.6, 1.67, 1.74]

export function won(n: number | null | undefined): string {
  if (n == null) return '문의'
  return n.toLocaleString('ko-KR') + '원'
}

export const BASIC_BRAND: Brand = {
  key: 'basic',
  name: '아이레시피 기본',
  en: 'BASIC',
  country: '매장',
  tier: '실속',
  line: '구면 · 비구면 · 양면비구면 · 청광 · 변색 · 누진 · 오피스',
  points: ['매장 기본 단가로 바로 견적', '코팅·가공비 포함', '카드를 눌러 매장 단가로 수정'],
  source: '아이레시피 기본 단가표(매장 입력값)',
}

export function brandBy(key: BrandKey): Brand {
  if (key === 'basic') return BASIC_BRAND
  return BRANDS.find((b) => b.key === key) || BRANDS[0]
}

export const INDEX_FILTERS = [1.5, 1.56, 1.59, 1.6, 1.67, 1.74]

export function brandName(p: Product): string {
  if (p.brand === 'basic') return '기본렌즈'
  return brandBy(p.brand).name
}

export function brandEn(p: Product): string {
  if (p.brand === 'basic') return 'BASIC'
  return brandBy(p.brand).en
}

/* ---------------------------- 기본렌즈 단가표 ---------------------------- */

export type BasicGroup = {
  key: string
  name: string
  short: string
  kind: Kind
  design: Design
  /** 손님께 한 줄로 설명하는 문장 */
  desc: string
  tags: Tag[]
  fit: Fit[]
  /** 안경사 메모 — 상담 모드에서는 숨김 */
  memo: string
  visual: VisualKey
  /** 굴절률별 매장 단가 (없으면 상담) */
  prices: Record<number, number | null>
}

/**
 * 매장에서 손님과 가장 자주 상담하는 기본 렌즈 구성.
 * 값은 매장에서 바로 고쳐 쓰는 시작값이며, 앱에서 품목별로 수정하면 그 값이 우선합니다.
 * 코팅(하드·AR)·가공비 포함, 부가세 포함 기준입니다.
 */
export const BASIC_GROUPS: BasicGroup[] = [
  {
    key: 'sph',
    name: '구면 단초점',
    short: '구면',
    kind: 'single',
    design: 'spherical',
    desc: '가장 저렴한 기본 단초점. 예비 안경·첫 안경에.',
    tags: ['가성비', '입문'],
    fit: ['first'],
    memo: '1.56·1.60 여벌 재고, 당일 가공. -4.00D 넘으면 비구면을 권합니다.',
    visual: 'spherical',
    prices: { 1.56: 40_000, 1.6: 50_000, 1.67: 80_000, 1.74: null },
  },
  {
    key: 'asp',
    name: '비구면 단초점',
    short: '비구면',
    kind: 'single',
    design: 'aspheric',
    desc: '가장 많이 나가는 기본 단초점. 가장자리 왜곡이 적습니다.',
    tags: ['가성비'],
    fit: ['first'],
    memo: '주력 품목. 1.67부터 주문 가공(2~3일).',
    visual: 'aspheric',
    prices: { 1.56: 50_000, 1.6: 60_000, 1.67: 90_000, 1.74: 150_000 },
  },
  {
    key: 'dbl',
    name: '양면비구면 단초점',
    short: '양면비구면',
    kind: 'single',
    design: 'double',
    desc: '안팎을 모두 비구면으로 깎아 두께와 눈 크기를 잡습니다.',
    tags: ['고도수'],
    fit: ['thin'],
    memo: '전 품목 주문 가공. -5.00D 이상·눈이 작아 보이는 게 신경 쓰이는 고객.',
    visual: 'double',
    prices: { 1.56: null, 1.6: 120_000, 1.67: 160_000, 1.74: 250_000 },
  },
  {
    key: 'blue',
    name: '기본 청광차단',
    short: '청광',
    kind: 'single',
    design: 'aspheric',
    desc: '모니터·스마트폰의 청광(415~455nm)을 덜어냅니다.',
    tags: ['청광'],
    fit: ['monitor'],
    memo: '흡수형은 노란 기운이 살짝 있습니다. 반사형과 비교해 보여 주세요.',
    visual: 'blue',
    prices: { 1.56: 70_000, 1.6: 85_000, 1.67: 120_000, 1.74: 190_000 },
  },
  {
    key: 'photo',
    name: '기본 변색',
    short: '변색',
    kind: 'function',
    design: 'aspheric',
    desc: '실내에서는 투명, 야외에서는 짙게. 자외선은 100% 막습니다.',
    tags: ['변색'],
    fit: ['outdoor'],
    memo: '기본 3색(그레이·브라운·그린)과 스타일 5색(앰버·퍼플·에메랄드·사파이어·루비), 4단계 농도와 실내 복귀 속도를 확인해 드립니다. 차 안에서는 잘 변하지 않습니다.',
    visual: 'photochromic',
    prices: { 1.56: 120_000, 1.6: 150_000, 1.67: 200_000, 1.74: 280_000 },
  },
  {
    key: 'prog1',
    name: '누진 입문',
    short: '누진 입문',
    kind: 'progressive',
    design: 'freeform',
    desc: '첫 다초점. 적응이 빠른 소프트 설계입니다.',
    tags: ['입문', '독서'],
    fit: ['first', 'near'],
    memo: '첫 누진은 통로가 짧은 설계로. 적응 2주 안내를 꼭 해 주세요.',
    visual: 'progressive1',
    prices: { 1.56: 150_000, 1.6: 180_000, 1.67: 250_000, 1.74: 350_000 },
  },
  {
    key: 'prog2',
    name: '누진 중급',
    short: '누진 중급',
    kind: 'progressive',
    design: 'freeform',
    desc: '중간거리를 보강해 모니터·서류가 한결 편합니다.',
    tags: ['사무', '독서'],
    fit: ['near', 'monitor'],
    memo: '중간거리(40~70cm) 비중이 높은 직장인에게.',
    visual: 'progressive2',
    prices: { 1.56: 250_000, 1.6: 300_000, 1.67: 400_000, 1.74: 550_000 },
  },
  {
    key: 'prog3',
    name: '누진 프리미엄',
    short: '누진 프리미엄',
    kind: 'progressive',
    design: 'freeform',
    desc: '개인맞춤 설계로 시야폭이 가장 넓습니다.',
    tags: ['프리미엄'],
    fit: ['near'],
    memo: '적응 실패 경험·운전·골프를 함께 하는 고객.',
    visual: 'progressive3',
    prices: { 1.56: 350_000, 1.6: 420_000, 1.67: 560_000, 1.74: 780_000 },
  },
  {
    key: 'office',
    name: '오피스',
    short: '오피스',
    kind: 'office',
    design: 'freeform',
    desc: '사무실·모니터 전용. 목을 젖히지 않고 봅니다.',
    tags: ['사무', '독서'],
    fit: ['monitor'],
    memo: '실내 전용임을 반드시 안내(운전·원거리 불가).',
    visual: 'office',
    prices: { 1.56: 180_000, 1.6: 220_000, 1.67: 300_000, 1.74: 420_000 },
  },
  {
    key: 'nir',
    name: '근적외선 차단',
    short: '근적외선',
    kind: 'function',
    design: 'aspheric',
    desc: '780nm 이상 근적외선과 열을 막아 망막을 보호합니다.',
    tags: ['청광'],
    fit: ['outdoor'],
    memo: '체감이 늦는 렌즈라 황반·백내장 예방 관점으로 설명합니다.',
    visual: 'nir',
    prices: { 1.56: 130_000, 1.6: 160_000, 1.67: 220_000, 1.74: 320_000 },
  },
]

export const BASIC_INDICES = [1.56, 1.6, 1.67, 1.74]

export const BASIC_PRODUCTS: Product[] = BASIC_GROUPS.flatMap((g) =>
  BASIC_INDICES.filter((i) => g.prices[i] != null).map((i) => ({
    id: `basic-${g.key}-${i.toFixed(2)}`,
    brand: 'basic' as BrandKey,
    name: g.name,
    kind: g.kind,
    design: g.design,
    index: i,
    price: g.prices[i],
    memo: g.memo,
    tags: g.tags,
    source: '아이레시피 기본 단가표(매장 입력값)',
    fit: g.fit,
    net: true,
    visual: g.visual,
    group: g.key,
  })),
)

export const ALL_PRODUCTS: Product[] = [...BASIC_PRODUCTS, ...PRODUCTS]

export function basicProduct(groupKey: string, index: number): Product | undefined {
  return BASIC_PRODUCTS.find((p) => p.group === groupKey && p.index === index)
}

/** 카드 썸네일 키 — 품목의 종류·특성에서 고릅니다. */
export function visualOf(p: Product): VisualKey {
  if (p.visual) return p.visual
  if (p.kind === 'myopia') return 'myopia'
  if (p.tags.includes('야간운전')) return 'night'
  if (p.tags.includes('변색')) return 'photochromic'
  if (p.kind === 'progressive') return 'progressive2'
  if (p.kind === 'office') return 'office'
  if (p.tags.includes('청광')) return 'blue'
  if (p.design === 'double') return 'double'
  if (p.design === 'spherical') return 'spherical'
  if (p.design === 'aspheric') return 'aspheric'
  return 'freeform'
}
