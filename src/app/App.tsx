import { AuthProvider } from './providers/AuthProvider'
import { HomeProvider } from './providers/HomeProvider'
import { HomeDataProvider } from './providers/HomeDataProvider'
import { HomeDeviceCommandProvider } from './providers/HomeDeviceCommandProvider'
import { useAuth } from './providers/useAuth'

import LoginPage from '../features/auth/LoginPage'
import DashboardPage from '../features/dashboard/DashboardPage'

import './app.css'
import './authentication.css'

function SessionGate() {
  const {
    status,
    error,
    retrySession,
  } = useAuth()

  if (status === 'loading') {
    return (
      <main className="auth-state-page">
        <div className="auth-state-content">
          <span className="auth-loading-spinner" />

          <strong>Verificando sesión</strong>

          <p>
            Estamos comprobando tu acceso a HomeLab.
          </p>
        </div>
      </main>
    )
  }

  if (status === 'unavailable') {
    return (
      <main className="auth-state-page">
        <div className="auth-state-content">
          <span className="auth-state-symbol">!</span>

          <span className="auth-eyebrow">
            CONEXIÓN NO DISPONIBLE
          </span>

          <h1>No pudimos conectar</h1>

          <p role="alert">
            {error ?? 'No se pudo comprobar la sesión.'}
          </p>

          <button
            className="auth-retry-button"
            type="button"
            onClick={() => {
              void retrySession()
            }}
          >
            Reintentar conexión
          </button>
        </div>
      </main>
    )
  }

  if (status === 'unauthenticated') {
    return <LoginPage />
  }

  return (
    <div className="app">
      <HomeProvider onUnauthorized={retrySession}>
        <HomeDataProvider onUnauthorized={retrySession}>
          <HomeDeviceCommandProvider onUnauthorized={retrySession}>
            <DashboardPage />
          </HomeDeviceCommandProvider>
        </HomeDataProvider>
      </HomeProvider>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <SessionGate />
    </AuthProvider>
  )
}

export default App
