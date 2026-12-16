import { useEffect, useState } from 'react'
import { StoreProvider } from './lib/store'
import { ConsultProvider } from './lib/consult'
import { FloatingTools, PenProvider } from './components/shell'
import { PriceEditHost } from './lib/priceEdit'
import Home from './pages/Home'
import Consult from './pages/Consult'
import Matrix from './pages/Matrix'
import Expert from './pages/Expert'
import Catalog from './pages/Catalog'
import Library from './pages/Library'
import GuideView from './pages/GuideView'
import { ThicknessSim } from './components/ThicknessSim'
import { Icon } from './ui'

type Route =
  | { name: 'home' }
  | { name: 'consult' }
  | { name: 'matrix' }
  | { name: 'expert' }
  | { name: 'catalog' }
  | { name: 'library' }
  | { name: 'thickness' }
  | { name: 'guide'; id: string }

function parse(hash: string): Route {
  const h = hash.replace(/^#\/?/, '').split('?')[0]
  if (h.startsWith('guide/')) return { name: 'guide', id: h.slice(6) }
  if (h.startsWith('consult')) return { name: 'consult' }
  if (h.startsWith('matrix') || h.startsWith('prices')) return { name: 'matrix' }
  if (h.startsWith('expert')) return { name: 'expert' }
  if (h.startsWith('catalog')) return { name: 'catalog' }
  if (h.startsWith('library') || h.startsWith('markings')) return { name: 'library' }
  if (h.startsWith('thickness')) return { name: 'thickness' }
  if (h.startsWith('guides')) return { name: 'library' }
  return { name: 'home' }
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash))
  /** 주소 전체 — 같은 가이드라도 품목이 바뀌면 화면을 새로 열기 위한 key */
  const [hash, setHash] = useState(() => window.location.hash)

  useEffect(() => {
    const onHash = () => {
      setHash(window.location.hash)
      setRoute(parse(window.location.hash))
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (p: string) => {
    const next = p.startsWith('#') ? p : `#${p}`
    if (window.location.hash === next) {
      setRoute(parse(next))
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      return
    }
    window.location.hash = next
  }

  const showTools = route.name !== 'consult' && route.name !== 'expert' && route.name !== 'guide'

  return (
    <StoreProvider>
      <ConsultProvider>
        <PenProvider>
          <div className="min-h-[100svh]">
            {route.name === 'home' && <Home go={go} />}
            {route.name === 'consult' && <Consult go={go} />}
            {route.name === 'matrix' && <Matrix go={go} />}
            {route.name === 'expert' && <Expert key={hash} go={go} />}
            {route.name === 'catalog' && <Catalog go={go} />}
            {route.name === 'library' && <Library go={go} />}
            {route.name === 'guide' && <GuideView key={hash} id={route.id} go={go} />}
            {route.name === 'thickness' && (
              <div className="min-h-[100svh] bg-[#0b1220] pb-16">
                <div className="mx-auto max-w-[1120px] px-3 pt-3 sm:px-5">
                  <div className="mb-2 flex items-center justify-between">
                    <button onClick={() => go('#/')} className="focus-ring inline-flex items-center gap-1.5 text-[12px] font-bold text-white/70 hover:text-white">
                      <Icon name="left" size={14} /> 메인
                    </button>
                    <span className="text-[11.5px] font-bold text-white/50">3D 두께 가이드</span>
                  </div>
                  <ThicknessSim />
                  <p className="mt-2 text-[11px] leading-relaxed text-white/45">
                    굴절률과 설계를 좌우로 바꿔 두께·단면을 비교합니다. 렌즈를 끌어 회전할 수 있습니다.
                  </p>
                </div>
              </div>
            )}
          </div>
          {showTools && <FloatingTools go={go} />}
          <PriceEditHost />
        </PenProvider>
      </ConsultProvider>
    </StoreProvider>
  )
}
