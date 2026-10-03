import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context'
import { getAllGuestProgress } from '../utils/guestProgress'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

/**
 * LevelsPage Component
 * Campaign Level Select screen displaying chapters, level cards, stars earned, and XP rewards.
 */
export default function LevelsPage() {
  const { fetchWithAuth, isAuthenticated } = useAuth()
  const [chapters, setChapters] = useState([])
  const [guestProgress, setGuestProgress] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function loadChapters() {
      setLoading(true)
      setError(null)
      try {
        const url = `${API_BASE_URL}/levels/chapters`
        const res = isAuthenticated
          ? await fetchWithAuth(url)
          : await fetch(url)

        if (!res.ok) {
          throw new Error('Failed to load campaign chapters')
        }

        const data = await res.json()
        setChapters(data || [])
      } catch (err) {
        setError(err.message || 'Could not connect to campaign service')
      } finally {
        setLoading(false)
      }
    }

    loadChapters()
    if (!isAuthenticated) {
      setGuestProgress(getAllGuestProgress())
    }
  }, [isAuthenticated, fetchWithAuth])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-6 text-center select-none">
        <div className="w-16 h-16 border-4 border-black border-t-brand-blue rounded-full animate-spin mb-4" />
        <h2 className="font-retro text-base font-bold text-black">
          LOADING CAMPAIGN MAP...
        </h2>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-black text-black dark:text-white p-4 md:p-8 select-none">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Bar */}
        <div className="flex items-center justify-between flex-wrap gap-4 border-b-3 border-black pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-3xl">🗺️</span>
              <h1 className="font-retro text-xl md:text-3xl font-bold tracking-wider text-black dark:text-white">
                CAMPAIGN ARENA
              </h1>
            </div>
            <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 font-sans mt-1">
              Master sequential logic, obstacles, nested loops, and autonomous sensors.
            </p>
          </div>

          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="px-4 py-2 bg-white hover:bg-gray-100 text-black border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
            >
              ← BACK TO DASHBOARD
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/"
                className="px-4 py-2 bg-white hover:bg-gray-100 text-black border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
              >
                ← HOME
              </Link>
              <Link
                to="/signin"
                className="px-4 py-2 bg-yellow-400 hover:bg-yellow-300 text-black border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
              >
                SIGN IN ☁️
              </Link>
            </div>
          )}
        </div>

        {/* Guest Progress Notice Banner */}
        {!isAuthenticated && (
          <div className="px-4 py-3 bg-amber-50 dark:bg-amber-950/30 border-2 border-black rounded-xl shadow-[3px_3px_0px_#000] flex items-center justify-between flex-wrap gap-2 text-xs">
            <div className="flex items-center gap-2 font-mono text-amber-900 dark:text-amber-200">
              <span className="text-base">💾</span>
              <span>
                <strong>Playing as Guest:</strong> Level completions, stars, and code are saved in this browser.
              </span>
            </div>
            <Link
              to="/signup"
              className="font-retro text-[11px] font-bold text-brand-blue hover:underline"
            >
              CREATE FREE ACCOUNT TO SYNC PROGRESS →
            </Link>
          </div>
        )}

        {error && (
          <div className="p-4 bg-rose-100 border-2 border-rose-500 text-rose-800 rounded-lg text-xs font-mono font-bold">
            ⚠️ {error}
          </div>
        )}

        {/* Chapters List */}
        {chapters.length === 0 ? (
          <div className="p-12 text-center border-2 border-dashed border-gray-300 rounded-xl">
            <span className="text-4xl mb-2 block">🌿</span>
            <h3 className="font-retro text-sm font-bold text-gray-600">NO CHAPTERS AVAILABLE</h3>
          </div>
        ) : (
          chapters.map((chapter) => (
            <div key={chapter.id} className="space-y-4">
              {/* Chapter Header */}
              <div className="bg-brand-blue text-white border-3 border-black rounded-xl p-4 shadow-[5px_5px_0px_#000] flex items-center justify-between flex-wrap gap-2">
                <div>
                  <div className="text-[10px] font-retro text-yellow-300 font-bold uppercase tracking-wider">
                    Chapter {chapter.order || 1}
                  </div>
                  <h2 className="font-retro text-lg md:text-xl font-bold tracking-wide mt-0.5">
                    {chapter.title}
                  </h2>
                  <p className="text-xs text-white/80 font-sans mt-1 max-w-xl">
                    {chapter.description}
                  </p>
                </div>
                <div className="px-3 py-1.5 bg-black/40 rounded-lg border border-white/20 font-mono text-xs font-bold text-yellow-300">
                  {chapter.levels?.length || 0} Levels Total
                </div>
              </div>

              {/* Levels Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(chapter.levels || []).map((lvl) => {
                  const guestProg = guestProgress[lvl.id] || guestProgress[String(lvl.id)]
                  const userProg = lvl.userProgress || guestProg
                  const isCompleted = userProg?.status === 'COMPLETED'
                  const stars = userProg?.stars || 0

                  return (
                    <div
                      key={lvl.id}
                      className="group bg-white dark:bg-gray-900 border-2 border-black rounded-xl shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] hover:-translate-y-0.5 transition-all p-4 flex flex-col justify-between"
                    >
                      <div>
                        {/* Top Tag & Stars */}
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded border border-black/30">
                            LEVEL {lvl.order}
                          </span>

                          {/* Star Rating Display */}
                          <div className="flex items-center gap-1 text-sm">
                            {[1, 2, 3].map((s) => (
                              <span
                                key={s}
                                className={
                                  s <= stars
                                    ? 'text-yellow-400 filter drop-shadow-[0_1px_2px_rgba(234,179,8,0.5)]'
                                    : 'text-gray-300 dark:text-gray-700'
                                }
                              >
                                ★
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Title & Description */}
                        <h3 className="font-retro text-sm font-bold text-black dark:text-white group-hover:text-brand-blue transition-colors">
                          {lvl.title}
                        </h3>
                        <p className="text-xs text-gray-500 font-sans line-clamp-2 mt-1 mb-3">
                          {lvl.description}
                        </p>

                        {/* Allowed Blocks Preview Badges */}
                        <div className="flex flex-wrap gap-1 mb-4">
                          {(lvl.allowedBlocks || []).slice(0, 4).map((blk) => (
                            <span
                              key={blk}
                              className="px-1.5 py-0.5 text-[9px] font-retro font-bold rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-black/20"
                            >
                              {blk}
                            </span>
                          ))}
                          {(lvl.allowedBlocks || []).length > 4 && (
                            <span className="px-1 py-0.5 text-[9px] font-mono text-gray-400">
                              +{(lvl.allowedBlocks || []).length - 4} more
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Card Footer & Action */}
                      <div className="flex items-center justify-between pt-3 border-t border-gray-200 dark:border-gray-800 mt-2">
                        <span className="text-[11px] font-retro font-bold text-emerald-600">
                          +{lvl.rewardXp} XP
                        </span>

                        <Link
                          to={`/game/${lvl.id}`}
                          className="px-4 py-1.5 bg-brand-blue hover:bg-brand-blue-hover active:bg-brand-blue-shadow text-white border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                        >
                          {isCompleted ? 'REPLAY ▶' : 'PLAY ▶'}
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
