const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export function getGoogleOAuthUrl({ role, returnTo } = {}) {
  const url = new URL('/auth/google', API_BASE_URL)
  if (role === 'STUDENT' || role === 'TEACHER') {
    url.searchParams.set('role', role)
  }
  if (typeof returnTo === 'string' && returnTo.startsWith('/') && !returnTo.startsWith('//')) {
    url.searchParams.set('returnTo', returnTo)
  }
  return url.toString()
}
