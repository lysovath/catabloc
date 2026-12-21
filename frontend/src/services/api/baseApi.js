import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { selectAccessToken } from '../../features/auth/authSelectors'
import { tokenRefreshed, sessionExpired } from '../../features/auth/authActions'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000' // from .env

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_BASE_URL,
  credentials: 'include', // sends/receives the httpOnly refresh-token cookie
  prepareHeaders: (headers, { getState }) => {
    const token = selectAccessToken(getState())
    if (token) headers.set('Authorization', `Bearer ${token}`)
    return headers
  },
})

// Never try to "refresh and retry" these
const NO_REAUTH_URLS = ['/auth/refresh', '/auth/logout']

// Share one in-flight refresh between parallel 401s (refresh tokens are usually single use)
let refreshPromise = null
function refreshSession(api, extraOptions) {
  if (!refreshPromise) {
    refreshPromise = Promise.resolve(
      rawBaseQuery({ url: '/auth/refresh', method: 'POST' }, api, extraOptions),
    ).finally(() => {
      refreshPromise = null
    })
  }
  return refreshPromise
}

/**
 * Replaces the old `fetchWithAuth`:
 * 1. attaches the Bearer token (when signed in),
 * 2. on a 401 for a signed-in user, silently refreshes once and retries the request,
 * 3. if the refresh fails, the session is cleared.
 */
const baseQueryWithReauth = async (args, api, extraOptions) => {
  const url = typeof args === 'string' ? args : args.url
  const hadToken = Boolean(selectAccessToken(api.getState()))

  let result = await rawBaseQuery(args, api, extraOptions)

  if (result.error?.status === 401 && hadToken && !NO_REAUTH_URLS.includes(url)) {
    const refreshResult = await refreshSession(api, extraOptions)

    if (refreshResult.data) {
      api.dispatch(tokenRefreshed(refreshResult.data))
      result = await rawBaseQuery(args, api, extraOptions)
    } else {
      api.dispatch(sessionExpired())
    }
  }

  return result
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Chapters',
    'Me',
    'TeacherLevels',
    'CommunityLevels',
    'Level',
    'StudentDashboard',
    'Classes',
    'ClassInvitations',
    'AiChatHistory',
    'TeacherDashboard',
  ],
  endpoints: () => ({}), // endpoints are injected from authApi.js / levelsApi.js
})
