import { z } from 'zod'

import type {
  DeviceCommandRepository,
} from '../../application/ports/DeviceCommandRepository'

import type {
  HomeDeviceCommand,
  SendHomeDeviceCommandInput,
} from '../../domain/devices/HomeDeviceCommand'

import { readCsrfToken } from '../http/readCsrfToken'

const deviceCommandSchema = z.object({
  id: z.string().uuid(),
  homeId: z.string().uuid(),
  deviceId: z.string().uuid(),

  commandType: z.enum([
    'SET_TARGET_TEMPERATURE',
    'SET_THERMOSTAT_MODE',
    'SET_RELAY',
  ]),

  capabilityCode: z.string(),
  reportedCapabilityCode: z.string(),
  desiredValue: z.unknown(),

  status: z.enum([
    'PENDING',
    'SENT',
    'ACKNOWLEDGED',
    'FAILED',
    'CANCELLED',
    'TIMEOUT',
  ]),

  createdAt: z.string(),
  sentAt: z.string().nullable(),
  completedAt: z.string().nullable(),
  errorCode: z.string().nullable(),
  errorMessage: z.string().nullable(),
}).strict()

interface ApiErrorPayload {
  error?: unknown
  message?: unknown
}

export class DeviceCommandApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(
    message: string,
    status: number,
    code: string,
  ) {
    super(message)

    this.name = 'DeviceCommandApiError'
    this.status = status
    this.code = code
  }
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function getErrorMessage(
  status: number,
  code: string,
  backendMessage: string | null,
): string {
  switch (status) {
    case 401:
      return 'La sesión ya no es válida. Iniciá sesión nuevamente.'

    case 403:
      if (code === 'csrf_validation_failed') {
        return 'No se pudo validar la seguridad de la sesión. Actualizá la página e intentá nuevamente.'
      }

      return 'No tenés permisos para controlar este dispositivo.'

    case 404:
      return 'El dispositivo o comando solicitado no existe o no está disponible.'

    case 409:
      return backendMessage ?? 'El dispositivo no puede ejecutar esta orden en este momento.'

    case 429:
      return 'Se alcanzó el límite de solicitudes. Intentá nuevamente más tarde.'

    default:
      if (status >= 500) {
        return 'El backend encontró un problema al procesar el comando.'
      }

      return backendMessage ?? 'No se pudo completar el comando.'
  }
}

async function createApiError(
  response: Response,
): Promise<DeviceCommandApiError> {
  let code = 'http_error'
  let backendMessage: string | null = null

  try {
    const payload: unknown = await response.json()

    if (isRecord(payload)) {
      const errorPayload = payload as ApiErrorPayload

      if (typeof errorPayload.error === 'string') {
        code = errorPayload.error
      }

      if (typeof errorPayload.message === 'string') {
        backendMessage = errorPayload.message
      }
    }
  } catch {
    // La respuesta puede no contener JSON.
  }

  return new DeviceCommandApiError(
    getErrorMessage(response.status, code, backendMessage),
    response.status,
    code,
  )
}

export default class HttpDeviceCommandRepository
implements DeviceCommandRepository {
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
      throw new DeviceCommandApiError(
        'No se pudo conectar con el backend de HomeLab.',
        0,
        'network_error',
      )
    }
  }

  private async readCommand(
    response: Response,
  ): Promise<HomeDeviceCommand> {
    let payload: unknown

    try {
      payload = await response.json()
    } catch {
      throw new DeviceCommandApiError(
        'El backend devolvió una respuesta JSON inválida.',
        502,
        'invalid_json',
      )
    }

    const result = z.object({
      command: deviceCommandSchema,
    }).strict().safeParse(payload)

    if (!result.success) {
      throw new DeviceCommandApiError(
        'El backend devolvió un comando con formato inválido.',
        502,
        'invalid_response',
      )
    }

    return result.data.command
  }

  async send(
    input: SendHomeDeviceCommandInput,
  ): Promise<HomeDeviceCommand> {
    const csrfToken = readCsrfToken()

    if (!csrfToken) {
      throw new DeviceCommandApiError(
        'No se encontró el token CSRF. Actualizá la página e intentá nuevamente.',
        403,
        'csrf_token_missing',
      )
    }

    const path =
      `/api/homes/${encodeURIComponent(input.homeId)}` +
      `/devices/${encodeURIComponent(input.deviceId)}/commands`

    const response = await this.request(path, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        'x-csrf-token': csrfToken,
        'Idempotency-Key': input.idempotencyKey,
      },
      body: JSON.stringify(input.command),
    })

    if (!response.ok) {
      throw await createApiError(response)
    }

    return this.readCommand(response)
  }

  async get(
    homeId: string,
    commandId: string,
  ): Promise<HomeDeviceCommand> {
    const path =
      `/api/homes/${encodeURIComponent(homeId)}` +
      `/commands/${encodeURIComponent(commandId)}`

    const response = await this.request(path, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    })

    if (!response.ok) {
      throw await createApiError(response)
    }

    return this.readCommand(response)
  }
}
