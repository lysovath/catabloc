import starActive from '../../assets/star/activate.png'
import starDeactive from '../../assets/star/deactivate.png'

/**
 * LevelSuccessModal Component
 * 3D arcade victory popup celebrating level completion with pixel art stars,
 * XP reward, next level CTA, and back to dashboard navigation.
 */
export default function LevelSuccessModal({
  isOpen = false,
  stars = 3,
  xpAwarded = 100,
  stepsTaken = 0,
  blocksUsed = 0,
  targetBlocks = 5,
  nextLevelId = null,
  onReplay,
  onNextLevel,
  onDashboard,
  dashboardLabel = 'DASHBOARD',
  isGuest = false,
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs select-none animate-fadeIn">
      <div className="relative w-full max-w-md bg-white dark:bg-gray-900 border-4 border-black rounded-xl shadow-[8px_8px_0px_#000] p-6 text-center overflow-hidden">
        {/* Confetti / Sparkle background aura */}
        <div className="absolute -top-12 -left-12 w-32 h-32 bg-yellow-300 rounded-full filter blur-2xl opacity-40 pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-brand-blue rounded-full filter blur-2xl opacity-30 pointer-events-none" />

        {/* Victory Header */}
        <div className="mb-3">
          <span className="text-4xl filter drop-shadow animate-bounce inline-block">
            🏆
          </span>
          <h2 className="font-retro text-xl md:text-2xl font-bold tracking-wider text-black dark:text-white mt-1">
            LEVEL CLEARED!
          </h2>
          <p className="text-xs text-gray-500 font-sans mt-0.5">
            Mission accomplished! Excellent programming!
          </p>
        </div>

        {/* 3-Star Rating Display with Pixel Art Assets */}
        <div className="flex items-center justify-center gap-4 my-4 py-3 bg-yellow-50 dark:bg-black/40 border-2 border-black rounded-lg shadow-inner">
          {[1, 2, 3].map((starNum) => {
            const isEarned = starNum <= stars
            return (
              <div
                key={starNum}
                className={`transition-all transform duration-300 ${
                  isEarned
                    ? 'scale-110 filter drop-shadow-[0_4px_6px_rgba(234,179,8,0.7)] animate-bounce'
                    : 'scale-90 opacity-40 filter grayscale'
                }`}
                style={{ animationDelay: `${starNum * 180}ms` }}
              >
                <img
                  src={isEarned ? starActive : starDeactive}
                  alt={isEarned ? 'Star Earned' : 'Star Missed'}
                  className="w-14 h-14 [image-rendering:pixelated] select-none"
                  draggable={false}
                />
              </div>
            )
          })}
        </div>

        {/* Guest Progress Notice */}
        {isGuest && (
          <div className="my-2.5 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/40 border border-brand-blue/30 rounded-lg text-[11px] text-brand-blue flex items-center justify-center gap-1.5 font-mono">
            <span>💾</span>
            <span>Playing as Guest • Stars saved to browser!</span>
          </div>
        )}

        {/* Stats Summary Grid */}
        <div className="grid grid-cols-3 gap-2 my-4 text-left">
          <div className="bg-gray-100 dark:bg-gray-800 p-2.5 rounded-md border border-black text-center">
            <div className="text-[10px] font-retro text-gray-500 uppercase">XP Earned</div>
            <div className="font-retro text-sm font-bold text-emerald-600 mt-0.5">
              +{xpAwarded}
            </div>
          </div>
          <div className="bg-gray-100 dark:bg-gray-800 p-2.5 rounded-md border border-black text-center">
            <div className="text-[10px] font-retro text-gray-500 uppercase">Blocks Used</div>
            <div
              className={`font-mono text-sm font-bold mt-0.5 ${
                blocksUsed <= targetBlocks ? 'text-emerald-600' : 'text-amber-600'
              }`}
            >
              {blocksUsed} / {targetBlocks}
            </div>
          </div>
          <div className="bg-gray-100 dark:bg-gray-800 p-2.5 rounded-md border border-black text-center">
            <div className="text-[10px] font-retro text-gray-500 uppercase">Steps Taken</div>
            <div className="font-mono text-sm font-bold text-gray-800 dark:text-gray-200 mt-0.5">
              {stepsTaken}
            </div>
          </div>
        </div>

        {/* Actions CTA: 2-Tier Neo-Brutalist Layout */}
        <div className="flex flex-col gap-2.5 mt-5">
          {/* Primary Top Action */}
          {nextLevelId ? (
            <button
              type="button"
              onClick={() => onNextLevel?.(nextLevelId)}
              className="w-full py-3 px-4 bg-brand-blue hover:bg-brand-blue-hover text-white border-2 border-black rounded-lg font-retro text-xs sm:text-sm font-bold shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              <span>NEXT LEVEL</span>
              <span>▶</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onDashboard}
              className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white border-2 border-black rounded-lg font-retro text-xs sm:text-sm font-bold shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer transition-all flex items-center justify-center gap-2"
            >
              <span>🎉 CHAPTER COMPLETE!</span>
            </button>
          )}

          {/* Secondary Actions: Replay & Dashboard */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="py-2.5 px-3 bg-white hover:bg-gray-100 text-black border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer transition-all flex items-center justify-center gap-1.5"
            >
              <span>↺</span>
              <span>REPLAY</span>
            </button>

            <button
              type="button"
              onClick={onDashboard}
              className="py-2.5 px-3 bg-yellow-400 hover:bg-yellow-300 text-black border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none cursor-pointer transition-all flex items-center justify-center gap-1.5"
            >
              <span>📊</span>
              <span>{dashboardLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
