/**
 * 국내 안경원에서 실제로 취급하는 주요 렌즈 브랜드의 2025~2026 권장소비자가 정리.
 * 가격은 브랜드 소비자 가격 가이드(2025~2026)와 공개된 매장 가격표를 대조해 넣었고,
 * 값이 확인되지 않은 품목은 price: null 로 두어 상담 중 '문의'로 표시한다.
 * 매장 판매가는 앱 안에서 직접 입력·저장하므로 이 표는 기준값일 뿐이다.
 */

export type BrandKey = 'nikon' | 'essilor' | 'asahi' | 'toniform' | 'guardian' | 'basic'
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
  /** 카탈로그 사진·가격표가 아직 없어 틀만 열어 둔 브랜드 */
  pending?: boolean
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
  /** 상세 비교표에서 이 품목이 속한 열 (같은 굴절률의 다른 설계를 구분) */
  col?: string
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
    key: 'nikon',
    name: '니콘',
    en: 'Nikon',
    country: '일본',
    tier: '프리미엄',
    line: 'NL · 마이옵씨 · 씨맥스 INF/AP · 라이트 뷰핏 · 릴랙씨 · 프레지오 Z',
    points: ['동양인 얼굴·눈 위치에 맞춘 설계', '중간거리(모니터) 시야가 부드러움', '고난시·부등시에 강한 편'],
    source: 'Nikon 2026 소비자 가격표',
  },
  {
    key: 'essilor',
    name: '바리락스',
    en: 'VARILUX',
    country: '프랑스',
    tier: '프리미엄',
    line: '바리락스 XR · 컴포트 맥스 · 리버티 3.0 · 이머시아(실내) · 아이젠 · 스텔리스트',
    points: ['누진의 원조, 근거리 시야가 선명', '컴포트 맥스·리버티 3.0·이머시아로 적응과 실내 시야를 나눠 선택', '독서·스마트폰 사용이 많은 분께'],
    source: 'Varilux 권장소비자가격표 2025 v2 · 에실로코리아 2026',
  },
  {
    key: 'asahi',
    name: '아사히라이트',
    en: 'ASAHI-LITE',
    country: '일본',
    tier: '표준',
    line: '아사히 프리미엄 단초점 · 방탄·MPD · 이라이프·오피스 · 모노비전 · 누진 6종',
    points: ['아사히 UV3G 카탈로그 기준 소재·포그마킹', '1.50~1.74 전 굴절률 단초점', '국산에서 올라오는 첫 업그레이드'],
    source: '아사히라이트 UV3G 카탈로그 · 매장 단가표',
  },
  {
    key: 'toniform',
    name: '토니폼',
    en: 'TONIFORM',
    country: '한국',
    tier: '표준',
    line: '슈퍼토니 누진 6종(S1~S9·듀오슬림) · 싱글핏(아토릭·DAS) · 릴렉스핏 · 오피스핏',
    points: ['초보 누진·근거리 피로 완화 설계', '가입도별 명시거리 선택(1.3m/2m/4m)', '마킹 SR · SO'],
    source: '슈퍼토니 카탈로그 · 매장 가격표',
  },
  {
    key: 'guardian',
    name: '가디언',
    en: 'GUARDIAN',
    country: '한국',
    tier: '표준',
    line: '야간운전 전용 — 1.56 · 1.60 · 1.67 (Y1·Y2·Y3 농도, 하이커브 별도)',
    points: ['마주 오는 LED 전조등 눈부심·빛번짐 완화', '495nm 짧은 파장 흡수 염료로 대비감도 상승', '차선·간판 인지가 또렷해짐'],
    source: '가디안상사(㈜안경매니져·태성광학 협력) — 한국안경신문 2018-10-25 · 옵틱위클리 2018-07-17/2026-11-29',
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

const N = 'Nikon 2026 소비자 가격표'
const V = 'Varilux 권장소비자가격표 2025 v2'

export const PRODUCTS: Product[] = [
  /* -------------------------------- NIKON -------------------------------- */
  /* 트랜지션스 단초점 가격표 */
  /* 니콘 NL 양면·비구면·구면 — 2026-12 카탈로그(IMG_8666) */
  P('nikon', 'NL 양면비구면 RX', 'single', 'double', 1.6, 340_000, 'SEE+UV RX · 양면비구면. SEEBLUE 1.67 47만·1.74 72만 · 프리즘 +10만 · 착색(1.74 불가) +3만 · *태국 주문 8~9일. 마킹 ㄷ3/ㄷF.', ['프리미엄', '고도수'], ['thin'], N),
  P('nikon', 'NL 양면비구면 RX', 'single', 'double', 1.67, 450_000, 'SEE+UV RX · 양면비구면. SEEBLUE 47만 · 프리즘 +10만 · 착색 +3만 · *태국 주문 8~9일.', ['프리미엄', '고도수'], ['thin'], N),
  P('nikon', 'NL 양면비구면 RX', 'single', 'double', 1.74, 700_000, 'SEE+UV RX · 양면비구면 1.74. SEEBLUE 72만 · 프리즘 +10만 · 착색 불가 · *태국 주문 8~9일.', ['프리미엄', '고도수'], ['thin'], N),
  P('nikon', 'NL 비구면 여벌', 'single', 'aspheric', 1.56, 80_000, 'ECC 여벌 · BLUV ECC UV 10만 · RX는 SEE+UV 18만/ECC 15만 · 착색 RX +3만 · 미러 SEE+UV +2만 · *태국 주문 8~9일.', ['가성비'], ['first'], N),
  P('nikon', 'NL 비구면 여벌', 'single', 'aspheric', 1.6, 130_000, 'ECC 여벌 · BLUV ECC UV 16.5만 · RX는 SEE+UV 24만/ECC 21만 · 착색 RX +3만 · 미러 SEE+UV +2만 · *태국 주문 8~9일.', ['가성비'], ['first'], N),
  P('nikon', 'NL 비구면 여벌', 'single', 'aspheric', 1.67, 250_000, 'BLUV ECC UV 여벌 · RX는 SEE+UV 33만 · 착색 RX +3만 · 1.67 미러 불가 · *태국 주문 8~9일.', ['가성비', '고도수'], ['thin'], N),
  P('nikon', 'NL 비구면 RX', 'single', 'aspheric', 1.56, 180_000, 'SEE+UV RX · ECC RX 15만 · SEEBLUE 선택 가능 · 착색 +3만 · 미러 SEE+UV +2만 · *태국 주문 8~9일.', ['입문'], ['first'], N),
  P('nikon', 'NL 비구면 RX', 'single', 'aspheric', 1.6, 240_000, 'SEE+UV RX · ECC RX 21만 · SEEBLUE 선택 가능 · 착색 +3만 · 미러 SEE+UV +2만 · *태국 주문 8~9일.', ['입문'], ['first'], N),
  P('nikon', 'NL 비구면 RX', 'single', 'aspheric', 1.67, 330_000, 'SEE+UV RX 1.67 · 착색 +3만 · 미러 불가 · *태국 주문 8~9일.', ['고도수'], ['thin'], N),
  P('nikon', 'NL 구면 RX', 'single', 'spherical', 1.56, 170_000, 'SEE+UV·SEEBLUE RX · ECC RX 14만 · 착색 +3만 · 미러 +2만 · *태국 주문 8~9일. 시야 변화가 크지 않은 독서·모니터 작업에.', ['가성비'], ['first'], N),
  P('nikon', 'NL 구면 RX', 'single', 'spherical', 1.6, 210_000, 'SEE+UV·SEEBLUE RX · ECC RX 18만 · 착색 +3만 · 미러 +2만 · *태국 주문 8~9일.', ['가성비'], ['first'], N),
  /* 니콘 솔테스 와이드 네오 여벌 — 카탈로그(IMG_8643) 여벌 ECC 1.50 12만 */
  P('nikon', '솔테스 와이드 네오 여벌', 'office', 'freeform', 1.5, 120_000, '여벌 ECC 1.50 12만원 · 납기 3~4일 · 근용도수 +1.00~+3.00, 타입1·2.', ['사무'], ['monitor'], N),
  /* 니콘 라이트 뷰핏 — 개인맞춤 단초점 */
  P('nikon', '라이트 뷰핏', 'single', 'freeform', 1.5, 250_000, '베이스 커브 B2~B8 지정 + 안면각·경사각·정점간 거리 개인맞춤. 미러(착색포함) 1.67 50만·1.60 40만·1.50 30만 · 변색 GEN S +17만(기본+스타일*) · 엑스트라액티브 +20만*(변색편광 +5만) · 편광 Xperio +12만(1.60·1.50) · 착색 +3만 · 프리즘 +10만', ['프리미엄'], ['thin', 'first'], N),
  P('nikon', '라이트 뷰핏', 'single', 'freeform', 1.6, 350_000, '개인맞춤 단초점. 큰 프레임·선글라스 도수용(MBK·BTBR·SGN·SGY). 미러 40만 · 변색 +17만 · 엑스트라액티브 +20만 · 편광 +12만', ['프리미엄'], ['thin', 'first'], N),
  P('nikon', '라이트 뷰핏', 'single', 'freeform', 1.67, 450_000, '개인맞춤 단초점. 미러 50만 · 변색 +17만 · 엑스트라액티브 +20만 · 편광 불가', ['프리미엄'], ['thin', 'first'], N),
  /* 니콘 Z 시리즈 — 권장소비자가(SEE+UV 기준, 누진대 10/12/14mm) */
  P('nikon', '프레지오 파워 Z', 'progressive', 'freeform', 1.5, 700_000, '중·근용 하단 주변부 수차 집중 최소화. 가입도 2.00 이상·울렁임/시야 왜곡에 민감한 고객, 골프·라이딩. 누진대 10/12/14mm. PURE BLUE·미러 1.67 105만·1.60 90만·1.50 75만 · 변색 GEN S +20만 · 편광 Xperio +12만 · 착색 +3만 · 프리즘 +10만', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '프레지오 파워 Z', 'progressive', 'freeform', 1.6, 850_000, '가입도 2.00 이상·울렁임 민감. PURE BLUE·미러 90만 · 변색 GEN S +20만 · 편광 +12만', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '프레지오 파워 Z', 'progressive', 'freeform', 1.67, 1_000_000, '가입도 2.00 이상·울렁임 민감. PURE BLUE·미러 105만 · 변색 +20만 · 편광 불가', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '프레지오 파워 Z', 'progressive', 'freeform', 1.74, 1_400_000, '가입도 2.00 이상·울렁임 민감. 변색 GEN S 1.74는 그레이·브라운만 · 태국 주문 8~9일(*)', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '프레지오 와이드 Z', 'progressive', 'freeform', 1.5, 550_000, '모든 거리의 주변부 비점수차 최소화, 넓은 원용·중간부 시야. 높은 ADD·원시. PURE BLUE·미러 1.67 80만·1.60 70만·1.50 60만 · 변색 +20만 · 편광 +12만', ['프리미엄'], ['near', 'first'], N),
  P('nikon', '프레지오 와이드 Z', 'progressive', 'freeform', 1.6, 650_000, '안경사 메모 · 높은 ADD·원시에 유리. SEE+UV 65만 · PURE BLUE·미러 70만 · 변색 +20만 · 편광 +12만', ['프리미엄'], ['near', 'first'], N),
  P('nikon', '프레지오 와이드 Z', 'progressive', 'freeform', 1.67, 750_000, '넓은 원용·중간부 시야. PURE BLUE·미러 80만 · 변색 +20만 · 편광 불가', ['프리미엄'], ['near', 'first'], N),
  P('nikon', '프레지오 와이드 Z', 'progressive', 'freeform', 1.74, 900_000, '넓은 원용·중간부 시야. 변색 1.74 그레이·브라운 · 태국 주문 8~9일(*)', ['프리미엄'], ['near', 'first'], N),
  P('nikon', '프레지오 어드밴스 Z', 'progressive', 'freeform', 1.5, 400_000, '디지털 라이프스타일, 중·근거리 극대화. PC·사무직·빠른 초점 이동. PURE BLUE·미러 1.67 65만·1.60 55만·1.50 45만 · 변색 +20만 · 편광 +12만', ['입문', '사무'], ['first', 'near'], N),
  P('nikon', '프레지오 어드밴스 Z', 'progressive', 'freeform', 1.6, 500_000, '안경사 메모 · PC·사무직·중간거리 극대화. SEE+UV 50만 · PURE BLUE·미러 55만 · 변색 +20만 · 편광 +12만', ['입문', '사무'], ['first', 'near'], N),
  P('nikon', '프레지오 어드밴스 Z', 'progressive', 'freeform', 1.67, 600_000, '중·근거리 극대화. PURE BLUE·미러 65만 · 변색 +20만 · 편광 불가', ['입문', '사무'], ['first', 'near'], N),
  P('nikon', '프레지오 어드밴스 Z', 'progressive', 'freeform', 1.74, 750_000, '중·근거리 극대화. 변색 1.74 그레이·브라운 · 태국 주문 8~9일(*)', ['입문', '사무'], ['first', 'near'], N),
  P('nikon', '씨맥스 마스터 Z', 'progressive', 'freeform', 1.5, 900_000, '양안시 기술과 프리즘 최소화로 피로 없이 넓은 시야. 고도수·고난시·장시간 착용. PURE BLUE·미러 1.67 135만·1.60 115만·1.50 95만 · 변색 +20만 · 편광 +12만', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '씨맥스 마스터 Z', 'progressive', 'freeform', 1.6, 1_100_000, '안경사 메모 · 부등시·난시사축·자유로운 옵션(bigØ·큰프레임·커브지정). SEE+UV 110만 · PURE BLUE·미러 115만 · 변색 +20만 · 편광 +12만', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '씨맥스 마스터 Z', 'progressive', 'freeform', 1.67, 1_300_000, '양안시·프리즘 최소화. PURE BLUE·미러 135만 · 변색 +20만 · 편광 +12만*', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '씨맥스 마스터 Z', 'progressive', 'freeform', 1.74, 1_600_000, '양안시·프리즘 최소화. 변색 1.74 그레이·브라운 · 태국 주문 8~9일(*)', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '씨맥스 얼티밋 Z', 'progressive', 'freeform', 1.5, 1_300_000, '시각 민감도·대비감도·시습관을 반영한 개인 맞춤 최적 시야. 부등시·난시사축 등 도수 불균형, 큰 프레임·커브 지정. PURE BLUE·미러 1.67 175만·1.60 155만·1.50 135만 · 변색 +20만 · 편광 +12만*', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '씨맥스 얼티밋 Z', 'progressive', 'freeform', 1.6, 1_500_000, '안경사 메모 · 도수 변화에 예민하고 밝기에 따라 시력 변화를 많이 느끼는 고객. SEE+UV 150만 · PURE BLUE·미러 155만 · 변색 +20만', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '씨맥스 얼티밋 Z', 'progressive', 'freeform', 1.67, 1_700_000, '개인 맞춤 최적 시야. PURE BLUE·미러 175만 · 변색 +20만 · 편광 +12만*', ['프리미엄', '고도수'], ['near', 'thin'], N),
  P('nikon', '씨맥스 얼티밋 Z', 'progressive', 'freeform', 1.74, 2_100_000, '개인 맞춤 최적 시야. 변색 1.74 그레이·브라운 · 태국 주문 8~9일(*)', ['프리미엄', '고도수'], ['near', 'thin'], N),
  /* 니콘 프레지오 2026 라인 — 권장소비자가(ECC 기준, 누진대 10/12/14mm) */
  P('nikon', '프레지오 무브 INF', 'progressive', 'freeform', 1.5, 300_000, '뷰핏 테크놀로지 개인맞춤 누진. 주변시선이 많은 운전자·다양한 프레임과 안면 구조. 누진대 10/12/14mm. SEE+UV +3만 · PURE BLUE·미러 1.67 58만·1.60 48만·1.50 38만 · 변색 GEN S +20만 · 엑스트라액티브 +20만(변색편광 +5만) · 편광 Xperio +12만(1.67 불가) · 착색 +3만 · 프리즘 +10만 *태국 8~9일', ['프리미엄'], ['near', 'first'], N),
  P('nikon', '프레지오 무브 INF', 'progressive', 'freeform', 1.6, 400_000, '안경사 메모 · 원용중심. ECC 40만 · SEE+UV 43만 · PURE BLUE 48만 · 미러 48만 · 변색 GEN S +20만 · XTRACTIVE +20만* · 편광 Xperio +12만', ['프리미엄'], ['near', 'first'], N),
  P('nikon', '프레지오 무브 INF', 'progressive', 'freeform', 1.67, 500_000, '주변시선 많은 운전자·다양한 프레임. SEE+UV 53만 · PURE BLUE·미러 58만 · 변색 GEN S +20만 · 편광 Xperio 불가', ['프리미엄'], ['near', 'first'], N),
  P('nikon', '프레지오 퍼스트', 'progressive', 'freeform', 1.5, 250_000, '수평방향 움직임 최적화. 운전이 잦거나 좌우 시야 움직임에 울렁임을 느끼는 고객. SEE+UV 28만 · 미러 33만', ['프리미엄'], ['near'], N),
  P('nikon', '프레지오 퍼스트', 'progressive', 'freeform', 1.6, 330_000, '안경사 메모 · 일상 운전이 잦은 고객. ECC 33만 · SEE+UV 36만 · PURE BLUE 41만 · 미러 41만 · 변색 GEN S +20만', ['프리미엄'], ['near'], N),
  P('nikon', '프레지오 퍼스트', 'progressive', 'freeform', 1.67, 430_000, '수평방향 움직임 최적화. SEE+UV 46만 · PURE BLUE·미러 51만 · 편광 Xperio 불가', ['프리미엄'], ['near'], N),
  P('nikon', '프레지오 엔트리', 'progressive', 'freeform', 1.5, 180_000, '소프트 디자인. 초기 노안의 첫 누진 착용자. SEE+UV 21만 · 미러 26만', ['입문'], ['first', 'near'], N),
  P('nikon', '프레지오 엔트리', 'progressive', 'freeform', 1.6, 250_000, '안경사 메모 · 초기 노안의 첫 누진. ECC 25만 · SEE+UV 28만 · PURE BLUE 33만 · 미러 33만 · 변색 GEN S +20만', ['입문'], ['first', 'near'], N),
  P('nikon', '프레지오 엔트리', 'progressive', 'freeform', 1.67, 350_000, '소프트 디자인 첫 누진. SEE+UV 38만 · PURE BLUE·미러 43만 · 편광 Xperio 불가', ['입문'], ['first', 'near'], N),

  /* -------------------------------- ESSILOR -------------------------------- */
  /* ------------------------ 아사히라이트 — 방탄 · Smart All(드라이브) ------------------------ */
  P('asahi', 'BANGTAN 방탄렌즈', 'single', 'aspheric', 1.6, 200_000, '외부 충격에 강한 내구성 · 초발수 코팅 비구면 · 자외선(UV) 99.9% 차단 · 블루라이트 차단. MR 소재, 아사히 인증 포그마킹. 고난시 +2만원.', ['청광', '가성비'], ['monitor', 'outdoor'], '아사히라이트 방탄·Smart All 카탈로그'),
  P('asahi', 'Smart All MPD 청광차단+', 'function', 'spherical', 1.6, 150_000, 'HEV 영역까지 차단해 PC·모바일 블루라이트를 보호하고, 운전 시 자외선·눈부심을 함께 차단하는 드라이브·PC·모바일 겸용 렌즈. MR-8 소재 · 포그마킹 · 고난시 +2만원. 추천: 야간 눈부심에 민감한 운전자, 전자기기 사용량이 많은 고객, 안과적 수술 고객.', ['청광', '야간운전'], ['night', 'monitor'], '아사히라이트 방탄·Smart All 카탈로그'),
  P('asahi', 'Smart All MPD 청광차단+', 'function', 'aspheric', 1.67, 200_000, 'HEV 영역까지 차단 · 운전 시 자외선·눈부심 차단. MR-7 소재 · 포그마킹 · 고난시 +3만원. 추천: 야간 눈부심에 민감한 운전자, 전자기기 사용이 많은 고객, 안과적 수술 고객.', ['청광', '야간운전'], ['night', 'monitor'], '아사히라이트 방탄·Smart All 카탈로그'),

  /* ------------------------ 아사히라이트 — 프리미엄 오피스 ------------------------ */
  P('asahi', '다스 오피스 프로', 'office', 'freeform', 1.56, 480_000, '보단 넓은 중·근용 범위로 실내 활동이 잦은 고객을 위한 양면복합형 최고급 오피스 렌즈. 명시거리 1~4m · 누진대 12mm · ADD [1m]1.50~3.50 / [2m]1.00~3.50 / [4m]0.75~3.50 · 인셋 2.5mm 기본(0~4, 0.5mm 단위). MPD청광 53만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만. 적용기술: 프리폼·완벽균형·데이터 최적화·웨이브 프론트·망막초점·개인맞춤·PD 최적화·발란스애드', ['사무'], ['monitor'], '아사히라이트 프리미엄 중·근용 프리폼 렌즈 카탈로그'),
  P('asahi', '다스 오피스 프로', 'office', 'freeform', 1.6, 600_000, '양면복합형 최고급 오피스. MPD청광 65만 · 누진대 12mm · ADD 1m 1.50~3.50~4m 0.75~3.50', ['사무'], ['monitor'], '아사히라이트 프리미엄 중·근용 프리폼 렌즈 카탈로그'),
  P('asahi', '다스 오피스 프로', 'office', 'freeform', 1.67, 760_000, '양면복합형 최고급 오피스. MPD청광 81만 · 누진대 12mm', ['사무'], ['monitor'], '아사히라이트 프리미엄 중·근용 프리폼 렌즈 카탈로그'),
  P('asahi', '다스 오피스 프로', 'office', 'freeform', 1.74, 1_000_000, '양면복합형 최고급 오피스 1.74. MPD청광 105만', ['사무'], ['monitor'], '아사히라이트 프리미엄 중·근용 프리폼 렌즈 카탈로그'),
  P('asahi', '오피스 프로', 'office', 'freeform', 1.56, 320_000, '세 가지 타입으로 고객의 일상에 맞게 맞춤화된 프리미엄 내면 프리폼 오피스 렌즈. 명시거리 1~4m · 누진대 12mm · ADD [1m]1.50~3.50 / [2m]1.00~3.50 / [4m]0.75~3.50 · 인셋 2.5mm 기본(0~4). MPD청광 36만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만', ['사무'], ['monitor'], '아사히라이트 프리미엄 중·근용 프리폼 렌즈 카탈로그'),
  P('asahi', '오피스 프로', 'office', 'freeform', 1.6, 380_000, '내면 프리폼 오피스. MPD청광 42만 · 누진대 12mm', ['사무'], ['monitor'], '아사히라이트 프리미엄 중·근용 프리폼 렌즈 카탈로그'),
  P('asahi', '오피스 프로', 'office', 'freeform', 1.67, 520_000, '내면 프리폼 오피스. MPD청광 56만 · 누진대 12mm', ['사무'], ['monitor'], '아사히라이트 프리미엄 중·근용 프리폼 렌즈 카탈로그'),
  P('asahi', '오피스 프로', 'office', 'freeform', 1.74, 670_000, '내면 프리폼 오피스 1.74. MPD청광 71만', ['사무'], ['monitor'], '아사히라이트 프리미엄 중·근용 프리폼 렌즈 카탈로그'),

  /* ------------------------ 아사히라이트 — 프리미엄 피로 감소(이라이프) ------------------------ */
  P('asahi', '다스 이라이프 프로', 'function', 'freeform', 1.56, 480_000, '눈·목의 피로를 호소하는 초기 중년안 고객의 불편함을 덜어 주는 최고급형 양면 개인맞춤 렌즈. 누진대 9·11·13·15mm · ADD +0.50~+1.50. MPD청광 53만 · 변색 82만 · 스핀변색 102만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만. 적용기술: 프리폼·완벽균형·데이터 최적화·웨이브 프론트·망막초점·개인맞춤·PD 최적화·발란스애드·고위수차', ['사무', '독서'], ['monitor', 'near'], '아사히라이트 프리미엄 피로 감소 렌즈 카탈로그'),
  P('asahi', '다스 이라이프 프로', 'function', 'freeform', 1.6, 600_000, '최고급형 양면 개인맞춤 피로 감소. MPD청광 65만 · 스핀변색 124만 · 누진대 9~15mm · ADD +0.50~+1.50', ['사무', '독서'], ['monitor', 'near'], '아사히라이트 프리미엄 피로 감소 렌즈 카탈로그'),
  P('asahi', '다스 이라이프 프로', 'function', 'freeform', 1.67, 760_000, '최고급형 양면 개인맞춤 피로 감소. MPD청광 81만 · 스핀변색 148만 · 누진대 9~15mm', ['사무', '독서'], ['monitor', 'near'], '아사히라이트 프리미엄 피로 감소 렌즈 카탈로그'),
  P('asahi', '다스 이라이프 프로', 'function', 'freeform', 1.74, 1_000_000, '최고급형 양면 개인맞춤 1.74. MPD청광 105만 · 스핀변색 175만 · 누진대 9~15mm', ['사무', '독서'], ['monitor', 'near'], '아사히라이트 프리미엄 피로 감소 렌즈 카탈로그'),
  P('asahi', '이라이프 프로', 'function', 'freeform', 1.56, 320_000, '눈의 피로 감소와 초기 중년안 고객의 불편함을 덜어 주는 개인맞춤 피로 감소 렌즈. 누진대 9·11·13·15mm · ADD +0.50~+1.50. MPD청광 36만 · 변색 48만 · 스핀변색 58만 · 편광 58만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만. 적용기술: 프리폼·완벽균형·데이터 최적화·웨이브 프론트·망막초점·개인맞춤·PD 최적화', ['사무', '독서'], ['monitor', 'near'], '아사히라이트 프리미엄 피로 감소 렌즈 카탈로그'),
  P('asahi', '이라이프 프로', 'function', 'freeform', 1.6, 380_000, '개인맞춤 피로 감소. MPD청광 42만 · 스핀변색 81만 · 편광 81만 · 누진대 9~15mm', ['사무', '독서'], ['monitor', 'near'], '아사히라이트 프리미엄 피로 감소 렌즈 카탈로그'),
  P('asahi', '이라이프 프로', 'function', 'freeform', 1.67, 520_000, '개인맞춤 피로 감소. MPD청광 56만 · 스핀변색 104만 · 누진대 9~15mm', ['사무', '독서'], ['monitor', 'near'], '아사히라이트 프리미엄 피로 감소 렌즈 카탈로그'),
  P('asahi', '이라이프 프로', 'function', 'freeform', 1.74, 670_000, '개인맞춤 피로 감소 1.74. MPD청광 71만 · 스핀변색 145만 · 누진대 9~15mm', ['사무', '독서'], ['monitor', 'near'], '아사히라이트 프리미엄 피로 감소 렌즈 카탈로그'),

  P('essilor', '아이젠 스타트', 'single', 'freeform', 1.5, 250_000, 'RX 개인맞춤 1.50. 원·근거리 모두 선명한 시야를 넓히는 DualOptim™ 설계로 눈의 피로도를 낮춘 전 연령 기능성 단초점. Sapphire HR +5만 · BlueUV Capture +5만 · 변색 GEN S +17만 · 아이코드 +10만 · 착색 RX+3만 · 프리즘 +10만 · 수입 6~7일*', ['사무', '청광'], ['monitor'], V),
  P('essilor', '아이젠 스타트 여벌', 'single', 'freeform', 1.56, 140_000, '여벌 1.56 (14만). Crizal Rock 기준·코팅 옵션 없음. E∧ 마킹 · 수입 6~7일*', ['사무', '청광'], ['monitor'], V),
  P('essilor', '아이젠 스타트 여벌', 'single', 'freeform', 1.6, 190_000, '여벌 1.60 (19만). Crizal Rock 기준·코팅 옵션 없음. E6 마킹 · 수입 6~7일*', ['사무', '청광'], ['monitor'], V),
  P('essilor', '아이젠 스타트', 'single', 'freeform', 1.6, 300_000, 'RX 개인맞춤 1.60(여벌 19만). DualOptim™ — 멀리 볼 때와 스마트폰 볼 때의 시선 각도·거리를 함께 계산해 주변부 울렁임과 왜곡을 최소화. Sapphire +5만 · BlueUV +5만 · 변색 GEN S +17만 · XTRACTIVE +20만* · 아이코드 +10만 · 착색 RX+3만 · 프리즘 +10만 · 수입 6~7일*', ['사무', '청광'], ['monitor'], V),
  P('essilor', '아이젠 스타트', 'single', 'freeform', 1.67, 400_000, 'RX 개인맞춤 1.67. Sapphire·BlueUV +5만 · 변색 +17만 · 아이코드 +10만', ['사무', '청광'], ['monitor'], V),
  P('essilor', '아이젠 스타트', 'single', 'freeform', 1.74, 600_000, 'RX 개인맞춤 1.74. 수입 6~7일*. 변색 1.74 그레이/브라운', ['사무', '청광'], ['monitor'], V),
  /* 에실로 아이젠 — 어린이·성인 기능성 단초점 */
  P('essilor', '아이젠 K', 'single', 'aspheric', 1.5, 250_000, '6~12세 아이전 K. 성인과 다른 얼굴 크기·안면 구조, 작은 키에서 오는 잦은 눈 움직임, 짧은 주시 거리와 큰 하방시 각도를 설계에 반영한 개인맞춤 단초점. Crizal Rock · Sapphire HR +5만 · BlueUV Capture +5만 · 변색 GEN S +17만(기본컬러) · 착색 RX+3만 · 프리즘 +10만 · 수입 6~7일*', ['어린이', '사무'], ['child', 'monitor'], V),
  P('essilor', '아이젠 K', 'single', 'aspheric', 1.59, 280_000, '1.59 Airwear®(PC) 28만. 충격에 최대 40배 강하고 최대 16% 가볍고 최대 21% 얇은 폴리카보네이트. K P/F 마킹 · 아이코드 불가 · 착색 RX+3만 · 수입 6~7일*', ['어린이', '사무'], ['child', 'monitor'], V),
  P('essilor', '아이젠 K', 'single', 'aspheric', 1.6, 300_000, '6~12세. 근거리 내사위가 있거나 조절 래그가 큰 어린이는 아이젠 부스트를 권장. Sapphire·BlueUV +5만 · 변색 GEN S +17만', ['어린이', '사무'], ['child', 'monitor'], V),
  P('essilor', '아이젠 부스트', 'single', 'freeform', 1.5, 300_000, '추천 연령 18~45세. Eyezen Focus — 렌즈 하단부에 미세 도수를 더해 조절 부담을 낮추는 기술. 도수변화량 0.40(청년층)/0.60(중년 전 단계)/0.85·1.10(초기 중년안) 4타입. Crizal Rock · Sapphire HR +5만 · BlueUV Capture +5만 · 변색 GEN S +17만 · XTRACTIVE +20만*(1.60·1.50) · 아이코드 +10만 · 착색 RX+3만 · 프리즘 +10만 · 수입 6~7일*', ['사무', '청광'], ['monitor'], V),
  P('essilor', '아이젠 부스트', 'single', 'freeform', 1.6, 350_000, '18~45세 피로완화 4단계. Sapphire·BlueUV +5만 · 변색 +17만 · 아이코드 +10만', ['사무', '청광'], ['monitor'], V),
  P('essilor', '아이젠 부스트', 'single', 'freeform', 1.67, 450_000, '18~45세 피로완화 4단계. Sapphire·BlueUV +5만 · 변색 +17만 · 아이코드 +10만', ['사무', '청광'], ['monitor'], V),
  P('essilor', '아이젠 부스트', 'single', 'freeform', 1.74, 650_000, '18~45세 피로완화 1.74. 수입 6~7일*. 착색 RX +3만', ['사무', '청광'], ['monitor'], V),
  /* Varilux XR 4종 — Crizal Rock 기준 */
  P('essilor', 'Varilux XR Design', 'progressive', 'freeform', 1.5, 900_000, '누진대 11/14mm. X 시리즈 대비 선명 시야 +49% 확대. Crizal Rock · Sapphire +5만(1.74 +5만*) · BlueUV +5만(1.74·1.50 +5만*) · 변색 GEN S +20만 · 엑스트라액티브 +20만* · 프리즘 +10만 · 착색 +3만(1.74 불가)', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR Design', 'progressive', 'freeform', 1.6, 1_000_000, '누진대 11/14mm. Sapphire·BlueUV +5만 · 변색 +20만 · 엑스트라액티브 +20만*', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR Design', 'progressive', 'freeform', 1.67, 1_100_000, '누진대 11/14mm. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR Design', 'progressive', 'freeform', 1.74, 1_400_000, '1.74 수입 주문 8~9일(*). 착색 불가', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR Fit', 'progressive', 'freeform', 1.5, 1_200_000, '개인맞춤 11~15mm. Sapphire +5만 · BlueUV +5만(1.74·1.50 +5만*) · 변색 +20만 · 엑스트라액티브 +20만* · 프리즘 +10만', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR Fit', 'progressive', 'freeform', 1.6, 1_350_000, '개인맞춤 11~15mm. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR Fit', 'progressive', 'freeform', 1.67, 1_500_000, '개인맞춤 11~15mm. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR Fit', 'progressive', 'freeform', 1.74, 1_800_000, '개인맞춤 1.74. 수입 주문 8~9일(*). 착색 불가', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR Track', 'progressive', 'freeform', 1.5, 1_500_000, '시습관 NVB 적용, 근용 +25% 확장. Sapphire·BlueUV +5만(1.74·1.50 +5만*) · 변색 +20만 · 엑스트라액티브 +20만* · 프리즘 +10만', ['프리미엄', '독서'], ['near'], V),
  P('essilor', 'Varilux XR Track', 'progressive', 'freeform', 1.6, 1_650_000, 'NVB 근용 +25%. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄', '독서'], ['near'], V),
  P('essilor', 'Varilux XR Track', 'progressive', 'freeform', 1.67, 1_800_000, 'NVB 근용 +25%. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄', '독서'], ['near'], V),
  P('essilor', 'Varilux XR Track', 'progressive', 'freeform', 1.74, 2_100_000, '1.74 NVB. 수입 주문 8~9일(*). 착색 불가', ['프리미엄', '독서'], ['near'], V),
  P('essilor', 'Varilux XR PRO', 'progressive', 'freeform', 1.5, 1_800_000, '4D 개인맞춤: 아이코드 + 우위안 + NVB. Sapphire·BlueUV +5만(1.74·1.50 +5만*) · 변색 +20만 · 엑스트라액티브 +20만* · 프리즘 +10만', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR PRO', 'progressive', 'freeform', 1.6, 2_000_000, '4D 개인맞춤. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR PRO', 'progressive', 'freeform', 1.67, 2_200_000, '4D 개인맞춤. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', 'Varilux XR PRO', 'progressive', 'freeform', 1.74, 2_600_000, '4D 개인맞춤 1.74. 수입 주문 8~9일(*). 착색 불가', ['프리미엄'], ['near'], V),
  /* 피지오 익스텐시 4종 — Crizal Rock 기준, 누진대 11/14mm */
  P('essilor', '바리락스 피지오 익스텐시', 'progressive', 'freeform', 1.5, 550_000, '동공 반응 반영. 피지오 3.0 대비 대비감·선명도 +18%. Crizal Rock · Sapphire +5만 · BlueUV +5만(1.74·1.50 +5만*) · 변색 GEN S +20만(1.74 그레이/브라운*) · 엑스트라액티브 +20만*(변색편광 +5만) · 프리즘 +10만 · 착색 +3만(1.74 불가)', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시', 'progressive', 'freeform', 1.6, 650_000, '누진대 11/14mm. Sapphire·BlueUV +5만 · 변색 +20만 · 엑스트라액티브 +20만*', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시', 'progressive', 'freeform', 1.67, 750_000, '누진대 11/14mm. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시', 'progressive', 'freeform', 1.74, 900_000, '누진대 11/14mm. 1.74 수입 주문 8~9일(*). 착색 불가', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 KAN', 'progressive', 'freeform', 1.5, 650_000, '한국인 시각 특화, 누진대 11/14mm. 엑스트라액티브 제외. Sapphire +5만 · BlueUV +5만(1.74·1.50 +5만*) · 변색 +20만 · 프리즘 +10만', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 KAN', 'progressive', 'freeform', 1.6, 750_000, '한국인맞춤 11/14mm. 엑스트라액티브 제외. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 KAN', 'progressive', 'freeform', 1.67, 850_000, '한국인맞춤 11/14mm. 엑스트라액티브 제외. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 KAN', 'progressive', 'freeform', 1.74, 1_000_000, '한국인맞춤 1.74. 수입 주문 8~9일(*). 엑스트라액티브·착색 불가', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Fit', 'progressive', 'freeform', 1.5, 700_000, '개인맞춤, 누진대 11~15mm 0.1mm 단위. Sapphire +5만 · BlueUV +5만(1.74·1.50 +5만*) · 변색 +20만 · 엑스트라액티브 +20만* · 아이코드 +10만 · 프리즘 +10만', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Fit', 'progressive', 'freeform', 1.6, 800_000, '개인맞춤 11~15mm. Sapphire·BlueUV +5만 · 변색 +20만 · 아이코드 +10만', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Fit', 'progressive', 'freeform', 1.67, 900_000, '개인맞춤 11~15mm. Sapphire·BlueUV +5만 · 변색 +20만 · 아이코드 +10만', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Fit', 'progressive', 'freeform', 1.74, 1_050_000, '개인맞춤 1.74. 수입 주문 8~9일(*). 아이코드 +10만', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Track', 'progressive', 'freeform', 1.5, 800_000, 'NVB 근거리 시습관 적용, 근용 +25% 확장. Sapphire +5만 · BlueUV +5만(1.74·1.50 +5만*) · 변색 +20만 · 엑스트라액티브 +20만* · 아이코드 +10만 · 프리즘 +10만', ['프리미엄', '독서'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Track', 'progressive', 'freeform', 1.6, 900_000, 'NVB 근거리 시습관, 근용 +25%. Sapphire·BlueUV +5만 · 변환 +20만 · 아이코드 +10만', ['프리미엄', '독서'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Track', 'progressive', 'freeform', 1.67, 1_000_000, 'NVB 근거리 시습관, 근용 +25%. Sapphire·BlueUV +5만 · 변색 +20만 · 아이코드 +10만', ['프리미엄', '독서'], ['near'], V),
  P('essilor', '바리락스 피지오 익스텐시 Track', 'progressive', 'freeform', 1.74, 1_150_000, 'NVB 근거리 시습관 1.74. 수입 주문 8~9일(*). 착색 불가', ['프리미엄', '독서'], ['near'], V),
  /* 에실로 2026 라인 — Crizal Rock 기준 */
  P('essilor', '리버티 3.0 Fit', 'progressive', 'freeform', 1.5, 370_000, '개인맞춤, 누진대 11~14mm. Crizal Rock 기준 · Sapphire +5만 · BlueUV Capture +5만(1.50 +5만*) · 변색 GEN S +20만 · 엑스트라액티브 +20만*(변색편광 +5만) · 아이코드 +10만 · 프리즘 +10만 · 착색 +3만', ['프리미엄'], ['near'], V),
  P('essilor', '리버티 3.0 Fit', 'progressive', 'freeform', 1.6, 450_000, '개인맞춤 누진대 11~14mm. Crizal Rock. Sapphire·BlueUV +5만 · 변색 +20만 · 아이코드 +10만', ['프리미엄'], ['near'], V),
  P('essilor', '리버티 3.0 Fit', 'progressive', 'freeform', 1.67, 520_000, '개인맞춤 누진대 11~14mm. Crizal Rock. Sapphire·BlueUV +5만 · 변색 +20만 · 아이코드 +10만', ['프리미엄'], ['near'], V),
  P('essilor', '리버티 3.0', 'progressive', 'freeform', 1.5, 270_000, '누진대 11/14mm. 넓은 근거리·선명한 초점·매끄러운 시선 이동. Crizal Rock 기준 · Sapphire +5만 · BlueUV +5만(1.50 +5만*) · 변색 +20만 · 프리즘 +10만 · 착색 +3만', ['입문'], ['first', 'near'], V),
  P('essilor', '리버티 3.0', 'progressive', 'freeform', 1.6, 350_000, '누진대 11/14mm. Crizal Rock. Sapphire·BlueUV +5만 · 변색 +20만', ['입문'], ['first', 'near'], V),
  P('essilor', '리버티 3.0', 'progressive', 'freeform', 1.67, 420_000, '누진대 11/14mm. Crizal Rock. Sapphire·BlueUV +5만 · 변색 +20만', ['입문'], ['first', 'near'], V),
  P('essilor', '리버티 클래식', 'progressive', 'freeform', 1.5, 190_000, '첫 누진·쉬운 적응·합리적 가격. 누진대 11/14mm. BlueUV +5만(1.50 +5만*) · 변색 +20만 · 프리즘 +10만 · 착색 +3만', ['입문'], ['first', 'near'], V),
  P('essilor', '리버티 클래식', 'progressive', 'freeform', 1.6, 260_000, '첫 누진·쉬운 적응. 누진대 11/14mm. Sapphire·BlueUV +5만 · 변색 +20만', ['입문'], ['first', 'near'], V),
  P('essilor', '컴포트 맥스 Fit', 'progressive', 'freeform', 1.5, 530_000, '개인맞춤, 누진대 11~14mm. 자연스러운 자세·머리 움직임, 야간 대비감도. Crizal Rock 기준 · Sapphire +5만 · BlueUV +5만(1.50 +5만*) · 변색 +20만 · 엑스트라액티브 +20만* · 아이코드 +10만 · 프리즘 +10만 · 착색 +3만', ['프리미엄'], ['near'], V),
  P('essilor', '컴포트 맥스 Fit', 'progressive', 'freeform', 1.6, 630_000, '개인맞춤 누진대 11~14mm. Crizal Rock. Sapphire·BlueUV +5만 · 변색 +20만 · 아이코드 +10만', ['프리미엄'], ['near'], V),
  P('essilor', '컴포트 맥스 Fit', 'progressive', 'freeform', 1.67, 730_000, '개인맞춤 누진대 11~14mm. Crizal Rock. Sapphire·BlueUV +5만 · 변색 +20만 · 아이코드 +10만', ['프리미엄'], ['near'], V),
  P('essilor', '컴포트 맥스 KAN', 'progressive', 'freeform', 1.5, 480_000, '한국인맞춤, 누진대 11/14mm. 엑스트라액티브 선택 불가. Crizal Rock. Sapphire·BlueUV +5만 · 변색 GEN S +20만 · 프리즘 +10만 · 착색 +3만', ['프리미엄'], ['near'], V),
  P('essilor', '컴포트 맥스 KAN', 'progressive', 'freeform', 1.6, 580_000, '한국인맞춤 누진대 11/14mm. 엑스트라액티브 불가. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', '컴포트 맥스 KAN', 'progressive', 'freeform', 1.67, 680_000, '한국인맞춤 누진대 11/14mm. 엑스트라액티브 불가. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', '컴포트 맥스', 'progressive', 'freeform', 1.5, 380_000, '누진대 11/14mm. 울렁임 적고 목·어깨 편한 누진. Crizal Rock. Sapphire·BlueUV +5만(1.50 +5만*) · 변색 +20만 · 엑스트라액티브 +20만* · 프리즘 +10만 · 착색 +3만', ['프리미엄'], ['near'], V),
  P('essilor', '컴포트 맥스', 'progressive', 'freeform', 1.6, 480_000, '누진대 11/14mm. Crizal Rock. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', '컴포트 맥스', 'progressive', 'freeform', 1.67, 580_000, '누진대 11/14mm. Crizal Rock. Sapphire·BlueUV +5만 · 변색 +20만', ['프리미엄'], ['near'], V),
  P('essilor', '바리락스 이머시아', 'office', 'freeform', 1.5, 280_000, '실내 전용 기능성 누진. 누진대 9mm · Mid(~1.5m)/Room(~3m) 타입. AI 디지털 트윈(실생활 시뮬레이션)·W.A.V.E 2.0(동공 크기 반영)으로 대화·작업·스마트폰 거리 3가지를 기준 설계. 일반 누진 대비 최대 76% 넓은 근거리 시야. Sapphire HR +5만 · BlueUV Capture +5만 · 프리즘 +10만 · 착색 +3만 · 수입 8~9일*', ['사무'], ['monitor'], V),
  P('essilor', '바리락스 이머시아', 'office', 'freeform', 1.6, 330_000, '실내 전용 누진대 9mm, Mid/Room 타입. Sapphire·BlueUV +5만 · 프리즘 +10만', ['사무'], ['monitor'], V),
  P('essilor', '바리락스 이머시아', 'office', 'freeform', 1.67, 380_000, '실내 전용 누진대 9mm. Sapphire·BlueUV +5만 · 프리즘 +10만', ['사무'], ['monitor'], V),
  P('essilor', '바리락스 이머시아', 'office', 'freeform', 1.74, 580_000, '실내 전용 누진대 9mm. 1.74는 수입 주문 8~9일(*). Sapphire +5만*', ['사무'], ['monitor'], V),
  P('essilor', '바리락스 이머시아 Fit', 'office', 'freeform', 1.5, 430_000, '개인맞춤 실내 전용. 누진대 7~11mm 자동 지정 · Mid(~1.5m)/Room(~3m). Sapphire HR +5만 · BlueUV Capture +5만 · 아이코드 Fit +10만 · 프리즘 +10만 · 착색 +3만 · 수입 8~9일*', ['프리미엄', '사무'], ['monitor'], V),
  P('essilor', '바리락스 이머시아 Fit', 'office', 'freeform', 1.6, 480_000, '개인맞춤 실내 전용. 누진대 7~11mm. Sapphire·BlueUV +5만 · 아이코드 +10만', ['프리미엄', '사무'], ['monitor'], V),
  P('essilor', '바리락스 이머시아 Fit', 'office', 'freeform', 1.67, 530_000, '개인맞춤 실내 전용. 누진대 7~11mm. Sapphire·BlueUV +5만 · 아이코드 +10만', ['프리미엄', '사무'], ['monitor'], V),
  P('essilor', '바리락스 이머시아 Fit', 'office', 'freeform', 1.74, 730_000, '개인맞춤 실내 전용 1.74. 수입 주문 8~9일(*). 아이코드 +10만', ['프리미엄', '사무'], ['monitor'], V),
  /* --- 근시억제 (H.A.L.T.) --- */
  P('essilor', '스텔리스트', 'myopia', '', 1.59, 520_000, '소재 폴리카보네이트(PC). H.A.L.T.(Highly Aspherical Lens Target) — 중심 단초점 약 9mm + 11개 링 근시억제존(약 57.1mm), 고도화 비구면 마이크로렌즈 총 1,021개. 도수 구면 0.00~-12.00D·난시 0.00~-4.00D(합도수 -12.00까지). 식약처 임상자료 심사 완료·미국 FDA 승인·매일 12시간 이상 착용 시 2년 임상 평균 67% 억제(미국 6~12세 2년 임상은 71%). Rx 52만원(코팅 Crizal Rock) · 착색 +3만(태국 생산 적용 불가) · 프리즘 +10만 · 납기 5~6일(태국 주문 10~11일).', ['근시억제', '어린이'], ['myopia', 'child'], '에실로 스텔리스트 카탈로그 · 에실로코리아 2026 가격표'),
  P('essilor', '스텔리스트 프리벤시아', 'myopia', '', 1.59, 570_000, '굴절률 1.59(Airwear) 폴리카보네이트(PC) · 코팅 Crizal® Prevencia®. Light Scan™ — E-SPF 35 UV 차단 + 블루 바이올렛(400~455nm, ISO TR 20772) 필터링, 필요한 가시광선은 통과(렌즈 표면 보라색 반사). 반사·스크래치·얼룩·먼지·물·자외선 차단. 도수 구면 0.00~-12.00D·난시 0.00~-4.00D(합도수 -12.00까지) · 직경 70/65/60/55mm · 프리즘 단안 2Δ · Rx 57만원 · 착색 +3만(태국 생산 적용 불가) · 프리즘 +10만 · 납기 5~6일(태국 주문 10~11일).', ['근시억제', '어린이'], ['myopia', 'child'], '에실로 스텔리스트 프리벤시아 카탈로그 · 에실로코리아 2026 가격표'),

]


/* ---------------- 토니폼 슈퍼토니 (2026-12 카탈로그) ---------------- */
const TONIFORM_LINES: { name: string; kind: Kind; design: Design; prices: Record<number, number>; memo: string; tags: Tag[]; fit: Fit[] }[] = [
  {
    name: '슈퍼토니 릴렉스핏',
    kind: 'function',
    design: 'freeform',
    prices: { 1.56: 190_000, 1.6: 240_000, 1.67: 310_000, 1.74: 410_000 },
    memo: '초보 누진 착용자와 근거리 작업 시 눈의 피로를 덜어 주는 렌즈. 마킹 SR · 누진대 14mm · 가입도 A+0.75 / A+1.00. 청광차단 22/27/34/44만 · 일반변색 1.56 30만 · 스핀변색 38/48/58만 · 편광 1.56 30만·1.60 45만 · 블루코팅 +2만 · 일반착색 +3만 · 미러 +5만 · 75파이/커브지정/4Δ 이상 각 +3만. 종합평가 원거리 100% · 중거리 85% · 근거리 90% · 수차제어 90% · 적응력 95% · 편안함 95%.',
    tags: ['사무', '독서', '입문'],
    fit: ['monitor', 'near', 'first'],
  },
  {
    name: '슈퍼토니 오피스핏',
    kind: 'office',
    design: 'freeform',
    prices: { 1.56: 190_000, 1.6: 240_000, 1.67: 310_000, 1.74: 410_000 },
    memo: '가입도별 명시거리(1.3m / 2m / 4m)를 선택할 수 있는 직장인 실내 근무용 렌즈. 마킹 SO · 누진대 12mm. 청광차단 22/27/34/44만 · 블루코팅 +2만 · 일반착색 +3만 · 미러 +5만 · 75파이/커브지정/4Δ 이상 각 +3만. 종합평가 중거리 80% · 근거리 100% · 수차제어 95% · 적응력 100% · 편안함 100%.',
    tags: ['사무'],
    fit: ['monitor'],
  },
]

/* ---------------- 토니폼 슈퍼토니 누진 6종 · 싱글핏 (2026-12 카탈로그) ---------------- */
const TONIFORM_PROG: { name: string; design: Design; marking: string; powers: string; prices: Record<number, number>; extra: string; tags: Tag[]; fit: Fit[] }[] = [
  { name: '슈퍼토니 S1', design: 'freeform', marking: 'ST1', powers: '11/13/15mm', prices: { 1.56: 180_000, 1.6: 230_000, 1.67: 300_000, 1.74: 400_000 }, extra: '청광 21/26/33/43만 · 변색 30만 · 스핀변색 38/48/58만 · 편광 20/45만', tags: ['입문'], fit: ['first', 'near'] },
  { name: '슈퍼토니 S3', design: 'freeform', marking: 'ST3', powers: '9/11/13/15mm', prices: { 1.56: 220_000, 1.6: 270_000, 1.67: 340_000, 1.74: 440_000 }, extra: '청광 25/30/37/47만 · 변색 33만 · 스핀변색 43/53/63만 · 편광 34/49만', tags: ['입문', '사무'], fit: ['first', 'near'] },
  { name: '슈퍼토니 S5', design: 'freeform', marking: 'ST5', powers: '9/11/13/15mm', prices: { 1.56: 260_000, 1.6: 310_000, 1.67: 380_000, 1.74: 480_000 }, extra: '청광 29/34/41/51만 · 변색 37만 · 스핀변색 47/57/67만 · 편광 38/53만', tags: ['사무', '독서'], fit: ['near', 'monitor'] },
  { name: '슈퍼토니 S7', design: 'freeform', marking: 'ST7', powers: '9/11/13/15mm', prices: { 1.56: 300_000, 1.6: 350_000, 1.67: 420_000, 1.74: 520_000 }, extra: '청광 33/38/45/55만 · 변색 41만 · 스핀변색 51/61/71만 · 편광 42/57만', tags: ['프리미엄'], fit: ['near'] },
  { name: '슈퍼토니 S9', design: 'freeform', marking: 'ST9', powers: '9/11/13/15mm', prices: { 1.56: 340_000, 1.6: 390_000, 1.67: 460_000, 1.74: 560_000 }, extra: '청광 37/42/49/59만 · 변색 45만 · 스핀변색 55/65/75만 · 편광 46/61만', tags: ['프리미엄'], fit: ['near'] },
  { name: '듀오슬림', design: 'double', marking: 'DAS', powers: '9/11/13/15mm', prices: { 1.56: 440_000, 1.6: 490_000, 1.67: 560_000, 1.74: 660_000 }, extra: '양면 설계 · 청광 47/52/59/69만 · 변색 55만 · 스핀변색 65/75/85만', tags: ['프리미엄'], fit: ['near'] },
]

TONIFORM_PROG.forEach((l) => {
  Object.entries(l.prices).forEach(([idx, price]) => {
    PRODUCTS.push(
      P('toniform', l.name, 'progressive', l.design, Number(idx), price,
        `마킹 ${l.marking} · 누진대 ${l.powers} · ADD +0.75~+3.50. ${l.extra} · 블루코팅 +2만 · 일반착색 +3만 · 미러 +5만 · 75파이/커브지정/4Δ 이상 각 +3만.`,
        l.tags, l.fit, '슈퍼토니 누진 카탈로그 · 매장 가격표'),
    )
  })
})

/* 토니폼 슈퍼토니 싱글핏 — 내면 아토릭 / DAS 양면비구면 */
TONIFORM_LINES.push(
  {
    name: '슈퍼토니 싱글핏',
    kind: 'single',
    design: 'freeform',
    prices: { 1.56: 130_000, 1.6: 170_000, 1.67: 250_000, 1.74: 450_000 },
    memo: '내면 아토릭 설계 · 점 가공 수차제어. 마킹 SS. 청광 16/20/28/48만 · 일반변색 1.56 25만 · 스핀변색 35/45/55만 · 편광 1.56 26만·1.60 41만 · 블루코팅 +2만 · 일반착색 +3만 · 미러 +5만 · 75파이/커브지정/4Δ 이상 각 +3만.',
    tags: ['가성비'],
    fit: ['first'],
  },
  {
    name: '슈퍼토니 싱글핏 DAS',
    kind: 'single',
    design: 'double',
    prices: { 1.6: 250_000, 1.67: 300_000, 1.74: 500_000 },
    memo: '양면비구면 싱글렌즈. 수차제어·적응력·편안함 모두 100% 평가. 마킹 SS(DAS). 청광 28/33/53만 · 블루코팅 +2만 · 일반착색 +3만 · 미러 +5만 · 75파이/커브지정/4Δ 이상 각 +3만.',
    tags: ['프리미엄', '고도수'],
    fit: ['thin'],
  },
)

TONIFORM_LINES.forEach((l) => {
  Object.entries(l.prices).forEach(([idx, price]) => {
    PRODUCTS.push(P('toniform', l.name, l.kind, l.design, Number(idx), price, l.memo, l.tags, l.fit, '슈퍼토니 카탈로그 · 매장 가격표'))
  })
})

/* ---------------- 아사히라이트 누진 6종 · 개인맞춤 단초점 2종 (2026-12 카탈로그) ---------------- */
const ASAHI_LINES: {
  name: string
  kind: Kind
  design: Design
  prices: Record<number, number>
  memo: string
  tags: Tag[]
  fit: Fit[]
}[] = [
  {
    name: '보웰',
    kind: 'progressive',
    design: 'freeform',
    prices: { 1.56: 320_000, 1.6: 380_000, 1.67: 530_000, 1.74: 730_000 },
    memo: '기존 원용 누진에 불편함을 느끼는 고객을 위한 최적의 원·근거리 시야 밸런스를 맞춘 내면 비구면 누진. MPD청광 36/42/57/77만 · 변색 1.56 50만 · 스핀변색 60/85/110/145만 · 편광 60/85만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만 · 누진대 9·11·13·15mm · ADD +0.50~+3.50.',
    tags: ['입문', '사무'],
    fit: ['first', 'near'],
  },
  {
    name: '루쎈 프로',
    kind: 'progressive',
    design: 'freeform',
    prices: { 1.56: 420_000, 1.6: 480_000, 1.67: 630_000, 1.74: 830_000 },
    memo: '일상적인 누진 사용 고객을 위해 시습관을 반영한 다목적 프리미엄 내면 비구면 누진. MPD청광 46/52/67/87만 · 변색 1.56 60만 · 스핀변색 70/95/120/155만 · 편광 70/95만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만 · 누진대 9·11·13·15mm · ADD +0.50~+3.50.',
    tags: ['사무', '독서'],
    fit: ['near', 'monitor'],
  },
  {
    name: '모바일 프로',
    kind: 'progressive',
    design: 'freeform',
    prices: { 1.56: 530_000, 1.6: 600_000, 1.67: 750_000, 1.74: 950_000 },
    memo: '넓은 원용부와 편안한 중근용 시야를 제공하는 최고급 개인 맞춤 내면 프리폼 렌즈. MPD청광 57/64/79/99만 · 변색 1.56 70만 · 스핀변색 80/105/130/165만 · 편광 80/105만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만 · 누진대 9·11·13·15mm · ADD +0.50~+3.50.',
    tags: ['사무', '프리미엄'],
    fit: ['monitor', 'near'],
  },
  {
    name: '다스 제니스 프로',
    kind: 'progressive',
    design: 'double',
    prices: { 1.56: 580_000, 1.6: 720_000, 1.67: 900_000, 1.74: 1_150_000 },
    memo: '100% 개인 맞춤 설계로 넓은 시야를 제공하는 프리미엄 양면 디자인 누진. MPD청광 63/77/95/120만 · 변색 1.56 80만 · 스핀변색 100/115/140/175만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만 · 누진대 9·11·13·15mm · ADD +0.50~+3.50.',
    tags: ['프리미엄'],
    fit: ['near'],
  },
  {
    name: '다스 글란츠 프로',
    kind: 'progressive',
    design: 'double',
    prices: { 1.56: 800_000, 1.6: 1_000_000, 1.67: 1_200_000, 1.74: 1_600_000 },
    memo: '사용자의 시습관을 반영한 100% 개인 맞춤 설계 하이엔드 양면 디자인 누진. MPD청광 85/105/125/165만 · 변색 1.56 100만 · 스핀변색 120/135/160/185만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만 · 누진대 9·11·13·15mm · ADD +0.50~+3.50.',
    tags: ['프리미엄'],
    fit: ['near'],
  },
  {
    name: '다스 로얄 프로',
    kind: 'progressive',
    design: 'double',
    prices: { 1.56: 1_000_000, 1.6: 1_300_000, 1.67: 1_700_000, 1.74: 2_200_000 },
    memo: '사용자의 라이프 스타일을 적용한 100% 개인 맞춤 설계 최상위 프리미엄 양면 디자인 누진. MPD청광 105/135/175/225만 · 변색 1.56 120만 · 스핀변색 140/170/220/250만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만 · 누진대 9·11·13·15mm · ADD +0.50~+3.50.',
    tags: ['프리미엄'],
    fit: ['near'],
  },
  {
    name: '다스 모노비전 프로',
    kind: 'single',
    design: 'double',
    prices: { 1.56: 480_000, 1.6: 600_000, 1.67: 760_000, 1.74: 1_000_000 },
    memo: '최상위 디자인 설계로 주변부 흐림 현상을 최소화한 100% 개인 맞춤형 양면복합 설계 단초점. MPD청광 53/65/81/105만 · 변색 1.56 82만 · 스핀변색 102/124/148/178만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만.',
    tags: ['프리미엄', '고도수'],
    fit: ['thin'],
  },
  {
    name: '모노비전 프로',
    kind: 'single',
    design: 'freeform',
    prices: { 1.56: 300_000, 1.6: 340_000, 1.67: 420_000, 1.74: 580_000 },
    memo: '주변부 흐림 현상을 최소화한 100% 개인 맞춤형 내면 프리폼 단초점. MPD청광 34/38/46/62만 · 변색 1.56 48만 · 스핀변색 58/78/108/140만 · 편광 58/78만 · 청광차단 블루코팅 +3만 · 착색 +3만 · 미러 +5만.',
    tags: ['프리미엄'],
    fit: ['thin'],
  },
]

ASAHI_LINES.forEach((l) => {
  Object.entries(l.prices).forEach(([idx, price]) => {
    PRODUCTS.push(
      P('asahi', l.name, l.kind, l.design, Number(idx), price, l.memo, l.tags, l.fit, '아사히라이트 누진·개인맞춤 단초점 카탈로그(2026-12)'),
    )
  })
})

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
  /** 단가표 안에서 묶이는 선 */
  family: 'single' | 'function' | 'office' | 'multi'
  /** 이 구성에서 취급하는 굴절률 (없으면 기본 4종) */
  indices?: number[]
  /** 코팅·옵션·추가금 등 상담용 상세 (상담 모드에서는 숨김) */
  extras?: { label: string; value: string }[]
  /** 카드 상단 브랜드 라벨 */
  brandLabel?: string
  /** 표 셀에 금액 대신 보여 줄 문구 (예: '8~12만') */
  priceText?: Record<number, string>
  /** 카탈로그형 상세 비교표(굴절률 가로 비교) 데이터 */
  catalog?: BasicCatalog
}

/**
 * 카탈로그형 상세 비교표의 한 열 — 굴절률·설계 하나.
 * 카탈로그 사진처럼 한 라인업의 굴절률들을 가로로 나란히 놓고 비교합니다.
 */
export type BasicCol = {
  /** 가격 저장·견적 id에 쓰는 열 키 (같은 굴절률의 다른 설계는 다른 키) */
  key: string
  /** 굴절률 */
  index: number
  /** 헤더 표기 (예: '1.56 SP', '1.60 ASP') */
  label: string
  /** 설계 한 단어 (구면·비구면·양면) */
  design?: string
  /** 이 열의 매장 단가 — 없으면 구성의 prices 값을 씁니다 */
  price?: number | null
  /** 가격 아래 부가 옵션 안내 (예: '고난시 +20,000') */
  addon?: string
  /** 이 열의 특징 불릿 — 없으면 catalog.features */
  features?: string[]
  /** 소재 (예: 'NK-55') */
  material?: string
  /** 인증·마킹 (예: '아사히 인증 ⊙포그마킹') */
  marking?: string
  /** 도수범위 줄 */
  power?: string[]
  /** 열 상단 배지 (예: 'JAPAN ORIGINAL') */
  badge?: string
}

export type BasicCatalog = {
  /** 모든 열에 공통인 특징 불릿 */
  features?: string[]
  /** 열 정의 — 없으면 굴절률에서 자동으로 만듭니다 */
  cols?: BasicCol[]
  /** 라인업 공통 인증·마킹 */
  marking?: string
  /** 표 아래 한 줄 안내 */
  note?: string
}

/**
 * 매장에서 손님과 가장 자주 상담하는 기본 렌즈 구성.
 * 값은 매장에서 바로 고쳐 쓰는 시작값이며, 앱에서 품목별로 수정하면 그 값이 우선합니다.
 * 코팅(하드·AR)·가공비 포함, 부가세 포함 기준입니다.
 */
const BASIC_GROUPS_RAW: BasicGroup[] = [
  /* ------------------------------- 단초점 라인업 ------------------------------- */
  {
    key: 'kr',
    name: '국산 단초점',
    short: '국산',
    kind: 'single',
    design: 'aspheric',
    family: 'single',
    brandLabel: '국산',
    desc: '가장 기본이 되는 국산 단초점. 1.50부터 1.74까지 한 가격표로 정리했습니다.',
    tags: ['가성비', '입문'],
    fit: ['first'],
    memo: '1.56·1.60 여벌 재고, 당일 가공. -4.00D를 넘으면 양면비구면을 권합니다.',
    visual: 'aspheric',
    indices: [1.5, 1.56, 1.6, 1.67, 1.74],
    prices: { 1.5: 30_000, 1.56: 50_000, 1.6: 80_000, 1.67: 120_000, 1.74: 170_000 },
  },
  {
    key: 'asahi',
    name: '아사히 프리미엄 단초점',
    short: '아사히',
    kind: 'single',
    design: 'aspheric',
    family: 'single',
    brandLabel: '아사히',
    desc: '아사히 프리미엄 소재의 단초점. 투명도와 코팅이 한 단계 위입니다.',
    tags: ['프리미엄'],
    fit: ['first'],
    memo: '1.67부터 주문 가공(2~3일). 국산에서 올라오는 첫 업그레이드로 권합니다.',
    visual: 'aspheric',
    indices: [1.5, 1.56, 1.6, 1.67, 1.74],
    prices: { 1.5: 50_000, 1.56: 70_000, 1.6: 100_000, 1.67: 150_000, 1.74: 250_000 },
  },
  {
    key: 'kr-dbl',
    name: '국산 양면비구면',
    short: '국산 양면',
    kind: 'single',
    design: 'double',
    family: 'single',
    brandLabel: '국산',
    desc: '앞뒤를 모두 비구면으로 깎아 두께와 가장자리 왜곡을 줄인 국산 라인업.',
    tags: ['고도수'],
    fit: ['thin'],
    memo: '전 품목 주문 가공. -5.00D 이상·눈이 작아 보이는 게 신경 쓰이는 고객.',
    visual: 'double',
    indices: [1.6, 1.67, 1.74],
    prices: { 1.6: 150_000, 1.67: 250_000, 1.74: 350_000 },
  },
  {
    key: 'asahi-dbl',
    name: '아사히 프리미엄 양면비구면',
    short: '아사히 양면',
    kind: 'single',
    design: 'double',
    family: 'single',
    brandLabel: '아사히',
    desc: '아사히 프리미엄 소재의 양면비구면. 고도수에서도 얇고 선명합니다.',
    tags: ['프리미엄', '고도수'],
    fit: ['thin'],
    memo: '얇음과 선명도를 함께 원하는 고객. 국산 양면에서 한 단계 위.',
    visual: 'double',
    indices: [1.6, 1.67, 1.74],
    prices: { 1.6: 200_000, 1.67: 350_000, 1.74: 450_000 },
  },
  {
    key: 'myopsi',
    name: '니콘 마이옵시 양면비구면',
    short: '마이옵시',
    kind: 'single',
    design: 'double',
    family: 'single',
    brandLabel: '니콘',
    desc: '니콘 마이옵시. 눈이 작아 보이는 정도까지 줄인 양면비구면입니다.',
    tags: ['프리미엄', '고도수'],
    fit: ['thin'],
    memo: '도수 -4.00 이상, 눈 크기·가장자리 왜곡이 신경 쓰이는 고객.',
    visual: 'double',
    indices: [1.6, 1.67, 1.74],
    prices: { 1.6: 230_000, 1.67: 330_000, 1.74: 550_000 },
  },
  {
    key: 'seemax-inf',
    name: '니콘 씨맥스 INF 개인맞춤',
    short: '씨맥스 INF',
    kind: 'single',
    design: 'freeform',
    family: 'single',
    brandLabel: '니콘',
    desc: '개인의 시각 민감도를 반영한 8축 설계 프리미엄 맞춤형 단초점.',
    tags: ['프리미엄', '고도수'],
    fit: ['thin'],
    memo: '상담 시간 넉넉히. SEE+UV 1.50 40만·1.60 50만·1.67 60만·1.74 85만 · PURE BLUE UV 1.60 55만·1.67 65만 · 변색 GEN S +17만원 · 편광 Xperio +12만원 · 베이스 커브 지정 가능. -16.00 고도수 대응.',
    visual: 'freeform',
    indices: [1.5, 1.6, 1.67, 1.74],
    prices: { 1.5: 400_000, 1.6: 500_000, 1.67: 600_000, 1.74: 850_000 },
    extras: [
      { label: '설계', value: '개인 시각 민감도 8축' },
      { label: '베이스 커브', value: 'B2~B8 지정 (편광 6커브)' },
      { label: '변색', value: 'Transitions GEN S +17만원 (기본·스타일 컬러)' },
      { label: '편광', value: 'Xperio +12만원 (SEEBLUE 불가)' },
      { label: '코팅', value: 'SEE+UV 기본 · PURE BLUE UV 선택' },
    ],
  },

  {
    key: 'seemax-ap',
    name: '니콘 씨맥스 AP (-18.00)',
    short: '씨맥스 AP',
    kind: 'single',
    design: 'freeform',
    family: 'single',
    brandLabel: '니콘',
    desc: '최대 -18.00까지 대응하는 개인맞춤 단초점. 고도근시에서 두께·주변부 왜곡을 줄입니다.',
    tags: ['프리미엄', '고도수'],
    fit: ['thin'],
    memo: 'SEE+UV 1.60 35만 · 1.67 50만 · 1.74 75만. -18.00 고도수 상담용.',
    visual: 'freeform',
    indices: [1.6, 1.67, 1.74],
    prices: { 1.6: 350_000, 1.67: 500_000, 1.74: 750_000 },
  },
  {
    key: 'photo',
    name: '기본 변색',
    short: '변색',
    kind: 'function',
    design: 'aspheric',
    family: 'single',
    brandLabel: '변색',
    desc: '실내에서는 투명, 야외에서는 짙게. 자외선은 100% 막습니다.',
    tags: ['변색'],
    fit: ['outdoor'],
    memo: '국산(ARION) 변색은 1.56 POTI 5컬러(그레이·브라운·핑크·퍼플·블루) 8만, 1.56 PHOTO 청광차단 12만, 1.60 POTOSPIN 15만·TRANSPIN 20만, 1.67 TRANSPIN 25만입니다. 1.50·1.74는 취급하지 않습니다.',
    visual: 'photochromic',
    prices: { 1.56: 120_000, 1.6: 200_000, 1.67: 250_000 },
    priceText: { 1.56: '8~12만', 1.6: '15~20만', 1.67: '25만' },
    extras: [
      { label: '1.56', value: 'POTI 5컬러 8만 · PHOTO 청광차단 12만' },
      { label: '1.60', value: 'POTOSPIN 15만 · TRANSPIN 20만' },
      { label: '1.67', value: 'TRANSPIN 25만 (그레이)' },
      { label: '1.50·1.74', value: '취급 없음' },
    ],
  },

  {
    key: 'photo-asahi',
    name: '아사히 변색',
    short: '아사히 변색',
    kind: 'function',
    design: 'aspheric',
    family: 'single',
    brandLabel: '아사히',
    desc: '아사히 프리미엄 소재의 변색. 틴트 9컬러부터 스핀코팅 청광 변색까지.',
    tags: ['변색', '프리미엄'],
    fit: ['outdoor'],
    memo: '1.56 TT7 SP 틴트 9컬러 10만 · 1.60 RS9 SP 스핀코팅 청광 25만 · 1.67 RS9 ASP 30만 · 1.74 RS9 ASP 50만. 선실크 1.60 비구면 선글라스(GRAY 85)는 10만입니다.',
    visual: 'photochromic',
    prices: { 1.56: 100_000, 1.6: 250_000, 1.67: 300_000, 1.74: 500_000 },
    extras: [
      { label: '1.56', value: 'TT7 SP 틴트 9컬러 10만' },
      { label: '1.60', value: 'RS9 SP 스핀코팅 청광 25만' },
      { label: '1.67 / 1.74', value: 'RS9 ASP 30만 / 50만' },
      { label: '선글라스', value: '선실크 1.60 비구면 GRAY 85 · 10만' },
    ],
  },

  /* --------------------------- 기능성 단초점 (니콘) --------------------------- */
  {
    key: 'relaxsee-plus',
    name: '릴랙씨 네오 플러스',
    short: '릴랙씨 네오+',
    kind: 'single',
    design: 'double',
    family: 'function',
    brandLabel: '니콘',
    desc: '트윈 존 기술과 9개축 수차 제어로 조절 완화와 넓은 시야를 주는 양면비구면 기능성 단초점.',
    tags: ['사무', '독서'],
    fit: ['monitor', 'near'],
    memo: '최대 도수 편차 0.75~1.75. 1.74·1.67 PURE BLUE UV는 태국 주문 8~9일(*).',
    visual: 'freeform',
    indices: [1.6, 1.67, 1.74],
    prices: { 1.6: 500_000, 1.67: 600_000, 1.74: 750_000 },
    extras: [
      { label: '기술', value: '트윈 존 + 9개축 수차 제어' },
      { label: '최대 편차', value: '0.75 ~ 1.75' },
      { label: 'PURE BLUE UV', value: '1.67 65만 · 1.60 55만 (태국 주문)' },
      { label: '추가금', value: '착색 +3만 · 프리즘 +10만' },
    ],
  },
  {
    key: 'relaxsee-neo',
    name: '릴랙씨 네오',
    short: '릴랙씨 네오',
    kind: 'single',
    design: 'double',
    family: 'function',
    brandLabel: '니콘',
    desc: '트윈 존 기술로 근거리 시생활의 조절을 완화하는 개인맞춤 기능성 단초점.',
    tags: ['사무', '독서'],
    fit: ['monitor', 'near'],
    memo: '최대 도수 편차 0.75~1.75. 변색은 GEN S 기본컬러로 +17만원.',
    visual: 'freeform',
    indices: [1.5, 1.6, 1.67, 1.74],
    prices: { 1.5: 280_000, 1.6: 380_000, 1.67: 480_000, 1.74: 680_000 },
    extras: [
      { label: '기술', value: '트윈 존 개인맞춤' },
      { label: '최대 편차', value: '0.75 ~ 1.75' },
      { label: 'PURE BLUE UV', value: '1.67 53만 · 1.60 43만' },
      { label: '변색', value: 'GEN S 기본컬러 +17만원' },
      { label: '추가금', value: '착색 +3만 · 프리즘 +10만' },
    ],
  },
  {
    key: 'bluv-plus',
    name: 'BLUV PLUS',
    short: 'BLUV PLUS',
    kind: 'single',
    design: 'aspheric',
    family: 'function',
    brandLabel: '니콘',
    desc: '양면 자외선 차단과 블루라이트 필터링을 함께 갖춘 눈보호 피로완화 기능성 단초점.',
    tags: ['청광', '사무'],
    fit: ['monitor'],
    memo: '디지털 기기 사용이 많은 고객. 청광영역 평균 34.5% 이상, 근용 시야 최대 8% 확대.',
    visual: 'blue',
    indices: [1.56, 1.6, 1.67],
    prices: { 1.56: 180_000, 1.6: 250_000, 1.67: 350_000 },
    extras: [
      { label: '자외선', value: '양면 차단 · E-SPF 25' },
      { label: '블루라이트', value: '380~500nm 평균 34.5% 이상' },
      { label: '설계', value: '스크린 부스터 · 근용 시야 최대 8% 확대' },
      { label: '최대 편차', value: '0.50 ~ 1.75' },
    ],
  },

  /* ---------------------- 실내·오피스 전용 (니콘 E-Life) ---------------------- */
  {
    key: 'home-office-pro',
    name: '홈&오피스 프로',
    short: '홈&오피스',
    kind: 'office',
    design: 'freeform',
    family: 'office',
    brandLabel: '니콘',
    desc: '실내 및 오피스 환경에 최적화된 넓은 시야. 3m·2m·1m 중 주로 쓰는 거리를 고릅니다.',
    tags: ['사무', '독서'],
    fit: ['monitor'],
    memo: '주부·카페/병원/부동산 등 한정된 실내에서 일하는 고객, 회의가 잦은 고객. 타입(3m/2m/1m)을 먼저 정합니다.',
    visual: 'office',
    indices: [1.5, 1.6, 1.67, 1.74],
    prices: { 1.5: 300_000, 1.6: 350_000, 1.67: 450_000, 1.74: 600_000 },
    extras: [
      { label: '타입', value: '3m / 2m / 1m (주요 명시거리 선택)' },
      { label: 'SEE+UV', value: '1.74 63만* · 1.67 48만 · 1.60 38만 · 1.50 33만' },
      { label: 'PURE BLUE UV', value: '1.67 53만 · 1.60 43만' },
      { label: '누진대', value: '20 / 22mm' },
    ],
  },
  {
    key: 'soltes-pro',
    name: '솔테스 와이드 프로',
    short: '솔테스 프로',
    kind: 'office',
    design: 'freeform',
    family: 'office',
    brandLabel: '니콘',
    desc: '데스크 환경에 최적화된 넓은 근거리 시야. 네오보다 시야가 36% 넓습니다.',
    tags: ['사무'],
    fit: ['monitor'],
    memo: '장시간 데스크 업무, 돋보기·누진이 답답한 고객, 바느질·공예·네일·수술, 멀티기기. 타입 1~4를 지정합니다.',
    visual: 'office',
    indices: [1.5, 1.6, 1.67, 1.74],
    prices: { 1.5: 250_000, 1.6: 300_000, 1.67: 350_000, 1.74: 500_000 },
    extras: [
      { label: '타입', value: '2m 이내 타입1(0.50)~타입4(1.25)' },
      { label: '시야', value: '솔테스 와이드 네오 대비 36% 확장' },
      { label: 'SEE+UV', value: '1.74 53만* · 1.67 38만 · 1.60 33만 · 1.50 28만' },
      { label: 'PURE BLUE UV', value: '1.67 43만 · 1.60 38만' },
    ],
  },
  {
    key: 'soltes-neo',
    name: '솔테스 와이드 네오',
    short: '솔테스 네오',
    kind: 'office',
    design: 'freeform',
    family: 'office',
    brandLabel: '니콘',
    desc: '데스크 환경에 최적화된 근거리 시야. 여벌이면 12만원, 3~4일이면 됩니다.',
    tags: ['사무'],
    fit: ['monitor'],
    memo: '여벌 1.50 ECC 12만원(납기 3~4일). 근용도수 +1.00~+3.00, 타입1·2.',
    visual: 'office',
    indices: [1.5, 1.6, 1.67],
    prices: { 1.5: 170_000, 1.6: 220_000, 1.67: 320_000 },
    extras: [
      { label: '여벌', value: 'ECC 1.50 12만원 · 납기 3~4일' },
      { label: 'SEE+UV', value: '1.67 35만 · 1.60 25만 · 1.50 20만' },
      { label: 'PURE BLUE UV', value: '1.67 40만 · 1.60 30만' },
      { label: '추가금', value: '착색 +3만(1.74 불가) · 프리즘 +10만' },
    ],
  },

  /* ----------------------------- 누진 · 오피스 · 근적외선 ----------------------------- */
  {
    key: 'prog1',
    name: '누진 입문',
    short: '누진 입문',
    kind: 'progressive',
    design: 'freeform',
    family: 'multi',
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
    family: 'multi',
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
    family: 'multi',
    desc: '개인맞춤 설계로 시야폭이 가장 넓습니다.',
    tags: ['프리미엄'],
    fit: ['near'],
    memo: '적응 실패 경험·운전·골프를 함께 하는 고객.',
    visual: 'progressive3',
    prices: { 1.56: 350_000, 1.6: 420_000, 1.67: 560_000, 1.74: 780_000 },
  },
  {
    key: 'office',
    name: '오피스 (기본)',
    short: '오피스',
    kind: 'office',
    design: 'freeform',
    family: 'multi',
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
    family: 'multi',
    desc: '780nm 이상 근적외선과 열을 막아 망막을 보호합니다.',
    tags: ['청광'],
    fit: ['outdoor'],
    memo: '체감이 늦는 렌즈라 황반·백내장 예방 관점으로 설명합니다.',
    visual: 'nir',
    prices: { 1.56: 130_000, 1.6: 160_000, 1.67: 220_000, 1.74: 320_000 },
  },
  {
    /* 가디안상사(㈜안경매니져·태성광학 협력) 국산 야간운전 전용렌즈.
       취급 굴절률은 1.56·1.60·1.67 셋뿐이고, 1.50·1.74는 없습니다. */
    key: 'guardian',
    name: '가디언 야간운전 전용',
    short: '가디언',
    kind: 'function',
    design: 'spherical',
    family: 'multi',
    brandLabel: '가디언',
    desc: '마주 오는 LED 전조등의 짧은 파장을 염료로 흡수해 눈부심과 빛번짐을 줄이는 야간운전 전용렌즈입니다.',
    tags: ['야간운전'],
    fit: ['night'],
    memo: '가디언은 낮·밤 겸용 드라이브렌즈가 아니라 야간운전 전용입니다. Y1(밝은 노랑)·Y2(중간)·Y3(어두운 노랑) 세 농도, 1.56·1.60·1.67 3종(하이커브 별도). 짧은 파장(495nm) 흡수 염료 방식이라 색이 노랗게 보입니다 — 색을 보는 일·일상 착용에는 권하지 않고, 차 안에서만 쓰도록 안내합니다. 구면 설계 중심이라 난시가 크면 어지러울 수 있어 비구면·양면비구면을 함께 비교합니다. 어두운 시골길·지하주차장처럼 불빛이 거의 없는 곳에서는 오히려 어두워집니다. 라식·라섹 후 빛번짐은 염료 흡수만으로 해결되지 않는 경우가 많아 타렉스 계열과 함께 비교합니다.',
    visual: 'night',
    indices: [1.56, 1.6, 1.67],
    prices: { 1.56: 150_000, 1.6: 200_000, 1.67: 300_000 },
    extras: [
      { label: '1.56', value: '15만원' },
      { label: '1.60', value: '20만원' },
      { label: '1.67', value: '30만원' },
      { label: '1.50·1.74', value: '취급 없음 (하이커브 별도 생산)' },
      { label: '농도', value: 'Y1 밝은 노랑 · Y2 중간 · Y3 어두운 노랑' },
      { label: '정품 표시', value: '입김을 불면 G1 마크 — 가디언 특약 안경원 정품' },
    ],
  },
]

/* ------------------- 카탈로그형 상세 비교표 (굴절률 가로 비교) ------------------- */

/** 굴절률별 표준 소재(모노머) — 카탈로그에 함께 적히는 값 */
const MONOMER: Record<number, string> = {
  1.5: 'ADC',
  1.56: 'NK-55',
  1.6: 'MR-8',
  1.67: 'MR-7',
  1.74: 'MR-174',
}

const DESIGN_SHORT: Record<string, string> = {
  spherical: '구면',
  aspheric: '비구면',
  double: '양면',
  freeform: '프리폼',
  '': '',
}

/**
 * 라인업별 상세 비교표 데이터.
 * 단초점 라인업은 카탈로그(아사히 UV3G 등)의 설계·소재·포그마킹·도수범위를 적었고,
 * 나머지 라인업은 특징 불릿만 적으면 굴절률 열을 자동으로 만듭니다.
 */
const CATALOG: Record<string, BasicCatalog> = {
  /* ------------------------------- 국산 단초점 ------------------------------- */
  kr: {
    cols: [
      {
        key: '1.50',
        index: 1.5,
        label: '1.50 구면',
        design: '구면',
        material: 'ADC',
        features: ['초발수 코팅 구면 설계', '자외선 99.9% 차단', '블루라이트 차단'],
      },
      {
        key: '1.56',
        index: 1.56,
        label: '1.56 비구면',
        design: '비구면',
        material: 'NK-55',
        features: ['초발수 코팅 비구면 설계', '자외선 99.9% 차단', '여벌 재고 · 당일 가공'],
      },
      {
        key: '1.60',
        index: 1.6,
        label: '1.60 비구면',
        design: '비구면',
        material: 'MR-8',
        features: ['초발수 코팅 비구면 설계', '자외선 99.9% 차단', '여벌 재고 · 당일 가공'],
      },
      {
        key: '1.67',
        index: 1.67,
        label: '1.67 비구면',
        design: '비구면',
        material: 'MR-7',
        features: ['초발수 코팅 비구면 설계', '자외선 99.9% 차단', '고도수 슬림 · 주문 가공'],
      },
      {
        key: '1.74',
        index: 1.74,
        label: '1.74 비구면',
        design: '비구면',
        material: 'MR-174',
        features: ['초발수 코팅 비구면 설계', '자외선 99.9% 차단', '초고도수 슬림 · 주문 가공'],
      },
    ],
  },

  /* --------------------------- 아사히 프리미엄 단초점 --------------------------- */
  asahi: {
    // 설계·소재·포그마킹·도수범위는 아사히 라이트 프리미엄 싱글렌즈(UV3G) 카탈로그 표기.
    note: '도수범위는 아사히 UV3G 카탈로그 표기입니다. 실제 주문 가능 도수는 렌즈실에 한 번 확인하세요.',
    marking: '아사히 인증 ⊙포그마킹',
    cols: [
      {
        key: '1.50',
        index: 1.5,
        label: '1.50 SP',
        design: '구면',
        material: 'ADC',
        features: ['초발수 코팅 구면 설계', '자외선 99.9% 차단', '블루라이트 차단'],
        power: ['상담'],
      },
      {
        key: '1.56',
        index: 1.56,
        label: '1.56 SP',
        design: '구면',
        material: 'NK-55',
        features: ['초발수 코팅 구면 설계', '자외선 99.9% 차단', '블루라이트 차단'],
        power: ['S 0.00~−2.00', '합도수 +4.00'],
      },
      {
        key: '1.60',
        index: 1.6,
        label: '1.60 SP',
        design: '구면',
        material: 'MR-8',
        addon: '고난시 +20,000',
        features: ['초발수 코팅 구면 설계', '자외선 99.9% 차단', '블루라이트 차단'],
        power: ['S −6.00~−2.00', '합도수 +6.00', 'C −2.25~', 'S −6.00~−4.00'],
      },
      {
        key: '1.60asp',
        index: 1.6,
        price: 130_000,
        label: '1.60 ASP',
        design: '비구면',
        material: 'MR-8',
        addon: '고난시 +20,000',
        features: ['초발수 코팅 비구면 설계', '자외선 99.9% 차단', '블루라이트 차단'],
        power: ['S −6.00~−2.00', 'S −6.00~−4.00', 'C +3.75~−4.00', '합도수 +6.00'],
      },
      {
        key: '1.67',
        index: 1.67,
        label: '1.67 ASP',
        design: '비구면',
        material: 'MR-7',
        addon: '고난시 +20,000',
        features: ['초발수 코팅 비구면 설계', '자외선 99.9% 차단', '블루라이트 차단'],
        power: ['S 0.00~−10.00', 'C 0.00~−2.00', 'C −2.25~−4.00'],
      },
      {
        key: '1.74',
        index: 1.74,
        label: '1.74 ASP',
        design: '비구면',
        material: 'MR-174',
        addon: '고난시 +30,000',
        badge: 'JAPAN ORIGINAL',
        features: ['초발수 코팅 비구면 설계', '자외선 99.9% 차단', '블루라이트 차단'],
        power: ['S −3.00~−15.00', 'S −12.00~−2.00', 'C −3.00~−2.25'],
      },
    ],
  },

  /* ------------------------------ 국산 양면비구면 ------------------------------ */
  'kr-dbl': {
    features: ['양면 비구면 설계', '가장자리 왜곡·두께 감소', '전 품목 주문 가공 2~3일'],
    cols: [
      { key: '1.60', index: 1.6, label: '1.60 양면', design: '양면', material: 'MR-8' },
      { key: '1.67', index: 1.67, label: '1.67 양면', design: '양면', material: 'MR-7' },
      { key: '1.74', index: 1.74, label: '1.74 양면', design: '양면', material: 'MR-174' },
    ],
  },

  /* ---------------------------- 아사히 양면비구면 ---------------------------- */
  'asahi-dbl': {
    features: ['양면 비구면 설계', '아사히 프리미엄 소재', '고도수에서도 얇고 선명'],
    cols: [
      { key: '1.60', index: 1.6, label: '1.60 양면', design: '양면', material: 'MR-8' },
      { key: '1.67', index: 1.67, label: '1.67 양면', design: '양면', material: 'MR-7' },
      { key: '1.74', index: 1.74, label: '1.74 양면', design: '양면', material: 'MR-174' },
    ],
  },

  /* --------------------------- 니콘 마이옵시 양면비구면 --------------------------- */
  myopsi: {
    features: ['양면 비구면 설계', '눈이 작아 보이는 두께까지 축소', '고도수 맞춤 가공'],
    cols: [
      { key: '1.60', index: 1.6, label: '1.60 양면', design: '양면', material: 'MR-8' },
      { key: '1.67', index: 1.67, label: '1.67 양면', design: '양면', material: 'MR-7' },
      { key: '1.74', index: 1.74, label: '1.74 양면', design: '양면', material: 'MR-174' },
    ],
  },

  /* ------------------------- 니콘 씨맥스 INF 개인맞춤 ------------------------- */
  'seemax-inf': {
    features: ['8축 개인맞춤 설계', '시각 민감도·착용 위치 반영', '베이스 커브 B2~B8 지정'],
    cols: [
      { key: '1.50', index: 1.5, label: '1.50', design: '프리폼', material: 'ADC' },
      { key: '1.60', index: 1.6, label: '1.60', design: '프리폼', material: 'MR-8' },
      { key: '1.67', index: 1.67, label: '1.67', design: '프리폼', material: 'MR-7' },
      { key: '1.74', index: 1.74, label: '1.74', design: '프리폼', material: 'MR-174' },
    ],
  },

  /* -------------------------------- 기본 변색 -------------------------------- */
  photo: {
    cols: [
      {
        key: '1.56',
        index: 1.56,
        label: '1.56 POTI',
        design: '비구면',
        material: 'NK-55',
        addon: 'POTI 8만 ~ PHOTO 12만',
        features: ['POTI 5컬러 (그레이·브라운·핑크·퍼플·블루)', 'PHOTO 청광차단 선택', '실내 투명 · 야외 짙게'],
      },
      {
        key: '1.60',
        index: 1.6,
        label: '1.60 TRANSPIN',
        design: '비구면',
        material: 'MR-8',
        addon: 'POTOSPIN 15만 ~ TRANSPIN 20만',
        features: ['POTOSPIN · TRANSPIN 선택', '청광 차단 변색 가능', '실내 투명 · 야외 짙게'],
      },
      {
        key: '1.67',
        index: 1.67,
        label: '1.67 TRANSPIN',
        design: '비구면',
        material: 'MR-7',
        addon: 'TRANSPIN 25만',
        features: ['TRANSPIN 그레이', '얇은 변색 가공', '실내 투명 · 야외 짙게'],
      },
    ],
  },

  /* ------------------------------- 아사히 변색 ------------------------------- */
  'photo-asahi': {
    features: ['실내 투명 · 야외 짙게', '자외선 100% 차단'],
    cols: [
      {
        key: '1.56',
        index: 1.56,
        label: '1.56 TT7 SP',
        design: '구면',
        material: 'NK-55',
        features: ['TT7 SP 틴트 9컬러', '실내 투명 · 야외 짙게', '자외선 100% 차단'],
      },
      {
        key: '1.60',
        index: 1.6,
        label: '1.60 RS9 SP',
        design: '구면',
        material: 'MR-8',
        features: ['RS9 SP 스핀코팅 청광', '실내 투명 · 야외 짙게', '자외선 100% 차단'],
      },
      {
        key: '1.67',
        index: 1.67,
        label: '1.67 RS9 ASP',
        design: '비구면',
        material: 'MR-7',
        features: ['RS9 ASP', '실내 투명 · 야외 짙게', '자외선 100% 차단'],
      },
      {
        key: '1.74',
        index: 1.74,
        label: '1.74 RS9 ASP',
        design: '비구면',
        material: 'MR-174',
        features: ['RS9 ASP · 아사히 프리미엄', '실내 투명 · 야외 짙게', '자외선 100% 차단'],
      },
    ],
  },

  /* --------------------------- 기능성 단초점 (니콘) --------------------------- */
  'relaxsee-plus': {
    features: ['트윈 존 + 9축 수차 제어', '조절 완화 · 넓은 시야', '양면 비구면 설계'],
  },
  'relaxsee-neo': {
    features: ['트윈 존 개인맞춤', '조절 완화 · 편한 근거리', '최대 편차 0.75~1.75 반영'],
  },
  'bluv-plus': {
    features: ['양면 자외선 차단 · E-SPF 25', '블루라이트 380~500nm 34.5% 이상 차단', '근용 시야 최대 8% 확대'],
  },

  /* ---------------------- 실내·오피스 전용 (니콘 E-Life) ---------------------- */
  'home-office-pro': {
    features: ['실내 전용 · 3m/2m/1m 타입', '누진대 20/22mm', '넓은 중간·근거리 시야'],
  },
  'soltes-pro': {
    features: ['데스크 전용 · 타입1~4', '솔테스 네오 대비 시야 36% 확장', '2m 이내 근거리 최적'],
  },
  'soltes-neo': {
    features: ['데스크 전용 · 타입1·2', '근용도수 +1.00~+3.00', '여벌 1.50 · 납기 3~4일'],
  },

  /* ----------------------------- 누진 · 오피스 · 근적외선 ----------------------------- */
  prog1: { features: ['첫 누진 · 소프트 설계', '적응이 빠른 짧은 통로', '원·중·근거리 3존 설계'] },
  prog2: { features: ['중간거리 보강 설계', '모니터·서류 작업에 편한 시야', '원·중·근거리 3존 설계'] },
  prog3: { features: ['개인맞춤 프리폼 설계', '가장 넓은 시야폭', '적응 실패 경험·운전·골프'] },
  office: { features: ['실내 전용 (운전·원거리 불가)', '모니터 60cm~1m 최적', '누진대 20mm'] },
  nir: { features: ['780nm 이상 근적외선·열 차단', '가시광은 그대로 통과', '황반·백내장 예방 관점'] },
  guardian: {
    features: ['야간운전 전용 (낮·밤 겸용 아님)', '짧은 파장 495nm 흡수 염료', 'LED 전조등 눈부심·차선 인지'],
    marking: '가디언 G1 정품 마크',
    note: '1.50·1.74는 취급하지 않습니다. Y1·Y2·Y3 농도는 매장에서 얼굴을 보고 고릅니다.',
  },
}

export const BASIC_GROUPS: BasicGroup[] = BASIC_GROUPS_RAW.map((g) =>
  CATALOG[g.key] ? { ...g, catalog: CATALOG[g.key] } : g,
)

export const BASIC_INDICES = [1.56, 1.6, 1.67, 1.74]
export const BASIC_INDICES_ALL = [1.5, 1.56, 1.6, 1.67, 1.74]

/** 상세 비교표의 열 목록 — 데이터에 열이 없으면 굴절률에서 만듭니다. */
export function basicColumns(g: BasicGroup): BasicCol[] {
  const cat = g.catalog
  const indices = (g.indices ?? BASIC_INDICES).filter((i) => g.prices[i] != null || (cat?.cols ?? []).some((c) => c.index === i))
  const base: BasicCol[] = cat?.cols?.length
    ? cat.cols
    : indices.map((i) => ({
        key: i.toFixed(2),
        index: i,
        label: i.toFixed(2),
        design: DESIGN_SHORT[g.design],
      }))
  return base.map((c) => ({
    ...c,
    features: c.features ?? cat?.features ?? [g.desc],
    marking: c.marking ?? cat?.marking,
    material: c.material ?? MONOMER[c.index],
    price: c.price !== undefined ? c.price : g.prices[c.index] ?? null,
  }))
}

/** 기본 단가표 중 아사히라이트 라인 — 브랜드 가격표의 '아사히라이트' 탭에도 같은 품목으로 보입니다. */
export const ASAHI_GROUP_KEYS = ['asahi', 'asahi-dbl', 'photo-asahi']

/** 기본 단가표 중 니콘 라인(마이옵시·씨맥스 INF·릴랙씨·BLUV·E-Life) — 니콘 브랜드 탭에도 함께 보입니다. */
export const NIKON_GROUP_KEYS = ['myopsi', 'seemax-inf', 'seemax-ap', 'relaxsee-plus', 'relaxsee-neo', 'bluv-plus', 'home-office-pro', 'soltes-pro', 'soltes-neo']

export const BASIC_PRODUCTS: Product[] = BASIC_GROUPS.flatMap((g) =>
  basicColumns(g)
    .filter((c) => c.price != null)
    .map((c) => ({
      id: `basic-${g.key}-${c.key}`,
      brand: (g.key === 'guardian' ? 'guardian' : ASAHI_GROUP_KEYS.includes(g.key) ? 'asahi' : NIKON_GROUP_KEYS.includes(g.key) ? 'nikon' : 'basic') as BrandKey,
      // 같은 굴절률에 설계가 둘 이상이면(1.60 SP·ASP) 견적에서도 구분되게 이름에 붙입니다.
      name: c.key === c.index.toFixed(2) ? g.name : `${g.name} ${c.label}`,
      kind: g.kind,
      design: g.design,
      index: c.index,
      price: c.price as number,
      memo: g.memo,
      tags: g.tags,
      source: '아이레시피 기본 단가표(매장 입력값)',
      fit: g.fit,
      net: true,
      visual: g.visual,
      group: g.key,
      col: c.key,
    })),
)

export const ALL_PRODUCTS: Product[] = [...BASIC_PRODUCTS, ...PRODUCTS]

/**
 * 브랜드 가격표에 보이는 품목 — 2026-12-13에 받은 카탈로그 가격표 기준만.
 * 기본 단가표에서 그대로 가져오는 니콘·아사히라이트 라인은 아래 목록의 구성만 씁니다.
 * (기본 단가표 자체는 그대로 두고, 브랜드 가격표에 보일 것만 골라내는 목록입니다.)
 */
export const BRAND_NIKON_GROUPS = [
  'myopsi',
  'seemax-inf',
  'seemax-ap',
  'relaxsee-plus',
  'relaxsee-neo',
  'bluv-plus',
  'home-office-pro',
  'soltes-pro',
  'soltes-neo',
]
/** 아사히 프리미엄 단초점 — 카탈로그(UV3G) 표기 열만. 1.50은 카탈로그에 없어 뺍니다. */
export const BRAND_ASAHI_COLS = ['1.56', '1.60', '1.60asp', '1.67', '1.74']

export const BRAND_LIST_PRODUCTS: Product[] = [
  ...PRODUCTS,
  ...BASIC_PRODUCTS.filter((p) => p.group != null && BRAND_NIKON_GROUPS.includes(p.group)),
  ...BASIC_PRODUCTS.filter((p) => p.group === 'asahi' && p.col != null && BRAND_ASAHI_COLS.includes(p.col)),
]

/** 가디언(야간운전 전용) — 브랜드 가격표가 아니라 매장 단가표·드라이브 비교에 씁니다. */
export const GUARDIAN_PRODUCTS: Product[] = BASIC_PRODUCTS.filter((p) => p.group === 'guardian')

export function basicProduct(groupKey: string, index: number): Product | undefined {
  return BASIC_PRODUCTS.find((p) => p.group === groupKey && p.index === index)
}

/** 상세 비교표의 한 열에 해당하는 품목 (같은 굴절률의 다른 설계도 구분). */
export function basicColumnProduct(groupKey: string, colKey: string): Product | undefined {
  return BASIC_PRODUCTS.find((p) => p.group === groupKey && p.col === colKey)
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
