import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Navbar } from '../components/layout'
import { Button, CatDialogue, Input, OtpInput } from '../components/ui'
import {
  useForgotPasswordMutation,
  useVerifyResetCodeMutation,
  useResetPasswordMutation,
} from '../services/api'
import catSilhouette from '../assets/cat-silhouette.png'

export default function ForgotPasswordPage() {
  const location = useLocation()
  const [requestReset, { isLoading: isRequesting }] = useForgotPasswordMutation()
  const [verifyResetCode, { isLoading: isVerifying }] = useVerifyResetCodeMutation()
  const [resetPassword, { isLoading: isResetting }] = useResetPasswordMutation()
  const loading = isRequesting || isVerifying || isResetting

  const [step, setStep] = useState('request')
  const [email, setEmail] = useState(location.state?.email || '')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const handleRequestSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')

    try {
      await requestReset(email.trim()).unwrap()
      setStep('verify')
      setNotice(
        'If an account exists for this email, a 6-digit password reset code has been sent.',
      )
    } catch (requestError) {
      setError(requestError.message || 'Failed to request a password reset.')
    }
  }

  const handleVerifySubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')

    if (code.length !== 6) {
      setError('Please enter the complete 6-digit code.')
      return
    }

    try {
      await verifyResetCode({ email: email.trim(), code }).unwrap()
      setStep('reset')
      setNotice('Code verified. Choose a new password.')
    } catch (verifyError) {
      setError(verifyError.message || 'Code verification failed.')
    }
  }

  const handleResetSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError('Password must be between 8 and 128 characters.')
      return
    }
    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Password must contain at least one letter and one number.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      await resetPassword({
        email: email.trim(),
        code,
        newPassword,
      }).unwrap()
      setStep('complete')
      setNotice('Your password has been reset successfully.')
    } catch (resetError) {
      setError(resetError.message || 'Password reset failed.')
    }
  }

  const handleResend = async () => {
    setError('')
    setNotice('')

    try {
      await requestReset(email.trim()).unwrap()
      setCode('')
      setNotice(
        'If an account exists for this email, a new 6-digit password reset code has been sent.',
      )
    } catch (requestError) {
      setError(requestError.message || 'Failed to request a new reset code.')
    }
  }

  const goBack = (previousStep) => {
    setError('')
    setNotice('')
    setStep(previousStep)
  }

  const message = {
    request: "forgot your password? let's get you back in! ( o.o )",
    verify: "check your inbox for a 6-digit reset code! ( >v< )",
    reset: 'one more step! choose a new password. ( ^.^ )',
    complete: 'all set! your password has been changed. ( >v< )/',
  }[step]

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-gray-900 font-sans flex flex-col justify-between relative overflow-hidden selection:bg-brand-blue selection:text-white">
      <Navbar showLinks={false} showSignUp={false} />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12 z-10 w-full">
        <div className="w-full max-w-lg bg-white border-2 border-black rounded-xl shadow-[8px_8px_0px_#000] p-6 sm:p-8 md:p-10 relative">
          <CatDialogue message={message} className="mb-6 sm:mb-8" />

          {notice && (
            <div className="mb-4 p-3 bg-blue-100 border-2 border-brand-blue rounded-md text-brand-blue font-retro text-xs font-bold shadow-[2px_2px_0px_#000]">
              {notice}
            </div>
          )}

          {error && (
            <div role="alert" className="mb-4 p-3 bg-red-100 border-2 border-red-600 rounded-md text-red-700 font-retro text-xs font-bold shadow-[2px_2px_0px_#000]">
              {error}
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequestSubmit} className="space-y-5">
              <p className="font-retro text-xs leading-relaxed text-gray-700">
                Enter your account email. If it is registered, we will send a
                reset code that expires in 15 minutes.
              </p>
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                required
                disabled={loading}
                placeholder="ENTER YOUR EMAIL HERE"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setError('')
                }}
              />
              <Button
                type="submit"
                variant="neo"
                size="md"
                disabled={loading}
                className="w-full py-3.5 text-sm uppercase"
              >
                {isRequesting ? 'SENDING CODE...' : 'SEND RESET CODE'}
              </Button>
              <div className="text-center pt-3 border-t border-gray-200">
                <Link
                  to="/signin"
                  className="font-retro text-xs text-gray-600 hover:text-black underline transition-colors"
                >
                  Back to Sign In
                </Link>
              </div>
            </form>
          )}

          {step === 'verify' && (
            <form onSubmit={handleVerifySubmit} className="space-y-5">
              <div className="bg-gray-50 border border-gray-300 p-3 rounded-md text-xs font-retro text-gray-700">
                <span>RESETTING PASSWORD FOR: </span>
                <span className="font-bold text-black">{email}</span>
                <button
                  type="button"
                  onClick={() => goBack('request')}
                  className="ml-2 text-brand-blue underline hover:opacity-80"
                >
                  Change
                </button>
              </div>
              <OtpInput
                label="6-Digit Password Reset Code"
                value={code}
                onChange={(value) => {
                  setCode(value)
                  setError('')
                }}
                disabled={loading}
              />
              <Button
                type="submit"
                variant="neo"
                size="md"
                disabled={loading || code.length !== 6}
                className="w-full py-3.5 text-sm uppercase"
              >
                {isVerifying ? 'VERIFYING CODE...' : 'VERIFY CODE'}
              </Button>
              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={loading}
                  className="font-retro text-xs text-black hover:text-brand-blue font-bold disabled:text-gray-400 disabled:cursor-not-allowed"
                >
                  {isRequesting ? 'SENDING...' : 'SEND A NEW CODE'}
                </button>
              </div>
              <div className="text-center pt-3 border-t border-gray-200">
                <Link
                  to="/signin"
                  className="font-retro text-xs text-gray-600 hover:text-black underline transition-colors"
                >
                  Back to Sign In
                </Link>
              </div>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleResetSubmit} className="space-y-5">
              <Input
                label="New Password"
                type="password"
                autoComplete="new-password"
                required
                maxLength={128}
                disabled={loading}
                placeholder="8-128 CHARS, INCLUDE A LETTER AND NUMBER"
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value)
                  setError('')
                }}
              />
              <Input
                label="Confirm New Password"
                type="password"
                autoComplete="new-password"
                required
                maxLength={128}
                disabled={loading}
                placeholder="ENTER YOUR NEW PASSWORD AGAIN"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value)
                  setError('')
                }}
              />
              <Button
                type="submit"
                variant="neo"
                size="md"
                disabled={loading}
                className="w-full py-3.5 text-sm uppercase"
              >
                {isResetting ? 'RESETTING PASSWORD...' : 'RESET PASSWORD'}
              </Button>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => goBack('verify')}
                  disabled={loading}
                  className="font-retro text-xs text-gray-600 hover:text-black underline disabled:text-gray-400"
                >
                  Back to Code
                </button>
              </div>
            </form>
          )}

          {step === 'complete' && (
            <div className="space-y-5 text-center">
              <p className="font-retro text-xs leading-relaxed text-gray-700">
                You can now sign in with your new password.
              </p>
              <Link
                to="/signin"
                state={{
                  verifiedEmail: email,
                  message: 'Password reset successfully. Sign in with your new password.',
                }}
                className="inline-flex w-full items-center justify-center bg-brand-blue hover:bg-brand-blue-hover text-white border-2 border-black rounded-md shadow-[4px_4px_0px_#000] px-7 py-3 font-retro text-sm font-bold tracking-wider"
              >
                RETURN TO SIGN IN
              </Link>
            </div>
          )}
        </div>
      </main>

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
