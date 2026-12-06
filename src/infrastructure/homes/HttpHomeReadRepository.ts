import type {
  HomeReadRepository,
} from '../../application/ports/HomeReadRepository'

import type {
  HomeDevice,
  HomeMeasurementQuery,
  HomeMeasurementResult,
  HomeSpace,
  HomeSummary,
} from '../../domain/homes/Home'

interface ApiErrorPayload {
  error?: unknown
}

export class HomeReadApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(
    message: string,
    status: number,
    code: string,
  ) {
    super(message)

    this.name = 'HomeReadApiError'
    this.status = status
    this.code = code
  }
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readArray<T>(
  payload: unknown,
  property: string,
): T[] {
  if (
    !isRecord(payload) ||
    !Array.isArray(payload[property])
  ) {
    throw new HomeReadApiError(
      'El servidor devolvió una respuesta con formato inválido.',
      502,
      'invalid_response',
    )
  }

  return payload[property] as T[]
}

function readMeasurements(
  payload: unknown,
): HomeMeasurementResult {
  if (!isRecord(payload)) {
    throw new HomeReadApiError(
      'El servidor devolvió una respuesta de mediciones inválida.',
      502,
      'invalid_response',
    )
  }

  const measurements = payload.measurements
  const pagination = payload.pagination

  if (
    !Array.isArray(measurements) ||
    !isRecord(pagination) ||
    typeof pagination.limit !== 'number' ||
    typeof pagination.returned !== 'number'
  ) {
    throw new HomeReadApiError(
      'El servidor devolvió datos de mediciones incompletos.',
      502,
      'invalid_response',
    )
  }

  return {
    measurements: measurements as HomeMeasurementResult['measurements'],
    pagination: {
      limit: pagination.limit,
      returned: pagination.returned,
    },
  }
}

function getErrorMessage(
  status: number,
  code: string,
): string {
  switch (status) {
    case 401:
      return 'La sesión ya no es válida. Iniciá sesión nuevamente.'

    case 403:
      return 'No tenés permisos para consultar este hogar.'

    case 404:
      return 'El hogar solicitado no existe o no está disponible para tu usuario.'

    case 429:
      return 'Se alcanzó el límite de solicitudes. Intentá nuevamente más tarde.'

    default:
      if (status >= 500) {
        return 'El backend encontró un problema al consultar los datos.'
      }

      if (code === 'invalid_home_id') {
        return 'El identificador del hogar no es válido.'
      }

      return 'No se pudo completar la consulta.'
  }
}

async function createApiError(
  response: Response,
): Promise<HomeReadApiError> {
  let code = 'http_error'

  try {
    const payload = await response.json() as ApiErrorPayload

    if (typeof payload.error === 'string') {
      code = payload.error
    }
  } catch {
    // La respuesta puede no contener JSON.
  }

  return new HomeReadApiError(
    getErrorMessage(response.status, code),
    response.status,
    code,
  )
}

export default class HttpHomeReadRepository
  implements HomeReadRepository
{
  private async request(
    path: string,
  ): Promise<Response> {
    try {
      return await fetch(path, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      })
    } catch {
      throw new HomeReadApiError(
        'No se pudo conectar con el backend de HomeLab.',
        0,
        'network_error',
      )
    }
  }

  private async getPayload(
    path: string,
  ): Promise<unknown> {
    const response = await this.request(path)

    if (!response.ok) {
      throw await createApiError(response)
    }

    try {
      return await response.json()
    } catch {
      throw new HomeReadApiError(
        'El backend devolvió una respuesta JSON inválida.',
        502,
        'invalid_json',
      )
    }
  }

  async getHomes(): Promise<HomeSummary[]> {
    const payload = await this.getPayload('/api/homes')

    return readArray<HomeSummary>(payload, 'homes')
  }

  async getSpaces(
    homeId: string,
  ): Promise<HomeSpace[]> {
    const payload = await this.getPayload(
      `/api/homes/${encodeURIComponent(homeId)}/spaces`,
    )

    return readArray<HomeSpace>(payload, 'spaces')
  }

  async getDevices(
    homeId: string,
  ): Promise<HomeDevice[]> {
    const payload = await this.getPayload(
      `/api/homes/${encodeURIComponent(homeId)}/devices`,
    )

    return readArray<HomeDevice>(payload, 'devices')
  }

  async getMeasurements(
    homeId: string,
    query: HomeMeasurementQuery = {},
  ): Promise<HomeMeasurementResult> {
    const parameters = new URLSearchParams()

    if (query.limit !== undefined) {
      parameters.set('limit', String(query.limit))
    }

    if (query.from !== undefined) {
      parameters.set('from', query.from)
    }

    if (query.to !== undefined) {
      parameters.set('to', query.to)
    }

    const queryString = parameters.toString()

    const path =
      `/api/homes/${encodeURIComponent(homeId)}/measurements` +
      (queryString ? `?${queryString}` : '')

    const payload = await this.getPayload(path)

    return readMeasurements(payload)
  }
}
