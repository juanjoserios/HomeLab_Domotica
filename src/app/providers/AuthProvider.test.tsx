// @vitest-environment jsdom

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'

import type {
  AuthRepository,
} from '../../application/ports/AuthRepository'

import type {
  AuthSession,
} from '../../domain/auth/AuthSession'

import { AuthProvider } from './AuthProvider'
import { useAuth } from './useAuth'

const authenticatedSession: AuthSession = {
  user: {
    id: 'user-1',
    email: 'owner@example.com',
    displayName: 'Propietario',
  },
  expiresAt: '2026-12-12T18:00:00.000Z',
}

function createRepository(): AuthRepository {
  return {
    getSession: vi.fn().mockResolvedValue(null),
    login: vi.fn().mockResolvedValue(authenticatedSession),
    logout: vi.fn().mockResolvedValue(undefined),
  }
}

function AuthConsumer() {
  const {
    status,
    user,
    error,
    isLoggingOut,
    login,
    logout,
    retrySession,
  } = useAuth()

  return (
    <section>
      <output data-testid="auth-status">
        {status}
      </output>

      <output data-testid="auth-user">
        {user?.displayName ?? ''}
      </output>

      <output data-testid="auth-error">
        {error ?? ''}
      </output>

      <output data-testid="auth-logout-loading">
        {isLoggingOut ? 'loading' : 'ready'}
      </output>

      <button
        type="button"
        onClick={() => {
          void login({
            email: 'owner@example.com',
            password: 'test-password',
          })
        }}
      >
        Login
      </button>

      <button
        type="button"
        onClick={() => {
          void logout()
        }}
      >
        Logout
      </button>

      <button
        type="button"
        onClick={() => {
          void retrySession()
        }}
      >
        Retry
      </button>
    </section>
  )
}

describe('AuthProvider', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('should restore an existing authenticated session', async () => {
    const repository = createRepository()

    vi.mocked(repository.getSession)
      .mockResolvedValue(authenticatedSession)

    render(
      <AuthProvider repository={repository}>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('authenticated')
    })

    expect(screen.getByTestId('auth-user').textContent)
      .toBe('Propietario')

    expect(repository.getSession)
      .toHaveBeenCalledOnce()
  })

  it('should expose unauthenticated status when no session exists', async () => {
    const repository = createRepository()

    render(
      <AuthProvider repository={repository}>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('unauthenticated')
    })

    expect(screen.getByTestId('auth-user').textContent)
      .toBe('')
  })

  it('should authenticate the user after a successful login', async () => {
    const repository = createRepository()

    render(
      <AuthProvider repository={repository}>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('unauthenticated')
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Login',
      }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('authenticated')
    })

    expect(repository.login).toHaveBeenCalledWith({
      email: 'owner@example.com',
      password: 'test-password',
    })
  })

  it('should clear the authenticated session after logout', async () => {
    const repository = createRepository()

    vi.mocked(repository.getSession)
      .mockResolvedValue(authenticatedSession)

    render(
      <AuthProvider repository={repository}>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('authenticated')
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Logout',
      }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('unauthenticated')
    })

    expect(repository.logout).toHaveBeenCalledOnce()
  })

  it('should expose an unavailable state and allow retrying the session', async () => {
    const repository = createRepository()

    vi.mocked(repository.getSession)
      .mockRejectedValueOnce(
        new Error('Backend no disponible'),
      )
      .mockResolvedValueOnce(authenticatedSession)

    render(
      <AuthProvider repository={repository}>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('unavailable')
    })

    expect(screen.getByTestId('auth-error').textContent)
      .toBe('Backend no disponible')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Retry',
      }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('authenticated')
    })

    expect(repository.getSession).toHaveBeenCalledTimes(2)
  })

  it('should remain unauthenticated when login fails', async () => {
    const repository = createRepository()

    vi.mocked(repository.login).mockRejectedValue(
      new Error('No se pudo completar el inicio de sesión.'),
    )

    render(
      <AuthProvider repository={repository}>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('unauthenticated')
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Login',
      }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-error').textContent)
        .toBe('No se pudo completar el inicio de sesión.')
    })

    expect(screen.getByTestId('auth-status').textContent)
      .toBe('unauthenticated')

    expect(screen.getByTestId('auth-user').textContent)
      .toBe('')
  })

  it('should preserve the authenticated session when logout fails', async () => {
    const repository = createRepository()

    vi.mocked(repository.getSession)
      .mockResolvedValue(authenticatedSession)

    vi.mocked(repository.logout).mockRejectedValue(
      new Error('No se pudo cerrar la sesión en el servidor.'),
    )

    render(
      <AuthProvider repository={repository}>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-status').textContent)
        .toBe('authenticated')
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Logout',
      }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('auth-error').textContent)
        .toBe('No se pudo cerrar la sesión en el servidor.')
    })

    expect(screen.getByTestId('auth-status').textContent)
      .toBe('authenticated')

    expect(screen.getByTestId('auth-user').textContent)
      .toBe('Propietario')

    expect(screen.getByTestId('auth-logout-loading').textContent)
      .toBe('ready')

    expect(repository.logout).toHaveBeenCalledOnce()
  })

})
