import raw from '../data/markings.json'

export type Row = { label: string; text: string; kind?: 'text' | 'codes' | 'bullets' }
export type Section = { label: string; rows: Row[] }
export type BrandEntry = {
  key: string
  name: string
  en: string
  distributor: string
  evidence: string
  evidenceShort: string
  sections: Section[]
  codes: { code: string; detail: string }[]
  search: string
}
export type CodeHit = { code: string; brand: string; brandKey: string; product: string; index: string }

const LABELS: Record<string, string> = {
  hallmarks: '홀마크',
  hallmark: '홀마크(귀쪽)',
  hallmark_kr: '홀마크',
  hidden_code: '숨김 코드(코쪽)',
  product_codes_nasal: '제품별 코쪽 코드',
  index_digits: '굴절률 표기',
  coding_rule: '코드 규칙',
  corridor_digits: '누진대 표기',
  community_observations: '실측·커뮤니티 사례',
  caution: '주의',
  note: '참고',
  status: '확인 상태',
  verified_scope: '확인 범위',
  lineup_kr: '국내 라인업',
  lineup_note: '라인업 참고',
  korean_specific: '국내 특이사항',
  policy: '정책',
  unverified: '미확인',
  legacy_codes: '레거시 코드',
  legacy_us_codes: '해외(US) 코드',
  temporal_marking: '귀쪽 표기',
  material_codes: '재질 코드',
  official_statement: '공식 입장',
  per_lens_table: '렌즈별 표',
  company: '제조·유통',
  davich_link: '다비치 연관',
  identified_as: '식별 정보',
  example: '예시',
  confirmed_scope: '확인 범위',
  uk_reference: '영국 자료(ABDO)',
  url: '',
}

const SKIP = new Set(['source_ids', 'evidence_level', 'brand_kr', 'distributor_kr', 'url'])

function fmt(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (typeof v === 'number') return String(v)
  if (Array.isArray(v)) return v.map(fmt).filter(Boolean).join('\n')
  if (typeof v === 'object') {
    const entries = Object.entries(v as Record<string, unknown>).filter(([k]) => !SKIP.has(k))
    const rendered = entries
      .map(([k, x]) => {
        const label = LABELS[k]
        const body = fmt(x)
        if (!body) return { label: '', body: '' }
        return { label: label ?? '', body }
      })
      .filter((r) => r.body)
    const short = rendered.every((r) => r.body.length <= 18 && !r.body.includes('\n'))
    const sep = short ? ' · ' : '\n'
    return rendered.map((r) => (r.label ? `${r.label}: ${r.body}` : r.body)).join(sep)
  }
  return String(v)
}

function shortEvidence(ev: string): string {
  if (!ev) return '미확인'
  if (ev.includes('official')) return '공식 자료'
  if (ev.includes('manufacturer_doc')) return '제조사 자료'
  if (ev.includes('reference_db')) return '업계 자료'
  if (ev.includes('community')) return '실측·커뮤니티'
  if (ev === 'none') return '미확인'
  return ev
}

const CODE_RE = /^[A-Za-z]{0,4}[0-9][A-Za-z0-9]{1,8}$/

function splitCodes(v: string): string[] {
  return v
    .split(/[/,\n·]/)
    .map((s) => s.trim().replace(/^\(|\)$/g, ''))
    .filter((s) => s.length >= 2 && s.length <= 12 && /[0-9]/.test(s))
}

type RawBrand = Record<string, unknown>
const rawBrands = raw.brands as unknown as Record<string, RawBrand>

export const BRANDS: BrandEntry[] = Object.entries(rawBrands).map(([key, b]) => {
  const name = String(b.brand_kr ?? key)
  const distributor = String(b.distributor_kr ?? b.company ?? '')
  const evidence = String(b.evidence_level ?? '')
  const sections: Section[] = []
  const codes: { code: string; detail: string }[] = []

  for (const k of Object.keys(b)) {
    if (SKIP.has(k)) continue
    const label = LABELS[k]
    const v = b[k]
    if (!label || v == null) continue

    if (k === 'product_codes_nasal' || k === 'per_lens_table' || k === 'legacy_codes' || k === 'legacy_us_codes') {
      const rows: Row[] = Object.entries(v as Record<string, unknown>).map(([product, code]) => {
        const text = fmt(code)
        splitCodes(text.replace(/\([^)]*\)/g, '')).forEach((c) => {
          if (CODE_RE.test(c)) codes.push({ code: c, detail: `${name} · ${product}` })
        })
        return { label: product, text }
      })
      sections.push({ label, rows })
      continue
    }

    const text = fmt(v)
    if (!text) continue
    sections.push({ label, rows: [{ label: '', text }] })
  }

  const search = [key, name, distributor, ...sections.map((s) => s.rows.map((r) => r.label + ' ' + r.text).join(' ')), ...codes.map((c) => c.code)]
    .join(' ')
    .toLowerCase()

  return {
    key,
    name,
    en: key.replace(/_/g, ' '),
    distributor,
    evidence,
    evidenceShort: shortEvidence(evidence),
    sections,
    codes,
    search,
  }
})

export const QUICK: CodeHit[] = (raw.quick_lookup as unknown as { code: string; brand: string; product: string; index: string }[]).map((q) => ({
  code: q.code,
  brand: q.brand,
  brandKey: BRANDS.find((b) => b.key === q.brand)?.key ?? '',
  product: q.product,
  index: q.index,
}))

export const READING = raw.reading_basics
export const META = raw.meta
export const DAVICH = raw.davich_pb
export const NOT_CONFIRMED = raw.not_confirmed as unknown as { brand?: string; item?: string; reason?: string }[]

export function searchAll(q: string): { codes: CodeHit[]; brands: BrandEntry[] } {
  const needle = q.trim().toLowerCase()
  if (!needle) return { codes: [], brands: [] }

  const brandByKey = new Map(BRANDS.map((b) => [b.key, b]))
  const codes: CodeHit[] = []
  const seen = new Set<string>()

  for (const b of BRANDS) {
    const ev = b.evidenceShort
    for (const c of b.codes) {
      if (c.code.toLowerCase().includes(needle)) {
        const id = c.code + '|' + b.key
        if (seen.has(id)) continue
        seen.add(id)
        codes.push({
          code: c.code,
          brand: b.name,
          brandKey: b.key,
          product: c.detail.split('·').slice(1).join('·').trim(),
          index: b.evidenceShort === ev ? '' : '',
        })
      }
    }
  }

  for (const q2 of QUICK) {
    const hay = (q2.code + ' ' + q2.brand + ' ' + q2.product).toLowerCase()
    if (hay.includes(needle)) {
      const id = q2.code + '|' + q2.brand
      if (seen.has(id)) continue
      seen.add(id)
      codes.push({ ...q2, brandKey: brandByKey.get(q2.brand)?.key ?? '' })
    }
  }

  codes.sort((a, b) => {
    const ai = a.code.toLowerCase().indexOf(needle)
    const bi = b.code.toLowerCase().indexOf(needle)
    if (ai >= 0 && bi < 0) return -1
    if (bi >= 0 && ai < 0) return 1
    return a.code.length - b.code.length
  })

  const brands = BRANDS.filter((b) => b.search.includes(needle) || b.name.toLowerCase().includes(needle) || b.en.toLowerCase().includes(needle))

  return { codes: codes.slice(0, 40), brands }
}
