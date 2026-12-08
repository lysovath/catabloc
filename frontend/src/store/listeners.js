import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit'
import { authApi } from '../services/api/authApi'
import { baseApi } from '../services/api/baseApi'
import { sessionExpired } from '../features/auth/authActions'
import {
  guestCodeSaved,
  guestLevelCompleted,
  guestProgressCleared,
  persistGuestProgress,
} from '../features/guest/guestProgressSlice'

/**
 * Side effects that react to actions, kept out of reducers and components.
 * Listener effects run right after the reducer, i.e. before the awaiting
 * component code (`await login().unwrap()`) continues, so the order is predictable.
 */
export const listenerMiddleware = createListenerMiddleware()

// 1) Persist guest progress to localStorage whenever it changes
listenerMiddleware.startListening({
  matcher: isAnyOf(guestCodeSaved, guestLevelCompleted, guestProgressCleared),
  effect: (_action, api) => {
    persistGuestProgress(api.getState().guestProgress.byLevel)
  },
})

// 2) Signed in / session expired -> progress shown on the campaign map may differ
listenerMiddleware.startListening({
  matcher: isAnyOf(authApi.endpoints.login.matchFulfilled, sessionExpired),
  effect: (_action, api) => {
    api.dispatch(baseApi.util.invalidateTags(['Chapters']))
  },
})

// 3) Signed out -> drop every cached server response (no previous-user data left in memory)
listenerMiddleware.startListening({
  matcher: isAnyOf(authApi.endpoints.logout.matchFulfilled, authApi.endpoints.logout.matchRejected),
  effect: (_action, api) => {
    api.dispatch(baseApi.util.resetApiState())
  },
})
