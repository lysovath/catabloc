import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../../../../features/auth'
import { PixelCat } from './PixelSprite'
import { keyboardFocus, primaryButton } from './buttonStyles'

// `href: null` = the page doesn't exist yet, so it is shown but not linked.
const NAV_LINKS = [
  { label: 'Games', href: '/#games' },
  { label: 'For Teachers', href: '/#teachers' },
  { label: 'About Us', href: '/about' },
]

function NavItem({ link, className, activeClassName, onClick }) {
  const { pathname, hash } = useLocation()

  if (!link.href) {
    return (
      <span title="Coming soon" className={`cursor-default text-gray-400 ${className}`}>
        {link.label}
      </span>
    )
  }

  if (link.href.startsWith('/') && !link.href.includes('#')) {
    return (
      <NavLink
        to={link.href}
        onClick={onClick}
        className={({ isActive }) =>
          `${keyboardFocus} ${className} ${isActive ? activeClassName : ''}`
        }
      >
        {link.label}
      </NavLink>
    )
  }

  if (link.href.startsWith('/')) {
    const targetHash = `#${link.href.split('#')[1]}`
    const isActive = pathname === '/' && hash === targetHash

    return (
      <a
        href={link.href}
        onClick={onClick}
        aria-current={isActive ? 'location' : undefined}
        className={`${keyboardFocus} ${className} ${isActive ? activeClassName : ''}`}
      >
        {link.label}
      </a>
    )
  }

  return (
    <a href={link.href} onClick={onClick} className={`${keyboardFocus} ${className}`}>
      {link.label}
    </a>
  )
}

export default function HomeNavbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, isAuthenticated } = useAuth()
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={closeMenu}
          className={`flex items-center gap-2.5 select-none ${keyboardFocus}`}
        >
          <PixelCat className="h-8 w-8" />
          <span className="font-retro text-lg font-bold tracking-wider text-black">CATABLOC</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-10 md:flex">
          {NAV_LINKS.map((link) => (
            <NavItem
              key={link.label}
              link={link}
              className="text-sm font-medium text-gray-800 hover:text-brand-blue"
              activeClassName="!text-brand-blue font-bold underline decoration-2 underline-offset-8"
            />
          ))}
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          {isAuthenticated ? (
            <Link to="/levels" className={primaryButton}>
              {user?.username ? `Play as ${user.username}` : 'Play'}
            </Link>
          ) : (
            <>
              <Link
                to="/signin"
                className={`text-sm font-bold text-black hover:text-brand-blue ${keyboardFocus}`}
              >
                Sign In
              </Link>
              <Link to="/signup" className={primaryButton}>
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className={`rounded-md p-2 text-black hover:bg-gray-100 md:hidden ${keyboardFocus}`}
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={menuOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'}
            />
          </svg>
        </button>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="border-t border-gray-200 bg-white px-4 pt-3 pb-5 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <NavItem
                key={link.label}
                link={link}
                onClick={closeMenu}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-100"
                activeClassName="bg-brand-peach !text-[#7a3b0c] font-bold"
              />
            ))}
          </nav>
          <div className="mt-3 flex items-center gap-3 px-3">
            {isAuthenticated ? (
              <Link to="/levels" onClick={closeMenu} className={primaryButton}>
                Play
              </Link>
            ) : (
              <>
                <Link
                  to="/signin"
                  onClick={closeMenu}
                  className={`text-sm font-bold text-black ${keyboardFocus}`}
                >
                  Sign In
                </Link>
                <Link to="/signup" onClick={closeMenu} className={primaryButton}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
