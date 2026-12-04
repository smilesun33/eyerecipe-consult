import { PRODUCTS, type Product, type Fit } from '../data/lenses'

export type Answers = {
  age: 'elem' | 'teen' | '20' | '30' | '40' | '50' | '60'
  scenes: string[]
  symptoms: string[]
  budget: 'low' | 'mid' | 'high' | 'any'
  progressive: 'none' | 'some' | 'wearing'
}

export const AGE_OPTIONS = [
  { value: 'elem', label: '초등학생' },
  { value: 'teen', label: '중·고등학생' },
  { value: '20', label: '20대' },
  { value: '30', label: '30대' },
  { value: '40', label: '40대' },
  { value: '50', label: '50대' },
  { value: '60', label: '60대 이상' },
] as const

export const SCENE_OPTIONS = [
  { value: 'night', label: '야간운전', hint: '밤길·비 오는 날' },
  { value: 'monitor', label: '사무·모니터', hint: '하루 4시간 이상' },
  { value: 'outdoor', label: '야외·자외선', hint: '햇빛·골프·낚시' },
  { value: 'near', label: '가까운 글씨', hint: '책·스마트폰' },
] as const

export const SYMPTOM_OPTIONS = [
  { value: 'glare', label: '빛번짐·눈부심', hint: '전조등·역광' },
  { value: 'fatigue', label: '눈 피로', hint: '오래 보면 뻑뻑' },
  { value: 'thick', label: '두께·눈 작아짐', hint: '렌즈 가장자리' },
  { value: 'blur', label: '가까운 글씨 침침', hint: '폰·메뉴판' },
  { value: 'dizzy', label: '어지러움·적응', hint: '누진 적응 실패' },
  { value: 'myopia', label: '근시 진행 걱정', hint: '아이 도수가 빨리 오름' },
] as const

export const BUDGET_OPTIONS = [
  { value: 'low', label: '~15만원' },
  { value: 'mid', label: '15~40만원' },
  { value: 'high', label: '40만원 이상' },
  { value: 'any', label: '상관없음' },
] as const

export type Recommendation = {
  product: Product
  score: number
  reasons: string[]
}

const SYMPTOM_FIT: Record<string, Fit[]> = {
  glare: ['night'],
  fatigue: ['monitor'],
  thick: ['thin'],
  blur: ['near'],
  dizzy: ['first'],
  myopia: ['myopia', 'child'],
}

/** 권장소비자가 기준 예산 구간 */
function priceBand(p: Product): 'low' | 'mid' | 'high' | 'none' {
  if (p.price == null) return 'none'
  if (p.price <= 200_000) return 'low'
  if (p.price <= 600_000) return 'mid'
  return 'high'
}

export function recommend(a: Answers): Recommendation[] {
  const scored = PRODUCTS.map((p) => {
    let score = 0
    const reasons: string[] = []

    for (const s of a.scenes) {
      if (p.fit.includes(s as Fit)) {
        score += 3
        const label = { night: '야간 운전', monitor: '모니터 작업', outdoor: '야외 활동', near: '가까운 거리' }[s] || s
        reasons.push(`${label}에 맞춘 설계`)
      }
    }

    // 장면에 맞는 렌즈 종류를 한 번 더 가중
    if (a.scenes.includes('monitor') && p.kind === 'office') score += 1.6
    if (a.scenes.includes('near') && p.kind === 'progressive') score += 1.6
    if (a.scenes.includes('outdoor') && p.tags.includes('변색')) score += 1.4
    if (a.scenes.includes('monitor') && p.tags.includes('사무')) score += 0.8

    for (const s of a.symptoms) {
      const fits = SYMPTOM_FIT[s] || []
      if (fits.some((f) => p.fit.includes(f))) {
        score += 2.4
        const label =
          { glare: '빛번짐·눈부심', fatigue: '눈 피로', thick: '두께·외관', blur: '근거리 침침', dizzy: '적응 부담', myopia: '근시 진행' }[s] || s
        reasons.push(`${label} 완화에 유리`)
      }
      if (s === 'glare' && p.tags.includes('야간운전')) score += 1.4
      if (s === 'fatigue' && p.tags.includes('청광')) score += 0.9
      if (s === 'fatigue' && p.kind === 'office') score += 0.6
    }

    const age = a.age === 'elem' ? 10 : a.age === 'teen' ? 16 : Number(a.age)
    const wantsNear = a.scenes.includes('near') || a.symptoms.includes('blur')
    const myopiaConcern = a.age === 'elem' || a.age === 'teen' || a.symptoms.includes('myopia')

    // 근시억제 렌즈: 어린이·청소년이거나 근시 진행 걱정이 있을 때만 앞으로
    if (p.kind === 'myopia') {
      if (myopiaConcern) {
        score += 7
        reasons.push('근시 진행을 늦추는 탈초점 설계')
        if (a.age === 'elem' || a.age === 'teen') reasons.push('성장기 착용에 맞춘 근시관리 렌즈')
      } else {
        score -= 9
      }
    }
    if (age < 20 && p.kind === 'progressive') score -= 4
    if (age < 20 && p.kind === 'office') score -= 3
    if (myopiaConcern && p.kind === 'single') score -= 1.2
    if (p.kind === 'progressive') {
      if (wantsNear && age >= 42) {
        score += 2
        reasons.push('노안·근거리까지 한 켤레')
      } else if (!wantsNear) {
        score -= age >= 50 ? 1.2 : 3
      }
    }
    if (p.kind === 'office' && !a.scenes.includes('monitor')) score -= 1.2

    if (a.progressive === 'wearing' && ['발란시스KR', '스마트라이프 수퍼브', 'XR Fit', 'XR Track', '시맥스'].some((n) => p.name.includes(n))) {
      score += 1.4
      reasons.push('누진 착용 경험에 맞는 상위 등급')
    }
    if (a.progressive === 'none' && p.kind === 'progressive' && (p.tags.includes('입문') || p.name.includes('클래식') || p.name.includes('어드밴스'))) {
      score += 1.6
      reasons.push('첫 누진도 적응하기 쉬운 등급')
    }

    const band = priceBand(p)
    if (a.budget === 'low') {
      if (band === 'low') score += 1.8
      if (band === 'high') score -= 2.2
    } else if (a.budget === 'mid') {
      if (band === 'mid') score += 1.3
      if (band === 'high') score -= 0.8
    } else if (a.budget === 'high') {
      if (band === 'high') score += 0.9
    }

    if (a.symptoms.includes('thick') && [1.67, 1.74, 1.76].includes(p.index)) {
      score += 1.2
      reasons.push(`${p.index} 굴절률로 두께 감소`)
    }
    if (a.symptoms.includes('blur') && p.kind === 'office') score -= 0.4

    return { product: p, score, reasons }
  })

  const byBrand = new Map<string, number>()
  const out: Recommendation[] = []
  for (const r of scored.sort((x, y) => y.score - x.score)) {
    if (r.score <= 0) continue
    const n = byBrand.get(r.product.brand) || 0
    if (n >= 1 && out.length < 3) continue
    if (n >= 1) continue
    byBrand.set(r.product.brand, n + 1)
    out.push({ ...r, reasons: dedupe(r.reasons).slice(0, 3) })
    if (out.length >= 3) break
  }
  const top = out[0]?.score || 1
  return out.map((r, i) => {
    const reasons = r.reasons.length
      ? r.reasons
      : [i === 0 ? '가장 무난한 기본 설계' : '다른 브랜드와 비교할 예산 대안', r.product.index >= 1.67 ? `${r.product.index} 굴절률로 두께 부담 적음` : '기본 코팅으로 무난']
    return { ...r, reasons: reasons.slice(0, 3), score: Math.round(48 + (r.score / top) * 52) }
  })
}

function dedupe(arr: string[]): string[] {
  return [...new Set(arr)]
}
