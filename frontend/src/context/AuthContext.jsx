import { useState, useEffect, useCallback } from 'react'
import { AuthContext } from './auth-context'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

/**
 * Authentication Provider
 * - Strictly stores accessToken in-memory (React state). NO localStorage.
 * - Stores refreshToken in httpOnly cookie managed automatically via credentials: 'include'.
 * - Performs silent refresh on app initialization to restore session.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  // Silent refresh on mount
  useEffect(() => {
    let isMounted = true

    async function restoreSession() {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        })

        if (response.ok) {
          const data = await response.json()
          if (isMounted) {
            setToken(data.accessToken)
            setUser(data.user)
          }
        } else {
          if (isMounted) {
            setToken(null)
            setUser(null)
          }
        }
      } catch {
        // Network or server offline; keep unauthenticated state
        if (isMounted) {
          setToken(null)
          setUser(null)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    restoreSession()

    return () => {
      isMounted = false
    }
  }, [])

  // Sign up
  const signup = useCallback(async ({ email, username, password }) => {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, username, password }),
    })

    const data = await response.json()
    if (!response.ok) {
      const message = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Registration failed'
      throw new Error(message)
    }

    return data
  }, [])

  // Verify email with 6-digit OTP
  const verifyEmail = useCallback(async ({ email, code }) => {
    const response = await fetch(`${API_BASE_URL}/auth/verify-email`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, code: String(code).trim() }),
    })

    const data = await response.json()
    if (!response.ok) {
      const message = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Verification failed'
      throw new Error(message)
    }

    return data
  }, [])

  // Resend 6-digit code
  const resendCode = useCallback(async (email) => {
    const response = await fetch(`${API_BASE_URL}/auth/resend-code`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    })

    const data = await response.json()
    if (!response.ok) {
      const message = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Failed to resend code'
      throw new Error(message)
    }

    return data
  }, [])

  // Sign in
  const login = useCallback(async ({ email, password }) => {
    const response = await fetch(`${API_BASE_URL}/auth/signin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    })

    const data = await response.json()
    if (!response.ok) {
      const message = Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message || 'Sign in failed'
      const err = new Error(message)
      err.status = response.status
      err.isUnverified = response.status === 403
      throw err
    }

    setToken(data.accessToken)
    setUser(data.user)
    return data
  }, [])

  // Log out
  const logout = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      })
    } catch {
      // Ignore network errors on logout
    } finally {
      setToken(null)
      setUser(null)
    }
  }, [])

  // Authenticated fetch helper with automatic 1-time token refresh on 401
  const fetchWithAuth = useCallback(
    async (url, options = {}) => {
      const headers = {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      }

      let response = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      })

      if (response.status === 401) {
        // Attempt silent refresh
        try {
          const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: 'POST',
            credentials: 'include',
          })

          if (refreshRes.ok) {
            const data = await refreshRes.json()
            setToken(data.accessToken)
            setUser(data.user)

            // Retry original request with new token
            return await fetch(url, {
              ...options,
              headers: {
                ...(options.headers || {}),
                Authorization: `Bearer ${data.accessToken}`,
              },
              credentials: 'include',
            })
          } else {
            setToken(null)
            setUser(null)
          }
        } catch {
          setToken(null)
          setUser(null)
        }
      }

      return response
    },
    [token],
  )

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    signup,
    verifyEmail,
    resendCode,
    logout,
    fetchWithAuth,
    setUser,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
