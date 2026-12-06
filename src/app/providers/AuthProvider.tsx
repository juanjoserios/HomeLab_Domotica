import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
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

  const operationSequenceRef = useRef(0)
  const retryPromiseRef = useRef<Promise<void> | null>(null)
  const isLoggingOutRef = useRef(false)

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

  const retrySession = useCallback((): Promise<void> => {
    // No iniciar una consulta de sesión mientras el logout está pendiente.
    if (isLoggingOutRef.current) {
      return Promise.resolve()
    }

    // Los 401 concurrentes comparten una única consulta al backend.
    if (retryPromiseRef.current) {
      return retryPromiseRef.current
    }

    const operationId = ++operationSequenceRef.current

    setStatus('loading')
    setError(null)

    const retryPromise = (async () => {
      try {
        const session = await repository.getSession()

        if (operationSequenceRef.current !== operationId) {
          return
        }

        applySession(session)
      } catch (cause) {
        if (operationSequenceRef.current !== operationId) {
          return
        }

        setUser(null)
        setExpiresAt(null)
        setStatus('unavailable')
        setError(getErrorMessage(cause))
      }
    })().finally(() => {
      if (retryPromiseRef.current === retryPromise) {
        retryPromiseRef.current = null
      }
    })

    retryPromiseRef.current = retryPromise

    return retryPromise
  }, [repository, applySession])

  useEffect(() => {
    const operationId = ++operationSequenceRef.current
    let cancelled = false

    repository.getSession()
      .then((session) => {
        if (
          cancelled ||
          operationSequenceRef.current !== operationId
        ) {
          return
        }

        applySession(session)
      })
      .catch((cause: unknown) => {
        if (
          cancelled ||
          operationSequenceRef.current !== operationId
        ) {
          return
        }

        setUser(null)
        setExpiresAt(null)
        setStatus('unavailable')
        setError(getErrorMessage(cause))
      })

    return () => {
      cancelled = true
      operationSequenceRef.current += 1
      retryPromiseRef.current = null
    }
  }, [repository, applySession])

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      if (isLoggingOutRef.current) {
        return
      }

      const operationId = ++operationSequenceRef.current

      // Una recuperación anterior ya no puede determinar el estado final.
      retryPromiseRef.current = null
      setError(null)

      try {
        const session = await repository.login(credentials)

        if (operationSequenceRef.current !== operationId) {
          return
        }

        applySession(session)
      } catch (cause) {
        if (operationSequenceRef.current !== operationId) {
          return
        }

        setError(getErrorMessage(cause))
      }
    },
    [repository, applySession],
  )

  const logout = useCallback(async () => {
    // Evitar solicitudes de logout duplicadas.
    if (isLoggingOutRef.current) {
      return
    }

    isLoggingOutRef.current = true

    const operationId = ++operationSequenceRef.current

    retryPromiseRef.current = null
    setError(null)
    setIsLoggingOut(true)

    try {
      await repository.logout()

      if (operationSequenceRef.current === operationId) {
        applySession(null)
      }
    } catch (cause) {
      if (operationSequenceRef.current === operationId) {
        setError(getErrorMessage(cause))
      }
    } finally {
      isLoggingOutRef.current = false

      if (operationSequenceRef.current === operationId) {
        setIsLoggingOut(false)
      }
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
