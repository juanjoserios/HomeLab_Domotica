import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import HttpHomeReadRepository from './HttpHomeReadRepository'

function jsonResponse(
  payload: unknown,
  status = 200,
): Response {
  return new Response(
    JSON.stringify(payload),
    {
      status,
      headers: {
        'content-type': 'application/json',
      },
    },
  )
}

const fetchMock = vi.fn()

describe('HttpHomeReadRepository', () => {
  const repository = new HttpHomeReadRepository()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('should retrieve the authenticated user homes', async () => {
    const homes = [
      {
        homeId: 'home-1',
        name: 'Mi hogar',
        timezone: 'America/Argentina/Cordoba',
        role: 'OWNER',
      },
    ]

    fetchMock.mockResolvedValue(
      jsonResponse({ homes }),
    )

    const result = await repository.getHomes()

    expect(result).toEqual(homes)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/homes',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      }),
    )
  })

  it('should retrieve spaces belonging to a home', async () => {
    const spaces = [
      {
        id: 'space-1',
        homeId: 'home-1',
        name: 'Living',
        description: null,
      },
    ]

    fetchMock.mockResolvedValue(
      jsonResponse({ spaces }),
    )

    const result = await repository.getSpaces('home-1')

    expect(result).toEqual(spaces)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/homes/home-1/spaces',
      expect.objectContaining({
        credentials: 'include',
      }),
    )
  })

  it('should retrieve devices with real capabilities and states', async () => {
    const devices = [
      {
        id: 'device-1',
        homeId: 'home-1',
        spaceId: null,
        spaceName: null,
        deviceKey: 'SENSOR-01',
        name: 'Sensor ambiental',
        manufacturer: 'HomeLab',
        model: 'Sensor',
        firmwareVersion: '1.0.0',
        protocolVersion: '1',
        status: 'OFFLINE',
        lastSeenAt: null,
        capabilities: [
          {
            id: 'capability-1',
            code: 'TEMPERATURE',
            name: 'Temperatura ambiente',
            dataType: 'NUMBER',
            unit: '°C',
            isControllable: false,
            instanceKey: 'default',
            config: {},
            state: null,
          },
        ],
      },
    ]

    fetchMock.mockResolvedValue(
      jsonResponse({ devices }),
    )

    const result = await repository.getDevices('home-1')

    expect(result).toEqual(devices)

    expect(result[0]?.spaceId).toBeNull()
    expect(result[0]?.capabilities[0]?.code)
      .toBe('TEMPERATURE')
  })

  it('should retrieve measurements with their original values and pagination', async () => {
    const responsePayload = {
      measurements: [
        {
          id: 'measurement-1',
          homeId: 'home-1',
          deviceId: 'device-1',
          deviceName: 'Sensor ambiental',
          capabilityId: 'capability-1',
          capabilityCode: 'MOTION_DETECTED',
          capabilityName: 'Movimiento detectado',
          instanceKey: 'default',
          spaceIdAtMeasurement: null,
          value: true,
          unit: null,
          measuredAt: '2026-12-05T16:00:00.000Z',
          receivedAt: '2026-12-05T16:00:01.000Z',
          source: 'PHYSICAL',
          quality: 'VALID',
        },
      ],
      pagination: {
        limit: 20,
        returned: 1,
      },
    }

    fetchMock.mockResolvedValue(
      jsonResponse(responsePayload),
    )

    const result = await repository.getMeasurements(
      'home-1',
      {
        limit: 20,
        from: '2026-12-05T00:00:00.000Z',
        to: '2026-12-05T23:59:59.999Z',
      },
    )

    expect(result).toEqual(responsePayload)
    expect(result.measurements[0]?.value).toBe(true)

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/homes/home-1/measurements?limit=20&from=2026-12-05T00%3A00%3A00.000Z&to=2026-12-05T23%3A59%3A59.999Z',
      expect.objectContaining({
        credentials: 'include',
        cache: 'no-store',
      }),
    )
  })

  it('should reject expired or missing sessions with a useful error', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: 'unauthenticated',
        },
        401,
      ),
    )

    await expect(
      repository.getHomes(),
    ).rejects.toThrow(
      'La sesión ya no es válida. Iniciá sesión nuevamente.',
    )
  })

  it('should reject homes that the user cannot access', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse(
        {
          error: 'home_not_found',
        },
        404,
      ),
    )

    await expect(
      repository.getDevices('home-outsider'),
    ).rejects.toThrow(
      'El hogar solicitado no existe o no está disponible para tu usuario.',
    )
  })

  it('should translate network failures into a connection error', async () => {
    fetchMock.mockRejectedValue(
      new TypeError('Failed to fetch'),
    )

    await expect(
      repository.getHomes(),
    ).rejects.toThrow(
      'No se pudo conectar con el backend de HomeLab.',
    )
  })

  it('should reject malformed collection responses', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        spaces: 'invalid',
      }),
    )

    await expect(
      repository.getSpaces('home-1'),
    ).rejects.toThrow(
      'El servidor devolvió una respuesta con formato inválido.',
    )
  })
})
