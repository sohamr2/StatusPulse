import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import StatusPage from './pages/StatusPage'
import AdminPage from './pages/AdminPage'
import ServiceDetailPage from './pages/ServiceDetailPage'
import LoginPage from './pages/LoginPage'
import SetupPage from './pages/SetupPage'

/** Blank slate while AuthProvider resolves token + setup status */
function Splash() {
  return <div className="min-h-dvh bg-slate-50" />
}

/** /admin — requires authentication */
function ProtectedRoute({ children }) {
  const { isAuthenticated, loading, needsSetup } = useAuth()
  if (loading) return <Splash />
  if (needsSetup) return <Navigate to="/setup" replace />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return children
}

/** /login — redirects away once authenticated or if setup is needed */
function LoginRoute({ children }) {
  const { isAuthenticated, loading, needsSetup } = useAuth()
  if (loading) return <Splash />
  if (isAuthenticated) return <Navigate to="/admin" replace />
  if (needsSetup) return <Navigate to="/setup" replace />
  return children
}

/** /setup — only accessible when no users exist */
function SetupRoute({ children }) {
  const { isAuthenticated, loading, needsSetup } = useAuth()
  if (loading) return <Splash />
  if (isAuthenticated) return <Navigate to="/admin" replace />
  if (!needsSetup) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/" element={<StatusPage />} />
          <Route path="/status/:id" element={<ServiceDetailPage />} />

          {/* Auth */}
          <Route path="/login" element={<LoginRoute><LoginPage /></LoginRoute>} />
          <Route path="/setup" element={<SetupRoute><SetupPage /></SetupRoute>} />

          {/* Protected */}
          <Route path="/admin" element={<ProtectedRoute><AdminPage /></ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
