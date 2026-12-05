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

import { AuthProvider } from '../../app/providers/AuthProvider'
import { useAuth } from '../../app/providers/useAuth'

import LoginPage from './LoginPage'

const authenticatedSession = {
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

function LoginHarness() {
  const { status } = useAuth()

  if (status === 'loading') {
    return <p>Comprobando sesión</p>
  }

  if (status === 'authenticated') {
    return <p>Sesión iniciada</p>
  }

  return <LoginPage />
}

describe('LoginPage', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('should authenticate using the submitted form credentials', async () => {
    const repository = createRepository()

    render(
      <AuthProvider repository={repository}>
        <LoginHarness />
      </AuthProvider>,
    )

    await screen.findByLabelText('Correo electrónico')

    fireEvent.change(
      screen.getByLabelText('Correo electrónico'),
      {
        target: {
          value: 'owner@example.com',
        },
      },
    )

    fireEvent.change(
      screen.getByLabelText('Contraseña'),
      {
        target: {
          value: 'test-password',
        },
      },
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Ingresar',
      }),
    )

    await waitFor(() => {
      expect(screen.getByText('Sesión iniciada'))
        .toBeInTheDocument()
    })

    expect(repository.login).toHaveBeenCalledWith({
      email: 'owner@example.com',
      password: 'test-password',
    })
  })

  it('should display authentication errors', async () => {
    const repository = createRepository()

    vi.mocked(repository.login)
      .mockRejectedValue(
        new Error(
          'El correo electrónico o la contraseña son incorrectos.',
        ),
      )

    render(
      <AuthProvider repository={repository}>
        <LoginHarness />
      </AuthProvider>,
    )

    await screen.findByLabelText('Correo electrónico')

    fireEvent.change(
      screen.getByLabelText('Correo electrónico'),
      {
        target: {
          value: 'owner@example.com',
        },
      },
    )

    fireEvent.change(
      screen.getByLabelText('Contraseña'),
      {
        target: {
          value: 'wrong-password',
        },
      },
    )

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Ingresar',
      }),
    )

    expect(
      await screen.findByRole('alert'),
    ).toHaveTextContent(
      'El correo electrónico o la contraseña son incorrectos.',
    )
  })
})
