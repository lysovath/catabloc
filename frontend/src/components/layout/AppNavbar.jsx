import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth'
import { useLogoutMutation } from '../../services/api'
import { PixelCat } from '../../features/landing/components/home/PixelSprite'
import { keyboardFocus } from '../../features/landing/components/home/buttonStyles'
import { CloseIcon, MenuIcon } from '../teacher/icons'

// links: [{ label, to, end? }]. `to: null` = page not built yet, shown greyed out.
function NavItem({ link, onClick, mobile = false }) {
  const shape = mobile
    ? 'block rounded-md px-3 py-2.5 text-base'
    : 'rounded-lg px-6 py-2.5 text-lg'

  if (!link.to) {
    return (
      <span title="Coming soon" className={`${shape} cursor-default text-gray-400`}>
        {link.label}
      </span>
    )
  }

  return (
    <NavLink
      to={link.to}
      end={link.end}
      onClick={onClick}
      className={({ isActive }) =>
        `${shape} ${keyboardFocus} transition-colors ${
          isActive ? 'bg-[#c9c7fb] text-brand-blue' : 'text-gray-800 hover:text-brand-blue'
        }`
      }
    >
      {link.label}
    </NavLink>
  )
}

function ProfileMenu({ user }) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()
  const [logout, { isLoading }] = useLogoutMutation()
  const name = user?.username || 'Account'

  useEffect(() => {
    if (!open) return undefined
    const close = (e) => {
      if (e.type === 'keydown' ? e.key === 'Escape' : !menuRef.current?.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const handleSignOut = async () => {
    await logout()
    navigate('/signin')
  }

  return (
    <div className="relative" ref={menuRef}>
      {/* Guess: the Figma doesn't show what the profile pill does, so it opens a Sign out menu. */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex items-center gap-2 rounded-full border-2 border-gray-300 bg-white py-1 pr-4 pl-1 text-lg text-black hover:border-gray-400 cursor-pointer ${keyboardFocus}`}
      >
        <span
          className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-pink font-retro text-base text-black"
          aria-hidden="true"
        >
          {name.charAt(0).toUpperCase()}
        </span>
        <span className="max-w-40 truncate">{name}</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-44 rounded-lg border-2 border-black bg-white p-1 shadow-[4px_4px_0px_#000]"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={isLoading}
            className="w-full rounded-md px-3 py-2 text-left text-sm font-semibold text-black hover:bg-gray-100 disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? 'Signing out…' : 'Sign out'}
          </button>
        </div>
      )}
    </div>
  )
}

export default function AppNavbar({ links = [], homeHref = '/' }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user } = useAuth()
  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-12">
        <RouterLink to={homeHref} onClick={closeMenu} className={`flex items-center gap-2.5 select-none ${keyboardFocus}`}>
          <PixelCat className="h-10 w-10" />
          <span className="font-retro text-xl font-bold tracking-wider text-black">CATABLOC</span>
        </RouterLink>

        <nav aria-label="Main" className="hidden items-center gap-2 md:flex">
          {links.map((link) => (
            <NavItem key={link.label} link={link} />
          ))}
        </nav>

        <div className="hidden md:block">
          <ProfileMenu user={user} />
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={menuOpen}
          aria-controls="app-mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className={`rounded-md p-2 text-black hover:bg-gray-100 md:hidden ${keyboardFocus}`}
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      {menuOpen && (
        <div id="app-mobile-menu" className="border-t border-gray-200 bg-white px-4 pt-3 pb-5 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {links.map((link) => (
              <NavItem key={link.label} link={link} onClick={closeMenu} mobile />
            ))}
          </nav>
          <div className="mt-3 px-3">
            <ProfileMenu user={user} />
          </div>
        </div>
      )}
    </header>
  )
}