import Button from '../ui/Button'
import catLogo from '../../assets/catabloc-logo.svg'

/**
 * Hero section component matching the Catabloc mockup
 *
 * @param {Object} props
 * @param {() => void} [props.onStartNow] - Click handler for Start Now CTA
 * @param {string} [props.logoSrc] - Optional hero image override
 * @param {string} [props.headlineLine1='Start'] - First headline line
 * @param {string} [props.headlineLine2='Your Learning Now'] - Second headline line
 * @param {string} [props.subtitle] - Subtitle description
 * @param {string} [props.className=''] - Additional class overrides
 */
export default function HeroSection({
  onStartNow,
  logoSrc = catLogo,
  headlineLine1 = 'Start',
  headlineLine2 = 'Your Learning Now',
  subtitle = 'explore the most fun game while learning the algorithm behind it.',
  className = '',
}) {
  return (
    <section className={`flex flex-col items-center justify-center text-center px-4 py-12 md:py-20 max-w-4xl mx-auto ${className}`}>
      {/* Pixel Cat Avatar */}
      <div className="mb-6 select-none transition-transform hover:scale-105 duration-200">
        <img
          src={logoSrc}
          alt="Catabloc Character"
          className="w-28 h-28 md:w-36 md:h-36 object-contain mx-auto [image-rendering:pixelated]"
        />
      </div>

      {/* Hero Headings */}
      <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-black leading-tight md:leading-none mb-4 font-sans">
        {headlineLine1}
        <span className="block mt-1">{headlineLine2}</span>
      </h1>

      {/* Hero Subtitle */}
      <p className="text-base sm:text-lg md:text-xl text-gray-800 lowercase tracking-normal max-w-xl mx-auto mb-10 font-sans">
        {subtitle}
      </p>

      {/* 3D Retro CTA Button */}
      <div className="mb-4">
        <Button
          variant="retro-3d"
          size="lg"
          onClick={onStartNow}
        >
          Start Now
        </Button>
      </div>
    </section>
  )
}
