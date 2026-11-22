import { Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from '../components/layout'
import {
  LandingPage,
  SignUpPage,
  SignInPage,
  GoogleOAuthCallbackPage,
  DashboardPage,
  MyClassesPage,
  ClassDetailPage,
  LevelsPage,
  GamePage,
  TeacherGamesPage,
  NotFoundPage,
} from '../pages'

// Optional local dev preview route (isolated and gitignored)
const previewModules = import.meta.glob('../preview/LevelPreviewPage.jsx', { eager: true })
const LevelPreviewPage = previewModules['../preview/LevelPreviewPage.jsx']?.default

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/signin" element={<SignInPage />} />
      <Route path="/auth/callback" element={<GoogleOAuthCallbackPage />} />
      <Route path="/levels" element={<LevelsPage />} />
      <Route path="/game/:id" element={<GamePage />} />
      <Route
        path="/create-game"
        element={
          <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
            <TeacherGamesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teacher/games"
        element={
          <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
            <TeacherGamesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-classes"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
            <MyClassesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-classes/:id"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
            <ClassDetailPage />
          </ProtectedRoute>
        }
      />
      {LevelPreviewPage && <Route path="/preview/level" element={<LevelPreviewPage />} />}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
