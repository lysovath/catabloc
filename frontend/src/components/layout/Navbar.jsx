import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth'
import catLogo from '../../assets/catabloc-logo.svg'
import { DEFAULT_NAV_LINKS, TEACHER_NAV_LINKS } from './navLinks'

/**
 * Reusable Navbar component with the landing page's light theme,
 * pixel typography, and 3D arcade CTA button.
 */
export default function Navbar({
  links,
  showLinks = true,
  brandName = 'CATABLOC',
  logoSrc = catLogo,
  signUpText = 'SIGN UP',
  signUpHref = '/signup',
  showSignUp = true,
  onSignUp,
  className = '',
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()
  const { user, isAuthenticated } = useAuth()

  const isTeacherOrAdmin = user?.role === 'TEACHER' || user?.role === 'ADMIN'
  const navLinks = links ?? (isTeacherOrAdmin ? TEACHER_NAV_LINKS : DEFAULT_NAV_LINKS)

  const handleSignUpClick = () => {
    if (onSignUp) {
      onSignUp()
    } else if (signUpHref) {
      navigate(signUpHref)
    }
  }

  const hasLinks = showLinks && navLinks.length > 0

  return (
    <header
      className={`w-full sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left: Pixel Art Cat Logo & Bold Pixel Text "CATABLOC" */}
          <Link
            to="/"
            className="flex items-center gap-3 hover:opacity-95 transition-opacity select-none group"
          >
            {logoSrc && (
              <img
                src={logoSrc}
                alt="Catabloc Logo"
                className="w-8 h-8 object-contain [image-rendering:pixelated] group-hover:scale-105 transition-transform"
              />
            )}
            <span className="font-retro font-bold text-lg md:text-xl tracking-wider uppercase text-black group-hover:text-brand-blue transition-colors">
              {brandName}
            </span>
          </Link>

          {/* Right: Navigation Links with Pixel Font & Theme Blue Hover Glow */}
          {hasLinks && (
            <nav className="hidden md:flex items-center gap-8 lg:gap-10">
              {navLinks.map((link) => (
                <NavbarLink
                  key={link.label}
                  link={link}
                  className="text-sm font-medium text-gray-800 hover:text-brand-blue transition-colors duration-200"
                  activeClassName="!text-brand-blue font-bold underline decoration-2 underline-offset-8"
                >
                  {link.label}
                </NavbarLink>
              ))}
            </nav>
          )}

          {/* CTA Button: Retro 3D Arcade Button Styled within Brand Theme Blue */}
          {isAuthenticated ? (
            <div className="hidden sm:flex items-center gap-3">
              {/* {isTeacherOrAdmin && (
                <Link
                  to="/create-game"
                  className="font-retro text-xs md:text-sm font-bold uppercase tracking-wider px-3.5 py-2 rounded-xs border-2 border-black bg-yellow-400 hover:bg-yellow-300 text-black shadow-[0_4px_0_#9a7300] active:translate-y-[2px] active:shadow-[0_1px_0_#9a7300] cursor-pointer transition-all duration-100 select-none flex items-center gap-1.5"
                >
                  <span>STUDIO</span>
                </Link>
              )} */}
              <Link
                to="/dashboard"
                className="font-retro text-xs md:text-sm font-bold uppercase tracking-wider px-4 py-2 rounded-xs border-2 border-black bg-brand-blue hover:bg-brand-blue-hover text-white shadow-[0_4px_0_#06006e] active:translate-y-[2px] active:shadow-[0_1px_0_#06006e] cursor-pointer transition-all duration-100 select-none flex items-center gap-2"
              >
                <span>{user?.username || 'DASHBOARD'}</span>
              </Link>
            </div>
          ) : (
            showSignUp && (
              <div className="hidden sm:flex items-center">
                <button
                  type="button"
                  onClick={handleSignUpClick}
                  className="font-retro text-xs md:text-sm font-bold uppercase tracking-wider px-5 py-2 rounded-xs border-2 border-black bg-brand-blue hover:bg-brand-blue-hover text-white shadow-[0_4px_0_#06006e] active:translate-y-[2px] active:shadow-[0_1px_0_#06006e] cursor-pointer transition-all duration-100 select-none"
                >
                  {signUpText}
                </button>
              </div>
            )
          )}

          {/* Mobile Actions / Hamburger */}
          {(showSignUp || hasLinks || isAuthenticated) && (
            <div className="flex items-center gap-3 sm:hidden">
              {isAuthenticated ? (
                <div className="flex items-center gap-2">
                  {isTeacherOrAdmin && (
                    <Link
                      to="/create-game"
                      className="font-retro text-[10px] font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-xs border-2 border-black bg-yellow-400 text-black shadow-[0_3px_0_#9a7300]"
                    >
                      STUDIO
                    </Link>
                  )}
                  <Link
                    to="/dashboard"
                    className="font-retro text-[10px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-xs border-2 border-black bg-brand-blue text-white shadow-[0_3px_0_#06006e]"
                  >
                    {user?.username || 'DASHBOARD'}
                  </Link>
                </div>
              ) : (
                showSignUp && (
                  <button
                    type="button"
                    onClick={handleSignUpClick}
                    className="font-retro text-[10px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-xs border-2 border-black bg-brand-blue hover:bg-brand-blue-hover text-white shadow-[0_3px_0_#06006e] active:translate-y-[1px] active:shadow-[0_1px_0_#06006e] cursor-pointer transition-all duration-100 select-none"
                  >
                    {signUpText}
                  </button>
                )
              )}
              {hasLinks && (
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="p-2 rounded-md text-black hover:bg-gray-100 border border-transparent focus:outline-none transition-colors"
                  aria-label="Toggle navigation menu"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    {mobileMenuOpen ? (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    ) : (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 6h16M4 12h16M4 18h16"
                      />
                    )}
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {hasLinks && mobileMenuOpen && (
        <div className="sm:hidden border-t border-gray-200 bg-white px-4 pt-3 pb-5 space-y-3">
          {navLinks.map((link) => (
            <NavbarLink
              key={link.label}
              link={link}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-sm font-medium text-gray-900 hover:text-brand-blue hover:bg-gray-100 transition-colors"
              activeClassName="bg-brand-peach !text-[#7a3b0c] font-bold"
            >
              {link.label}
            </NavbarLink>
          ))}
        </div>
      )}
    </header>
  )
}

function NavbarLink({ link, onClick, className, activeClassName, children }) {
  const { pathname, hash } = useLocation()

  if (link.href.startsWith('/') && !link.href.includes('#')) {
    return (
      <NavLink
        to={link.href}
        onClick={onClick}
        className={({ isActive }) => `${className} ${isActive ? activeClassName : ''}`}
      >
        {children}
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
        className={`${className} ${isActive ? activeClassName : ''}`}
      >
        {children}
      </a>
    )
  }

  return (
    <a href={link.href} onClick={onClick} className={className}>
      {children}
    </a>
  )
}
