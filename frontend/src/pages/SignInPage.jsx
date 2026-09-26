import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Navbar } from '../components/layout'
import { Input, Button, CatDialogue } from '../components/ui'
import catSilhouette from '../assets/cat-silhouette.png'

/**
 * Dedicated Sign In Page with Neo-Brutalist Card Layout matching Catabloc theme
 */
export default function SignInPage() {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    alert(`Welcome back to CATABLOC, ${formData.email}!`)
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
            message="welcome back! let's continue your coding journey \( >v< )/"
            className="mb-6 sm:mb-8"
          />

          {/* Sign In Form */}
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

            {/* Action Button */}
            <div className="pt-2">
              <Button
                type="submit"
                variant="neo"
                size="md"
                className="w-full py-3.5 text-sm uppercase"
              >
                SIGN IN
              </Button>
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
