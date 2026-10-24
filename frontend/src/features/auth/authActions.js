import { createAction } from '@reduxjs/toolkit'

// Dispatched by the API layer (api/baseApi.js) when a 401 triggers a silent token refresh.
// Kept in a leaf file so `api/` and `authSlice` can both import them without a circular import.
export const tokenRefreshed = createAction('auth/tokenRefreshed') // payload: { user, accessToken }
export const sessionExpired = createAction('auth/sessionExpired')
