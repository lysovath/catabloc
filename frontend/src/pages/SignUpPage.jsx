import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Navbar } from '../components/layout'
import { Input, Button, CatDialogue } from '../components/ui'
import catSilhouette from '../assets/cat-silhouette.png'

/**
 * Dedicated Sign Up Page with Neo-Brutalist Card Layout matching Catabloc theme
 */
export default function SignUpPage() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
  })
  const [error, setError] = useState('')

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }))
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match!')
      return
    }
    alert(`Account created successfully for ${formData.username || formData.email}!`)
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa] text-gray-900 font-sans flex flex-col justify-between relative overflow-hidden selection:bg-brand-blue selection:text-white">
      {/* Top Navbar with logo only (navigates back to root '/') */}
      <Navbar showLinks={false} showSignUp={false} />

      {/* Main Form Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12 z-10 w-full">
        {/* Distinct Neo-Brutalist Container Card */}
        <div className="w-full max-w-lg bg-white border-2 border-black rounded-xl shadow-[8px_8px_0px_#000] p-6 sm:p-8 md:p-10 relative">
          {/* Cat Avatar + Clean Speech Dialogue */}
          <CatDialogue
            message="create an account now to save your progress and save your creation \( >v< )/"
            className="mb-6 sm:mb-8"
          />

          {/* Sign Up Form */}
          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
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
              placeholder="ENTER YOUR PASSWORD HERE"
              value={formData.password}
              onChange={handleChange('password')}
            />

            <Input
              label="Confirm Password"
              type="password"
              required
              placeholder="ENTER YOUR PASSWORD HERE"
              value={formData.confirmPassword}
              onChange={handleChange('confirmPassword')}
              error={error}
            />

            {/* Action Button */}
            <div className="pt-2">
              <Button
                type="submit"
                variant="neo"
                size="md"
                className="w-full py-3.5 text-sm uppercase"
              >
                SIGN UP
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
        </div>
      </main>

      {/* Decorative Bottom-Right Peeking Cat Ears Silhouette (Cleanly Anchored) */}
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
