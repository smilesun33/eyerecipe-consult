import { useEffect, useState } from 'react'
import { useRoute } from './lib/hooks'
import { useSwipeNav } from './lib/useSwipeNav'
import { StoreProvider, useStore, quoteProducts } from './lib/store'
import { Icon, Btn, Sheet, Switch, TextInput } from './ui'
import { won, brandEn, brandName, KIND_LABEL } from './data/lenses'
import { PriceEditHost } from './lib/priceEdit'
import Home from './pages/Home'
import Consult from './pages/Consult'
import LensCategory from './pages/LensCategory'
import Guides from './pages/Guides'
import GuideView from './pages/GuideView'
import Prices from './pages/Prices'
import Markings from './pages/Markings'
import Compare from './pages/Compare'

const NAV = [
  { key: 'home', label: '홈', path: '#/', icon: 'home' },
  { key: 'consult', label: '상담', path: '#/consult', icon: 'user' },
  { key: 'guides', label: '렌즈 시뮬레이션', short: '시뮬레이션', path: '#/guides', icon: 'layers' },
  { key: 'prices', label: '가격표', path: '#/prices', icon: 'chart' },
  { key: 'markings', label: '숨김마킹', short: '마킹', path: '#/markings', icon: 'search' },
]

function Mark() {
  return (
    <span className="grid h-9 w-9 place-items-center rounded-[11px]" style={{ background: 'linear-gradient(150deg,#2a5f9e,#163a69)' }}>
      <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
        <circle cx="16" cy="16" r="9.4" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="1.3" />
        <circle cx="16" cy="16" r="5.4" fill="none" stroke="rgba(255,255,255,.9)" strokeWidth="1.5" />
        <circle cx="16" cy="16" r="1.9" fill="#fff" />
        <path d="M4.4 16h2.2M25.4 16h2.2" stroke="rgba(255,255,255,.55)" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    </span>
  )
}

function QuoteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { quote, storePrice, listPrice, setQty, clearQuote, settings } = useStore()
  const items = quoteProducts(quote)
  const totalStore = items.reduce((s, { product, qty }) => s + (storePrice(product) ?? 0) * qty, 0)
  const totalList = items.reduce((s, { product, qty }) => s + (listPrice(product) ?? 0) * qty, 0)

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="견적 비교"
      subtitle={items.length ? `${items.length}개 렌즈 · 매장가 기준 합계` : '가격표에서 담으면 여기에서 나란히 비교합니다'}
      footer={
        items.length ? (
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-[var(--sub-2)]">합계 (매장가)</div>
              <div className="mono text-[20px] font-extrabold">{won(totalStore)}</div>
            </div>
            <div className="flex gap-2">
              <Btn variant="ghost" size="sm" onClick={clearQuote}>
                비우기
              </Btn>
              <Btn size="sm" onClick={() => window.print()}>
                <Icon name="print" size={15} /> 견적서 인쇄
              </Btn>
            </div>
          </div>
        ) : null
      }
    >
      {items.length === 0 ? (
        <div className="py-10 text-center text-[13px] text-[var(--sub)]">
          아직 담은 렌즈가 없습니다. <br />
          <span className="text-[var(--sub-2)]">가격표에서 ‘비교’를 눌러 2~3개를 담아 보세요.</span>
        </div>
      ) : (
        <div id="print-area" className="rounded-[16px] bg-white">
          <div className="mb-4 hidden print:block">
            <div className="text-[18px] font-extrabold">{settings.storeName}</div>
            <div className="text-[12px] text-[var(--sub)]">렌즈 견적서 · {new Date().toLocaleDateString('ko-KR')}</div>
          </div>
          <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${Math.min(items.length, 3)}, minmax(0, 1fr))` }}>
            {items.map(({ product, qty }) => {
              const store = storePrice(product)
              const list = listPrice(product)
              return (
                <div key={product.id} className="card-flat flex flex-col p-4">
                  <div className="text-[11px] font-extrabold tracking-wide text-[var(--brand)]">{brandEn(product)}</div>
                  <div className="mt-1 text-[14px] font-bold leading-snug">{product.name}</div>
                  <div className="mt-0.5 text-[11.5px] text-[var(--sub)]">
                    {brandName(product)} · {product.index.toFixed(2)} · {KIND_LABEL[product.kind]}
                  </div>
                  <div className="mt-3 border-t border-[var(--line)] pt-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] font-semibold text-[var(--sub)]">매장가</span>
                      <span className="mono text-[16px] font-extrabold text-[var(--brand)]">{won(store)}</span>
                    </div>
                    {list != null && list !== store && (
                      <div className="mt-0.5 flex items-baseline justify-between">
                        <span className="text-[11px] text-[var(--sub-2)]">권장가</span>
                        <span className="mono text-[11.5px] text-[var(--sub-2)] line-through">{won(list)}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="flex items-center gap-1 rounded-full border border-[var(--line-2)] p-0.5">
                      <button className="grid h-7 w-7 place-items-center rounded-full hover:bg-[#f1f2f4]" onClick={() => setQty(product.id, qty - 1)} aria-label="수량 줄이기">
                        <Icon name="minus" size={13} />
                      </button>
                      <span className="mono w-5 text-center text-[12.5px] font-bold">{qty}</span>
                      <button className="grid h-7 w-7 place-items-center rounded-full hover:bg-[#f1f2f4]" onClick={() => setQty(product.id, qty + 1)} aria-label="수량 늘리기">
                        <Icon name="plus" size={13} />
                      </button>
                    </div>
                    <span className="mono text-[13px] font-bold">{won((store ?? 0) * qty)}</span>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="mt-4 rounded-[12px] bg-[#fafbfc] p-4 text-[12px] leading-relaxed text-[var(--sub)]">
            렌즈 가격은 매장 판매가 기준이며, 도수·코팅·변색·착색 옵션과 가공비에 따라 달라질 수 있습니다.
            {totalList > 0 && totalStore > 0 && (
              <span className="ml-1 text-[var(--brand)]">권장가 대비 {Math.round((1 - totalStore / totalList) * 100)}% 조정.</span>
            )}
          </div>
        </div>
      )}
    </Sheet>
  )
}

function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, setSettings, resetPrices } = useStore()
  return (
    <Sheet open={open} onClose={onClose} title="매장 설정" subtitle="이 브라우저에만 저장됩니다">
      <div className="grid gap-5">
        <div>
          <div className="text-[12px] font-bold text-[var(--sub)]">매장 이름</div>
          <TextInput value={settings.storeName} onChange={(v) => setSettings({ ...settings, storeName: v })} placeholder="아이레시피 안경원" />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <div className="text-[12px] font-bold text-[var(--sub)]">정상가 할인율</div>
            <div className="mono text-[15px] font-extrabold text-[var(--brand)]">{settings.discount}%</div>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {[0, 10, 20, 30, 40, 50].map((d) => (
              <button
                key={d}
                onClick={() => setSettings({ ...settings, discount: d })}
                className={`focus-ring h-9 min-w-[54px] rounded-[10px] px-3 text-[12.5px] font-extrabold transition-colors ${
                  settings.discount === d
                    ? 'bg-[var(--brand)] text-white'
                    : 'border border-[var(--line-2)] bg-white text-[var(--sub)] hover:text-[var(--ink)]'
                }`}
              >
                {d}%
              </button>
            ))}
          </div>
          <div className="mt-2 text-[11.5px] leading-relaxed text-[var(--sub-2)]">
            브랜드 가격표의 정상가(카탈로그가)에서 이 비율만큼 뺀 값을 할인가로 자동 계산합니다(최대 50%).
            품목별로 직접 입력한 값이 있으면 그 값이 우선합니다. 기본렌즈 단가표는 이미 매장 단가라 할인율을 적용하지 않습니다.
          </div>
        </div>
        <div className="flex items-center justify-between rounded-[14px] bg-[#fafbfc] p-4">
          <div>
            <div className="text-[13.5px] font-bold">상담 모드</div>
            <div className="text-[11.5px] text-[var(--sub)]">손님께 보여줄 때: 안경사 메모 숨김 · 매장가 표시</div>
          </div>
          <Switch on={settings.consultMode} onChange={(v) => setSettings({ ...settings, consultMode: v })} label="상담 모드" />
        </div>
        <div className="flex items-center justify-between border-t border-[var(--line)] pt-4">
          <div className="text-[12px] text-[var(--sub)]">직접 입력한 매장가를 모두 지웁니다.</div>
          <Btn variant="ghost" size="sm" onClick={resetPrices}>
            <Icon name="refresh" size={14} /> 가격 초기화
          </Btn>
        </div>
      </div>
    </Sheet>
  )
}

function Shell() {
  const [route, go] = useRoute()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [quoteOpen, setQuoteOpen] = useState(false)
  useEffect(() => {
    setQuoteOpen(false)
    setSettingsOpen(false)
  }, [route])
  useEffect(() => {
    const open = () => setQuoteOpen(true)
    window.addEventListener('er:open-quote', open)
    return () => window.removeEventListener('er:open-quote', open)
  }, [])
  const { settings, setSettings, quote } = useStore()
  const active = route.name === 'guide' ? 'guides' : route.name === 'lens' ? 'home' : route.name === 'compare' ? 'prices' : route.name
  // 메인 탭 5개를 좌우로 밀어서 넘깁니다(탭 버튼은 그대로).
  const { contentRef } = useSwipeNav({ tabs: NAV.map((n) => n.path), go })

  return (
    <div className="min-h-[100svh] overflow-x-clip bg-[var(--bg)] text-[var(--ink)]">
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(255,255,255,0.82)] backdrop-blur-xl">
        <div className="mx-auto flex h-[60px] w-full max-w-[1240px] items-center gap-4 px-4 md:h-[66px] md:px-7">
          <button className="focus-ring flex items-center gap-2.5 rounded-lg" onClick={() => go('#/')} aria-label="아이레시피 홈">
            <Mark />
            <span className="leading-none">
              <span className="block text-[15px] font-extrabold tracking-[0.06em]">EYERECIPE</span>
              <span className="mt-1 block text-[9.5px] font-semibold tracking-[0.04em] text-[var(--sub-2)]">아이레시피 렌즈 상담</span>
            </span>
          </button>

          <nav className="ml-3 hidden items-center gap-0.5 md:flex">
            {NAV.map((n) => {
              const on = active === n.key
              return (
                <button
                  key={n.key}
                  onClick={() => go(n.path)}
                  className={`focus-ring relative rounded-lg px-3 py-2 text-[13.5px] font-bold transition-colors ${
                    on ? 'text-[var(--ink)]' : 'text-[var(--sub)] hover:text-[var(--ink)]'
                  }`}
                >
                  {n.label}
                  {on && <span className="absolute inset-x-3 bottom-0 h-[2.5px] rounded-full bg-[var(--brand)]" />}
                </button>
              )
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              onClick={() => setSettings({ ...settings, consultMode: !settings.consultMode })}
              className={`focus-ring hidden h-9 items-center gap-2 rounded-full border px-3 text-[12px] font-bold transition-colors sm:flex ${
                settings.consultMode
                  ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand-ink)]'
                  : 'border-[var(--line-2)] bg-white text-[var(--sub)]'
              }`}
              title="손님께 보여주는 화면으로 전환"
            >
              <Icon name="user" size={15} />
              상담 모드 {settings.consultMode ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => setQuoteOpen(true)}
              className="focus-ring relative grid h-10 w-10 place-items-center rounded-full text-[var(--sub)] hover:bg-[#f1f2f4] hover:text-[var(--ink)]"
              aria-label="견적 비교 열기"
            >
              <Icon name="basket" size={20} />
              {quote.length > 0 && (
                <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-[var(--brand)] text-[10.5px] font-extrabold text-white">
                  {quote.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setSettingsOpen(true)}
              className="focus-ring grid h-10 w-10 place-items-center rounded-full text-[var(--sub)] hover:bg-[#f1f2f4] hover:text-[var(--ink)]"
              aria-label="매장 설정"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                <circle cx="12" cy="12" r="3.2" />
                <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 8.96 4.6H9a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 8.9v.09a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.01z" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main ref={contentRef} className={route.name === 'compare' ? '' : 'pb-24 md:pb-16'}>
        {route.name === 'home' && <Home go={go} />}
        {route.name === 'consult' && <Consult go={go} />}
        {route.name === 'lens' && <LensCategory id={route.id} go={go} />}
        {route.name === 'guides' && <Guides go={go} />}
        {route.name === 'guide' && <GuideView id={route.id} go={go} />}
        {route.name === 'prices' && <Prices go={go} />}
        {route.name === 'markings' && <Markings go={go} />}
        {route.name === 'compare' && <Compare go={go} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--line)] bg-[rgba(255,255,255,0.92)] backdrop-blur-xl md:hidden">
        <div className="grid grid-cols-5">
          {NAV.map((n) => {
            const on = active === n.key
            return (
              <button
                key={n.key}
                onClick={() => go(n.path)}
                className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold ${on ? 'text-[var(--brand)]' : 'text-[var(--sub-2)]'}`}
              >
                <Icon name={n.icon} size={19} />
                {n.short ?? n.label}
              </button>
            )
          })}
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>

      <PriceEditHost />
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <QuoteSheet open={quoteOpen} onClose={() => setQuoteOpen(false)} />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
