import { useEffect } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { REGA_FAL_LICENCE } from '../config/business'
import { useJourney } from '../state/JourneyContext'

const navLink = ({ isActive }: { isActive: boolean }) =>
  `btn-ghost whitespace-nowrap px-2 md:px-3 ${isActive ? 'text-violet' : ''}`

export default function Layout() {
  const { dispatch } = useJourney()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  // Each new screen starts at the top (e.g. a space opened from the bottom of Home).
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  /** Clears the brief, booking draft and confirmation so the next demo starts clean. */
  const resetDemo = () => {
    dispatch({ type: 'reset' })
    navigate('/')
    window.scrollTo(0, 0)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-deep text-paper text-center text-[13px] py-1.5 px-4">
        <span className="md:hidden">Alpha prototype · all listings are <strong>examples</strong></span>
        <span className="hidden md:inline">
          Alpha prototype · every space, owner, price and review here is an <strong>example</strong>, not a real listing.
        </span>
      </div>
      {!isHome && (
        <header className="border-b border-line bg-cloud/90 backdrop-blur sticky top-0 z-20">
          {/* Phones: logo on one row, nav on the next. Desktop: one 72px row. */}
          <div className="mx-auto max-w-6xl px-4 md:px-6 py-2 md:py-0 md:h-[72px] flex flex-wrap md:flex-nowrap items-center justify-between gap-y-1">
            <NavLink to="/" aria-label="Masa7a home" className="focus-ring rounded-chip">
              {/* Lockup about 160 px wide in the app header (brandbook p. 25); white version on dark. */}
              <img src="./logos/masa7a-lockup-horizontal.svg" alt="masa7a" className="h-9 dark:hidden" />
              <img src="./logos/masa7a-lockup-horizontal-white.svg" alt="masa7a" className="h-9 hidden dark:block" />
            </NavLink>
            <nav aria-label="Main" className="flex w-full md:w-auto items-center justify-between md:justify-end gap-1 -mx-2 md:mx-0 text-[15px] md:text-[17px]">
              <NavLink to="/find" className={navLink}>Find a venue</NavLink>
              <NavLink to="/owner/list" className={navLink}>List your space</NavLink>
              <NavLink to="/assistant" className={navLink}>
                <span className="md:hidden">Assistant</span>
                <span className="hidden md:inline">WhatsApp assistant</span>
              </NavLink>
            </nav>
          </div>
        </header>
      )}
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 md:px-6 py-6 caption flex flex-wrap items-center justify-between gap-2">
          <span className="flex flex-col gap-1">
            <span>Masa7a · Idle space, revived. · Al Khobar · Dammam · Dhahran</span>
            <span>
              Licensed by REGA (FAL), licence no. {REGA_FAL_LICENCE} ·{' '}
              <NavLink to="/privacy" className="underline underline-offset-2 hover:text-violet">Privacy notice</NavLink>
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>BUS 200 · Team T4 · Alpha prototype with sample data</span>
            <button type="button" onClick={resetDemo} className="btn-ghost -mx-1 px-1 py-0.5 text-[12.5px] underline underline-offset-2">
              Reset demo
            </button>
          </span>
        </div>
      </footer>
    </div>
  )
}
