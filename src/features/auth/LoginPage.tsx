import {
  useState,
  type FormEvent,
} from 'react'

import { useAuth } from '../../app/providers/useAuth'

import './login.css'

function LoginPage() {
  const {
    login,
    error,
    clearError,
  } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (isSubmitting) {
      return
    }

    setIsSubmitting(true)

    try {
      await login({
        email: email.trim(),
        password,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <section className="auth-brand-panel">
          <div className="auth-brand">
            <span className="auth-brand-mark">H</span>

            <span className="auth-brand-name">
              HOMELAB
            </span>
          </div>

          <div className="auth-brand-content">
            <span className="auth-eyebrow">
              SMART HOME PLATFORM
            </span>

            <h1>
              Tu hogar.
              <br />
              <span>Todo conectado.</span>
            </h1>

            <p>
              Monitoreá tus ambientes, consultá el estado
              de tus dispositivos y gestioná tu hogar
              desde un solo lugar.
            </p>
          </div>

          <div className="auth-preview">
            <div className="auth-preview-header">
              <div>
                <span className="auth-preview-label">
                  VISTA GENERAL
                </span>
                <strong>Mi hogar</strong>
              </div>

              <span className="auth-preview-status">
                <span />
                Sistema activo
              </span>
            </div>

            <div className="auth-preview-metrics">
              <div>
                <span>Temperatura</span>
                <strong>22.4°</strong>
                <small>Interior</small>
              </div>

              <div>
                <span>Humedad</span>
                <strong>48%</strong>
                <small>Interior</small>
              </div>
            </div>

            <div className="auth-preview-footer">
              <span className="auth-preview-device-icon">⌂</span>

              <div>
                <strong>Tu hogar, en un solo lugar</strong>
                <span>Monitoreo y control inteligente</span>
              </div>

              <span className="auth-preview-indicator" />
            </div>
          </div>

          <span className="auth-brand-footer">
            HOME AUTOMATION · MONITORING · CONTROL
          </span>
        </section>

        <section className="auth-form-panel">
          <div className="auth-form-content">
            <div className="auth-form-heading">
              <span className="auth-eyebrow">
                ACCESO A LA PLATAFORMA
              </span>

              <h2>Bienvenido</h2>

              <p>
                Ingresá tus credenciales para acceder
                a tu hogar.
              </p>
            </div>

            <form
              className="auth-form"
              onSubmit={(event) => {
                void handleSubmit(event)
              }}
            >
              <div className="auth-field">
                <label htmlFor="auth-email">
                  Correo electrónico
                </label>

                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="nombre@correo.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    clearError()
                  }}
                  required
                  maxLength={254}
                  disabled={isSubmitting}
                />
              </div>

              <div className="auth-field">
                <label htmlFor="auth-password">
                  Contraseña
                </label>

                <input
                  id="auth-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Ingresá tu contraseña"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    clearError()
                  }}
                  required
                  maxLength={1024}
                  disabled={isSubmitting}
                />
              </div>

              {error && (
                <div
                  className="auth-error"
                  role="alert"
                >
                  <span className="auth-error-icon">!</span>
                  <span>{error}</span>
                </div>
              )}

              <button
                className="auth-submit"
                type="submit"
                disabled={
                  isSubmitting ||
                  !email.trim() ||
                  !password
                }
              >
                {isSubmitting
                  ? 'Verificando acceso...'
                  : 'Ingresar'}
              </button>
            </form>

            <div className="auth-security-note">
              <span className="auth-security-icon">◆</span>

              <p>
                Acceso protegido mediante autenticación
                y sesión segura.
              </p>
            </div>
          </div>

          <footer className="auth-form-footer">
            <span>HomeLab Smart Home</span>
            <span>Plataforma privada</span>
          </footer>
        </section>
      </div>
    </main>
  )
}

export default LoginPage
