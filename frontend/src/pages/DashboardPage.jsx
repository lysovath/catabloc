import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar, Footer } from '../components/layout'
import { Button, CatDialogue } from '../components/ui'
import { useAuth } from '../context'
import catSilhouette from '../assets/cat-silhouette.png'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export default function DashboardPage() {
  const { user, logout, fetchWithAuth, setUser } = useAuth()
  const navigate = useNavigate()
  const [profileData, setProfileData] = useState(user)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  // Verify Bearer token by fetching fresh /auth/me
  useEffect(() => {
    let isMounted = true

    async function loadFreshProfile() {
      try {
        const response = await fetchWithAuth(`${API_BASE_URL}/auth/me`)
        if (response.ok) {
          const freshData = await response.json()
          if (isMounted) {
            setProfileData(freshData)
            setUser(freshData)
          }
        }
      } catch (err) {
        console.error('Failed to fetch /auth/me:', err)
      }
    }

    loadFreshProfile()

    return () => {
      isMounted = false
    }
  }, [fetchWithAuth, setUser])

  const handleRefreshProfile = async () => {
    setIsRefreshing(true)
    setStatusMessage('')
    try {
      const response = await fetchWithAuth(`${API_BASE_URL}/auth/me`)
      if (response.ok) {
        const data = await response.json()
        setProfileData(data)
        setUser(data)
        setStatusMessage('PROFILE SYNCHRONIZED VIA BEARER TOKEN!')
      } else {
        setStatusMessage('FAILED TO FETCH /auth/me')
      }
    } catch {
      setStatusMessage('NETWORK ERROR')
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/signin')
  }

  const currentPlayer = profileData || user

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-white font-sans flex flex-col justify-between relative overflow-hidden selection:bg-brand-blue selection:text-white">
      {/* Top Navbar */}
      <Navbar
        showLinks={true}
        showSignUp={false}
        links={[
          { label: 'Dashboard', href: '/dashboard' },
          { label: 'Levels', href: '/levels' },
          { label: 'Leaderboard', href: '#leaderboard' },
        ]}
      />

      {/* Main Dashboard Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 z-10 space-y-8">
        {/* Cat Welcome Banner */}
        <div className="bg-white text-black border-2 border-black rounded-xl p-5 sm:p-6 shadow-[6px_6px_0px_#000]">
          <CatDialogue
            message={`Welcome to your protected command center, ${currentPlayer?.username || 'Hero'}! Access token authenticated in-memory.`}
            className=""
          />
        </div>

        {/* Player Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Player Card */}
          <div className="bg-[#171717] border-2 border-brand-blue/80 rounded-xl p-6 shadow-[4px_4px_0px_#0C02DD] flex flex-col justify-between">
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
          </div>

          {/* Card 2: RPG Stats & XP Bar */}
          <div className="bg-[#171717] border-2 border-brand-blue/80 rounded-xl p-6 shadow-[4px_4px_0px_#0C02DD] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-4">
                <span className="font-retro text-xs text-brand-blue font-bold uppercase tracking-wider">
                  GAME PROGRESS
                </span>
                <span className="font-retro text-xs text-yellow-400 font-bold">
                  LVL {currentPlayer?.level ?? 1}
                </span>
              </div>

              <div className="space-y-4">
                {/* XP Bar */}
                <div>
                  <div className="flex justify-between text-xs font-retro mb-1.5">
                    <span className="text-gray-300">EXPERIENCE</span>
                    <span className="text-blue-400 font-bold">{currentPlayer?.xp ?? 0} / 500 XP</span>
                  </div>
                  <div className="w-full bg-gray-900 border border-black h-4 rounded-xs overflow-hidden p-0.5">
                    <div
                      className="bg-brand-blue h-full rounded-xs transition-all duration-500 shadow-[0_0_8px_rgba(12,2,221,0.8)]"
                      style={{
                        width: `${Math.min(100, Math.max(10, ((currentPlayer?.xp ?? 0) % 500) / 5))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Streak Badge */}
                <div className="flex items-center justify-between bg-black/60 border border-gray-800 p-3 rounded-md">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">🔥</span>
                    <span className="font-retro text-xs text-gray-300 uppercase">DAY STREAK</span>
                  </div>
                  <span className="font-retro text-base font-bold text-orange-400">
                    {currentPlayer?.streak ?? 0} DAYS
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-800 text-[10px] text-gray-400 font-retro uppercase text-center">
              NEXT UNLOCK AT LEVEL {(currentPlayer?.level ?? 1) + 1}
            </div>
          </div>

          {/* Card 3: Security & Session Status */}
          <div className="bg-[#171717] border-2 border-brand-blue/80 rounded-xl p-6 shadow-[4px_4px_0px_#0C02DD] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-4">
                <span className="font-retro text-xs text-brand-blue font-bold uppercase tracking-wider">
                  SESSION SECURITY
                </span>
                <span className="h-2.5 w-2.5 rounded-full bg-green-500 animate-ping" />
              </div>

              <div className="space-y-3 font-retro text-xs text-gray-300">
                <div className="flex items-center justify-between bg-black/60 p-2.5 rounded-xs border border-gray-800">
                  <span className="text-[11px] text-gray-400">ACCESS TOKEN:</span>
                  <span className="text-green-400 font-bold text-[11px]">IN-MEMORY</span>
                </div>
                <div className="flex items-center justify-between bg-black/60 p-2.5 rounded-xs border border-gray-800">
                  <span className="text-[11px] text-gray-400">REFRESH TOKEN:</span>
                  <span className="text-blue-400 font-bold text-[11px]">HTTPONLY COOKIE</span>
                </div>
                <div className="flex items-center justify-between bg-black/60 p-2.5 rounded-xs border border-gray-800">
                  <span className="text-[11px] text-gray-400">LOCALSTORAGE:</span>
                  <span className="text-purple-400 font-bold text-[11px]">CLEAN (0 BYTES)</span>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefreshProfile}
                disabled={isRefreshing}
                className="w-full text-xs font-retro py-2 uppercase"
              >
                {isRefreshing ? 'QUERYING...' : 'SYNC /auth/me'}
              </Button>
              {statusMessage && (
                <p className="font-retro text-[10px] text-center text-blue-400">
                  {statusMessage}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Quests Teaser Section */}
        <div className="bg-[#141414] border-2 border-black rounded-xl p-6 sm:p-8 shadow-[6px_6px_0px_#000]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-gray-800 pb-4 mb-6">
            <div>
              <h3 className="font-retro text-base sm:text-lg font-bold uppercase tracking-wider text-white">
                ACTIVE QUESTS
              </h3>
              <p className="text-xs text-gray-400 mt-1 font-sans">
                Protected mission logs loaded exclusively for authenticated students.
              </p>
            </div>
            <span className="font-retro text-xs bg-brand-blue/30 border border-brand-blue text-blue-300 px-3 py-1 rounded-xs">
              CHAPTER 1: THE BASICS
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div
              onClick={() => navigate('/game/1')}
              className="bg-black/50 hover:bg-black/70 border border-gray-800 hover:border-brand-blue p-4 rounded-lg flex items-center justify-between cursor-pointer transition-all"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">🐱</span>
                <div>
                  <h4 className="font-retro text-xs font-bold text-white uppercase">
                    Stage 1: First Steps
                  </h4>
                  <p className="text-[11px] text-gray-400">Complete the initial block syntax puzzle</p>
                </div>
              </div>
              <span className="font-retro text-xs text-green-400 border border-green-800 bg-green-950/60 px-2 py-0.5 rounded-xs">
                PLAY ▶
              </span>
            </div>

            <div
              onClick={() => navigate('/levels')}
              className="bg-black/50 hover:bg-black/70 border border-brand-blue/50 hover:border-brand-blue p-4 rounded-lg flex items-center justify-between cursor-pointer transition-all"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">⚔️</span>
                <div>
                  <h4 className="font-retro text-xs font-bold text-white uppercase">
                    Campaign Levels
                  </h4>
                  <p className="text-[11px] text-gray-400">View all campaign chapters and arenas</p>
                </div>
              </div>
              <span className="font-retro text-xs text-yellow-400 border border-yellow-800 bg-yellow-950/60 px-2 py-0.5 rounded-xs">
                VIEW ALL ▶
              </span>
            </div>
          </div>
        </div>

        {/* Action Bar with Retro 3D Logout Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-gray-900">
          <p className="font-retro text-xs text-gray-400">
            LOGGED IN AS: <span className="text-white font-bold">{currentPlayer?.email}</span>
          </p>
          <div className="flex items-center gap-4">
            <Button
              variant="neo"
              size="md"
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-500 text-white border-2 border-black shadow-[4px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none text-xs px-6 py-2.5 uppercase"
            >
              LOG OUT
            </Button>
          </div>
        </div>
      </main>

      <Footer />

      {/* Decorative Bottom-Right Peeking Cat Ears Silhouette */}
      <div className="fixed bottom-0 right-0 pointer-events-none select-none z-0 flex items-end justify-end overflow-hidden opacity-30">
        <img
          src={catSilhouette}
          alt=""
          className="w-36 sm:w-48 md:w-56 lg:w-64 max-w-[28vw] max-h-[22vh] h-auto object-contain block"
        />
      </div>
    </div>
  )
}
