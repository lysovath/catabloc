import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Input, Button } from '../components/ui'
import catLogo from '../assets/catabloc-logo.svg'

/**
 * Dedicated Sign Up Page matching the Catabloc mockup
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
    <div className="min-h-screen bg-white text-gray-900 font-sans flex flex-col justify-between relative overflow-hidden selection:bg-brand-blue selection:text-white">
      {/* Top Header / Back to Home navigation */}
      <header className="w-full px-6 py-4 flex items-center justify-between z-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 font-bold text-sm text-gray-700 hover:text-black transition-colors group"
        >
          <span className="text-lg transition-transform group-hover:-translate-x-1">←</span>
          <span className="font-sans">Back to Home</span>
        </Link>
      </header>

      {/* Main Form Container */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-6 z-10 w-full max-w-xl mx-auto">
        {/* Cat Avatar + Speech Bubble Header */}
        <div className="flex items-center gap-4 sm:gap-6 mb-8 w-full max-w-lg">
          <img
            src={catLogo}
            alt="Cat Mascot"
            className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 object-contain [image-rendering:pixelated]"
          />
          <div className="flex-1 bg-[#d9d9d9] border border-gray-500 rounded-2xl px-5 py-3.5 shadow-sm">
            <p className="font-retro text-xs sm:text-sm text-gray-900 leading-relaxed">
              create an account now to save your progress and save your creation \( &gt;v&lt; )/
            </p>
          </div>
        </div>

        {/* Sign Up Form */}
        <form onSubmit={handleSubmit} className="w-full max-w-lg space-y-5">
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
          <div className="pt-4 flex justify-center">
            <Button
              type="submit"
              variant="retro-3d"
              size="md"
              className="w-48 py-3.5 rounded-2xl text-sm"
            >
              SIGN UP
            </Button>
          </div>

          {/* Legal disclaimer */}
          <p className="text-xs sm:text-sm text-gray-800 text-center font-retro pt-4 tracking-normal">
            By continuing, you agree to our Terms of Service and Privacy Policy
          </p>

          {/* Navigation to Sign In */}
          <div className="text-center pt-2">
            <Link
              to="/signin"
              className="text-sm font-retro text-black hover:text-brand-blue hover:underline underline-offset-4 transition-colors"
            >
              I already have an account
            </Link>
          </div>
        </form>
      </main>

      {/* Decorative Bottom-Right Peeking Cat Ears Silhouette */}
      <div className="absolute -bottom-2 -right-4 pointer-events-none select-none z-0">
        <svg
          className="w-44 h-32 sm:w-56 sm:h-40 md:w-64 md:h-48 text-black fill-current"
          viewBox="0 0 200 150"
        >
          <path d="M 0 150 C 20 120, 30 100, 35 60 L 60 10 C 65 2, 70 2, 75 10 L 95 65 C 105 60, 115 60, 125 65 L 145 10 C 150 2, 155 2, 160 10 L 185 60 C 190 100, 200 120, 220 150 Z" />
        </svg>
      </div>
    </div>
  )
}
