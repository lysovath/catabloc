import { PREVIEW_LEVEL, PREVIEW_ROUTE } from './previewLevel'
import { PixelCat, PixelMouse } from './PixelSprite'
import { useCatRoute } from '../../../../hooks/useCatRoute'
import { usePrefersReducedMotion } from '../../../../hooks/usePrefersReducedMotion'
import { keyboardFocus } from './buttonStyles'

const MOVE_MS = 450
const EASING = 'cubic-bezier(0.4, 0, 0.2, 1)'

// Horizontal moves are blue, vertical moves are orange (as in the design)
const BLOCK_COLORS = {
  right: 'bg-[#1a1ad1]',
  left: 'bg-[#1a1ad1]',
  down: 'bg-brand-orange',
  up: 'bg-brand-orange',
}

function CommandBlock({ command, state }) {
  const stateClasses = {
    active: 'ring-2 ring-offset-2 ring-black -translate-y-0.5',
    done: '',
    pending: 'opacity-60',
  }

  return (
    <li
      aria-current={state === 'active' ? 'step' : undefined}
      className={`rounded-sm border border-black px-2 py-1 font-retro text-[10px] leading-none text-white transition sm:text-xs ${BLOCK_COLORS[command.dir]} ${stateClasses[state]}`}
    >
      move {command.dir} ×{command.count}
    </li>
  )
}

/**
 * Miniature, self-playing version of the Purrfect Pathing game.
 *
 * Board geometry: cells are CSS-grid squares; the cat is an absolutely
 * positioned overlay whose left/top are computed from the same cell + gap math,
 * so it stays locked to the grid at every screen size.
 */
export default function HeroGamePreview({ className = '' }) {
  const { title, levelNumber, totalLevels, rows, cols, program } = PREVIEW_LEVEL
  const { path, stepCommand, goal } = PREVIEW_ROUTE

  const reducedMotion = usePrefersReducedMotion()
  const { stepIndex, status, replay } = useCatRoute({
    stepCount: path.length,
    autoplay: !reducedMotion,
  })

  const cat = path[stepIndex]
  const isSuccess = status === 'success'
  const activeCommand = stepCommand[stepIndex]
  const routeCells = new Set(path.slice(0, -1).map(({ row, col }) => `${row},${col}`))
  const totalMoves = path.length - 1

  const cellWidth = `((100% - ${cols - 1} * var(--gap)) / ${cols})`
  const cellHeight = `((100% - ${rows - 1} * var(--gap)) / ${rows})`

  const getBlockState = (index) => {
    if (status === 'idle') return 'done'
    if (isSuccess) return 'done'
    if (index === activeCommand) return 'active'
    return index < activeCommand ? 'done' : 'pending'
  }

  const cells = []
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const isGoal = row === goal.row && col === goal.col
      const isRoute = routeCells.has(`${row},${col}`)
      const background = isGoal ? 'bg-brand-peach' : isRoute ? 'bg-brand-pink' : 'bg-[#fff]'

      cells.push(
        <div
          key={`${row}-${col}`}
          className={`relative flex aspect-square items-center justify-center rounded-[3px] ${background}`}
        >
          {isGoal && (
            <PixelMouse
              className={`h-[72%] w-[72%] transition-transform duration-500 ${
                isSuccess ? 'translate-x-[28%] translate-y-[28%] scale-50' : ''
              }`}
            />
          )}
        </div>,
      )
    }
  }

  return (
    <section
      aria-label="Animated preview of the Purrfect Pathing game"
      className={`relative w-full max-w-[560px] ${className}`}
    >
      <div className="rounded-2xl border-2 border-black bg-white p-3 shadow-[8px_8px_0_#000] sm:p-5 sm:shadow-[10px_10px_0_#000]">
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-retro text-xs font-bold text-black sm:text-sm">{title}</h2>
          <span className="rounded-md border border-gray-300 bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-700 sm:text-xs">
            Level {levelNumber} of {totalLevels}
          </span>
        </div>

        {/* Board */}
        <div className="rounded-lg bg-[#d6d6d6] p-1.5 sm:p-2">
          <div className="relative [--gap:0.3rem] sm:[--gap:0.5rem]">
            <div
              className="grid"
              style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 'var(--gap)' }}
            >
              {cells}
            </div>

            {/* Cat overlay: sits exactly over the cell at (row, col) */}
            <div
              className="pointer-events-none absolute flex items-center justify-center"
              style={{
                width: `calc${cellWidth}`,
                height: `calc${cellHeight}`,
                left: `calc(${cat.col} * (${cellWidth} + var(--gap)))`,
                top: `calc(${cat.row} * (${cellHeight} + var(--gap)))`,
                transition: reducedMotion
                  ? 'none'
                  : `left ${MOVE_MS}ms ${EASING}, top ${MOVE_MS}ms ${EASING}`,
              }}
            >
              <div
                key={isSuccess ? 'cheer' : stepIndex}
                className={`flex h-full w-full items-center justify-center ${
                  isSuccess ? 'cat-cheer' : stepIndex > 0 ? 'cat-hop' : ''
                }`}
              >
                <PixelCat label="Cat" className="h-[82%] w-[82%]" />
              </div>
            </div>

            {/* Success sparkles around the goal cell */}
            {isSuccess && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute flex items-center justify-center text-lg text-brand-orange sm:text-2xl"
                style={{
                  width: `calc${cellWidth}`,
                  height: `calc${cellHeight}`,
                  left: `calc(${goal.col} * (${cellWidth} + var(--gap)))`,
                  top: `calc(${goal.row} * (${cellHeight} + var(--gap)))`,
                }}
              >
                <span className="sparkle absolute -top-1 -left-1">✦</span>
                <span className="sparkle absolute -top-2 right-0 [animation-delay:150ms]">✦</span>
                <span className="sparkle absolute -bottom-1 left-0 [animation-delay:300ms]">✦</span>
              </div>
            )}

            {/* Success banner */}
            <div role="status" className="absolute inset-x-0 bottom-2 flex justify-center">
              {isSuccess && (
                <span className="banner-pop rounded-lg border-2 border-black bg-[#fff] px-3 py-1 font-retro text-xs font-bold text-black shadow-[3px_3px_0_#000] sm:text-sm">
                  Level complete!
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Program */}
        <div className="mt-4 flex items-center justify-between gap-2">
          <h3 className="text-[10px] font-bold tracking-wider text-gray-600 uppercase sm:text-xs">
            Your program
          </h3>
          <button
            type="button"
            onClick={replay}
            className={`rounded-md border border-black bg-white px-2.5 py-1 text-[11px] font-bold text-black transition hover:bg-gray-100 sm:text-xs ${keyboardFocus}`}
          >
            {status === 'idle' ? '▶ Run' : '↻ Replay'}
          </button>
        </div>
        <ol aria-label="Program" className="mt-2 flex flex-wrap gap-2">
          {program.map((command, index) => (
            <CommandBlock
              key={`${command.dir}-${index}`}
              command={command}
              state={getBlockState(index)}
            />
          ))}
        </ol>
        <p className="mt-3 text-[11px] text-gray-600 sm:text-xs">
          {program.length} blocks, {totalMoves} moves
          {isSuccess ? ', mouse caught.' : ', one hungry cat.'}
        </p>
      </div>
    </section>
  )
}
