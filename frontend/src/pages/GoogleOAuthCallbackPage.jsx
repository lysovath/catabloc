import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../features/auth'

function readOAuthCallback() {
  const params = new URLSearchParams(window.location.hash.slice(1))
  const oauthError = params.get('oauthError')
  if (oauthError) {
    return {
      error: params.get('message') || 'Google sign-in could not be completed.',
    }
  }

  return { returnTo: params.get('returnTo') }
}

export default function GoogleOAuthCallbackPage() {
  const navigate = useNavigate()
  const { user, isAuthenticated, loading } = useAuth()
  const handled = useRef(false)
  const [callback] = useState(readOAuthCallback)

  useEffect(() => {
    window.history.replaceState(
      window.history.state,
      '',
      `${window.location.pathname}${window.location.search}`,
    )

    if (
      handled.current ||
      callback.error ||
      loading ||
      !isAuthenticated ||
      !user
    ) {
      return
    }
    handled.current = true

    const isSafePath =
      callback.returnTo?.startsWith('/') && !callback.returnTo.startsWith('//')
    const destination = isSafePath
      ? callback.returnTo
      : user.role === 'TEACHER' || user.role === 'ADMIN'
        ? '/teacher/games'
        : '/levels'
    navigate(destination, { replace: true })
  }, [callback, isAuthenticated, loading, navigate, user])

  const error =
    callback.error ||
    (!loading && !isAuthenticated
      ? 'Could not restore your sign-in session. Please try again.'
      : '')

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F9FAFB] px-4">
      <section className="w-full max-w-lg rounded-xl border-2 border-black bg-white p-8 text-center shadow-[8px_8px_0px_#000]">
        {error ? (
          <>
            <h1 className="font-retro text-xl font-bold text-red-700">
              GOOGLE SIGN-IN FAILED
            </h1>
            <p className="mt-4 font-retro text-sm text-gray-700">{error}</p>
            <Link
              to="/signin"
              className="mt-6 inline-block font-retro text-sm font-bold text-brand-blue underline"
            >
              Return to sign in
            </Link>
          </>
        ) : (
          <>
            <h1 className="font-retro text-xl font-bold text-black">
              SIGNING YOU IN...
            </h1>
            <p className="mt-3 font-retro text-sm text-gray-600">
              Connecting your Catabloc account.
            </p>
          </>
        )}
      </section>
    </main>
  )
}
