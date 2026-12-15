import { useNavigate, useLocation, useParams } from 'react-router-dom'
import { Navbar, Footer } from '../components/layout'
import { Button, CatDialogue } from '../components/ui'
import { useAuth } from '../features/auth'
import catSilhouette from '../assets/cat-silhouette.png'

const ERROR_DETAILS = {
  404: {
    badge: 'SECTOR UNCHARTED',
    dialogue:
      "meow?! this coordinate fell into the null pointer abyss... let's warp back to safety! ( ; _ ; )/",
    status: 'LOST_IN_THE_VOID',
    description:
      'The requested block address could not be resolved in the Catabloc coordinate space. It may have moved, de-allocated, or never existed in memory.',
  },
  429: {
    badge: 'TRAFFIC JAM',
    dialogue: 'meow! too many requests at once. take a short break, then try again!',
    status: 'RATE_LIMITED',
    description: 'Too many requests were sent in a short time. Wait a moment before trying again.',
  },
}

/**
 * Error Page — Concept 1: "Lost in the Null Abyss"
 * Features a dark arcade aesthetic (#0D0D0D), glowing cobalt status header,
 * corrupted system diagnostic HUD, cat dialogue, and 3D warp buttons.
 */
export function ErrorPage({ statusCode: providedStatusCode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { statusCode: routeStatusCode } = useParams()
  const { isAuthenticated } = useAuth()
  const statusCode =
    providedStatusCode ?? routeStatusCode ?? location.state?.statusCode ?? 404
  const errorDetails = ERROR_DETAILS[statusCode] || {
    badge: 'SYSTEM ERROR',
    dialogue: "meow! something went wrong. let's get you somewhere safe.",
    status: 'REQUEST_FAILED',
    description: 'The request could not be completed.',
  }

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-sans flex flex-col justify-between relative overflow-hidden selection:bg-brand-blue selection:text-white">
      {/* Full-Screen Ambient Red Alert Emergency Flash Overlay */}
      <div
        className="fixed inset-0 pointer-events-none z-50 border-4 sm:border-[6px] border-red-600/35 shadow-[inset_0_0_60px_rgba(220,38,38,0.25)] sm:shadow-[inset_0_0_90px_rgba(220,38,38,0.35)] animate-pulse"
        aria-hidden="true"
      />

      {/* Top Navbar */}
      <Navbar />

      {/* Main Error Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12 z-10 w-full max-w-4xl mx-auto text-center">
        {/* Giant Glowing Status Display */}
        <div className="relative mb-6 sm:mb-8 select-none">
          <h1 className="font-retro text-7xl sm:text-9xl md:text-[10rem] font-bold tracking-widest text-brand-blue drop-shadow-[0_0_35px_rgba(12,2,221,0.7)] animate-pulse">
            {statusCode}
          </h1>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="font-retro text-[10px] sm:text-xs md:text-sm tracking-[0.25em] uppercase bg-black/90 px-4 py-1.5 border-2 border-brand-blue text-blue-300 rounded-xs shadow-[3px_3px_0px_#06006e]">
              {errorDetails.badge}
            </span>
          </div>
        </div>

        {/* Cat Avatar + Speech Dialogue Banner */}
        <div className="w-full max-w-xl bg-white text-black border-2 border-black rounded-xl p-5 sm:p-6 shadow-[6px_6px_0px_#000] mb-6 text-left">
          <CatDialogue message={errorDetails.dialogue} className="" />
        </div>

        {/* Corrupted Block Terminal Diagnostic */}
        <div className="w-full max-w-xl bg-[#141414] border-2 border-brand-blue/80 rounded-xl p-5 sm:p-6 text-left font-mono text-xs sm:text-sm shadow-[6px_6px_0px_#0C02DD] mb-8 space-y-2">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-2 font-retro text-[10px] sm:text-xs text-gray-400">
            <span className="text-red-400 font-bold tracking-wider">
              [ALERT] SYSTEM_DIAGNOSTIC
            </span>
            <span className="text-brand-blue">
              ERROR: {ERROR_DETAILS[statusCode] ? `0x${statusCode}` : `HTTP ${statusCode}`}
            </span>
          </div>
          <p className="text-gray-300">
            <span className="text-blue-400 font-bold">TARGET_URI:</span>{' '}
            <span className="text-yellow-400 break-all">{location.pathname}</span>
          </p>
          <p className="text-gray-300">
            <span className="text-blue-400 font-bold">STATUS:</span>{' '}
            <span className="text-red-400 font-bold uppercase">{errorDetails.status}</span>
          </p>
          <p className="text-gray-400 text-[11px] sm:text-xs pt-2 border-t border-gray-900 leading-relaxed font-sans">
            {errorDetails.description}
          </p>
        </div>

        {/* Tactile 3D Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full max-w-md">
          <Button
            variant="retro-3d"
            size="md"
            onClick={() => navigate(isAuthenticated ? '/levels' : '/')}
            className="w-full sm:w-auto uppercase text-xs sm:text-sm px-7 py-3"
          >
            {isAuthenticated ? 'WARP TO LEVELS' : 'WARP BACK HOME'}
          </Button>

          <Button
            variant="outline"
            size="md"
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto uppercase text-xs sm:text-sm px-7 py-3 bg-white text-black hover:bg-gray-100 border-2 border-black shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
          >
            GO BACK
          </Button>
        </div>
      </main>

      {/* Persistent Footer */}
      <Footer />

      {/* Decorative Bottom-Right Peeking Cat Ears Silhouette */}
      <div className="fixed bottom-0 right-0 pointer-events-none select-none z-0 flex items-end justify-end overflow-hidden opacity-25">
        <img
          src={catSilhouette}
          alt=""
          className="w-36 sm:w-48 md:w-56 lg:w-64 max-w-[28vw] max-h-[22vh] h-auto object-contain block"
        />
      </div>
    </div>
  )
}

export default ErrorPage
