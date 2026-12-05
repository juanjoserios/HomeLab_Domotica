import { AuthProvider } from './providers/AuthProvider'
import { useAuth } from './providers/useAuth'

import { TelemetryProvider } from './providers/TelemetryProvider'
import { DeviceProvider } from './providers/DeviceProvider'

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
      <TelemetryProvider>
        <DeviceProvider>
          <DashboardPage />
        </DeviceProvider>
      </TelemetryProvider>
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
