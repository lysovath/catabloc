import { HomeNavbar, HomeFooter } from '../components/home'
import {
  HeroSection,
  HowItWorksSection,
  TeachersSection,
  GamesSection,
} from '../components/sections'

/**
 * Catabloc landing page.
 *
 * Section order follows the design: hero (with the animated game preview),
 * how a level works, teachers, games, footer. Navigation anchors scroll to
 * the section ids; Sign In / Get Started / Play use the existing routes.
 */
export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white font-sans text-gray-900">
      <HomeNavbar />
      <main className="flex-1">
        <HeroSection />
        <HowItWorksSection />
        <TeachersSection />
        <GamesSection />
      </main>
      <HomeFooter />
    </div>
  )
}
