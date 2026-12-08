import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Navbar } from '../components/layout'
import {
  Input,
  Button,
  CatDialogue,
  OtpInput,
  GoogleOAuthButton,
} from '../components/ui'
import {
  useSignupMutation,
  useVerifyEmailMutation,
  useResendCodeMutation,
  useLoginMutation,
} from '../services/api'
import catSilhouette from '../assets/cat-silhouette.png'

/**
 * Dedicated Sign Up Page with Neo-Brutalist Card Layout and In-Card 6-Digit OTP Verification
 */
export default function SignUpPage() {
  const navigate = useNavigate()
  const [signup, { isLoading: isSigningUp }] = useSignupMutation()
  const [verifyEmail, { isLoading: isVerifying }] = useVerifyEmailMutation()
  const [resendCode, { isLoading: isResending }] = useResendCodeMutation()
  const [login, { isLoading: isLoggingIn }] = useLoginMutation()
  const loading = isSigningUp || isVerifying || isResending || isLoggingIn

  // Step 1: 'register', Step 2: 'verify'
  const [step, setStep] = useState('register')

  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
  })
  const [role, setRole] = useState('STUDENT')

  const [otpCode, setOtpCode] = useState('')
  const [error, setError] = useState('')
  const [successInfo, setSuccessInfo] = useState('')
  const [resendCooldown, setResendCooldown] = useState(0)

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }))
    setError('')
  }

  const handleRegisterSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match!')
      return
    }

    try {
      await signup({
        email: formData.email,
        username: formData.username,
        password: formData.password,
        role,
      }).unwrap()
      setStep('verify')
      setSuccessInfo(`Verification code dispatched to ${formData.email}!`)
    } catch (err) {
      setError(err.message || 'Failed to create account. Please try again.')
    }
  }

  const handleVerifySubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setError('Please enter the complete 6-digit verification code.')
      return
    }

    try {
      await verifyEmail({
        email: formData.email,
        code: otpCode.trim(),
      }).unwrap()
      // Seamlessly auto-login using the credentials from registration
      const { user } = await login({
        email: formData.email,
        password: formData.password,
      }).unwrap()
      const destination =
        user.role === 'TEACHER' || user.role === 'ADMIN' ? '/teacher/games' : '/levels'
      navigate(destination, { replace: true })
    } catch (err) {
      setError(err.message || 'Verification or sign-in failed. Please check the code.')
    }
  }

  const handleResend = async () => {
    if (resendCooldown > 0 || loading) return
    setError('')
    setSuccessInfo('')

    try {
      await resendCode(formData.email).unwrap()
      setSuccessInfo('A fresh 6-digit code has been sent to your email!')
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
      setError(err.message || 'Failed to resend verification code.')
    }
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-gray-900 font-sans flex flex-col justify-between relative overflow-hidden selection:bg-brand-blue selection:text-white">
      {/* Top Navbar with logo only */}
      <Navbar showLinks={false} showSignUp={false} />

      {/* Main Form Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12 z-10 w-full">
        <div className="w-full max-w-lg bg-white border-2 border-black rounded-xl shadow-[8px_8px_0px_#000] p-6 sm:p-8 md:p-10 relative">
          {step === 'register' ? (
            <>
              {/* Cat Avatar + Clean Speech Dialogue */}
              <CatDialogue
                message="create an account now to save your progress and save your creation \( >v< )/"
                className="mb-6 sm:mb-8"
              />

              {error && (
                <div className="mb-4 p-3 bg-red-100 border-2 border-red-600 rounded-md text-red-700 font-retro text-xs font-bold shadow-[2px_2px_0px_#000]">
                  {error}
                </div>
              )}

              {/* Sign Up Form */}
              <form onSubmit={handleRegisterSubmit} className="space-y-4 sm:space-y-5">
                <fieldset className="space-y-2">
                  <legend className="font-retro font-bold text-sm sm:text-base text-black tracking-wide">
                    ACCOUNT TYPE
                  </legend>
                  {[
                    { value: 'STUDENT', label: 'Student' },
                    { value: 'TEACHER', label: 'Teacher' },
                  ].map((option) => (
                    <label
                      key={option.value}
                      className="flex items-center gap-3 rounded-md border-2 border-black bg-white px-4 py-3 font-retro text-sm shadow-[3px_3px_0px_#000] cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="role"
                        value={option.value}
                        checked={role === option.value}
                        onChange={() => setRole(option.value)}
                        disabled={loading}
                        className="accent-blue-600"
                      />
                      {option.label}
                    </label>
                  ))}
                </fieldset>

                <Input
                  label="Email"
                  type="email"
                  required
                  placeholder="ENTER YOUR EMAIL HERE"
                  value={formData.email}
                  onChange={handleChange('email')}
                />

                <Input
                  label="Username"
                  type="text"
                  required
                  placeholder="ENTER YOUR USERNAME HERE"
                  value={formData.username}
                  onChange={handleChange('username')}
                />

                <Input
                  label="Password"
                  type="password"
                  required
                  placeholder="MIN 8 CHARS (UPPER, LOWER, NUMBER)"
                  value={formData.password}
                  onChange={handleChange('password')}
                />

                <Input
                  label="Confirm Password"
                  type="password"
                  required
                  placeholder="CONFIRM YOUR PASSWORD"
                  value={formData.confirmPassword}
                  onChange={handleChange('confirmPassword')}
                />

                {/* Action Button */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    variant="neo"
                    size="md"
                    disabled={loading}
                    className="w-full py-3.5 text-sm uppercase"
                  >
                    {loading ? 'CREATING ACCOUNT...' : 'SIGN UP'}
                  </Button>
                </div>

                {/* Legal disclaimer */}
                <p className="text-[11px] sm:text-xs text-gray-700 text-center font-retro pt-2 leading-relaxed">
                  By continuing, you agree to our Terms of Service and Privacy Policy
                </p>

                {/* Navigation to Sign In */}
                <div className="text-center pt-3 border-t border-gray-200 mt-4">
                  <Link
                    to="/signin"
                    className="inline-block font-retro text-xs sm:text-sm text-black hover:text-brand-blue font-bold underline underline-offset-4 decoration-2 transition-colors"
                  >
                    I already have an account
                  </Link>
                </div>
              </form>

              <div className="mt-4">
                <GoogleOAuthButton role={role} />
              </div>
            </>
          ) : (
            <>
              {/* In-Card OTP Verification Step */}
              <CatDialogue
                message="i've sent a 6-digit code to your inbox! enter it below to activate your account."
                className="mb-6 sm:mb-8"
              />

              {successInfo && (
                <div className="mb-4 p-3 bg-blue-100 border-2 border-brand-blue rounded-md text-brand-blue font-retro text-xs font-bold shadow-[2px_2px_0px_#000]">
                  {successInfo}
                </div>
              )}

              {error && (
                <div className="mb-4 p-3 bg-red-100 border-2 border-red-600 rounded-md text-red-700 font-retro text-xs font-bold shadow-[2px_2px_0px_#000]">
                  {error}
                </div>
              )}

              <form onSubmit={handleVerifySubmit} className="space-y-4 sm:space-y-5">
                <div className="bg-gray-50 border border-gray-300 p-3 rounded-md text-xs font-retro text-gray-700">
                  <span>VERIFYING: </span>
                  <span className="font-bold text-black">{formData.email}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setStep('register')
                      setError('')
                      setSuccessInfo('')
                    }}
                    className="ml-2 text-brand-blue underline hover:opacity-80 cursor-pointer"
                  >
                    Change
                  </button>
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
                    {loading ? 'VERIFYING & ENTERING...' : 'VERIFY & CONTINUE'}
                  </Button>
                </div>

                {/* Resend Code Button */}
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={resendCooldown > 0 || loading}
                    className="font-retro text-xs text-black hover:text-brand-blue font-bold disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
                  >
                    {resendCooldown > 0
                      ? `RESEND CODE IN ${resendCooldown}S`
                      : "DIDN'T RECEIVE CODE? RESEND"}
                  </button>
                </div>

                {/* Cancel / Back to Sign In */}
                <div className="text-center pt-3 border-t border-gray-200 mt-4">
                  <Link
                    to="/signin"
                    className="inline-block font-retro text-xs text-gray-600 hover:text-black underline transition-colors"
                  >
                    Return to Sign In
                  </Link>
                </div>
              </form>
            </>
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
