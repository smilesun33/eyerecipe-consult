import { useCallback, useEffect, useRef, useState } from 'react'

const imageCache = new Map<string, HTMLImageElement>()

export function useImage(src: string | null): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(() => {
    if (!src) return null
    const cached = imageCache.get(src)
    return cached && cached.naturalWidth > 0 ? cached : null
  })

  useEffect(() => {
    if (!src) {
      setImg(null)
      return
    }
    let alive = true
    let el = imageCache.get(src)
    if (!el) {
      el = new Image()
      imageCache.set(src, el)
    }
    const ready = () => {
      if (alive && el && el.naturalWidth > 0) setImg(el)
    }
    if (el.complete && el.naturalWidth > 0) {
      setImg(el)
      return () => {
        alive = false
      }
    }
    // Several components can share one cached Image, so listen instead of
    // replacing onload — a second mount would otherwise steal the first's handler.
    el.addEventListener('load', ready)
    const fail = () => {
      if (alive) setImg(null)
    }
    el.addEventListener('error', fail)
    if (!el.getAttribute('src')) el.src = src
    return () => {
      alive = false
      el?.removeEventListener('load', ready)
      el?.removeEventListener('error', fail)
    }
  }, [src])

  return img
}

export type Route =
  | { name: 'home' }
  | { name: 'consult' }
  | { name: 'lens'; id: string }
  | { name: 'guides' }
  | { name: 'guide'; id: string }
  | { name: 'prices' }
  | { name: 'markings' }
  | { name: 'compare' }

function parse(hash: string): Route {
  const h = hash.replace(/^#\/?/, '').split('?')[0]
  if (h.startsWith('guide/')) return { name: 'guide', id: h.slice(6) }
  if (h.startsWith('lens/')) return { name: 'lens', id: h.slice(5) }
  if (h.startsWith('compare')) return { name: 'compare' }
  if (h.startsWith('guides')) return { name: 'guides' }
  if (h.startsWith('consult')) return { name: 'consult' }
  if (h.startsWith('prices') || h.startsWith('guide-price')) return { name: 'prices' }
  if (h.startsWith('markings')) return { name: 'markings' }
  return { name: 'home' }
}

export function useRoute(): [Route, (path: string) => void] {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))
  useEffect(() => {
    const onHash = () => {
      setRoute(parse(window.location.hash))
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const go = useCallback((path: string) => {
    const next = path.startsWith('#') ? path : `#${path}`
    if (window.location.hash === next) {
      setRoute(parse(next))
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      return
    }
    window.location.hash = next
  }, [])
  return [route, go]
}

/** Pointer-driven split position for before/after media. */
export function useSplit(initial = 50) {
  const [pos, setPos] = useState(initial)
  const ref = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  const update = useCallback((clientX: number) => {
    const el = ref.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const p = ((clientX - r.left) / r.width) * 100
    setPos(Math.max(2, Math.min(98, p)))
  }, [])

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      dragging.current = true
      try {
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      } catch {
        /* ignore */
      }
      update(e.clientX)
    },
    [update],
  )
  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging.current) return
      update(e.clientX)
    },
    [update],
  )
  const onPointerUp = useCallback(() => {
    dragging.current = false
  }, [])

  return { pos, setPos, ref, handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp } }
}

/** Width/height of the element that wraps a canvas, in CSS pixels. */
export function useElementSize(ref: React.RefObject<HTMLElement>, aspect = 16 / 9) {
  const [size, setSize] = useState({ w: 1280, h: 720 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth || 1280
      setSize({ w: Math.round(w), h: Math.round(w / aspect) })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, aspect])
  return size
}

export function useLocalState<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })
  const set = useCallback(
    (v: T) => {
      setValue(v)
      try {
        localStorage.setItem(key, JSON.stringify(v))
      } catch {
        /* ignore quota */
      }
    },
    [key],
  )
  return [value, set]
}
