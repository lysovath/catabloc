import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth'
import catLogo from '../../assets/catabloc-logo.svg'

/**
 * Reusable Navbar component with dark theme (#0D0D0D),
 * glowing bottom border using the brand theme blue, pixel typography,
 * and 3D arcade CTA button anchored strictly within the theme color palette.
 */
export default function Navbar({
  links = [
    { label: 'Games', href: '/levels' },
    { label: 'Learn', href: '/#how-it-works' },
    { label: 'Classes', href: '/my-classes' },
    { label: 'About', href: '/#teachers' },
  ],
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

  const handleSignUpClick = () => {
    if (onSignUp) {
      onSignUp()
    } else if (signUpHref) {
      navigate(signUpHref)
    }
  }

  const hasLinks = showLinks && links && links.length > 0

  return (
    <header
      className={`bg-[#0D0D0D] text-white w-full sticky top-0 z-50 border-b border-brand-blue/60 shadow-[0_4px_20px_rgba(12,2,221,0.25)] ${className}`}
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
            <span className="font-retro font-bold text-lg md:text-xl tracking-wider uppercase text-white group-hover:text-blue-400 transition-colors group-hover:drop-shadow-[0_0_12px_rgba(12,2,221,0.7)]">
              {brandName}
            </span>
          </Link>

          {/* Right: Navigation Links with Pixel Font & Theme Blue Hover Glow */}
          {hasLinks && (
            <nav className="hidden md:flex items-center gap-8 lg:gap-10">
              {links.map((link) => (
                <NavbarLink
                  key={link.label}
                  link={link}
                  className="font-retro text-xs md:text-sm text-gray-300 hover:text-blue-400 tracking-wider transition-all duration-200 hover:drop-shadow-[0_0_10px_rgba(12,2,221,0.8)]"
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
                  className="p-2 rounded-xs text-gray-300 hover:text-blue-400 hover:bg-[#1a1a1a] border border-transparent hover:border-brand-blue/50 focus:outline-none transition-colors"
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
        <div className="sm:hidden border-t border-brand-blue/40 bg-[#0D0D0D] px-4 pt-3 pb-5 space-y-3">
          {links.map((link) => (
            <NavbarLink
              key={link.label}
              link={link}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-xs font-retro text-xs text-gray-300 hover:text-blue-400 hover:bg-[#171717] tracking-wider transition-colors"
            >
              {link.label}
            </NavbarLink>
          ))}
        </div>
      )}
    </header>
  )
}

function NavbarLink({ link, onClick, className, children }) {
  if (link.href.startsWith('/') && !link.href.includes('#')) {
    return (
      <Link to={link.href} onClick={onClick} className={className}>
        {children}
      </Link>
    )
  }

  return (
    <a href={link.href} onClick={onClick} className={className}>
      {children}
    </a>
  )
}
