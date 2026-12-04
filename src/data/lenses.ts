/**
 * 국내 안경원에서 실제로 취급하는 주요 렌즈 브랜드의 2025~2026 권장소비자가 정리.
 * 가격은 브랜드 소비자 가격 가이드(2025~2026)와 공개된 매장 가격표를 대조해 넣었고,
 * 값이 확인되지 않은 품목은 price: null 로 두어 상담 중 '문의'로 표시한다.
 * 매장 판매가는 앱 안에서 직접 입력·저장하므로 이 표는 기준값일 뿐이다.
 */

export type BrandKey = 'zeiss' | 'hoya' | 'nikon' | 'essilor' | 'chemi' | 'pentax' | 'tokai' | 'somo'
export type Kind = 'single' | 'progressive' | 'office' | 'function'
export type Design = 'spherical' | 'aspheric' | 'double' | 'freeform' | ''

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
}

export type Tag = '야간운전' | '변색' | '청광' | '사무' | '독서' | '고도수' | '가성비' | '프리미엄' | '입문'
export type Fit = 'night' | 'monitor' | 'outdoor' | 'near' | 'thin' | 'first'

export const KIND_LABEL: Record<Kind, string> = {
  single: '단초점',
  progressive: '누진다초점',
  office: '오피스',
  function: '기능성',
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

export const INDICES = [1.5, 1.55, 1.56, 1.57, 1.59, 1.6, 1.67, 1.7, 1.74, 1.76]
export const INDEX_OPTIONS = [1.5, 1.56, 1.6, 1.67, 1.74]

export function won(n: number | null | undefined): string {
  if (n == null) return '문의'
  return n.toLocaleString('ko-KR') + '원'
}

export function brandBy(key: BrandKey): Brand {
  return BRANDS.find((b) => b.key === key) || BRANDS[0]
}
