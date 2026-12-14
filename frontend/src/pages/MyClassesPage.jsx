import { Link, useNavigate } from 'react-router-dom'
import { Navbar, Footer, STUDENT_NAV_LINKS } from '../components/layout'
import { useAuth } from '../features/auth'
import { useGetStudentDashboardQuery } from '../services/api'

export default function MyClassesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { data, isLoading, error } = useGetStudentDashboardQuery()
  const classes = data?.enrolledClasses || []
  const studentNavLinks = user?.role === 'STUDENT' ? STUDENT_NAV_LINKS : undefined

  return (
    <div className="min-h-screen bg-white text-black font-sans flex flex-col justify-between">
      <Navbar
        showLinks
        showSignUp={false}
        links={studentNavLinks}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
        <div className="bg-brand-blue border-2 border-black rounded-xl p-6 text-white shadow-[6px_6px_0px_#000]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="font-retro text-xl md:text-2xl font-bold uppercase">My Classes</h1>
              <p className="text-xs sm:text-sm text-white/90 mt-2">
                View your enrolled classes and overall assignment progress.
              </p>
            </div>
            <Link
              to="/dashboard"
              className="self-start sm:self-auto font-retro text-xs font-bold text-black bg-yellow-400 border-2 border-black px-4 py-2 rounded shadow-[3px_3px_0px_#000]"
            >
              BACK TO DASHBOARD
            </Link>
          </div>
        </div>

        {isLoading && (
          <div className="bg-white border-2 border-black rounded-xl p-10 shadow-[6px_6px_0px_#000] text-center">
            <div className="w-10 h-10 mx-auto border-4 border-black border-t-brand-blue rounded-full animate-spin mb-3" />
            <p className="font-retro text-xs font-bold uppercase">Loading My Classes...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-2 border-red-600 rounded-xl p-4 text-red-800 text-xs font-bold">
            {error.message}
          </div>
        )}

        {!isLoading && !error && (
          classes.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {classes.map((item) => (
                <article
                  key={item.id}
                  className="bg-white border-2 border-black rounded-xl p-5 shadow-[5px_5px_0px_#000]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="font-retro text-sm sm:text-base font-bold truncate">{item.name}</h2>
                      <p className="text-xs text-gray-600 mt-1">
                        Teacher: {item.teacher?.username || 'Unknown'}
                      </p>
                    </div>
                    <span className="font-retro text-xs font-bold text-brand-blue whitespace-nowrap">
                      {item.completionPercentage}%
                    </span>
                  </div>

                  {item.description && (
                    <p className="text-xs text-gray-600 mt-4">{item.description}</p>
                  )}

                  <div className="mt-5">
                    <div className="flex justify-between text-[10px] font-retro font-bold mb-2">
                      <span>ASSIGNED: {item.totalTasksAssigned}</span>
                      <span>COMPLETED: {item.totalTasksCompleted}</span>
                    </div>
                    <div className="w-full h-4 bg-gray-200 border-2 border-black rounded overflow-hidden p-0.5">
                      <div
                        className="h-full bg-brand-blue rounded transition-all"
                        style={{ width: `${item.completionPercentage}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/my-classes/${item.id}`)}
                    className="mt-5 w-full font-retro text-xs font-bold text-white bg-brand-blue border-2 border-black px-4 py-2.5 rounded shadow-[3px_3px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                  >
                    VIEW ASSIGNMENTS
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white border-2 border-black rounded-xl p-10 shadow-[6px_6px_0px_#000] text-center">
              <h2 className="font-retro text-base font-bold uppercase">No Classes Enrolled</h2>
              <p className="text-xs text-gray-600 mt-2">
                You do not have any classes in your account yet.
              </p>
            </div>
          )
        )}
      </main>

      <Footer />
    </div>
  )
}
