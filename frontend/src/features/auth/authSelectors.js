export const selectCurrentUser = (state) => state.auth.user
export const selectAccessToken = (state) => state.auth.accessToken
export const selectAuthInitialized = (state) => state.auth.initialized
export const selectIsAuthenticated = (state) =>
  Boolean(state.auth.user && state.auth.accessToken)
