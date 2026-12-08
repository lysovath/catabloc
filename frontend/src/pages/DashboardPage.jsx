import { useNavigate } from 'react-router-dom'
import { Navbar, Footer } from '../components/layout'
import { Button, CatDialogue } from '../components/ui'
import { useAuth } from '../features/auth'
import { useGetMeQuery, useGetStudentDashboardQuery, useLogoutMutation } from '../services/api'
import catSilhouette from '../assets/cat-silhouette.png'

function formatDueDate(value) {
  if (!value) return 'No deadline'
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function getTaskStatusStyle(status) {
  if (status === 'COMPLETED') return 'bg-emerald-100 text-emerald-800 border-emerald-700'
  if (status === 'OVERDUE') return 'bg-red-100 text-red-800 border-red-700'
  if (status === 'IN_PROGRESS') return 'bg-yellow-100 text-yellow-900 border-yellow-700'
  return 'bg-gray-100 text-gray-700 border-gray-500'
}

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [logout] = useLogoutMutation()

  // Verify the Bearer token by fetching a fresh /auth/me (also kept in the auth slice)
  const { data: profileData } = useGetMeQuery(undefined, {
    refetchOnMountOrArgChange: true,
  })
  const currentPlayer = profileData || user
  const isStudent = currentPlayer?.role === 'STUDENT' || currentPlayer?.role === 'ADMIN'
  const {
    data: dashboard,
    isLoading: isDashboardLoading,
    error: dashboardError,
  } = useGetStudentDashboardQuery(undefined, {
    skip: !user || !isStudent,
  })

  const handleLogout = async () => {
    await logout()
    navigate('/signin')
  }

  return (
    <div className="min-h-screen bg-white text-black font-sans flex flex-col justify-between relative overflow-hidden selection:bg-brand-blue selection:text-white">
      {/* Top Navbar */}
      <Navbar
        showLinks={true}
        showSignUp={false}
        links={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'My Classes', href: '/my-classes' },
          { label: 'Games', href: '/levels' },
          ...(currentPlayer?.role === 'TEACHER' || currentPlayer?.role === 'ADMIN'
            ? [{ label: 'Studio', href: '/create-game' }]
            : []),
        ]}
      />

      {/* Main Dashboard Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 z-10 space-y-8">
        {/* Cat Welcome Banner */}
        <div className="bg-white text-black border-2 border-black rounded-xl p-5 sm:p-6 shadow-[6px_6px_0px_#000]">
          <CatDialogue
            message={`Welcome to your protected command center, ${currentPlayer?.username || 'Hero'}!`}
            className=""
          />
        </div>

        {/* Player Stats Grid */}
        <div className="max-w-2xl mx-auto w-full">
          {/* Card 1: Player Card (Disabled) */}
          {/* <div className="bg-[#171717] border-2 border-brand-blue/80 rounded-xl p-6 shadow-[4px_4px_0px_#0C02DD] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-4">
                <span className="font-retro text-xs text-brand-blue font-bold uppercase tracking-wider">
                  PLAYER ID #{currentPlayer?.id || 1}
                </span>
                <span className="font-retro text-[10px] bg-green-950 text-green-400 border border-green-700 px-2 py-0.5 rounded-xs uppercase">
                  VERIFIED
                </span>
              </div>
              <h2 className="font-retro text-lg md:text-xl font-bold uppercase tracking-wide text-white truncate">
                {currentPlayer?.username || 'Player'}
              </h2>
              <p className="font-sans text-xs text-gray-400 truncate mt-1">
                {currentPlayer?.email}
              </p>
              <div className="mt-4 inline-block font-retro text-[11px] bg-blue-950 text-blue-300 border border-blue-600 px-2.5 py-1 rounded-xs uppercase">
                ROLE: {currentPlayer?.role || 'STUDENT'}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-800 flex items-center justify-between text-xs text-gray-400 font-retro">
              <span>JOINED:</span>
              <span className="text-white">
                {currentPlayer?.createdAt
                  ? new Date(currentPlayer.createdAt).toLocaleDateString()
                  : 'RECENTLY'}
              </span>
            </div>
          </div> */}

          {/* Card 2: RPG Stats & XP Bar */}
          <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[4px_4px_0px_#000] flex flex-col justify-between w-full">
            <div>
              <div className="flex items-center justify-between border-b-2 border-gray-100 pb-3 mb-4">
                <span className="font-retro text-xs text-brand-blue font-bold uppercase tracking-wider">
                  GAME PROGRESS
                </span>
                <span className="font-retro text-xs text-black bg-yellow-300 border border-black px-2 py-0.5 rounded shadow-[1px_1px_0px_#000] font-bold">
                  LVL {currentPlayer?.level ?? 1}
                </span>
              </div>

              <div className="space-y-4">
                {/* XP Bar */}
                <div>
                  <div className="flex justify-between text-xs font-retro mb-1.5">
                    <span className="text-gray-700">EXPERIENCE</span>
                    <span className="text-brand-blue font-bold">{currentPlayer?.xp ?? 0} / 500 XP</span>
                  </div>
                  <div className="w-full bg-gray-200 border-2 border-black h-4 rounded overflow-hidden p-0.5 shadow-inner">
                    <div
                      className="bg-brand-blue h-full rounded transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(10, ((currentPlayer?.xp ?? 0) % 500) / 5))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Streak Badge */}
                <div className="flex items-center justify-between bg-orange-50 border-2 border-black p-3 rounded-lg shadow-[2px_2px_0px_#000]">
                  <div className="flex items-center gap-2">
                    <span className="font-retro text-xs text-gray-800 uppercase font-bold">DAY STREAK</span>
                  </div>
                  <span className="font-retro text-base font-bold text-orange-600">
                    {currentPlayer?.streak ?? 0} DAYS
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200 text-[10px] text-gray-600 font-retro uppercase text-center font-bold">
              NEXT UNLOCK AT LEVEL {(currentPlayer?.level ?? 1) + 1}
            </div>
          </div>

          {/* Card 3: Security & Session Status (Disabled) */}
        </div>

        {isStudent && (
          <section className="space-y-6">
            {isDashboardLoading && (
              <div className="bg-white border-2 border-black rounded-xl p-8 shadow-[6px_6px_0px_#000] text-center">
                <div className="w-10 h-10 mx-auto border-4 border-black border-t-brand-blue rounded-full animate-spin mb-3" />
                <p className="font-retro text-xs font-bold uppercase">Loading class missions...</p>
              </div>
            )}

            {dashboardError && (
              <div className="bg-red-50 border-2 border-red-600 rounded-xl p-4 text-red-800 text-xs font-bold">
                {dashboardError.message}
              </div>
            )}

            {!isDashboardLoading && !dashboardError && dashboard && (
              <>
                <div className="bg-white border-2 border-black rounded-xl p-6 shadow-[6px_6px_0px_#000]">
                  <div className="flex items-end justify-between gap-4 border-b-2 border-gray-100 pb-4 mb-5">
                    <div>
                      <h3 className="font-retro text-base sm:text-lg font-bold uppercase tracking-wider">
                        Upcoming Tasks
                      </h3>
                      <p className="text-xs text-gray-600 mt-1">Incomplete assignments with the nearest deadlines.</p>
                    </div>
                    <span className="font-retro text-xs font-bold bg-yellow-300 border-2 border-black px-3 py-1 rounded">
                      {dashboard.upcomingTasks?.length ?? 0} ACTIVE
                    </span>
                  </div>

                  {dashboard.upcomingTasks?.length ? (
                    <div className="space-y-3">
                      {dashboard.upcomingTasks.map((task) => (
                        <div
                          key={task.id}
                          className="border-2 border-black rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-[3px_3px_0px_#000]"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-retro text-xs sm:text-sm font-bold truncate">{task.title}</h4>
                              <span className={`text-[9px] font-retro font-bold border px-2 py-0.5 rounded ${getTaskStatusStyle(task.status)}`}>
                                {task.status.replace('_', ' ')}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 mt-1">
                              {task.className} · Due {formatDueDate(task.dueDate)}
                            </p>
                            <div className="mt-3">
                              <div className="flex justify-between text-[9px] font-retro font-bold mb-1">
                                <span>{task.completedLevels}/{task.totalLevels} LEVELS</span>
                                <span>{task.completionPercentage}%</span>
                              </div>
                              <div className="w-full h-2.5 bg-gray-200 border-2 border-black rounded overflow-hidden">
                                <div
                                  className="h-full bg-yellow-400 transition-all"
                                  style={{ width: `${task.completionPercentage}%` }}
                                />
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate('/levels')}
                            className="font-retro text-[10px] font-bold text-white bg-brand-blue border-2 border-black px-4 py-2 rounded shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none whitespace-nowrap"
                          >
                            OPEN LEVELS
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                      <p className="font-retro text-sm font-bold">NO UPCOMING TASKS</p>
                      <p className="text-xs text-gray-600 mt-2">You are all caught up.</p>
                    </div>
                  )}
                </div>

                <div
                  onClick={() => navigate('/levels')}
                  className="bg-white hover:bg-gray-50 border-2 border-black p-4 rounded-xl flex items-center justify-between cursor-pointer shadow-[4px_4px_0px_#000] transition-all"
                >
                  <div>
                    <h4 className="font-retro text-xs font-bold uppercase">Campaign Levels</h4>
                    <p className="text-[11px] text-gray-600 mt-1">Practice campaign and community arenas.</p>
                  </div>
                  <span className="font-retro text-xs text-black border-2 border-black bg-yellow-400 px-3 py-1 rounded font-bold">
                    VIEW ALL
                  </span>
                </div>
              </>
            )}
          </section>
        )}

        {!isStudent && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => navigate('/levels')}
              className="bg-white hover:bg-gray-50 border-2 border-black p-5 rounded-xl text-left flex items-center justify-between shadow-[4px_4px_0px_#000]"
            >
              <div>
                <h4 className="font-retro text-xs font-bold text-black uppercase">Campaign Levels</h4>
                <p className="text-[11px] text-gray-600 mt-1">View campaign chapters and arenas</p>
              </div>
              <span className="font-retro text-xs text-black border-2 border-black bg-yellow-400 px-3 py-1 rounded font-bold">
                VIEW ALL
              </span>
            </button>

            {(currentPlayer?.role === 'TEACHER' || currentPlayer?.role === 'ADMIN') && (
              <button
                type="button"
                onClick={() => navigate('/create-game')}
                className="bg-white hover:bg-gray-50 border-2 border-black p-5 rounded-xl text-left flex items-center justify-between shadow-[4px_4px_0px_#000]"
              >
                <div>
                  <h4 className="font-retro text-xs font-bold text-brand-blue uppercase">Teacher Game Studio</h4>
                  <p className="text-[11px] text-gray-600 mt-1">Create, edit, and publish custom puzzles</p>
                </div>
                <span className="font-retro text-xs text-white border-2 border-black bg-brand-blue px-3 py-1 rounded font-bold">
                  STUDIO
                </span>
              </button>
            )}
          </div>
        )}

        {/* Action Bar with Retro 3D Logout Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t-2 border-black">
          <p className="font-retro text-xs text-gray-700">
            LOGGED IN AS: <span className="text-black font-bold">{currentPlayer?.email}</span>
          </p>
          <div className="flex items-center gap-4">
            <Button
              variant="neo"
              size="md"
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-500 text-white border-2 border-black shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none text-xs px-6 py-2.5 uppercase font-retro cursor-pointer"
            >
              LOG OUT
            </Button>
          </div>
        </div>
      </main>

      <Footer />

      {/* Decorative Bottom-Right Peeking Cat Ears Silhouette */}
      <div className="fixed bottom-0 right-0 pointer-events-none select-none z-0 flex items-end justify-end overflow-hidden opacity-15">
        <img
          src={catSilhouette}
          alt=""
          className="w-36 sm:w-48 md:w-56 lg:w-64 max-w-[28vw] max-h-[22vh] h-auto object-contain block"
        />
      </div>
    </div>
  )
}
