import { useCallback, useState } from 'react'
import { AppNavbar } from '../components/layout'
import { HomeFooter } from '../features/landing'
import {
  ComingSoonDialog,
  NeedsHelpPanel,
  QuickActions,
  TeacherGreeting,
  TodayPanel,
} from '../components/teacher'
import { useAuth } from '../features/auth'
import { useTeacherDashboard } from '../hooks/useTeacherDashboard'

// `to: null` = page not built yet (shown greyed out).
const TEACHER_NAV_LINKS = [
  { label: 'Home', to: '/teacher', end: true },
  { label: 'My classes', to: null }, // TODO: '/teacher/classes' once it exists
  { label: 'Community', to: '/levels' }, // Guess: confirm with the designer
  { label: 'Game', to: '/teacher/games' }, // existing Level Studio
]

export default function TeacherHomePage() {
  const { user } = useAuth()
  const { data, isLoading, error, refetch } = useTeacherDashboard()
  const [comingSoon, setComingSoon] = useState(null)
  const closeComingSoon = useCallback(() => setComingSoon(null), [])

  return (
    <div className="flex min-h-screen flex-col bg-white text-black">
      <AppNavbar links={TEACHER_NAV_LINKS} homeHref="/teacher" />

      <main className="bg-pixel-grid flex-1 pb-24">
        <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 lg:px-9">
          <TeacherGreeting name={user?.username} />

          <div className="mt-12">
            <QuickActions onComingSoon={setComingSoon} />
          </div>

          {error && (
            <div
              role="alert"
              className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-red-700 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <span>{error.message || 'Could not load your dashboard.'}</span>
              <button type="button" onClick={refetch} className="font-bold underline cursor-pointer">
                Try again
              </button>
            </div>
          )}

          <div className="mt-12 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
            <TodayPanel
              items={data?.today}
              isLoading={isLoading}
              onAssignPractice={() => setComingSoon('Assign practice')}
              onRemind={() => setComingSoon('Student reminders')}
            />
            <NeedsHelpPanel
              students={data?.needsHelp}
              isLoading={isLoading}
              onSeeAll={() => setComingSoon('Student progress')}
            />
          </div>
        </div>
      </main>

      <HomeFooter />

      <ComingSoonDialog feature={comingSoon} onClose={closeComingSoon} />
    </div>
  )
}