import { createSlice, isAnyOf } from '@reduxjs/toolkit'
import { authApi } from '../../services/api/authApi'
import { tokenRefreshed, sessionExpired } from './authActions'

/**
 * Auth state. The slice has no hand-written reducers: it only reacts to API results,
 * so the server response is the single source of truth.
 *
 * - accessToken lives ONLY in memory (Redux state). It is never persisted.
 * - The refresh token is an httpOnly cookie handled by the browser.
 * - `initialized` becomes true once the silent session restore on app start has settled
 *   (success or failure), so routes know when it is safe to decide guest vs. signed-in.
 */
const initialState = {
  user: null,
  accessToken: null,
  initialized: false,
}

const { login, refresh, logout, getMe } = authApi.endpoints

const setSession = (state, { payload }) => {
  state.user = payload.user
  state.accessToken = payload.accessToken
}

const clearSession = (state) => {
  state.user = null
  state.accessToken = null
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Sign in / silent session restore / token refresh after a 401
      .addMatcher(isAnyOf(login.matchFulfilled, refresh.matchFulfilled, tokenRefreshed), setSession)
      .addMatcher(refresh.matchFulfilled, (state) => {
        state.initialized = true
      })
      // Silent restore failed (no cookie, expired, or server offline) -> stay a guest
      .addMatcher(refresh.matchRejected, (state) => {
        clearSession(state)
        state.initialized = true
      })
      // Sign out (even if the request fails, drop the local session) / refresh failed mid-session
      .addMatcher(
        isAnyOf(logout.matchFulfilled, logout.matchRejected, sessionExpired),
        clearSession,
      )
      // Fresh profile from /auth/me
      .addMatcher(getMe.matchFulfilled, (state, { payload }) => {
        state.user = payload
      })
  },
})

export default authSlice.reducer
