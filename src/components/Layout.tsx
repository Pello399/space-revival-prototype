import { NavLink, Outlet } from 'react-router-dom'

const navLink = ({ isActive }: { isActive: boolean }) =>
  `btn-ghost ${isActive ? 'text-coral' : ''}`

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <div className="bg-ink text-[#F2EDE4] text-center text-[13px] py-1.5">
        Alpha prototype · every space, owner, price and review here is an <strong>example</strong>, not a real listing.
      </div>
      <header className="border-b border-line bg-sand/90 backdrop-blur sticky top-0 z-20">
        <div className="mx-auto max-w-6xl px-6 h-[72px] flex items-center justify-between">
          <NavLink to="/" aria-label="Space Revival home">
            <img src="./logos/logo-light.svg" alt="Space Revival" className="h-12" />
          </NavLink>
          <nav className="flex items-center gap-1">
            <NavLink to="/find" className={navLink}>Find a venue</NavLink>
            <NavLink to="/owner/list" className={navLink}>List your space</NavLink>
            <NavLink to="/assistant" className={navLink}>WhatsApp assistant</NavLink>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-6 caption flex flex-wrap justify-between gap-2">
          <span>Space Revival · Find. Fix. Fill. · Al Khobar · Dammam · Dhahran</span>
          <span>BUS 200 · Team T4 · Alpha prototype with sample data</span>
        </div>
      </footer>
    </div>
  )
}
