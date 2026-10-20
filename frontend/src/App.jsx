import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context'
import { ProtectedRoute } from './components/layout'
import {
  LandingPage,
  SignUpPage,
  SignInPage,
  DashboardPage,
  LevelsPage,
  GamePage,
  NotFoundPage,
} from './pages'

// Optional local dev preview route (isolated and gitignored)
const previewModules = import.meta.glob('./preview/LevelPreviewPage.jsx', { eager: true })
const LevelPreviewPage = previewModules['./preview/LevelPreviewPage.jsx']?.default

function GoogleAuthRedirect() {
  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
    window.location.href = `${apiUrl}/auth/google`
  }, [])

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center font-retro text-sm p-4 text-center">
      REDIRECTING TO GOOGLE AUTHENTICATION...
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/auth/google" element={<GoogleAuthRedirect />} />
          <Route path="/levels" element={<LevelsPage />} />
          <Route path="/game/:id" element={<GamePage />} />
          {/* <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          /> */}
          {LevelPreviewPage && (
            <Route path="/preview/level" element={<LevelPreviewPage />} />
          )}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
