import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../features/auth'

/**
 * Route wrapper that ensures the user is authenticated.
 * Displays a retro arcade loading state while checking silent session refresh,
 * and redirects unauthenticated users to /signin.
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex flex-col items-center justify-center text-white px-4 selection:bg-brand-blue selection:text-white">
        <div className="border-2 border-black bg-white text-black p-8 rounded-xl shadow-[8px_8px_0px_#000] text-center max-w-sm w-full animate-pulse">
          <div className="w-12 h-12 mx-auto mb-4 bg-brand-blue rounded-md border-2 border-black flex items-center justify-center shadow-[3px_3px_0px_#000]">
            <span className="font-retro text-white text-lg font-bold">C</span>
          </div>
          <p className="font-retro text-sm font-bold uppercase tracking-wider text-black">
            LOADING CATABLOC...
          </p>
          <p className="font-retro text-[10px] text-gray-600 mt-2">
            CHECKING CREDENTIALS
          </p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/signin" state={{ from: location }} replace />
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/levels" replace />
  }

  return children
}
