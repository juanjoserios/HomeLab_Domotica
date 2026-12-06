import type {
  AuthRepository,
} from '../../application/ports/AuthRepository'

import type {
  AuthSession,
  LoginCredentials,
} from '../../domain/auth/AuthSession'

import {
  authSessionResponseSchema,
} from './AuthSchemas'

export class AuthApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(
    message: string,
    status: number,
    code: string,
  ) {
    super(message)
    this.name = 'AuthApiError'
    this.status = status
    this.code = code
  }
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseAuthSession(payload: unknown): AuthSession {
  const result = authSessionResponseSchema.safeParse(payload)

  if (!result.success) {
    throw new AuthApiError(
      'El servidor devolvió una respuesta de sesión inválida.',
      502,
      'invalid_response',
    )
  }

  return result.data
}

function getErrorMessage(
  status: number,
  code: string,
): string {
  if (status === 429) {
    return 'Se alcanzó el límite de intentos. Esperá unos minutos antes de volver a ingresar.'
  }

  switch (code) {
    case 'invalid_credentials':
      return 'El correo electrónico o la contraseña son incorrectos.'

    case 'invalid_request':
      return 'Los datos ingresados no tienen un formato válido.'

    case 'forbidden_origin':
      return 'El origen de la solicitud no está autorizado.'

    case 'csrf_validation_failed':
    case 'invalid_session_or_csrf':
      return 'No se pudo validar la seguridad de la sesión. Actualizá la página e intentá nuevamente.'

    case 'unauthenticated':
      return 'La sesión ya no es válida. Iniciá sesión nuevamente.'

    default:
      if (status >= 500) {
        return 'El servidor encontró un problema. Intentá nuevamente más tarde.'
      }

      if (status === 403) {
        return 'La solicitud fue rechazada por motivos de seguridad.'
      }

      return 'No se pudo completar la operación.'
  }
}

async function createApiError(
  response: Response,
): Promise<AuthApiError> {
  let code = 'http_error'

  try {
    const payload: unknown = await response.json()

    if (
      isRecord(payload) &&
      typeof payload.error === 'string'
    ) {
      code = payload.error
    }
  } catch {
    // La respuesta puede no contener JSON.
  }

  return new AuthApiError(
    getErrorMessage(response.status, code),
    response.status,
    code,
  )
}

async function readJsonPayload(
  response: Response,
): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    throw new AuthApiError(
      'El backend devolvió una respuesta JSON inválida.',
      502,
      'invalid_json',
    )
  }
}

function readCsrfCookie(): string | null {
  const cookieNames = [
    '__Host-homelab_csrf',
    'homelab_csrf',
  ]

  for (const name of cookieNames) {
    const prefix = `${name}=`

    const cookie = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix))

    if (cookie) {
      const value = cookie.slice(prefix.length)

      try {
        return decodeURIComponent(value)
      } catch {
        return value
      }
    }
  }

  return null
}

export default class HttpAuthRepository implements AuthRepository {
  private async request(
    path: string,
    init: RequestInit,
  ): Promise<Response> {
    try {
      return await fetch(path, {
        ...init,
        credentials: 'include',
        cache: 'no-store',
      })
    } catch {
      throw new AuthApiError(
        'No se pudo conectar con HomeLab. Comprobá que el backend esté funcionando.',
        0,
        'network_error',
      )
    }
  }

  async getSession(): Promise<AuthSession | null> {
    const response = await this.request('/api/auth/session', {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    })

    if (response.status === 401) {
      return null
    }

    if (!response.ok) {
      throw await createApiError(response)
    }

    const payload = await readJsonPayload(response)

    return parseAuthSession(payload)
  }

  async login(
    credentials: LoginCredentials,
  ): Promise<AuthSession> {
    const response = await this.request('/api/auth/login', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    })

    if (!response.ok) {
      throw await createApiError(response)
    }

    const payload = await readJsonPayload(response)

    return parseAuthSession(payload)
  }

  async logout(): Promise<void> {
    const csrfToken = readCsrfCookie()

    if (!csrfToken) {
      throw new AuthApiError(
        'No se encontró el token de seguridad CSRF. Actualizá la página e intentá nuevamente.',
        403,
        'csrf_token_missing',
      )
    }

    const response = await this.request('/api/auth/logout', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'x-csrf-token': csrfToken,
      },
    })

    if (response.status === 204) {
      return
    }

    if (!response.ok) {
      throw await createApiError(response)
    }
  }
}
