// @vitest-environment jsdom

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import HttpAuthRepository from './HttpAuthRepository'

const authenticatedSession = {
  user: {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'owner@example.com',
    displayName: 'Propietario',
  },
  expiresAt: '2026-12-12T18:00:00.000Z',
}

function jsonResponse(
  payload: unknown,
  status = 200,
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json',
    },
  })
}

const fetchMock = vi.fn()

describe('HttpAuthRepository', () => {
  const repository = new HttpAuthRepository()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)

    document.cookie =
      'homelab_csrf=; Max-Age=0; path=/'

    document.cookie =
      '__Host-homelab_csrf=; Max-Age=0; Secure; Path=/'
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.cookie =
      'homelab_csrf=; Max-Age=0; path=/'

    document.cookie =
      '__Host-homelab_csrf=; Max-Age=0; Secure; Path=/'
  })

  it('should recover the authenticated session using cookies', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(authenticatedSession),
    )

    const session = await repository.getSession()

    expect(session).toEqual(authenticatedSession)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/session',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      }),
    )
  })

  it('should return null when no valid session exists', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: 'unauthenticated',
          message: 'A valid session is required.',
        },
        401,
      ),
    )

    const session = await repository.getSession()

    expect(session).toBeNull()
  })

  it('should send login credentials and include cookies', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(authenticatedSession),
    )

    const session = await repository.login({
      email: 'owner@example.com',
      password: 'test-password',
    })

    expect(session).toEqual(authenticatedSession)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        body: JSON.stringify({
          email: 'owner@example.com',
          password: 'test-password',
        }),
      }),
    )
  })

  it('should translate invalid credentials into a user-friendly error', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: 'invalid_credentials',
          message: 'Email or password is incorrect.',
        },
        401,
      ),
    )

    await expect(
      repository.login({
        email: 'owner@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toThrow(
      'El correo electrónico o la contraseña son incorrectos.',
    )
  })

  it('should send the CSRF cookie in the logout request', async () => {
    document.cookie =
      'homelab_csrf=csrf-test-token; path=/'

    fetchMock.mockResolvedValue(
      new Response(null, {
        status: 204,
      }),
    )

    await repository.logout()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({
          'x-csrf-token': 'csrf-test-token',
        }),
      }),
    )
  })

  it('should not send logout when the CSRF cookie is missing', async () => {
    await expect(
      repository.logout(),
    ).rejects.toThrow(
      'No se encontró el token de seguridad CSRF.',
    )

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('should report network failures as retryable API errors', async () => {
    fetchMock.mockRejectedValue(
      new TypeError('Failed to fetch'),
    )

    await expect(
      repository.getSession(),
    ).rejects.toMatchObject({
      name: 'AuthApiError',
      status: 0,
      code: 'network_error',
    })
  })

  it('should report server failures without treating them as unauthenticated', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: 'service_unavailable',
          message: 'Service unavailable.',
        },
        503,
      ),
    )

    await expect(
      repository.getSession(),
    ).rejects.toMatchObject({
      name: 'AuthApiError',
      status: 503,
      code: 'service_unavailable',
      message: 'El servidor encontró un problema. Intentá nuevamente más tarde.',
    })
  })

  it('should reject structurally invalid session responses', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        user: {
          id: 123,
          email: 'owner@example.com',
          displayName: 'Propietario',
        },
        expiresAt: '2026-12-12T18:00:00.000Z',
      }),
    )

    await expect(
      repository.getSession(),
    ).rejects.toMatchObject({
      name: 'AuthApiError',
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should prefer the production CSRF cookie when both cookie names exist', async () => {
    document.cookie =
      'homelab_csrf=csrf-development-token; path=/'

    document.cookie =
      '__Host-homelab_csrf=csrf-production-token; Secure; Path=/'

    expect(document.cookie).toContain(
      '__Host-homelab_csrf=csrf-production-token',
    )

    fetchMock.mockResolvedValue(
      new Response(null, {
        status: 204,
      }),
    )

    await repository.logout()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/logout',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'x-csrf-token': 'csrf-production-token',
        }),
      }),
    )
  })


  it('should reject session responses with malformed UUIDs', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        ...authenticatedSession,
        user: {
          ...authenticatedSession.user,
          id: 'user-1',
        },
      }),
    )

    await expect(
      repository.getSession(),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject session responses with invalid email addresses', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        ...authenticatedSession,
        user: {
          ...authenticatedSession.user,
          email: 'correo-invalido',
        },
      }),
    )

    await expect(
      repository.getSession(),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject session responses with blank display names', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        ...authenticatedSession,
        user: {
          ...authenticatedSession.user,
          displayName: '   ',
        },
      }),
    )

    await expect(
      repository.getSession(),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject session responses with invalid expiration dates', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        ...authenticatedSession,
        expiresAt: 'fecha-invalida',
      }),
    )

    await expect(
      repository.getSession(),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject successful session responses containing unexpected fields', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        ...authenticatedSession,
        unexpected: true,
      }),
    )

    await expect(
      repository.getSession(),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should translate malformed successful session JSON into an API error', async () => {
    fetchMock.mockResolvedValue(
      new Response('{ invalid json', {
        status: 200,
        headers: {
          'content-type': 'application/json',
        },
      }),
    )

    await expect(
      repository.getSession(),
    ).rejects.toMatchObject({
      name: 'AuthApiError',
      status: 502,
      code: 'invalid_json',
    })
  })

  it('should translate malformed successful login JSON into an API error', async () => {
    fetchMock.mockResolvedValue(
      new Response('{ invalid json', {
        status: 200,
        headers: {
          'content-type': 'application/json',
        },
      }),
    )

    await expect(
      repository.login({
        email: 'owner@example.com',
        password: 'test-password',
      }),
    ).rejects.toMatchObject({
      name: 'AuthApiError',
      status: 502,
      code: 'invalid_json',
    })
  })

})
