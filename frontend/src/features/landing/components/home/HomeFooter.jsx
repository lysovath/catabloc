import { Link } from 'react-router-dom'
import { PixelCat } from './PixelSprite'
import { keyboardFocus } from './buttonStyles'

// kind: 'internal' = existing route, 'external' = outside site,
// 'soon' = page doesn't exist yet, so it is shown but not linked.
const COLUMNS = [
  {
    title: 'About',
    links: [
      { label: 'About Us', kind: 'internal', href: '/about' },
      { label: 'Community', kind: 'soon' },
      { label: 'Help Center', kind: 'soon' },
    ],
  },
  {
    title: 'Practice',
    links: [
      { label: 'Challenge', kind: 'internal', href: '/levels' },
      { label: 'More coming soon', kind: 'soon' },
    ],
  },
  {
    title: 'Learn More',
    links: [
      { label: 'GeeksforGeeks', kind: 'external', href: 'https://www.geeksforgeeks.org' },
      { label: 'Programiz', kind: 'external', href: 'https://www.programiz.com' },
      { label: 'W3Schools', kind: 'external', href: 'https://www.w3schools.com' },
      { label: 'Codedex', kind: 'external', href: 'https://www.codedex.io' },
    ],
  },
]

const linkClass = `text-sm font-semibold text-white hover:underline underline-offset-4 ${keyboardFocus} focus-visible:outline-white`

function FooterLink({ link }) {
  if (link.kind === 'soon') {
    return (
      <span title="Coming soon" className="cursor-default text-sm font-semibold text-white/50">
        {link.label}
      </span>
    )
  }
  if (link.kind === 'external') {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {link.label}
      </a>
    )
  }
  return (
    <Link to={link.href} className={linkClass}>
      {link.label}
    </Link>
  )
}

export default function HomeFooter() {
  return (
    <footer id="site-footer" className="bg-black text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <Link to="/" className={`inline-flex items-center gap-3 ${keyboardFocus} focus-visible:outline-white`}>
          <PixelCat className="h-9 w-9" />
          <span className="font-retro text-base font-bold tracking-wider">CATABLOC</span>
        </Link>

        <div className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {COLUMNS.map((column) => (
            <div key={column.title} className="last:col-span-2 sm:last:col-span-1">
              <h3 className="text-sm text-white/70">{column.title}</h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <FooterLink link={link} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="mt-12 border-t border-white/15 pt-6 text-xs text-white/60">
          © {new Date().getFullYear()} CATABLOC. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
