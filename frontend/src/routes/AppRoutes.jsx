import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from '../components/layout'

const LandingPage = lazy(() => import('../pages/LandingPage'))
const AboutPage = lazy(() => import('../pages/AboutPage'))
const SignUpPage = lazy(() => import('../pages/SignUpPage'))
const SignInPage = lazy(() => import('../pages/SignInPage'))
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'))
const GoogleOAuthCallbackPage = lazy(() => import('../pages/GoogleOAuthCallbackPage'))
const DashboardPage = lazy(() => import('../pages/DashboardPage'))
const MyClassesPage = lazy(() => import('../pages/MyClassesPage'))
const ClassDetailPage = lazy(() => import('../pages/ClassDetailPage'))
const TeacherClassesPage = lazy(() => import('../pages/TeacherClassesPage'))
const JoinClassPage = lazy(() => import('../pages/JoinClassPage'))
const LevelsPage = lazy(() => import('../pages/LevelsPage'))
const GamePage = lazy(() => import('../pages/GamePage'))
const TeacherGamesPage = lazy(() => import('../pages/TeacherGamesPage'))
const ErrorPage = lazy(() => import('../pages/NotFoundPage'))
const TeacherHomePage = lazy(() => import('../pages/TeacherHomePage'))

// Optional local dev preview route (isolated and gitignored)
const previewModules = import.meta.glob('../preview/LevelPreviewPage.jsx', { eager: true })
const LevelPreviewPage = previewModules['../preview/LevelPreviewPage.jsx']?.default

export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F9FAFB] dark:bg-black">
          <div className="w-12 h-12 border-4 border-black border-t-brand-blue rounded-full animate-spin" />
        </div>
      }
    >
      <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/signin" element={<SignInPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/auth/callback" element={<GoogleOAuthCallbackPage />} />
      <Route
        path="/join/:token"
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'ADMIN']}>
            <JoinClassPage />
          </ProtectedRoute>
        }
      />
      <Route path="/levels" element={<LevelsPage />} />
      <Route path="/game/:id" element={<GamePage />} />
      <Route
        path="/teacher"
        element={
          <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
            <TeacherHomePage />
          </ProtectedRoute>
        }
      />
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
        path="/teacher/classes"
        element={
          <ProtectedRoute allowedRoles={['TEACHER', 'ADMIN']}>
            <TeacherClassesPage />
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
      <Route path="/error/:statusCode" element={<ErrorPage />} />
      <Route path="*" element={<ErrorPage />} />
      </Routes>
    </Suspense>
  )
}
