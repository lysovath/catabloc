import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useAuth } from '../features/auth'
import { selectAllGuestProgress } from '../features/guest'
import { useGetChaptersQuery, useGetCommunityLevelsQuery } from '../services/api'
import { Navbar, Footer } from '../components/layout'

/**
 * LevelsPage Component
 * Campaign Level Select screen displaying chapters, level cards, stars earned,
 * and a dedicated section for games published by teachers.
 */
export default function LevelsPage() {
  const { user, isAuthenticated, initialized } = useAuth()
  const guestProgress = useSelector(selectAllGuestProgress)

  // Wait for the silent session restore so signed-in users get their progress on the first request
  const {
    data: chapters = [],
    isLoading: isChaptersLoading,
    error: chaptersError,
  } = useGetChaptersQuery(undefined, { skip: !initialized })

  // Query published community / teacher levels
  const {
    data: communityData,
    isLoading: isCommunityLoading,
    error: communityError,
  } = useGetCommunityLevelsQuery({ page: 1, limit: 50 }, { skip: !initialized })

  const communityLevels = communityData?.data || []
  const loading = !initialized || isChaptersLoading
  const error = chaptersError?.message || communityError?.message || null

  const isTeacherOrAdmin = user?.role === 'TEACHER' || user?.role === 'ADMIN'

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] dark:bg-[#0D0D0D] flex flex-col select-none">
        <Navbar
          showLinks
          showSignUp={!isAuthenticated}
          links={[
            ...(isAuthenticated ? [{ label: 'Dashboard', href: '/dashboard' }] : []),
            ...(user?.role === 'STUDENT'
              ? [{ label: 'My Classes', href: '/my-classes' }]
              : []),
            { label: 'Games', href: '/levels' },
            ...(isTeacherOrAdmin
              ? [{ label: 'Studio', href: '/create-game' }]
              : []),
          ]}
        />
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 border-4 border-black border-t-brand-blue rounded-full animate-spin mb-4" />
          <h2 className="font-retro text-base font-bold text-black dark:text-white">
            LOADING ARENAS & LEVELS...
          </h2>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] dark:bg-black text-black dark:text-white flex flex-col select-none">
      <Navbar
        showLinks
        showSignUp={!isAuthenticated}
        links={[
          ...(isAuthenticated ? [{ label: 'Dashboard', href: '/dashboard' }] : []),
          ...(user?.role === 'STUDENT'
            ? [{ label: 'My Classes', href: '/my-classes' }]
            : []),
          { label: 'Games', href: '/levels' },
          ...(isTeacherOrAdmin
            ? [{ label: 'Studio', href: '/create-game' }]
            : []),
        ]}
      />
      <div className="flex-1 p-4 md:p-8">
        <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Bar */}
        <div className="flex items-center justify-between flex-wrap gap-4 border-b-3 border-black pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-retro text-xl md:text-3xl font-bold tracking-wider text-black dark:text-white">
                CAMPAIGN & TEACHER ARENAS
              </h1>
            </div>
            <p className="text-xs md:text-sm text-gray-600 dark:text-gray-400 font-sans mt-1">
              Master sequential logic, loops, conditional sensors, and custom challenges.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isTeacherOrAdmin && (
              <Link
                to="/create-game"
                className="px-3.5 py-2 bg-yellow-400 hover:bg-yellow-300 text-black border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center gap-1.5"
              >
                <span>TEACHER STUDIO</span>
              </Link>
            )}

            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 bg-white hover:bg-gray-100 text-black border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
              >
                ← DASHBOARD
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/"
                  className="px-3 py-2 bg-white hover:bg-gray-100 text-black border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                >
                  ← HOME
                </Link>
                <Link
                  to="/signin"
                  className="px-3 py-2 bg-yellow-400 hover:bg-yellow-300 text-black border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                >
                  SIGN IN
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Guest Progress Notice Banner */}
        {!isAuthenticated && (
          <div className="px-4 py-3 bg-amber-50 dark:bg-amber-950/30 border-2 border-black rounded-xl shadow-[3px_3px_0px_#000] flex items-center justify-between flex-wrap gap-2 text-xs">
            <div className="flex items-center gap-2 font-mono text-amber-900 dark:text-amber-200">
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
            {error}
          </div>
        )}

        {/* SECTION 1: Official Campaign Chapters */}
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <span className="font-retro text-xs uppercase font-bold tracking-wider text-gray-500 dark:text-gray-400">
              OFFICIAL CAMPAIGN
            </span>
          </div>

          {chapters.length === 0 ? (
            <div className="p-12 text-center border-2 border-dashed border-gray-300 rounded-xl">
              <h3 className="font-retro text-sm font-bold text-gray-600">NO CAMPAIGN CHAPTERS AVAILABLE</h3>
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
                </div>

                {/* Levels Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(chapter.levels || []).map((lvl) => {
                    const guestProg = guestProgress[String(lvl.id)]
                    const userProg = lvl.progress || lvl.userProgress || guestProg
                    const isCompleted = userProg?.status === 'COMPLETED' || guestProg?.status === 'COMPLETED'
                    const stars = Math.max(userProg?.stars || 0, guestProg?.stars || 0)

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

        {/* SECTION 2: Published Teacher & Community Games */}
        <div className="space-y-4 pt-8 border-t-3 border-black">
          <div className="bg-brand-blue text-white border-3 border-black rounded-xl p-4 shadow-[5px_5px_0px_#000] flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="text-[10px] font-retro text-yellow-300 font-bold uppercase tracking-wider">
                COMMUNITY ARENA
              </div>
              <h2 className="font-retro text-lg md:text-xl font-bold tracking-wide mt-0.5">
                PUBLISHED GAMES BY TEACHERS
              </h2>
              <p className="text-xs text-white/90 font-sans mt-1 max-w-xl">
                Explore custom coding challenges, mazes, and algorithmic puzzles published by teachers.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {isTeacherOrAdmin && (
                <Link
                  to="/create-game"
                  className="px-3.5 py-1.5 bg-yellow-400 hover:bg-yellow-300 text-black rounded-lg border-2 border-black font-retro text-xs font-bold shadow-[2px_2px_0px_#000] active:translate-x-0.5 active:translate-y-0.5 transition-all"
                >
                  + CREATE GAME
                </Link>
              )}
            </div>
          </div>

          {/* Published Games Cards or Empty State */}
          {isCommunityLoading ? (
            <div className="p-12 text-center bg-white border-2 border-black rounded-xl shadow-[4px_4px_0px_#000]">
              <div className="w-8 h-8 border-4 border-black border-t-brand-blue rounded-full animate-spin mx-auto mb-2" />
              <span className="font-retro text-xs text-gray-600">LOADING PUBLISHED GAMES...</span>
            </div>
          ) : communityLevels.length === 0 ? (
            <div className="p-10 text-center bg-white border-2 border-dashed border-gray-400 rounded-xl space-y-2 shadow-[4px_4px_0px_#000]">
              <h3 className="font-retro text-sm font-bold text-black">
                NO TEACHER GAMES PUBLISHED YET
              </h3>
              <p className="text-xs text-gray-600 font-sans max-w-md mx-auto">
                When teachers design and publish custom puzzle arenas, they will instantly appear here for all students to play!
              </p>
              {isTeacherOrAdmin && (
                <div className="pt-3">
                  <Link
                    to="/create-game"
                    className="inline-block px-4 py-2 bg-brand-blue hover:bg-brand-blue-hover text-white border-2 border-black rounded-lg font-retro text-xs font-bold shadow-[2px_2px_0px_#000]"
                  >
                    CREATE & PUBLISH YOUR FIRST GAME →
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {communityLevels.map((lvl) => {
                const guestProg = guestProgress[String(lvl.id)]
                const userProg = lvl.progress || lvl.userProgress || guestProg
                const isCompleted = userProg?.status === 'COMPLETED' || guestProg?.status === 'COMPLETED'
                const stars = Math.max(userProg?.stars || 0, guestProg?.stars || 0)

                return (
                  <div
                    key={lvl.id}
                    className="group bg-white dark:bg-gray-900 border-2 border-black rounded-xl shadow-[4px_4px_0px_#000] hover:shadow-[6px_6px_0px_#000] hover:-translate-y-0.5 transition-all p-4 flex flex-col justify-between"
                  >
                    <div>
                      {/* Top Creator Badge & Difficulty & Stars */}
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded border border-blue-400">
                          BY @{lvl.creator?.username || 'Teacher'}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-retro text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                              lvl.difficulty === 'ADVANCED'
                                ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-300'
                                : lvl.difficulty === 'INTERMEDIATE'
                                ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300'
                                : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300'
                            }`}
                          >
                            {lvl.difficulty}
                          </span>

                          {/* Star Rating Display */}
                          <div className="flex items-center gap-0.5 text-xs">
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
                      </div>

                      {/* Title & Description */}
                      <h3 className="font-retro text-sm font-bold text-black dark:text-white group-hover:text-brand-blue transition-colors line-clamp-1">
                        {lvl.title}
                      </h3>
                      <p className="text-xs text-gray-500 font-sans line-clamp-2 mt-1 mb-3 min-h-[2rem]">
                        {lvl.description || 'Custom teacher puzzle challenge.'}
                      </p>

                      {/* Specs / Grid Dimensions & Plays */}
                      <div className="flex items-center gap-2 mb-3 text-[10px] font-mono text-gray-500 dark:text-gray-400">
                        <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded border border-black/20">
                          {lvl.gridWidth}x{lvl.gridHeight} Grid
                        </span>
                        <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 rounded border border-black/20">
                          {lvl._count?.submissions || 0} plays
                        </span>
                      </div>

                      {/* Allowed Blocks Preview Badges */}
                      <div className="flex flex-wrap gap-1 mb-4">
                        {(lvl.allowedBlocks || []).slice(0, 3).map((blk) => (
                          <span
                            key={blk}
                            className="px-1.5 py-0.5 text-[9px] font-retro font-bold rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-black/20"
                          >
                            {blk}
                          </span>
                        ))}
                        {(lvl.allowedBlocks || []).length > 3 && (
                          <span className="px-1 py-0.5 text-[9px] font-mono text-gray-400">
                            +{(lvl.allowedBlocks || []).length - 3} more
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
          )}
        </div>
      </div>
    </div>
    <Footer />
  </div>
  )
}
