import { useCallback, useEffect, useRef, useState } from 'react'

export type Theme = 'light' | 'dark'

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('er-theme')
    if (saved === 'light' || saved === 'dark') return saved
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('er-theme', theme)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0b0d10' : '#f7f5f1')
  }, [theme])
  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [])
  return [theme, toggle]
}

const imageCache = new Map<string, HTMLImageElement>()

export function useImage(src: string | null): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(src ? imageCache.get(src) ?? null : null)

  useEffect(() => {
    if (!src) return
    const cached = imageCache.get(src)
    if (cached && cached.complete) {
      setImg(cached)
      return
    }
    let alive = true
    const el = cached ?? new Image()
    if (!cached) imageCache.set(src, el)
    el.onload = () => {
      if (alive) setImg(el)
    }
    el.onerror = () => {
      if (alive) setImg(null)
    }
    if (!el.complete) el.src = src
    else setImg(el)
    return () => {
      alive = false
    }
  }, [src])

  return img
}

export type Route =
  | { name: 'home' }
  | { name: 'sim'; id: string }
  | { name: 'markings' }

function parse(hash: string): Route {
  const h = hash.replace(/^#\/?/, '')
  if (h.startsWith('sim/')) return { name: 'sim', id: h.slice(4) }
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
    if (window.location.hash === next) return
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
    setPos(Math.max(3, Math.min(97, p)))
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

export function useCanvasSize(ref: React.RefObject<HTMLCanvasElement>, aspect = 16 / 9) {
  const [size, setSize] = useState({ w: 1280, h: 720 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const parent = el.parentElement
    if (!parent) return
    const ro = new ResizeObserver(() => {
      const w = parent.clientWidth || 1280
      setSize({ w: Math.round(w), h: Math.round(w / aspect) })
    })
    ro.observe(parent)
    return () => ro.disconnect()
  }, [ref, aspect])
  return size
}
