import { useSelector } from 'react-redux'
import {
  selectAuthInitialized,
  selectCurrentUser,
  selectIsAuthenticated,
} from './authSelectors'

/**
 * Read-only view of the auth state.
 * Auth actions (login, signup, logout...) are RTK Query mutation hooks exported from `src/api`.
 * `loading` is true until the silent session restore has finished.
 */
export function useAuth() {
  const user = useSelector(selectCurrentUser)
  const initialized = useSelector(selectAuthInitialized)
  const isAuthenticated = useSelector(selectIsAuthenticated)

  return { user, isAuthenticated, initialized, loading: !initialized }
}
