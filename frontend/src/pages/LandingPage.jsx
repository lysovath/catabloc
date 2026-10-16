import { useNavigate } from 'react-router-dom'
import { Navbar, Footer } from '../components/layout'
import { HeroSection } from '../components/sections'

/**
 * Catabloc Landing Page component
 *
 * Provides a minimal, focused single-screen hero experience
 * linking to the dedicated Sign Up and Sign In pages.
 */
export default function LandingPage() {
  const navigate = useNavigate()

  const handleStartNow = () => {
    navigate('/levels')
  }

  return (
    <div className="min-h-screen flex flex-col justify-between bg-white text-gray-900 font-sans selection:bg-brand-blue selection:text-white">
      {/* Top Navbar */}
      <Navbar
        links={[
          { label: 'Learn', href: '#learn' },
          { label: 'Classes', href: '#classes' },
          { label: 'About', href: '#about' },
        ]}
        signUpText="SIGN UP"
        signUpHref="/signup"
      />

      {/* Centered Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center py-8">
        <HeroSection onStartNow={handleStartNow} />
      </main>

      {/* Footer */}
      <Footer />
    </div>
  )
}
