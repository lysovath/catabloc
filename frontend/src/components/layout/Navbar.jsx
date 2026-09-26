import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../ui/Button'
import catLogo from '../../assets/catabloc-logo.svg'

/**
 * Reusable Navbar component matching the Catabloc mockup
 *
 * @param {Object} props
 * @param {Array<{ label: string, href: string }>} [props.links] - Navigation links
 * @param {string} [props.brandName='CATABLOC'] - Brand title
 * @param {string} [props.logoSrc] - Optional logo override
 * @param {string} [props.signUpText='sign up'] - Sign up button label
 * @param {string} [props.signUpHref='/signup'] - Route for sign up button
 * @param {() => void} [props.onSignUp] - Optional click handler for sign up button
 * @param {string} [props.className=''] - Additional class overrides
 */
export default function Navbar({
  links = [
    { label: 'learn', href: '#learn' },
    { label: 'class', href: '#class' },
  ],
  brandName = 'CATABLOC',
  logoSrc = catLogo,
  signUpText = 'sign up',
  signUpHref = '/signup',
  onSignUp,
  className = '',
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()

  const handleSignUpClick = () => {
    if (onSignUp) {
      onSignUp()
    } else if (signUpHref) {
      navigate(signUpHref)
    }
  }

  return (
    <header className={`bg-black text-white w-full sticky top-0 z-50 ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Title */}
          <Link
            to="/"
            className="flex items-center gap-2.5 hover:opacity-90 transition-opacity select-none group"
          >
            {logoSrc && (
              <img
                src={logoSrc}
                alt="Catabloc Logo"
                className="w-8 h-8 object-contain [image-rendering:pixelated] group-hover:scale-105 transition-transform"
              />
            )}
            <span className="font-black text-lg tracking-wider uppercase font-sans">
              {brandName}
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-10">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-gray-200 hover:text-white font-sans text-sm lowercase tracking-wide transition-colors hover:underline underline-offset-4 decoration-2 decoration-brand-blue"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop CTA Button */}
          <div className="hidden sm:flex items-center">
            <Button
              variant="pill"
              size="sm"
              onClick={handleSignUpClick}
              className="lowercase font-retro text-xs px-5 py-1.5"
            >
              {signUpText}
            </Button>
          </div>

          {/* Mobile Hamburger / Menu toggle */}
          <div className="flex items-center gap-3 sm:hidden">
            <Button
              variant="pill"
              size="sm"
              onClick={handleSignUpClick}
              className="lowercase font-retro text-[10px] px-3 py-1"
            >
              {signUpText}
            </Button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-gray-400 hover:text-white hover:bg-neutral-900 focus:outline-none"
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
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-neutral-800 bg-neutral-950 px-4 pt-3 pb-4 space-y-2">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2 rounded-md text-base font-sans text-gray-300 hover:text-white hover:bg-neutral-900 lowercase"
            >
              {link.label}
            </a>
          ))}
        </div>
      )}
    </header>
  )
}
