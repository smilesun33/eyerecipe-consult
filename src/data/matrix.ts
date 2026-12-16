/**
 * 아이즘형 "가로 비교 매트릭스"의 데이터 계층.
 *
 * 원칙: 가격은 새로 만들지 않습니다. `lenses.ts` 의 실제 품목(브랜드 가격표 242품목 +
 * 기본 단가표)에 있는 값만 쓰고, 옵션 추가금은 그 품목의 안경사 메모에 적힌
 * 금액(+3만 처럼 '+'가 붙은 값)만 읽어 옵니다. 메모에 금액이 없으면 '상담'으로 둡니다.
 */

import { BASIC_PRODUCTS, BRAND_LIST_PRODUCTS, GUARDIAN_PRODUCTS, brandBy, type BrandKey, type Kind, type Product } from './lenses'
import { fallbackPreset, presetFor, type LinePreset } from './linePresets'

/* --------------------------------- 등급 ---------------------------------- */

export type GradeKey = 'custom' | 'double' | 'aspheric' | 'spherical'

export type Grade = {
  key: GradeKey
  label: string
  short: string
  /** 시야 범위 · 적응 속도 · 왜곡 억제 (0~100) — 설계 등급 기준값 */
  perf: [number, number, number]
  /** 가장자리 왜곡 강도 (0에 가까울수록 가장자리가 깨끗함) */
  distort: number
  desc: string
}

export const GRADES: Grade[] = [
  {
    key: 'custom',
    label: '개인맞춤',
    short: '맞춤',
    perf: [100, 95, 100],
    distort: 0.16,
    desc: '눈 위치·안면각·경사각까지 재서 만드는 프리폼 설계',
  },
  { key: 'double', label: '양면비구면', short: '양면', perf: [70, 70, 65], distort: 0.42, desc: '앞뒤 면을 모두 비구면으로 깎아 두께와 왜곡을 줄인 설계' },
  { key: 'aspheric', label: '비구면', short: '비구면', perf: [55, 60, 45], distort: 0.62, desc: '바깥 면을 비구면으로 깎은 기본 설계' },
  { key: 'spherical', label: '구면', short: '구면', perf: [40, 50, 25], distort: 0.9, desc: '전통적인 구면 설계 — 가격이 가장 낮고 가장자리 왜곡이 큼' },
]

export function gradeBy(key: GradeKey): Grade {
  return GRADES.find((g) => g.key === key) || GRADES[GRADES.length - 1]
}

export function gradeOf(p: Product): GradeKey {
  if (p.design === 'double') return 'double'
  if (p.design === 'aspheric') return 'aspheric'
  if (p.design === 'spherical') return 'spherical'
  return 'custom'
}

/* ------------------------------- 옵션 추가금 ------------------------------- */

export type OptKey = 'blue' | 'tint' | 'photo' | 'polar' | 'mirror' | 'prism'

export const OPT_KEYS: OptKey[] = ['blue', 'tint', 'photo', 'polar', 'mirror', 'prism']

export const OPT_LABEL: Record<OptKey, string> = {
  blue: '블루라이트',
  tint: '착색',
  photo: '변색',
  polar: '편광',
  mirror: '미러',
  prism: '프리즘',
}

/** 금액은 원 단위. 'no' = 이 굴절률에는 적용 불가, 'ask' = 언급은 있으나 금액 미기재 */
export type OptVal = number | 'no' | 'ask' | null

export type OptEntry = { all: OptVal; by: Record<string, OptVal> }

export type OptionMap = Record<OptKey, OptEntry>

const OPT_SRC: Record<OptKey, string> = {
  blue: '블루라이트|청광|BLUV|SEE ?BLUE|PURE ?BLUE|SEE\\+UV 블루',
  tint: '착색',
  photo: '변색',
  polar: '편광',
  mirror: '미러',
  prism: '프리즘',
}

const IDX_RE = /1\.(?:50|55|56|57|59|60|67|70|74|76)/

function emptyEntry(): OptEntry {
  return { all: null, by: {} }
}

export function parseOptions(memo: string): OptionMap {
  const map: OptionMap = {
    blue: emptyEntry(),
    tint: emptyEntry(),
    photo: emptyEntry(),
    polar: emptyEntry(),
    mirror: emptyEntry(),
    prism: emptyEntry(),
  }
  const segments = memo.split(/[·\n]/)
  for (const raw of segments) {
    const seg = raw.trim()
    if (!seg) continue
    for (const key of OPT_KEYS) {
      const re = new RegExp(OPT_SRC[key], 'i')
      if (!re.test(seg)) continue
      const at = seg.search(re)
      // '변색편광 +5만'처럼 두 옵션이 붙어 있으면 한쪽 추가금으로 단정하지 않습니다.
      const compound = OPT_KEYS.some((other) => {
        if (other === key) return false
        const m2 = seg.search(new RegExp(OPT_SRC[other], 'i'))
        if (m2 < 0) return false
        const between = seg.slice(Math.min(at, m2), Math.max(at, m2))
        // '변색편광'처럼 두 낱말이 붙어 있을 때만 한 옵션으로 단정하지 않습니다.
        // '(착색포함)'처럼 괄호로 덧붙인 설명은 그 옵션과 별개입니다.
        return Math.abs(m2 - at) <= OPT_SRC[other].length && !/[()\[]/.test(between)
      })
      if (compound) continue
      const entry = map[key]
      // 이 조각에서 옵션 이름 뒤쪽만 봅니다 (앞의 다른 설명과 섞이지 않게).
      const tail = seg.slice(at)
      // '불가' — 굴절률이 함께 적혀 있으면 그 굴절률만 불가.
      if (/불가/.test(tail)) {
        const idx = tail.match(IDX_RE)?.[0]
        if (idx) entry.by[idx] = 'no'
        else if (Object.keys(entry.by).length === 0) entry.all = 'no'
      }
      // '+'가 붙은 금액만 추가금으로 읽습니다.
      // 'SEE BLUE 1.67 47만' 처럼 '+' 없는 금액은 그 렌즈 자체 가격이라 추가금이 아닙니다.
      const money = [...tail.matchAll(/\+\s*(\d{1,3}(?:,\d{3})?)\s*만/g)]
      let found = false
      for (const m of money) {
        const value = Number(m[1].replace(/,/g, '')) * 10_000
        const before = tail.slice(Math.max(0, m.index! - 6), m.index!)
        const idx = before.match(IDX_RE)?.[0]
        if (idx) entry.by[idx] = value
        else if (entry.all == null || entry.all === 'ask') entry.all = value
        found = true
      }
      if (!found && !/불가/.test(tail)) {
        // 금액 표기가 없는 옵션 언급 — '적용 가능, 금액 상담'
        if (entry.all == null && Object.keys(entry.by).length === 0) entry.all = 'ask'
      }
    }
  }
  return map
}

export function optionValue(map: OptionMap, key: OptKey, index: number): OptVal {
  const entry = map[key]
  const exact = entry.by[index.toFixed(2)]
  return exact !== undefined ? exact : entry.all
}

/* --------------------------------- 품목 ---------------------------------- */

export type MatrixProduct = {
  product: Product
  brand: BrandKey
  brandName: string
  grade: GradeKey
  options: OptionMap
  /** 메모에 적힌 레이저 마킹 (예: 'ㄷ3/ㄷF') */
  marking: string
  /** 굴절률별 가격 — 실제 품목 가격 */
  prices: { index: number; price: number }[]
}

function markingOf(memo: string): string {
  const m = memo.match(/마킹\s*([^·\n]{1,14})/)
  return m ? m[1].trim() : ''
}

const CACHE = new Map<string, MatrixProduct>()

export function matrixProduct(p: Product): MatrixProduct {
  const hit = CACHE.get(p.id)
  if (hit) return hit
  const row: MatrixProduct = {
    product: p,
    brand: p.brand,
    brandName: brandBy(p.brand).name,
    grade: gradeOf(p),
    options: parseOptions(p.memo),
    marking: markingOf(p.memo),
    prices: p.price != null ? [{ index: p.index, price: p.price }] : [],
  }
  CACHE.set(p.id, row)
  return row
}

/** 같은 이름·브랜드·설계의 굴절률별 품목을 한 줄로 묶습니다. */
export type MatrixLine = {
  id: string
  name: string
  brand: BrandKey
  brandName: string
  grade: GradeKey
  kind: Kind
  design: string
  options: OptionMap
  marking: string
  memo: string
  indices: { index: number; price: number; product: Product }[]
  tags: string[]
  /** 기본 단가표(국산·아사히 단초점·양면비구면) 품목 — 등급 그룹 맨 위에 먼저 보여 줍니다. */
  basic?: boolean
}

/** 기본 단가표 중 가로 비교 매트릭스(단초점 일반렌즈)에 함께 보여 줄 4종. */
export const BASIC_SINGLE_GROUPS = ['kr', 'asahi', 'kr-dbl', 'asahi-dbl']

const BASIC_SINGLE_PRODUCTS = BASIC_PRODUCTS.filter((p) => p.group != null && BASIC_SINGLE_GROUPS.includes(p.group))

const lineKey = (p: Product) => `${p.brand}::${p.kind}::${p.design}::${p.name}`

let LINE_LIST: MatrixLine[] | null = null

export function allLines(): MatrixLine[] {
  if (LINE_LIST) return LINE_LIST
  const map = new Map<string, MatrixLine>()
  for (const p of [...BRAND_LIST_PRODUCTS, ...BASIC_SINGLE_PRODUCTS, ...GUARDIAN_PRODUCTS]) {
    if (p.price == null) continue
    const key = lineKey(p)
    let line = map.get(key)
    if (!line) {
      line = {
        id: key.replace(/::/g, '|'),
        name: p.name,
        brand: p.brand,
        brandName: brandBy(p.brand).name,
        grade: gradeOf(p),
        kind: p.kind,
        design: p.design,
        options: parseOptions(p.memo),
        marking: markingOf(p.memo),
        memo: p.memo,
        indices: [],
        tags: p.tags,
        basic: p.group != null && BASIC_SINGLE_GROUPS.includes(p.group),
      }
      map.set(key, line)
    }
    if (!line.indices.some((i) => i.index === p.index)) {
      line.indices.push({ index: p.index, price: p.price as number, product: p })
    }
    // 같은 줄에서 더 자세한 메모(옵션 금액이 적힌 것)를 대표 메모로 씁니다.
    if (p.memo.length > line.memo.length) {
      line.memo = p.memo
      line.options = parseOptions(p.memo)
      line.marking = markingOf(p.memo) || line.marking
    }
  }
  for (const line of map.values()) line.indices.sort((a, b) => a.index - b.index)
  LINE_LIST = [...map.values()]
  return LINE_LIST
}

/* ------------------------------ 카테고리 레일 ------------------------------ */

export type RailParent = 'single' | 'function' | 'progressive' | 'analysis'

export type RailCat = {
  key: string
  label: string
  parent: RailParent
  /** 카테고리 진입 카드에서 한 줄 설명 */
  lead: string
  filter: (line: MatrixLine) => boolean
  /** 그룹 묶는 방식 — line: 품목 하나가 한 열(예: 근시억제 스텔리스트·프리벤시아) */
  groupBy: 'grade' | 'brand' | 'line'
  /** 레일에서 새 항목 표시 */
  badge?: boolean
}

const hasOpt = (line: MatrixLine, key: OptKey): boolean => {
  const v = line.options[key]
  if (Object.keys(v.by).length > 0) return true
  return v.all != null && v.all !== 'no'
}

/** 금액이 카탈로그에 적힌 옵션만 (선글라스 다초점처럼 확실한 품목만 고를 때) */
const hasPaidOpt = (line: MatrixLine, key: OptKey): boolean => {
  const v = line.options[key]
  if (typeof v.all === 'number') return true
  return Object.values(v.by).some((x) => typeof x === 'number')
}

const keyword = (line: MatrixLine, words: string[]): boolean => {
  const text = `${line.name} ${line.memo}`
  return words.some((w) => text.includes(w))
}

export const RAIL_CATS: RailCat[] = [
  {
    key: 'single-general',
    label: '일반렌즈',
    parent: 'single',
    lead: '같은 굴절률에서 설계 등급(개인맞춤·양면·비구면·구면)을 가로로 비교합니다.',
    filter: (l) => l.kind === 'single',
    groupBy: 'grade',
  },
  {
    key: 'single-varifocal',
    label: '파이축소',
    parent: 'single',
    lead: '난시가 높아 파이(렌즈 지름)를 줄여야 할 때 쓰는 주문 렌즈입니다.',
    filter: (l) => l.kind === 'single' && keyword(l, ['파이', '축소', 'RX']),
    groupBy: 'brand',
  },
  {
    key: 'single-photo',
    label: '변색렌즈',
    parent: 'single',
    lead: '변색(포토크로믹) 옵션을 더할 수 있는 단초점 — 실내 투명, 야외 짙게.',
    filter: (l) => l.kind === 'single' && hasOpt(l, 'photo'),
    groupBy: 'brand',
  },
  {
    key: 'single-tint',
    label: '착색렌즈',
    parent: 'single',
    lead: '착색을 넣어 선글라스처럼 쓰는 단초점 — 색·농도는 매장에서 고릅니다.',
    filter: (l) => l.kind === 'single' && hasOpt(l, 'tint'),
    groupBy: 'brand',
  },
  {
    key: 'single-sun',
    label: '선글라스',
    parent: 'single',
    lead: '편광·미러를 더해 선글라스로 쓰는 도수 렌즈입니다.',
    filter: (l) => l.kind === 'single' && (hasOpt(l, 'polar') || hasOpt(l, 'mirror')),
    groupBy: 'brand',
  },
  {
    key: 'single-order',
    label: '주문렌즈 RX',
    parent: 'single',
    lead: '도수가 카탈로그 범위를 벗어나 주문 생산하는 RX 렌즈입니다.',
    filter: (l) => l.kind === 'single' && keyword(l, ['RX', '주문']),
    groupBy: 'brand',
  },
  {
    key: 'single-prism',
    label: '프리즘렌즈',
    parent: 'single',
    lead: '프리즘 처방을 더하는 렌즈 — 사시·복시 상담에 씁니다.',
    filter: (l) => l.kind === 'single' && hasOpt(l, 'prism'),
    groupBy: 'brand',
  },
  {
    key: 'func-myopia',
    label: '근시억제',
    parent: 'function',
    lead: '성장기 근시 진행을 늦추는 렌즈 — 스텔리스트와, 스텔리스트에 프리벤시아 코팅을 더한 구성.',
    filter: (l) => l.kind === 'myopia',
    // 품목이 스텔리스트·스텔리스트 프리벤시아 2개뿐이라 브랜드로 묶으면 한 열에 숨습니다.
    groupBy: 'line',
    badge: true,
  },
  {
    key: 'func-fatigue',
    label: '피로완화',
    parent: 'function',
    lead: '가까운 거리 부담을 덜어 주는 렌즈 — 모니터·스마트폰이 많은 분.',
    filter: (l) => l.kind === 'function',
    groupBy: 'brand',
  },
  {
    key: 'func-drive',
    label: '드라이브',
    parent: 'function',
    lead: '야간·비 오는 날 대비감도를 살리는 렌즈입니다.',
    filter: (l) => l.tags.includes('야간운전') || keyword(l, ['드라이브']),
    groupBy: 'brand',
  },
  {
    key: 'func-office',
    label: '오피스',
    parent: 'function',
    lead: '실내 전용 — 모니터 60cm~1m에 맞춘 중간·근거리 설계.',
    filter: (l) => l.kind === 'office',
    groupBy: 'brand',
  },
  {
    key: 'prog-general',
    label: '일반 다초점',
    parent: 'progressive',
    lead: '원·중·근거리를 한 쌍으로 — 브랜드별 누진 라인업을 굴절률로 비교합니다.',
    filter: (l) => l.kind === 'progressive',
    groupBy: 'brand',
  },
  {
    key: 'prog-sun',
    label: '선글라스 다초점',
    parent: 'progressive',
    lead: '변색·편광을 더한 누진 — 야외에서도 한 쌍으로.',
    filter: (l) => l.kind === 'progressive' && (hasPaidOpt(l, 'photo') || hasPaidOpt(l, 'polar')),
    groupBy: 'brand',
  },
]

export function railCat(key: string): RailCat {
  return RAIL_CATS.find((c) => c.key === key) || RAIL_CATS[0]
}

export const RAIL_PARENT_LABEL: Record<RailParent, string> = {
  single: '단초점',
  function: '기능성',
  progressive: '다초점',
  analysis: '눈 상태 분석',
}

/* ------------------------------- 매트릭스 --------------------------------- */

export type MatrixGroup = {
  key: string
  label: string
  sub: string
  grade?: GradeKey
  brand?: BrandKey
  lines: MatrixLine[]
}

export const MATRIX_INDICES = [1.5, 1.56, 1.6, 1.67, 1.74]

/** 카테고리에 해당하는 줄을 그룹으로 묶습니다. 줄 안의 굴절률이 곧 열이 됩니다. */
export function buildMatrix(cat: RailCat, groupBy?: 'grade' | 'brand' | 'line'): MatrixGroup[] {
  const lines = allLines().filter(cat.filter)
  const by = groupBy ?? cat.groupBy
  if (by === 'line') {
    // 품목 하나가 한 열입니다 — 같은 브랜드라도 품목이 여럿이면 나란히 비교합니다.
    return lines
      .slice()
      .sort((a, b) => (a.indices[0]?.price ?? 0) - (b.indices[0]?.price ?? 0))
      .map((l) => ({
        key: l.id,
        label: l.name,
        sub: l.brandName,
        brand: l.brand,
        lines: [l],
      }))
  }
  if (by === 'grade') {
    return GRADES.map((g) => {
      const own = lines.filter((l) => l.grade === g.key)
      return {
        key: g.key,
        label: g.label,
        sub: g.desc,
        grade: g.key,
        // 기본 단가표(국산·아사히) 품목을 등급 그룹 맨 위에 먼저 두고(싼 순), 나머지는 높은 가격 순입니다.
        lines: own.sort((a, b) => {
          if (!!a.basic !== !!b.basic) return a.basic ? -1 : 1
          const pa = a.indices[0]?.price ?? 0
          const pb = b.indices[0]?.price ?? 0
          return a.basic ? pa - pb : pb - pa
        }),
      }
    }).filter((g) => g.lines.length > 0)
  }
  const brands: BrandKey[] = ['nikon', 'essilor', 'asahi', 'toniform', 'guardian']
  return brands
    .map((b) => {
      const own = lines.filter((l) => l.brand === b)
      const info = brandBy(b)
      return {
        key: b,
        label: info.name,
        sub: info.en,
        brand: b,
        lines: own.sort((a, b2) => (b2.indices[0]?.price ?? 0) - (a.indices[0]?.price ?? 0)),
      }
    })
    .filter((g) => g.lines.length > 0)
}

/** 그룹에서 기본으로 보여 줄 줄 — 너무 싼 것도 비싼 것도 아닌 가운데 라인. */
export function defaultLine(group: MatrixGroup): MatrixLine | null {
  if (group.lines.length === 0) return null
  const mid = Math.floor(group.lines.length / 2)
  return group.lines.find((l) => l.basic) ?? group.lines[mid]
}

/**
 * 브랜드 그룹(누진·기능성)에서 쓰는 라인 등급 — 카탈로그 가격대를 라인업 등급으로 읽습니다.
 * 단초점처럼 설계가 명확한 그룹은 이 값을 쓰지 않고 설계 등급을 그대로 씁니다.
 */
export type Tier = { label: string; grade: GradeKey }

export function tierOfLine(line: MatrixLine): Tier {
  const price = line.indices[0]?.price ?? 0
  if (price < 300_000) return { label: '입문', grade: 'aspheric' }
  if (price < 700_000) return { label: '중급', grade: 'double' }
  if (price < 1_200_000) return { label: '프리미엄', grade: 'custom' }
  return { label: '최상위', grade: 'custom' }
}

/* ------------------------------ 전문가 모드 이동 ------------------------------ */

/** 카테고리별 '전문가 모드' 목적지 — 그 렌즈를 설명하기 가장 알맞은 시뮬레이션입니다. */
const GUIDE_OF: Record<string, string> = {
  'single-varifocal': '#/guide/surface',
  'single-photo': '#/guide/photochromic',
  'single-tint': '#/guide/photochromic',
  'single-sun': '#/guide/polar',
  'single-order': '#/guide/surface',
  'single-prism': '#/guide/prism',
  'func-myopia': '#/guide/myopia',
  'func-fatigue': '#/guide/blue',
  'func-office': '#/guide/office',
  'func-drive': '#/guide/drive',
  'prog-general': '#/guide/progressive',
  'prog-sun': '#/guide/progressive',
  blue: '#/guide/blue',
  nir: '#/guide/nir',
  guardian: '#/guide/guardian',
  prism: '#/guide/prism',
}

/** 이름으로 품목 줄을 찾습니다 — 전문가 모드 화면이 브랜드·가격을 함께 보여 줄 때 씁니다. */
export function lineByName(name: string | null | undefined): MatrixLine | null {
  if (!name) return null
  return allLines().find((l) => l.name === name) ?? null
}

/** 그 줄의 굴절률 가격 (없으면 가장 가까운 굴절률) */
export function priceAt(line: MatrixLine | null | undefined, index: number): number | null {
  if (!line) return null
  const cell = line.indices.find((i) => i.index === index) ?? line.indices[0]
  return cell?.price ?? null
}

/** 품목 하나의 전문가 모드 초기값 — 스펙 57줄 표를 따릅니다. */
export function linePreset(catKey: string | null | undefined, line: MatrixLine | null | undefined): LinePreset {
  return (
    presetFor(line?.name) ??
    fallbackPreset(catKey ?? (line?.kind === 'progressive' ? 'prog-general' : line?.kind ?? 'single-general'), line?.kind ?? 'single', line?.grade ?? 'aspheric')
  )
}

/** 품목이 실제로 가진 굴절률 중 원하는 값에 가장 가까운 것 */
function nearestIndex(line: MatrixLine | null | undefined, want: number): number {
  if (!line || line.indices.length === 0) return want
  return line.indices
    .map((i) => i.index)
    .reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a), line.indices[0].index)
}

/**
 * '전문가 모드' 버튼이 갈 시뮬레이션 주소.
 *
 * 단초점은 굴절률·설계가 화면에 그대로 반영되는 `#/expert`로 보내고,
 * 나머지는 그 카테고리의 가이드로 보내되 **품목 이름과 초기값**을 쿼리에 실어
 * 같은 카테고리의 다른 품목을 눌렀을 때 다른 상태로 열리게 합니다.
 */
export function expertRoute(catKey?: string | null, line?: MatrixLine | null, index?: number): string {
  const preset = linePreset(catKey, line)
  const cat = catKey || preset.cat

  const q = new URLSearchParams()
  q.set('index', nearestIndex(line, index ?? preset.index).toFixed(2))
  q.set('grade', preset.grade)
  if (line) q.set('line', line.name)
  if (preset.add != null) q.set('add', preset.add.toFixed(2))
  if (preset.sph != null) q.set('sph', preset.sph.toFixed(2))
  if (preset.prog) q.set('lr', preset.prog.join(','))
  if (preset.view) q.set('view', preset.view)
  if (preset.office) q.set('m', String(preset.office))
  if (preset.photo) {
    q.set('color', preset.photo.color)
    q.set('uv', String(preset.photo.uv))
  }
  if (preset.myopia) q.set('myopia', preset.myopia)
  if (preset.focus) q.set('focus', preset.focus)
  if (preset.scene) q.set('scene', preset.scene)
  if (cat === 'single-sun') q.set('scene', 'water')
  if (cat === 'func-fatigue') q.set('mode', 'relief')
  if (cat === 'single-tint') q.set('tab', 'palette')

  // 가디언은 드라이브 카테고리에 있어도 야간운전 전용 화면으로 갈립니다.
  if (line?.brand === 'guardian' || /가디언/.test(line?.name ?? '')) return `#/guide/guardian?${q.toString()}`

  const base = cat === 'single-general' ? '#/expert' : GUIDE_OF[cat]
  if (base) return `${base}?${q.toString()}`

  // 카테고리를 모르면 품목의 종류·옵션·설계를 보고 고릅니다.
  if (!line) return `#/expert?${q.toString()}`
  if (line.kind === 'myopia') return `#/guide/myopia?${q.toString()}`
  if (line.kind === 'progressive') return `#/guide/progressive?${q.toString()}`
  if (line.kind === 'office') return `#/guide/office?${q.toString()}`
  const has = (k: OptKey) => {
    const v = line.options[k]
    return (v.all != null && v.all !== 'no') || Object.keys(v.by).length > 0
  }
  if (line.kind === 'function') {
    if (line.tags.includes('야간운전') || `${line.name} ${line.memo}`.includes('드라이브')) return `#/guide/drive?${q.toString()}`
    if (has('photo')) return `#/guide/photochromic?${q.toString()}`
    if (has('polar') || has('mirror')) return `#/guide/polar?${q.toString()}`
    return `#/guide/office?${q.toString()}`
  }
  if (has('photo')) return `#/guide/photochromic?${q.toString()}`
  if (has('polar') || has('mirror')) return `#/guide/polar?${q.toString()}`
  return `#/expert?${q.toString()}`
}

/* ------------------------------ 금액 표기 -------------------------------- */

export function manwon(n: number | null | undefined): string {
  if (n == null) return '-'
  if (n >= 10_000) {
    const v = n / 10_000
    return `${Number.isInteger(v) ? v : v.toFixed(1)}만`
  }
  return n.toLocaleString('ko-KR')
}

export function wonFull(n: number | null | undefined): string {
  if (n == null) return '상담'
  return `${n.toLocaleString('ko-KR')}원`
}
