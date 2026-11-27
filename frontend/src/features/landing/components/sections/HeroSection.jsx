import { Link } from 'react-router-dom'
import HeroGamePreview from '../home/HeroGamePreview'
import { primaryButton, secondaryButton } from '../home/buttonStyles'

/**
 * Homepage hero: pitch on the left, self-playing game preview on the right.
 * Stacks vertically below the `lg` breakpoint.
 *
 * @param {Object} props
 * @param {string} [props.startHref='/levels'] - Where "Start playing" goes
 * @param {string} [props.teacherHref='#teachers'] - Where "I'm a teacher" goes
 */
export default function HeroSection({ startHref = '/levels', teacherHref = '#teachers' }) {
  return (
    <section className="bg-pixel-grid">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-2 lg:gap-10 lg:px-8 lg:py-24">
        <div className="min-w-0">
          <p className="inline-block rounded-md border border-brand-orange/30 bg-brand-peach px-3 py-1 text-xs font-semibold text-[#7a3b0c]">
            Block-Based Coding for Beginners
          </p>

          <h1 className="mt-5 font-retro text-3xl leading-tight font-bold break-words text-black sm:text-4xl lg:text-5xl">
            Teach a cat to think in code.
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-gray-800">
            Stack commands, block by block, and press Run. Every level teaches a real idea: routes,
            sequencing, loops, and debugging — no typing required.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link to={startHref} className={primaryButton}>
              Start playing — it&apos;s free
            </Link>
            <a href={teacherHref} className={secondaryButton}>
              I&apos;m a teacher
            </a>
          </div>
        </div>

        <div className="flex justify-center pr-2 pb-2 lg:justify-end lg:pr-3">
          <HeroGamePreview />
        </div>
      </div>
    </section>
  )
}
