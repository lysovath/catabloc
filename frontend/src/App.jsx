import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context'
import { ProtectedRoute } from './components/layout'
import {
  LandingPage,
  SignUpPage,
  SignInPage,
  DashboardPage,
  NotFoundPage,
} from './pages'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
