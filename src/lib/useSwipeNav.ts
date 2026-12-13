import { useEffect, useRef } from 'react'

/**
 * 메인 탭(홈 → 상담 → 렌즈 가이드 → 가격표 → 숨김마킹) 좌우 스와이프 전환.
 *
 * - 손가락을 왼쪽으로 밀면 다음 탭, 오른쪽으로 밀면 이전 탭으로 이동합니다(옵티컬오피스와 같은 방식).
 * - 탭 버튼은 그대로 두고, 버튼을 누르지 않고도 넘길 수 있게만 합니다.
 * - 세로 스크롤·짧은 터치·가로 스크롤 영역(가격표 표·브랜드 탭 줄)·입력창·슬라이더·모달(시트)·
 *   사진 비교 스테이지 안에서는 절대 넘어가지 않습니다.
 * - 넘기는 동안 콘텐츠를 손가락에 맞춰 살짝 밀어 방향 피드백을 줍니다(React 재렌더 없이 DOM에 직접 기록).
 */

export type SwipeDirection = 'next' | 'prev'

/** 이 거리(px)보다 짧게 밀면 화면을 넘기지 않습니다. */
export const SWIPE_MIN_DX = 56
/** |dy| * 1.3 > |dx| 이면 세로 스크롤로 보고 넘기지 않습니다. */
export const SWIPE_VERTICAL_BIAS = 1.3
/** 손가락을 따라 화면이 밀리는 최대 거리(px). */
const DRAG_MAX = 64
/** 손을 뗀 뒤 제자리로 돌아오는 시간(ms). */
const SNAP_MS = 170
/** 가로/세로 의도를 판단하기 전 무시하는 미세 이동(px). */
const INTENT_PX = 10

/** 입력창·슬라이더 — 여기서 시작한 터치는 화면 전환에 쓰지 않습니다. */
const TEXT_FIELDS = 'input, textarea, select, [contenteditable="true"], [contenteditable=""]'
/** 사진 비교 스테이지(편광 렌즈 창·변색·양면비구면 등)는 자체 드래그를 씁니다. */
const DRAG_STAGES = '.media-stage, canvas'

/** 해시 경로에서 쿼리(?tab=brand)를 뗀 경로. */
export function hashPath(hash: string): string {
  const h = (hash || '#/').split('?')[0]
  return h || '#/'
}

/** 지금 화면이 몇 번째 메인 탭인지. 가이드 상세(#/guide/*)·렌즈 카테고리(#/lens/*)는 '홈'/'렌즈 가이드' 탭으로 봅니다. */
export function tabIndexAt(tabs: string[], hash: string): number {
  const path = hashPath(hash)
  if (path === '#/guide' || path.startsWith('#/guide/')) {
    return tabs.indexOf('#/guides')
  }
  if (path === '#/lens' || path.startsWith('#/lens/')) {
    return tabs.indexOf('#/')
  }
  let idx = -1
  let best = -1
  for (let i = 0; i < tabs.length; i++) {
    const t = tabs[i]
    const matched = t === '#/' ? path === '#/' || path === '/' : path === t || path.startsWith(t + '/')
    if (matched && t.length > best) {
      best = t.length
      idx = i
    }
  }
  return idx
}

function asElement(target: EventTarget | null): Element | null {
  if (target instanceof Element) return target
  if (target instanceof Node) return target.parentElement
  return null
}

/** 가로로 스크롤되는 조상(가격표·브랜드 탭 줄 등)인지. */
function inHorizontalScroller(el: Element): boolean {
  let node: Element | null = el
  while (node && node !== document.body && node !== document.documentElement) {
    if (node.scrollWidth - node.clientWidth > 1) {
      const ox = getComputedStyle(node).overflowX
      if (ox === 'auto' || ox === 'scroll' || ox === 'overlay') return true
    }
    node = node.parentElement
  }
  return false
}

/** 이 터치에서는 스와이프 전환을 하지 않습니다. */
function blocksSwipe(target: EventTarget | null): boolean {
  const el = asElement(target)
  if (!el) return true
  if (el.closest(TEXT_FIELDS)) return true
  if (el.closest(DRAG_STAGES)) return true
  if (el.closest('[data-swipe-ignore]')) return true
  // 모달·시트가 떠 있으면 어디를 만져도 넘기지 않습니다.
  if (document.querySelector('[data-swipe-guard]')) return true
  return inHorizontalScroller(el)
}

/**
 * @param tabs 메인 탭의 해시 경로 (예: ['#/', '#/consult', …])
 * @param go 이동 함수 (예: useRoute 의 go)
 * @param guardPath 가이드 상세처럼 '한 단계 뒤로'가 자연스러운 화면에서 돌아갈 경로
 */
export function useSwipeNav({
  tabs,
  go,
  guideListPath = '#/guides',
}: {
  tabs: string[]
  go: (path: string) => void
  guideListPath?: string
}) {
  const contentRef = useRef<HTMLElement | null>(null)
  const latest = useRef({ tabs, go, guideListPath })
  latest.current = { tabs, go, guideListPath }

  useEffect(() => {
    const g = { active: false, locked: false, startX: 0, startY: 0, dx: 0, dy: 0 }

    const drag = (offset: number | null) => {
      const el = contentRef.current
      if (!el) return
      if (offset === null) {
        el.style.transition = `transform ${SNAP_MS}ms cubic-bezier(.22,.61,.36,1)`
        el.style.transform = ''
        window.setTimeout(() => {
          if (!el.style.transform) {
            el.style.transition = ''
            el.style.willChange = ''
          }
        }, SNAP_MS + 60)
        return
      }
      el.style.transition = 'none'
      el.style.willChange = 'transform'
      el.style.transform = `translate3d(${offset.toFixed(1)}px,0,0)`
    }

    const onStart = (e: TouchEvent) => {
      g.active = false
      if (e.touches.length !== 1) return
      if (blocksSwipe(e.target)) return
      if (tabIndexAt(latest.current.tabs, window.location.hash) < 0) return
      const touch = e.touches[0]
      g.startX = touch.clientX
      g.startY = touch.clientY
      g.dx = 0
      g.dy = 0
      g.locked = false
      g.active = true
    }

    const onMove = (e: TouchEvent) => {
      if (!g.active) return
      const touch = e.touches[0]
      if (!touch) return
      g.dx = touch.clientX - g.startX
      g.dy = touch.clientY - g.startY
      if (!g.locked) {
        if (Math.abs(g.dx) < INTENT_PX && Math.abs(g.dy) < INTENT_PX) return
        if (Math.abs(g.dy) * SWIPE_VERTICAL_BIAS > Math.abs(g.dx)) {
          // 세로 스크롤 — 이 터치로는 넘기지 않습니다.
          g.active = false
          g.locked = false
          drag(null)
          return
        }
        g.locked = true
      }
      const { tabs: list } = latest.current
      const idx = tabIndexAt(list, window.location.hash)
      const hasTarget = g.dx < 0 ? idx < list.length - 1 : idx > 0
      const ratio = hasTarget ? 0.55 : 0.2
      drag(Math.sign(g.dx) * Math.min(DRAG_MAX, Math.abs(g.dx) * ratio))
    }

    const finish = (touch?: Touch) => {
      if (!g.active) {
        drag(null)
        return
      }
      g.active = false
      if (touch) {
        g.dx = touch.clientX - g.startX
        g.dy = touch.clientY - g.startY
      }
      const dx = g.dx
      const dy = g.dy
      g.dx = 0
      g.dy = 0
      drag(null)
      if (!g.locked) return
      if (Math.abs(dx) < SWIPE_MIN_DX) return
      if (Math.abs(dy) * SWIPE_VERTICAL_BIAS > Math.abs(dx)) return
      const { tabs: list, go: move, guideListPath: guidePath } = latest.current
      const path = hashPath(window.location.hash)
      const idx = tabIndexAt(list, window.location.hash)
      if (idx < 0) return
      const dir: SwipeDirection = dx < 0 ? 'next' : 'prev'
      // 가이드 상세에서는 오른쪽으로 밀면 가이드 목록으로 돌아갑니다.
      if (dir === 'prev' && (path.startsWith('#/guide/'))) {
        move(guidePath)
        return
      }
      const next = dir === 'next' ? idx + 1 : idx - 1
      if (next < 0 || next >= list.length) return
      const to = list[next]
      if (hashPath(to) === path) return
      move(to)
    }

    const onEnd = (e: TouchEvent) => finish(e.changedTouches[0])
    const onCancel = () => {
      g.active = false
      g.locked = false
      drag(null)
    }

    window.addEventListener('touchstart', onStart, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    window.addEventListener('touchend', onEnd, { passive: true })
    window.addEventListener('touchcancel', onCancel, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onStart)
      window.removeEventListener('touchmove', onMove)
      window.removeEventListener('touchend', onEnd)
      window.removeEventListener('touchcancel', onCancel)
    }
  }, [])

  return { contentRef }
}
