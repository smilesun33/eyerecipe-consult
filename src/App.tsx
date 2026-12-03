import { useRoute, useTheme } from './lib/hooks'
import { moduleById } from './lib/modules'
import Home from './Home'
import Markings from './Markings'
import PriceGuide from './PriceGuide'
import DriveLens from './modules/DriveLens'
import GuardianLens from './modules/GuardianLens'
import PhotochromicLens from './modules/PhotochromicLens'
import AsphericLens from './modules/AsphericLens'
import NirLens from './modules/NirLens'
import ProgressiveLens from './modules/ProgressiveLens'
import OfficeLens from './modules/OfficeLens'
import Grades from './modules/Grades'
import PrismSpecial from './modules/PrismSpecial'
import { Icon } from './components/ui'

const MODULES: Record<string, (p: { meta: ReturnType<typeof moduleById>; go: (p: string) => void }) => JSX.Element> = {
  drive: DriveLens as never,
  guardian: GuardianLens as never,
  photochromic: PhotochromicLens as never,
  aspheric: AsphericLens as never,
  nir: NirLens as never,
  progressive: ProgressiveLens as never,
  office: OfficeLens as never,
  grades: Grades as never,
  prism: PrismSpecial as never,
}

const TABS: { key: string; label: string; short?: string; path: string; icon: string }[] = [
  { key: 'home', label: '상담 홈', path: '#/', icon: 'eye' },
  { key: 'sim', label: '렌즈 시뮬레이션', short: '시뮬레이션', path: '#/sim/drive', icon: 'layers' },
  { key: 'guide', label: '브랜드 · 가격', path: '#/guide', icon: 'doc' },
  { key: 'markings', label: '숨김마킹', path: '#/markings', icon: 'search' },
]

export default function App() {
  const [route, go] = useRoute()
  const [theme, toggleTheme] = useTheme()

  const meta = route.name === 'sim' ? moduleById(route.id) : undefined
  const Mod = route.name === 'sim' && meta ? MODULES[meta.id] : undefined

  return (
    <div className="min-h-[100svh] bg-[var(--bg)] text-[var(--ink)]">
      <header className="sticky top-0 z-30 h-[56px] border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_86%,transparent)] backdrop-blur-xl md:h-[64px]">
        <div className="mx-auto flex h-full w-full max-w-[1240px] items-center justify-between gap-4 px-4 md:px-8">
          <button className="flex items-center gap-2.5" onClick={() => go('#/')} aria-label="아이레시피 상담 홈">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-[#0f3b33] md:h-9 md:w-9">
              <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true">
                <circle cx="16" cy="16" r="8.6" fill="none" stroke="#e9e2d5" strokeWidth="1.5" />
                <circle cx="16" cy="16" r="4.2" fill="#c9a35f" />
                <circle cx="16" cy="16" r="1.6" fill="#0f3b33" />
                <path d="M7.4 16H4M28 16h-3.4" stroke="#e9e2d5" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </span>
            <span className="leading-none">
              <span className="block text-[14px] font-bold tracking-[0.16em] md:text-[15px]">EYERECIPE</span>
              <span className="mt-1 block text-[9.5px] font-medium tracking-[0.06em] text-[var(--sub-2)]">아이레시피 렌즈 상담 솔루션</span>
            </span>
          </button>

          <nav className="hidden items-center gap-1 sm:flex">
            {TABS.map((n) => {
              const on = route.name === n.key
              return (
                <button
                  key={n.key}
                  onClick={() => go(n.path)}
                  className={
                    'relative rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors ' +
                    (on ? 'text-[var(--ink)]' : 'text-[var(--sub)] hover:text-[var(--ink)]')
                  }
                >
                  {n.label}
                  {on && <span className="absolute inset-x-3 -bottom-[1px] h-[2px] rounded-full bg-[var(--ink)]" />}
                </button>
              )
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              onClick={toggleTheme}
              className="grid h-10 w-10 place-items-center rounded-lg text-[var(--sub)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
              aria-label={theme === 'dark' ? '라이트 모드로' : '다크 모드로'}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={19} />
            </button>
          </div>
        </div>
      </header>

      <main>
        {route.name === 'home' && <Home go={go} />}
        {route.name === 'guide' && <PriceGuide go={go} />}
        {route.name === 'markings' && <Markings go={go} />}
        {route.name === 'sim' && meta && Mod && <Mod meta={meta} go={go} />}
        {route.name === 'sim' && !meta && <Home go={go} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_92%,transparent)] backdrop-blur-xl sm:hidden">
        <div className="grid grid-cols-4">
          {TABS.map((n) => {
            const on = route.name === n.key
            return (
              <button
                key={n.key}
                onClick={() => go(n.path)}
                className={
                  'flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold ' +
                  (on ? 'text-[var(--ink)]' : 'text-[var(--sub-2)]')
                }
              >
                <Icon name={n.icon} size={19} />
                {n.short ?? n.label}
              </button>
            )
          })}
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" />
      </nav>
      <div className="h-14 sm:hidden" />
    </div>
  )
}
