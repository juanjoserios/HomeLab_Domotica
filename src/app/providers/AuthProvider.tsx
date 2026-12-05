import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import type {
  AuthRepository,
} from '../../application/ports/AuthRepository'

import type {
  AuthenticatedUser,
  AuthSession,
  LoginCredentials,
} from '../../domain/auth/AuthSession'

import HttpAuthRepository from '../../infrastructure/auth/HttpAuthRepository'

import {
  AuthContext,
  type AuthStatus,
} from './AuthContext'

interface AuthProviderProps {
  children: ReactNode
  repository?: AuthRepository
}

const defaultRepository: AuthRepository =
  new HttpAuthRepository()

function getErrorMessage(cause: unknown): string {
  if (cause instanceof Error) {
    return cause.message
  }

  return 'Ocurrió un error inesperado durante la autenticación.'
}

export function AuthProvider({
  children,
  repository = defaultRepository,
}: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<AuthenticatedUser | null>(null)
  const [expiresAt, setExpiresAt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const applySession = useCallback(
    (session: AuthSession | null) => {
      setUser(session?.user ?? null)
      setExpiresAt(session?.expiresAt ?? null)
      setStatus(
        session
          ? 'authenticated'
          : 'unauthenticated',
      )
    },
    [],
  )

  const retrySession = useCallback(async () => {
    setStatus('loading')
    setError(null)

    try {
      const session = await repository.getSession()
      applySession(session)
    } catch (cause) {
      setUser(null)
      setExpiresAt(null)
      setStatus('unavailable')
      setError(getErrorMessage(cause))
    }
  }, [repository, applySession])

  useEffect(() => {
    let cancelled = false

    repository.getSession()
      .then((session) => {
        if (!cancelled) {
          applySession(session)
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) {
          return
        }

        setUser(null)
        setExpiresAt(null)
        setStatus('unavailable')
        setError(getErrorMessage(cause))
      })

    return () => {
      cancelled = true
    }
  }, [repository, applySession])

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      setError(null)

      try {
        const session = await repository.login(credentials)
        applySession(session)
      } catch (cause) {
        setError(getErrorMessage(cause))
      }
    },
    [repository, applySession],
  )

  const logout = useCallback(async () => {
    setError(null)
    setIsLoggingOut(true)

    try {
      await repository.logout()
      applySession(null)
    } catch (cause) {
      setError(getErrorMessage(cause))
    } finally {
      setIsLoggingOut(false)
    }
  }, [repository, applySession])

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  const contextValue = useMemo(
    () => ({
      status,
      user,
      expiresAt,
      error,
      isLoggingOut,
      login,
      logout,
      retrySession,
      clearError,
    }),
    [
      status,
      user,
      expiresAt,
      error,
      isLoggingOut,
      login,
      logout,
      retrySession,
      clearError,
    ],
  )

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}
