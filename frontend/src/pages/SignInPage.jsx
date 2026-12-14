import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Navbar } from '../components/layout'
import {
  Input,
  Button,
  CatDialogue,
  OtpInput,
  GoogleOAuthButton,
} from '../components/ui'
import { useLoginMutation, useVerifyEmailMutation, useResendCodeMutation } from '../services/api'
import catSilhouette from '../assets/cat-silhouette.png'

/**
 * Dedicated Sign In Page with Neo-Brutalist Card Layout matching Catabloc theme
 * Connected to NestJS Auth with in-memory token handling and email verification fallback.
 */
export default function SignInPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [login, { isLoading: isLoggingIn }] = useLoginMutation()
  const [verifyEmail, { isLoading: isVerifying }] = useVerifyEmailMutation()
  const [resendCode, { isLoading: isResending }] = useResendCodeMutation()
  const loading = isLoggingIn || isVerifying || isResending

  // Pre-fill email and notice if redirected from successful signup/verification
  const [formData, setFormData] = useState({
    email: location.state?.verifiedEmail || '',
    password: '',
  })

  // In case user hasn't verified email, support in-card verification fallback
  const [unverifiedMode, setUnverifiedMode] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  const [notice, setNotice] = useState(location.state?.message || '')
  const [error, setError] = useState('')

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }))
    setError('')
  }

  const navigateAfterLogin = (user) => {
    const defaultDestination =
      user.role === 'TEACHER' || user.role === 'ADMIN' ? '/teacher/games' : '/levels'
    const destination = location.state?.from?.pathname || defaultDestination
    navigate(destination, { replace: true })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')

    try {
      const { user } = await login({
        email: formData.email,
        password: formData.password,
      }).unwrap()
      navigateAfterLogin(user)
    } catch (err) {
      if (err.isUnverified) {
        setUnverifiedMode(true)
        setError('Your email is not verified yet. Please enter the verification code sent to your email.')
      } else {
        setError(err.message || 'Invalid credentials or login failed.')
      }
    }
  }

  const handleVerifySubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setError('Please enter the complete 6-digit code.')
      return
    }

    try {
      await verifyEmail({
        email: formData.email,
        code: otpCode.trim(),
      }).unwrap()
      if (formData.password) {
        const { user } = await login({
          email: formData.email,
          password: formData.password,
        }).unwrap()
        navigateAfterLogin(user)
      } else {
        setUnverifiedMode(false)
        setOtpCode('')
        setNotice('Email verified! You can now sign in with your password.')
      }
    } catch (err) {
      setError(err.message || 'Verification or sign-in failed. Please check the code.')
    }
  }

  const handleResend = async () => {
    if (resendCooldown > 0 || loading) return
    setError('')
    setNotice('')

    try {
      await resendCode(formData.email).unwrap()
      setNotice('A fresh verification code has been dispatched to your email!')
      setResendCooldown(30)
      const timer = setInterval(() => {
        setResendCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(timer)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } catch (err) {
      setError(err.message || 'Failed to resend code.')
    }
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-gray-900 font-sans flex flex-col justify-between relative overflow-hidden selection:bg-brand-blue selection:text-white">
      {/* Top Navbar with logo only */}
      <Navbar showLinks={false} showSignUp={false} />

      {/* Main Form Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12 z-10 w-full">
        <div className="w-full max-w-lg bg-white border-2 border-black rounded-xl shadow-[8px_8px_0px_#000] p-6 sm:p-8 md:p-10 relative">
          {/* Cat Avatar + Clean Speech Dialogue */}
          <CatDialogue
            message={
              unverifiedMode
                ? "hold on! we need to verify your email code first ( o.o )/"
                : "welcome back! let's continue your coding journey ( >v< )/"
            }
            className="mb-6 sm:mb-8"
          />

          {/* Success Notice Banner */}
          {notice && (
            <div className="mb-4 p-3 bg-blue-100 border-2 border-brand-blue rounded-md text-brand-blue font-retro text-xs font-bold shadow-[2px_2px_0px_#000]">
              {notice}
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className="mb-4 p-3 bg-red-100 border-2 border-red-600 rounded-md text-red-700 font-retro text-xs font-bold shadow-[2px_2px_0px_#000]">
              {error}
            </div>
          )}

          {unverifiedMode ? (
            /* OTP Verification Fallback */
            <form onSubmit={handleVerifySubmit} className="space-y-4 sm:space-y-5">
              <div className="bg-gray-50 border border-gray-300 p-3 rounded-md text-xs font-retro text-gray-700">
                <span>VERIFYING: </span>
                <span className="font-bold text-black">{formData.email}</span>
              </div>

              <OtpInput
                label="6-Digit Verification Code"
                value={otpCode}
                onChange={(code) => {
                  setOtpCode(code)
                  setError('')
                }}
                disabled={loading}
              />

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="neo"
                  size="md"
                  disabled={loading || otpCode.length < 6}
                  className="w-full py-3.5 text-sm uppercase"
                >
                  {loading ? 'VERIFYING...' : 'VERIFY EMAIL'}
                </Button>
              </div>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resendCooldown > 0 || loading}
                  className="font-retro text-xs text-black hover:text-brand-blue font-bold disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {resendCooldown > 0
                    ? `RESEND CODE IN ${resendCooldown}S`
                    : "RESEND CODE"}
                </button>
              </div>

              <div className="text-center pt-3 border-t border-gray-200 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setUnverifiedMode(false)
                    setError('')
                  }}
                  className="font-retro text-xs text-gray-600 hover:text-black underline cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          ) : (
            /* Standard Sign In Form */
            <form onSubmit={handleSubmit} className="space-y-5">
              <Input
                label="Email"
                type="email"
                required
                placeholder="ENTER YOUR EMAIL HERE"
                value={formData.email}
                onChange={handleChange('email')}
              />

              <Input
                label="Password"
                type="password"
                required
                placeholder="ENTER YOUR PASSWORD HERE"
                value={formData.password}
                onChange={handleChange('password')}
              />

              <div className="-mt-3 text-right">
                <Link
                  to="/forgot-password"
                  state={{ email: formData.email }}
                  className="font-retro text-xs text-black hover:text-brand-blue underline underline-offset-2 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>

              {/* Action Button */}
              <div className="pt-2">
                <Button
                  type="submit"
                  variant="neo"
                  size="md"
                  disabled={loading}
                  className="w-full py-3.5 text-sm uppercase"
                >
                  {loading ? 'SIGNING IN...' : 'SIGN IN'}
                </Button>
              </div>

              <div className="pt-2">
                <GoogleOAuthButton returnTo={location.state?.from?.pathname} />
              </div>

              {/* Navigation to Sign Up */}
              <div className="text-center pt-4 border-t border-gray-200 mt-6">
                <Link
                  to="/signup"
                  className="inline-block font-retro text-xs sm:text-sm text-black hover:text-brand-blue font-bold underline underline-offset-4 decoration-2 transition-colors"
                >
                  Don't have an account? Sign up
                </Link>
              </div>
            </form>
          )}
        </div>
      </main>

      {/* Decorative Bottom-Right Peeking Cat Ears Silhouette */}
      <div className="fixed bottom-0 right-0 pointer-events-none select-none z-0 flex items-end justify-end overflow-hidden">
        <img
          src={catSilhouette}
          alt=""
          className="w-36 sm:w-48 md:w-56 lg:w-64 max-w-[28vw] max-h-[22vh] h-auto object-contain block"
        />
      </div>
    </div>
  )
}
