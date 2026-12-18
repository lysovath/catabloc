import { useCallback, useEffect, useState } from 'react'
import catSprite from '../../../assets/catabloc-logo.svg'

const STORAGE_KEY = 'catabloc_game_walkthrough_seen_v1'

const STEPS = [
  {
    eyebrow: 'STEP 1',
    title: 'READ THE MISSION',
    description:
      'Study the grid, obstacles, collectibles, and goal tile. Your mission card shows the exact objective and the block limit.',
    icon: '🎯',
  },
  {
    eyebrow: 'STEP 2',
    title: 'CHOOSE YOUR BLOCKS',
    description:
      'Use the Block Toolbox to add actions, loops, and conditionals. Click a block to append it, or drag it into the workspace.',
    icon: '🧱',
  },
  {
    eyebrow: 'STEP 3',
    title: 'BUILD A PROGRAM',
    description:
      'Arrange blocks in the Code Workspace. Use nested loops and if-block branches when the level requires more advanced logic.',
    icon: '⌨',
  },
  {
    eyebrow: 'STEP 4',
    title: 'TEST THE PROGRAM',
    description:
      'Press RUN CODE to execute your program. Use STEP to advance one action at a time, or RESET to return the cat to the start.',
    icon: '▶',
  },
]

export default function GameWalkthrough() {
  const [isOpen, setIsOpen] = useState(() => {
    try {
      return !window.localStorage.getItem(STORAGE_KEY)
    } catch {
      return true
    }
  })
  const [stepIndex, setStepIndex] = useState(0)

  const closeWalkthrough = useCallback(() => {
    setIsOpen(false)
    setStepIndex(0)
    try {
      window.localStorage.setItem(STORAGE_KEY, 'true')
    } catch {
      // The walkthrough still closes if browser storage is unavailable.
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeWalkthrough()
      if (event.key === 'ArrowRight') {
        setStepIndex((current) => Math.min(current + 1, STEPS.length - 1))
      }
      if (event.key === 'ArrowLeft') {
        setStepIndex((current) => Math.max(current - 1, 0))
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, closeWalkthrough])

  const openWalkthrough = () => {
    setStepIndex(0)
    setIsOpen(true)
  }

  const step = STEPS[stepIndex]
  const isLastStep = stepIndex === STEPS.length - 1

  return (
    <>
      <button
        type="button"
        onClick={openWalkthrough}
        className="fixed bottom-4 left-4 z-[60] flex h-12 items-center gap-2 rounded-full border-2 border-black bg-white px-3 text-black shadow-[3px_3px_0_#000] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-none"
        aria-label="Open how to play instructions"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-pink text-lg">?</span>
        <span className="hidden font-retro text-[10px] font-bold sm:inline">HOW TO PLAY</span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-walkthrough-title"
        >
          <div
            className="absolute inset-0"
            onClick={closeWalkthrough}
            aria-hidden="true"
          />

          <section className="relative w-full max-w-lg overflow-hidden rounded-xl border-4 border-black bg-white text-black shadow-[8px_8px_0_#000]">
            <div className="flex items-center justify-between border-b-2 border-black bg-brand-pink px-4 py-3">
              <div className="flex items-center gap-2">
                <img src={catSprite} alt="" className="h-9 w-9 object-contain" />
                <div>
                  <div className="font-retro text-[9px] font-bold text-brand-blue">{step.eyebrow}</div>
                  <h2 className="font-retro text-sm font-bold">HOW TO PLAY</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={closeWalkthrough}
                aria-label="Close walkthrough"
                className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-black bg-white text-sm font-bold hover:bg-gray-100"
              >
                ✕
              </button>
            </div>

            <div className="px-5 py-6 sm:px-7" aria-live="polite">
              <div className="mb-5 flex justify-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-2xl border-3 border-black bg-yellow-300 text-5xl shadow-[5px_5px_0_#000]">
                  {step.icon}
                </div>
              </div>

              <h3
                id="game-walkthrough-title"
                className="text-center font-retro text-base font-bold leading-tight sm:text-lg"
              >
                {step.title}
              </h3>
              <p className="mx-auto mt-3 max-w-md text-center text-sm leading-6 text-gray-600">
                {step.description}
              </p>

              <div className="mt-5 flex items-center justify-center gap-2" aria-label={`Step ${stepIndex + 1} of ${STEPS.length}`}>
                {STEPS.map((item, index) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => setStepIndex(index)}
                    aria-label={`Go to step ${index + 1}`}
                    aria-current={index === stepIndex ? 'step' : undefined}
                    className={`h-2.5 rounded-full border border-black transition-all ${
                      index === stepIndex
                        ? 'w-8 bg-brand-blue'
                        : 'w-2.5 bg-gray-300 hover:bg-gray-400'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setStepIndex((current) => Math.max(current - 1, 0))}
                  disabled={stepIndex === 0}
                  className="rounded-lg border-2 border-black bg-white px-4 py-3 font-retro text-xs font-bold shadow-[3px_3px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← BACK
                </button>
                {isLastStep ? (
                  <button
                    type="button"
                    onClick={closeWalkthrough}
                    className="rounded-lg border-2 border-black bg-emerald-600 px-4 py-3 font-retro text-xs font-bold text-white shadow-[3px_3px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                  >
                    START PLAYING
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStepIndex((current) => Math.min(current + 1, STEPS.length - 1))}
                    className="rounded-lg border-2 border-black bg-brand-blue px-4 py-3 font-retro text-xs font-bold text-white shadow-[3px_3px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                  >
                    NEXT →
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  )
}
