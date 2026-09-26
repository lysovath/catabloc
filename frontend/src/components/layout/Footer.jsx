import catLogo from '../../assets/catabloc-logo.svg'

/**
 * Reusable Footer component matching the Catabloc mockup
 *
 * @param {Object} props
 * @param {string} [props.brandName='CATABLOC'] - Brand name
 * @param {string} [props.logoSrc] - Logo image source
 * @param {Array<{ title: string, links: Array<{ label: string, href: string, external?: boolean }> }>} [props.columns] - Footer column data
 * @param {string} [props.copyrightText] - Custom copyright text
 * @param {string} [props.className=''] - Additional classes
 */
export default function Footer({
  brandName = 'CATABLOC',
  logoSrc = catLogo,
  columns = [
    {
      title: 'COMPANY',
      links: [
        { label: 'About', href: '#about' },
        { label: 'Class', href: '#class' },
        { label: 'Help Center', href: '#help' },
      ],
    },
    {
      title: 'PRACTICE',
      links: [
        { label: 'Challenges', href: '#challenges' },
        { label: 'Playground', href: '#playground' },
      ],
    },
    {
      title: 'LEARN MORE',
      links: [
        { label: 'w3school', href: 'https://www.w3schools.com', external: true },
        { label: 'codedex', href: 'https://www.codedex.io', external: true },
        { label: 'programiz', href: 'https://www.programiz.com', external: true },
        { label: 'geeksforgeeks', href: 'https://www.geeksforgeeks.org', external: true },
      ],
    },
  ],
  copyrightText = `© ${new Date().getFullYear()} CATABLOC. All rights reserved.`,
  className = '',
}) {
  return (
    <footer className={`bg-black text-white w-full border-t border-neutral-900 ${className}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 lg:gap-12">
          {/* Brand & Logo column */}
          <div className="md:col-span-2 space-y-4">
            <a
              href="/"
              className="inline-flex items-center gap-3 hover:opacity-90 transition-opacity select-none group"
            >
              {logoSrc && (
                <img
                  src={logoSrc}
                  alt={`${brandName} Logo`}
                  className="w-9 h-9 object-contain [image-rendering:pixelated] group-hover:scale-105 transition-transform"
                />
              )}
              <span className="font-black text-xl tracking-wider uppercase font-sans">
                {brandName}
              </span>
            </a>
            <p className="text-xs text-gray-400 font-sans max-w-sm leading-relaxed">
              Explore the most fun gamified coding challenges while learning algorithms and computer science fundamentals.
            </p>
          </div>

          {/* Navigation link columns */}
          <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {columns.map((column) => (
              <div key={column.title} className="space-y-4">
                <h3 className="font-bold text-xs uppercase tracking-widest text-gray-400 font-sans">
                  {column.title}
                </h3>
                <ul className="space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        target={link.external ? '_blank' : undefined}
                        rel={link.external ? 'noopener noreferrer' : undefined}
                        className="text-sm font-medium text-gray-300 hover:text-white transition-colors duration-150 font-sans hover:underline underline-offset-4 decoration-1 decoration-brand-blue"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Bar: Copyright & Disclaimer */}
        <div className="mt-12 pt-8 border-t border-neutral-900/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-400 font-sans">
          <p>{copyrightText}</p>
          <p className="text-gray-400">
            Designed for gamified learning. Happy coding!
          </p>
        </div>
      </div>
    </footer>
  )
}
