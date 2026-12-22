/**
 * GameHUD Component
 * Top status bar with level info, inventory chips, and playback controls.
 */
export default function GameHUD({
  level,
  simulationState = 'IDLE', // 'IDLE' | 'RUNNING' | 'PAUSED' | 'FINISHED' | 'FAILED'
  inventory = [],
  speed = 1,
  currentStep = 0,
  totalSteps = 0,
  onBack,
  onRun,
  onPause,
  onResume,
  onStep,
  onReset,
  onChangeSpeed,
  disabled = false,
  className = '',
}) {
  const isRunning = simulationState === 'RUNNING'
  const isPaused = simulationState === 'PAUSED'
  const isOver = simulationState === 'FINISHED' || simulationState === 'FAILED'

  return (
    <div
      className={`bg-white dark:bg-gray-900 border-2 border-black rounded-lg shadow-[4px_4px_0px_#000] p-3 flex items-center justify-between flex-wrap gap-3 select-none ${className}`}
    >
      {/* Left: Level Title & Chapter Info */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to level selection"
          title="Back to levels"
          className="shrink-0 px-2.5 py-2 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 text-black border-2 border-black rounded-md font-retro text-xs font-bold shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
        >
          ← LEVELS
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-retro text-sm md:text-base font-bold text-black dark:text-white tracking-wide">
              {level?.title || 'Game Level'}
            </h1>
            {level?.difficulty && (
              <span className="px-2 py-0.5 rounded text-[10px] font-retro font-bold border border-black bg-yellow-300 text-black shadow-[1px_1px_0px_#000]">
                {level.difficulty}
              </span>
            )}
          </div>
          <div className="text-xs text-gray-500 font-sans flex items-center gap-2 mt-0.5">
            <span>{level?.chapter?.title || 'Chapter 1: Forest of Logic'}</span>
            <span>•</span>
            <span>Reward: +{level?.rewardXp || 100} XP</span>
          </div>
        </div>
      </div>

      {/* Center: Live Inventory Drawer */}
      <div className="flex items-center gap-1.5 px-3 py-1 bg-gray-100 dark:bg-gray-800 border-2 border-black rounded-md shadow-inner min-h-[36px]">
        <span className="text-[10px] font-retro font-bold text-gray-500 mr-1 uppercase">
          Pack:
        </span>
        {inventory.length === 0 ? (
          <span className="text-xs text-gray-400 font-mono italic">Empty</span>
        ) : (
          inventory.map((item, idx) => (
            <div
              key={`${item}-${idx}`}
              className="px-2 py-0.5 bg-yellow-200 border border-black rounded text-[10px] font-retro font-bold text-black flex items-center gap-1 shadow-[1px_1px_0px_#000] animate-bounce"
            >
              <span>{item.startsWith('KEY') ? '🔑' : '🪙'}</span>
              <span>{item}</span>
            </div>
          ))
        )}
      </div>

      {/* Right: Simulation Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Step Counter */}
        {totalSteps > 0 && (
          <div className="px-2 py-1 bg-black text-white font-mono text-xs font-bold rounded border border-black">
            Step: {currentStep} / {totalSteps}
          </div>
        )}

        {/* Speed Toggle */}
        <div className="flex items-center border border-black rounded overflow-hidden shadow-[2px_2px_0px_#000]">
          {[1, 2, 4].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onChangeSpeed?.(s)}
              className={`px-2 py-1 text-xs font-mono font-bold transition-colors cursor-pointer ${
                speed === s
                  ? 'bg-brand-blue text-white'
                  : 'bg-white text-black hover:bg-gray-200'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Step Button */}
        <button
          type="button"
          disabled={isRunning || isOver || disabled}
          onClick={onStep}
          title="Step forward one trace"
          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 text-black border-2 border-black rounded-md font-retro text-xs font-bold shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          ⏭ STEP
        </button>

        {/* Primary Run / Pause / Resume / Reset Button */}
        {isRunning ? (
          <button
            type="button"
            onClick={onPause}
            className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white border-2 border-black rounded-md font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
          >
            ⏸ PAUSE
          </button>
        ) : isPaused ? (
          <button
            type="button"
            onClick={onResume}
            className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white border-2 border-black rounded-md font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
          >
            ▶ RESUME
          </button>
        ) : isOver ? (
          <button
            type="button"
            onClick={onReset}
            className="px-5 py-1.5 bg-brand-blue hover:bg-brand-blue-hover active:bg-brand-blue-shadow text-white border-2 border-black rounded-md font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer"
          >
            ↺ RESET
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={onRun}
            className="px-5 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white border-2 border-black rounded-md font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ▶ RUN CODE
          </button>
        )}

        {/* Explicit Reset Button when not over */}
        {!isOver && simulationState !== 'IDLE' && (
          <button
            type="button"
            onClick={onReset}
            title="Reset to start position"
            className="px-3 py-1.5 bg-gray-100 hover:bg-rose-100 text-gray-700 hover:text-rose-700 border-2 border-black rounded-md font-retro text-xs font-bold shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
          >
            ↺
          </button>
        )}
      </div>
    </div>
  )
}
