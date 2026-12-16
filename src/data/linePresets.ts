/**
 * 품목(라인)별 전문가 모드 초기값 — 뮤즈 설계서 2차-1 표(57줄)를 앱 데이터로 옮긴 것.
 *
 * 원칙
 *  - 가격·품목은 `lenses.ts` 그대로 두고, 여기서는 '화면을 어떤 상태로 열지'만 정합니다.
 *  - 카테고리는 **앱 매트릭스에서 그 품목이 실제로 보이는 곳**을 씁니다(스펙과 다른 5건은 앱 우선).
 *  - 스펙에 없는 품목(국산·아사히 기본 단가표, 릴랙씨·BLUV 등)은 같은 규칙으로 채워
 *    어떤 줄을 눌러도 '다 똑같은 화면'이 열리지 않게 합니다.
 */

export type PresetGrade = 'custom' | 'double' | 'aspheric' | 'spherical'
export type ProgKey = 'single' | 'entry' | 'basic' | 'advanced' | 'premium'

/** 전문가 모드에서 화면이 강조해 보여 줄 것 */
export type PresetFocus = 'personal' | 'distortion' | 'thickness' | 'zone' | 'motion' | 'fit' | 'impact' | 'color'

export type LinePreset = {
  /** 스펙 표의 품목 라인명 */
  name: string
  /** 같은 프리셋으로 묶을 이름 (Fit·KAN·여벌 등) */
  aliases?: string[]
  /** 앱 매트릭스 카테고리 키 (앱 기준) */
  cat: string
  grade: PresetGrade
  /** 초기 굴절률 — 품목에 없는 값이면 화면에서 가장 가까운 칩으로 맞춥니다 */
  index: number
  /** 초기 ADD·부스트 */
  add?: number
  /** 화면 preset 설명 (스펙 표 그대로) */
  preset: string
  /** 강조 한 줄 — 상담사가 그대로 읽는 문장 */
  note: string
  /** 초기 도수 (상담 rx가 없을 때만) */
  sph?: number
  /** 누진 등급 비교 — [왼쪽, 오른쪽] */
  prog?: [ProgKey, ProgKey]
  /** 누진 화면 시작 보기 */
  view?: 'blur' | 'contour'
  /** 오피스 명시거리 칩 (미터) */
  office?: 2 | 3 | 4
  /** 변색 화면 시작 상태 */
  photo?: { color: string; uv: number }
  /** 근시억제 화면에서 강조할 제품 */
  myopia?: 'stellest' | 'prevencia'
  focus?: PresetFocus
  /** 전문가 모드 시작 장면 — 왜곡·두께 설명은 모눈, 실사 느낌은 도시 */
  scene?: 'city' | 'grid'
}

const P = (p: LinePreset): LinePreset => p

export const LINE_PRESETS: LinePreset[] = [
  /* ---------------- 단초점 일반렌즈 ---------------- */
  P({
    name: 'NL 구면 RX', cat: 'single-general', grade: 'spherical', index: 1.6,
    preset: '왜곡 최대 상태로 시작, 등급 칩으로 개선 비교',
    note: '기본 설계 — 주변부 왜곡이 가장 큽니다. 등급을 올리면 같은 도수에서도 가장자리가 덜 휩니다.',
    focus: 'distortion', scene: 'grid',
  }),
  P({
    name: 'NL 비구면 RX', cat: 'single-general', grade: 'aspheric', index: 1.67,
    preset: '왜곡 중간', note: '비구면으로 주변부를 다듬은 기본 설계입니다. 구면보다 가장자리 휨과 눈이 작아 보이는 정도가 줄어듭니다.',
    focus: 'distortion', scene: 'grid',
  }),
  P({
    name: 'NL 양면비구면 RX', cat: 'single-general', grade: 'double', index: 1.67,
    preset: '왜곡 최소 + 단면 얇음', note: '앞뒤 면을 모두 비구면으로 깎아 왜곡과 두께를 함께 줄인 설계입니다.',
    focus: 'thickness', scene: 'grid',
  }),
  P({
    name: '라이트 뷰핏', cat: 'single-general', grade: 'aspheric', index: 1.6,
    preset: '릴랙스 존 온', note: '단초점에 아래쪽 릴랙스 존을 더한 설계 — 가까운 거리 조절 부담을 덜어 줍니다.',
    add: 0.6, focus: 'zone',
  }),
  P({
    name: '마이옵시 양면비구면', cat: 'single-general', grade: 'double', index: 1.74,
    preset: 'Sph −8.00 예시, 단면 비교 강조', note: '고도근시 전용 최박형 포지셔닝 — 같은 도수에서 가장자리 두께와 눈 축소를 줄이는 설계입니다.',
    sph: -8, focus: 'thickness', scene: 'grid',
  }),
  P({
    name: '씨맥스 INF 개인맞춤', cat: 'single-general', grade: 'custom', index: 1.67,
    preset: '개인 파라미터 패널 열림', note: '눈 위치·안면각·경사각까지 재서 만드는 개인맞춤 단초점입니다.',
    focus: 'personal',
  }),
  P({
    name: '씨맥스 AP', cat: 'single-general', grade: 'custom', index: 1.74,
    preset: '고도수 범위 끝단', note: '고도수(Sph −18.00)까지 주문 대응하는 개인맞춤입니다. 이 화면 슬라이더는 −10.00까지 보여 줍니다.',
    sph: -8, focus: 'personal',
  }),
  P({
    name: '모노비전 프로', cat: 'single-general', grade: 'custom', index: 1.67,
    preset: '모눈으로 왜곡 확인 + 개인 파라미터', note: '내면 개인맞춤 단초점 — 도수와 렌즈 위치를 한 사람 기준으로 맞춥니다.',
    focus: 'personal', scene: 'grid',
  }),
  P({
    name: '다스 모노비전 프로', cat: 'single-general', grade: 'double', index: 1.67,
    preset: '왜곡 최소 + 개인 패널', note: '양면 개인맞춤 단초점 — 가장자리까지 왜곡을 줄인 설계입니다.',
    focus: 'personal', scene: 'grid',
  }),
  P({
    name: '아이젠 스타트', cat: 'single-general', grade: 'custom', index: 1.6,
    preset: '릴랙스 존 약하게 온', note: '기능성 입문 — 하부 보조 도수를 낮게 잡아 처음 쓰는 분이 적응하기 쉽습니다.',
    add: 0.4, focus: 'zone',
  }),
  P({
    name: '아이젠 부스트', cat: 'single-general', grade: 'custom', index: 1.6,
    preset: '스마트폰 거리 30cm', note: '하부 가입도를 올린 기능성 단초점 — 청보라광을 최소 20% 걸러 냅니다(에실로 기준).',
    add: 0.8, focus: 'zone',
  }),
  P({
    name: '아이젠 K', cat: 'single-general', grade: 'aspheric', index: 1.6,
    preset: '키즈 얼굴형 가이드', note: '키즈용 — 얼굴형과 동공 거리를 반영해 아래쪽 시야를 넓힌 설계입니다.',
    focus: 'fit',
  }),
  P({
    name: '아사히 프리미엄 단초점', cat: 'single-general', grade: 'aspheric', index: 1.6,
    preset: '왜곡 중간', note: '아사히 프리미엄 단초점 — 굴절률에 따라 두께와 가장자리 왜곡이 달라집니다.',
    focus: 'distortion',
  }),
  P({
    name: '국산 단초점', cat: 'single-general', grade: 'aspheric', index: 1.6,
    preset: '왜곡 중간', note: '기본 단가표 국산 단초점 — 첫 상담에서 기준으로 잡는 설계입니다.',
    focus: 'distortion',
  }),
  P({
    name: '국산 양면비구면', cat: 'single-general', grade: 'double', index: 1.67,
    preset: '왜곡 최소 + 단면 얇음', note: '국산 양면비구면 — 국산 단초점과 같은 도수에서 가장자리와 두께를 비교해 보세요.',
    focus: 'thickness', scene: 'grid',
  }),
  P({
    name: '아사히 프리미엄 양면비구면', cat: 'single-general', grade: 'double', index: 1.67,
    preset: '왜곡 최소 + 단면 얇음', note: '아사히 양면비구면 — 고도수에서 단초점과 차이가 가장 크게 보입니다.',
    focus: 'thickness', scene: 'grid',
  }),
  P({
    name: 'BANGTAN 방탄렌즈', cat: 'single-general', grade: 'aspheric', index: 1.6,
    preset: '충격 테스트 연출 배지', note: '내충격 소재 단초점 — 운동·어린이처럼 깨짐이 걱정될 때 권합니다.',
    focus: 'impact',
  }),
  P({
    name: '슈퍼토니 싱글핏', cat: 'single-general', grade: 'aspheric', index: 1.67,
    preset: '왜곡 중간', note: '내면 아토릭 설계 — 안경테 각도에 맞춰 난시 축을 보정합니다.',
    focus: 'distortion', scene: 'grid',
  }),
  P({
    name: '슈퍼토니 싱글핏 DAS', cat: 'single-general', grade: 'double', index: 1.67,
    preset: '왜곡 최소', note: '양면비구면 설계 — 싱글핏과 같은 도수에서 가장자리를 비교해 보세요.',
    focus: 'thickness', scene: 'grid',
  }),
  P({
    name: '릴랙씨 네오', cat: 'single-general', grade: 'double', index: 1.6,
    preset: '릴랙스 존 온', note: '상단 클리어존·하단 릴랙스존의 트윈 존 — 가까운 거리 조절을 덜어 줍니다.',
    add: 0.75, focus: 'zone',
  }),
  P({
    name: '릴랙씨 네오 플러스', cat: 'single-general', grade: 'double', index: 1.67,
    preset: '릴랙스 존 온', note: '트윈 존에 청광 차단을 더한 설계 — 모니터·스마트폰이 많은 분께 권합니다.',
    add: 0.75, focus: 'zone',
  }),
  P({
    name: 'BLUV PLUS', cat: 'single-general', grade: 'aspheric', index: 1.6,
    preset: '청광·눈보호 배지', note: '청광영역 380~500nm를 평균 34.5% 이상 걸러 내는 눈 보호 설계입니다(니콘 기준).',
    focus: 'color',
  }),

  /* ---------------- 누진다초점 ---------------- */
  P({
    name: '프레지오 퍼스트', cat: 'prog-general', grade: 'aspheric', index: 1.6, add: 1.5,
    prog: ['entry', 'premium'], preset: '좌 입문 우 프리미엄, 블러 온',
    note: '첫 누진 입문 — 같은 장면에서 옆을 보면 프리미엄과 차이가 바로 보입니다.',
  }),
  P({
    name: '프레지오 엔트리', cat: 'prog-general', grade: 'aspheric', index: 1.6, add: 1.5,
    prog: ['entry', 'premium'], preset: '좌 입문 우 프리미엄',
    note: '입문 누진 — 가격을 낮춘 대신 중간거리 통로가 좁습니다.',
  }),
  P({
    name: '프레지오 어드밴스 Z', cat: 'prog-general', grade: 'aspheric', index: 1.67, add: 2,
    prog: ['basic', 'advanced'], preset: '좌 입문 우 어드밴스',
    note: '중급 — 일상 사용에서 통로가 넓어지고 적응이 빨라집니다.',
  }),
  P({
    name: '프레지오 파워 Z', cat: 'prog-general', grade: 'aspheric', index: 1.67, add: 2,
    prog: ['basic', 'advanced'], preset: '좌 중급 우 파워',
    note: '중상급 — 중간거리 시야를 넓힌 설계로 모니터 작업이 편합니다.',
  }),
  P({
    name: '프레지오 와이드 Z', cat: 'prog-general', grade: 'aspheric', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '원거리 존 폭 강조',
    note: '와이드 시야 — 원거리 존을 넓게 잡아 운전·야외에서 곁눈질이 편합니다.',
  }),
  P({
    name: '프레지오 무브 INF', cat: 'prog-general', grade: 'aspheric', index: 1.67, add: 2,
    prog: ['basic', 'advanced'], preset: '시선 전환 애니메이션 강조',
    note: '움직임 대응 중급 — 걷거나 고개를 돌릴 때 흔들림을 줄인 설계입니다.',
    view: 'contour',
  }),
  P({
    name: '씨맥스 마스터 Z', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['entry', 'premium'], preset: '좌 입문 우 마스터 비교, 등고선 온',
    note: '누진 개인맞춤 최상위 — 얼굴·착용 자세까지 넣어 통로를 다시 그립니다.',
    view: 'contour',
  }),
  P({
    name: '씨맥스 얼티밋 Z', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['basic', 'premium'], preset: '좌 중급 우 얼티밋',
    note: '개인맞춤 누진 — 중급과 나란히 두면 곁눈질 시야 차이가 보입니다.',
    view: 'contour',
  }),
  P({
    name: '리버티 클래식', cat: 'prog-general', grade: 'aspheric', index: 1.6, add: 1.5,
    prog: ['entry', 'premium'], preset: '좌 클래식 우 프리미엄',
    note: '입문 누진 — 처음 쓰는 분이 적응하기 좋은 기본 설계입니다.',
  }),
  P({
    name: '리버티 3.0', cat: 'prog-general', grade: 'aspheric', index: 1.6, add: 1.5,
    prog: ['entry', 'premium'], preset: '좌 입문 우 프리미엄',
    note: '입문 누진 3.0 — 클래식보다 중간거리를 조금 넓혔습니다.',
  }),
  P({
    name: '리버티 3.0 Fit', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['entry', 'premium'], preset: '개인 파라미터 패널',
    note: '입문 설계에 개인맞춤 피팅을 더한 라인 — 통로 위치를 눈에 맞춥니다.',
    view: 'contour',
  }),
  P({
    name: '컴포트 맥스', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '자세·울렁임 감소 강조',
    note: '프리미엄 — 고개를 덜 움직여도 시야가 따라오고 주변부 울렁임이 적습니다.',
  }),
  P({
    name: '컴포트 맥스 Fit', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '개인 파라미터 패널',
    note: '프리미엄 + 개인맞춤 — 착용 자세까지 반영해 통로를 앉힙니다.',
    view: 'contour',
  }),
  P({
    name: '컴포트 맥스 KAN', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '한국인 얼굴형 가이드',
    note: '한국인 얼굴형에 맞춘 프리미엄 설계 — 코받침 높이·눈 위치를 반영합니다.',
  }),
  P({
    name: '바리락스 피지오 익스텐시', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '저조도 장면 토글',
    note: '동공 크기를 예측하는 양면 설계 — 밤·실내처럼 어두운 곳에서도 시야가 안정적입니다. 만족도 94%/96%(프랑스 n=79).',
  }),
  P({
    name: '바리락스 피지오 익스텐시 Fit', aliases: ['바리락스 피지오 익스텐시 KAN', '바리락스 피지오 익스텐시 Track'],
    cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '개인 파라미터 패널',
    note: '피지오 익스텐시 개인맞춤(Fit·KAN·Track) — 착용 조건별로 통로를 맞춥니다.',
    view: 'contour',
  }),
  P({
    name: '피지오 익스텐시', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '저조도 장면 토글',
    note: '동공 예측 양면 설계 — 어두운 곳에서도 시야가 안정적입니다.',
  }),
  P({
    name: 'Varilux XR Design', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '시선 전환·움직임 장면',
    note: 'AI 기반 최상위 라인 — 여러 거리를 오갈 때 초점 이동을 줄인 설계입니다(공식 시야폭 수치 없음).',
    view: 'contour',
  }),
  P({
    name: 'Varilux XR', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '개인 파라미터 + 움직임',
    note: 'XR 개인맞춤(Fit·PRO·Track) — 눈 위치와 생활 자세를 넣어 만드는 최상위 라인입니다.',
    view: 'contour',
  }),
  P({
    name: '보웰', cat: 'prog-general', grade: 'aspheric', index: 1.6, add: 1.5,
    prog: ['entry', 'premium'], preset: '좌 보웰 우 프리미엄',
    note: '입문 누진 — 가격을 낮춘 기본 라인입니다.',
  }),
  P({
    name: '루쎈 프로', cat: 'prog-general', grade: 'aspheric', index: 1.67, add: 2,
    prog: ['basic', 'advanced'], preset: '좌 입문 우 루쎈',
    note: '중급 누진 — 입문보다 통로가 넓고 적응이 빠릅니다.',
  }),
  P({
    name: '모바일 프로', cat: 'prog-general', grade: 'custom', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '스마트폰 근거리 존 강조',
    note: '프리미엄 — 스마트폰 거리의 근거리 존을 넓힌 설계입니다.',
  }),
  P({
    name: '다스 제니스 프로', cat: 'prog-general', grade: 'double', index: 1.67, add: 2,
    prog: ['advanced', 'entry'], preset: '등고선 온',
    note: '양면 프리미엄 — 등고선으로 보면 통로 폭이 입문과 확실히 다릅니다.',
    view: 'contour',
  }),
  P({
    name: '다스 글란츠 프로', cat: 'prog-general', grade: 'double', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '등고선 + 자세',
    note: '양면 하이엔드 — 자세가 흔들려도 초점이 덜 벗어납니다.',
    view: 'contour',
  }),
  P({
    name: '다스 로얄 프로', cat: 'prog-general', grade: 'double', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '좌 프리미엄 우 로얄',
    note: '양면 최상위 — 시야 폭을 가장 넓게 잡은 라인입니다.',
    view: 'contour',
  }),
  P({
    name: '듀오슬림', cat: 'prog-general', grade: 'double', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '단면 얇음 + 등고선',
    note: '양면 누진 — 같은 도수에서 단면 두께가 눈에 띄게 얇습니다.',
    view: 'contour',
  }),
  P({
    name: '슈퍼토니 S1', cat: 'prog-general', grade: 'aspheric', index: 1.6, add: 1.5,
    prog: ['entry', 'premium'], preset: '좌 S1 우 S9',
    note: '누진 입문 — S9와 나란히 두면 통로 폭 차이가 바로 보입니다.',
  }),
  P({
    name: '슈퍼토니 S3', cat: 'prog-general', grade: 'aspheric', index: 1.6, add: 2,
    prog: ['basic', 'advanced'], preset: '좌 S1 우 S3',
    note: '누진 중급 — 입문보다 중간거리가 넓습니다.',
  }),
  P({
    name: '슈퍼토니 S5', cat: 'prog-general', grade: 'aspheric', index: 1.67, add: 2,
    prog: ['basic', 'advanced'], preset: '좌 S3 우 S5',
    note: '누진 중상급 — 중간거리 시야를 한 단계 더 넓혔습니다.',
  }),
  P({
    name: '슈퍼토니 S7', cat: 'prog-general', grade: 'aspheric', index: 1.67, add: 2,
    prog: ['advanced', 'premium'], preset: '좌 S5 우 S7',
    note: '누진 프리미엄 — 곁눈질 시야가 넓고 적응이 빠릅니다.',
  }),
  P({
    name: '슈퍼토니 S9', cat: 'prog-general', grade: 'aspheric', index: 1.67, add: 2,
    prog: ['premium', 'entry'], preset: '좌 S7 우 S9',
    note: '누진 최상위 — 가장 넓은 통로를 쓰는 라인입니다.',
  }),

  /* ---------------- 기능성 · 오피스 ---------------- */
  P({
    name: '솔테스 와이드 프로', cat: 'func-office', grade: 'custom', index: 1.67, add: 2, office: 2,
    preset: 'Desktop 부채꼴, 서류·모니터 장면',
    note: '데스크 전용 프리미엄 — 책상 거리에서 목을 젖히지 않게 넓게 잡습니다. 개인맞춤 가능.',
  }),
  P({
    name: '솔테스 와이드 네오', cat: 'func-office', grade: 'aspheric', index: 1.6, add: 2, office: 2,
    preset: 'Desktop 부채꼴', note: '데스크 오피스 — 모니터·서류 중심으로 중·근거리를 넓힌 설계입니다.',
  }),
  P({
    name: '홈&오피스 프로', cat: 'func-office', grade: 'custom', index: 1.67, add: 2, office: 4,
    preset: 'Meeting 부채꼴, 회의실 장면',
    note: '실내 이동까지 — 회의실 안에서 사람과 화면을 함께 보기 좋습니다.',
  }),
  P({
    name: '바리락스 이머시아', cat: 'func-office', grade: 'custom', index: 1.67, add: 2, office: 3,
    preset: 'Mid 약 1.5m / Room 약 3m 타입 칩',
    note: '실내 전용 — 근거리 선명 영역이 일반 누진보다 +35~76% 넓습니다(에실로 내부 시뮬레이션).',
  }),
  P({
    name: '바리락스 이머시아 Fit', cat: 'func-office', grade: 'custom', index: 1.67, add: 2, office: 3,
    preset: '타입 칩 + 개인 파라미터',
    note: '오피스 개인맞춤 — 누진대를 7~11mm에서 자동 지정합니다.',
  }),
  P({
    name: '오피스 프로', cat: 'func-office', grade: 'custom', index: 1.67, add: 2, office: 2,
    preset: 'Desktop 부채꼴', note: '오피스 설계 — 모니터 60cm~1m 기준으로 중간거리를 넓혔습니다.',
  }),
  P({
    name: '슈퍼토니 오피스핏', cat: 'func-office', grade: 'custom', index: 1.67, add: 2, office: 3,
    preset: '명시거리 칩 1.3m / 2m / 4m', note: '거리 타입 3종 — 작업 거리에 맞춰 고르는 오피스 렌즈입니다.',
  }),
  P({
    name: '스텔리스트', cat: 'func-myopia', grade: 'custom', index: 1.59,
    preset: 'H.A.L.T. 도트 + 안축장 곡선, 67% 조건 병기',
    note: '미세렌즈 1,021개 — 매일 12시간 이상 착용 시 2년 임상 평균 67% 억제(에실로 공식)입니다.',
    myopia: 'stellest',
  }),
  P({
    name: '스텔리스트 프리벤시아', cat: 'func-myopia', grade: 'custom', index: 1.59,
    preset: '스텔리스트 화면 + 코팅 배지',
    note: '렌즈가 아니라 청보라광 코팅 조합 — 스텔리스트에 Crizal Prevencia 코팅을 더한 구성입니다.',
    myopia: 'prevencia',
  }),
  P({
    name: '이라이프 프로', cat: 'func-fatigue', grade: 'custom', index: 1.6,
    preset: '릴랙스 존 온', note: '기능성 단초점 — 가까운 거리 부담을 덜어 주는 설계입니다.',
    add: 0.75, focus: 'zone',
  }),
  P({
    name: '다스 이라이프 프로', cat: 'func-fatigue', grade: 'custom', index: 1.6,
    preset: '릴랙스 존 온', note: '기능성 단초점 — 이라이프 프로의 양면 설계 버전입니다.',
    add: 0.75, focus: 'zone',
  }),
  P({
    name: '슈퍼토니 릴렉스핏', cat: 'func-fatigue', grade: 'custom', index: 1.6,
    preset: '부스트 칩 2단계', note: '피로완화 가입도를 A+0.75 / A+1.00 중에 고르는 설계입니다.',
    add: 0.75, focus: 'zone',
  }),
  P({
    name: 'Smart All MPD 청광차단+', cat: 'blue', grade: 'aspheric', index: 1.6,
    preset: '청광 스펙트럼 그래프', note: '청광차단 기능성 — 카탈로그에 대역·수치가 없어 스펙트럼은 연출로만 보여 드립니다.',
    focus: 'color',
  }),
  P({
    name: '가디언 야간운전 전용', aliases: ['가디언', '가디안 렌즈', '가디안'], cat: 'func-drive', grade: 'spherical', index: 1.67,
    preset: '야간 왕복도로 · 전조등 80% · Y2 중간 농도',
    note: '야간운전 전용 — 전조등 눈부심과 차선 인지에 맞춘 렌즈입니다. 낮·밤 겸용 드라이브렌즈와 다릅니다.',
    focus: 'color',
  }),
]

/* ------------------------------ 조회 ------------------------------ */

const norm = (s: string) => s.replace(/\s|·|\(|\)|\[|\]/g, '').toLowerCase()

type Indexed = { preset: LinePreset; keys: string[] }

const INDEX: Indexed[] = LINE_PRESETS.map((preset) => ({
  preset,
  keys: [preset.name, ...(preset.aliases ?? [])].map(norm),
}))

const CACHE = new Map<string, LinePreset | null>()

/** 품목 라인명으로 프리셋을 찾습니다. 가장 길게 일치하는 이름을 씁니다. */
export function presetFor(name: string | null | undefined): LinePreset | null {
  if (!name) return null
  if (CACHE.has(name)) return CACHE.get(name)!
  const n = norm(name)
  let best: { preset: LinePreset; len: number } | null = null
  for (const row of INDEX) {
    for (const key of row.keys) {
      if (!key) continue
      if (n.includes(key) && (!best || key.length > best.len)) best = { preset: row.preset, len: key.length }
    }
  }
  const out = best?.preset ?? null
  CACHE.set(name, out)
  return out
}

/** 카테고리 기본값 — 프리셋이 없을 때도 화면이 서로 달라지도록 종류·설계에서 만듭니다. */
export function fallbackPreset(cat: string, kind: string, grade: PresetGrade): LinePreset {
  if (cat === 'prog-general' || cat === 'prog-sun') {
    return {
      name: '', cat, grade, index: 1.67, add: 2,
      prog: grade === 'custom' ? ['premium', 'entry'] : ['entry', 'premium'],
      preset: '등급 비교', note: '등급이 올라가면 원·중·근거리 통로가 넓고 주변부 울렁임이 줄어듭니다.',
      view: 'contour',
    }
  }
  if (kind === 'office') {
    return { name: '', cat, grade, index: 1.67, add: 2, office: 3, preset: '명시거리 타입', note: '작업 거리에 맞춰 중·근거리를 넓힌 실내 전용 설계입니다.' }
  }
  if (kind === 'myopia') {
    return { name: '', cat, grade, index: 1.59, preset: '근시억제 구조', note: '중심은 선명하게, 주변부는 근시 진행 신호를 줄이는 설계입니다.', myopia: 'stellest' }
  }
  if (kind === 'function') {
    return { name: '', cat, grade, index: 1.6, add: 0.75, preset: '릴랙스 존 온', note: '가까운 거리 부담을 덜어 주는 기능성 설계입니다.', focus: 'zone' }
  }
  return { name: '', cat, grade, index: 1.67, preset: '설계 비교', note: '설계 등급이 올라갈수록 주변부 왜곡과 두께가 줄어듭니다.', focus: 'distortion' }
}

/** 해시 쿼리에서 프리셋 파라미터를 읽습니다 (`#/expert?index=1.74&grade=custom&line=...`). */
export function hashParams(hash = window.location.hash): URLSearchParams {
  return new URLSearchParams(hash.split('?')[1] ?? '')
}

export const FOCUS_LABEL: Record<PresetFocus, string> = {
  personal: '눈 위치·안면각·경사각 반영',
  distortion: '주변부 왜곡 비교',
  thickness: '가장자리 단면 두께 비교',
  zone: '하부 릴랙스 존',
  motion: '시선 전환 대응',
  fit: '얼굴형·동공 거리 반영',
  impact: '내충격 소재',
  color: '빛(청광) 차단',
}
