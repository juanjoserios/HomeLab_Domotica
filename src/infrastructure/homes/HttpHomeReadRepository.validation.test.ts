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
): Response {
  return new Response(
    JSON.stringify(payload),
    {
      status: 200,
      headers: {
        'content-type': 'application/json',
      },
    },
  )
}

const fetchMock = vi.fn()
const repository = new HttpHomeReadRepository()

const validMeasurement = {
  id: '1',
  homeId: '00000000-0000-4000-8000-000000000001',
  deviceId: '00000000-0000-4000-8000-000000000003',
  deviceName: 'Sensor ambiental',
  capabilityId: '00000000-0000-4000-8000-000000000004',
  capabilityCode: 'TEMPERATURE',
  capabilityName: 'Temperatura',
  instanceKey: 'default',
  spaceIdAtMeasurement: null,
  value: 24.5,
  unit: '°C',
  measuredAt: '2026-12-05T16:00:00.000Z',
  receivedAt: '2026-12-05T16:00:01.000Z',
  source: 'SIMULATED',
  quality: 'VALID',
}

describe('HttpHomeReadRepository response validation', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('should reject homes with an unsupported membership role', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        homes: [
          {
            homeId: '00000000-0000-4000-8000-000000000001',
            name: 'Mi hogar',
            timezone: 'America/Argentina/Cordoba',
            role: 'SUPERADMIN',
          },
        ],
      }),
    )

    await expect(
      repository.getHomes(),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject spaces with an invalid description type', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        spaces: [
          {
            id: '00000000-0000-4000-8000-000000000002',
            homeId: '00000000-0000-4000-8000-000000000001',
            name: 'Living',
            description: 123,
          },
        ],
      }),
    )

    await expect(
      repository.getSpaces('00000000-0000-4000-8000-000000000001'),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject devices with invalid nested capability state dates', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        devices: [
          {
            id: '00000000-0000-4000-8000-000000000003',
            homeId: '00000000-0000-4000-8000-000000000001',
            spaceId: null,
            spaceName: null,
            deviceKey: 'SENSOR-01',
            name: 'Sensor ambiental',
            manufacturer: 'HomeLab',
            model: 'Sensor',
            firmwareVersion: '1.0.0',
            protocolVersion: '1',
            status: 'ONLINE',
            lastSeenAt: null,
            capabilities: [
              {
                id: '00000000-0000-4000-8000-000000000004',
                code: 'TEMPERATURE',
                name: 'Temperatura',
                dataType: 'NUMBER',
                unit: '°C',
                isControllable: false,
                instanceKey: 'default',
                config: {},
                state: {
                  desiredValue: null,
                  reportedValue: 24.5,
                  reportedAt: null,
                  updatedAt: 'fecha-invalida',
                },
              },
            ],
          },
        ],
      }),
    )

    await expect(
      repository.getDevices('00000000-0000-4000-8000-000000000001'),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject measurements with unsupported quality values', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        measurements: [
          {
            ...validMeasurement,
            quality: 'UNVERIFIED',
          },
        ],
        pagination: {
          limit: 20,
          returned: 1,
        },
      }),
    )

    await expect(
      repository.getMeasurements('00000000-0000-4000-8000-000000000001'),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject inconsistent measurement pagination', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        measurements: [validMeasurement],
        pagination: {
          limit: 20,
          returned: 0,
        },
      }),
    )

    await expect(
      repository.getMeasurements('00000000-0000-4000-8000-000000000001'),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject unexpected fields in response objects', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        spaces: [],
        unexpected: true,
      }),
    )

    await expect(
      repository.getSpaces('00000000-0000-4000-8000-000000000001'),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should accept valid measurements with different JSON-compatible values', async () => {
    const measurements = [
      validMeasurement,
      {
        ...validMeasurement,
        id: '2',
        value: true,
        unit: null,
      },
      {
        ...validMeasurement,
        id: '3',
        value: {
          battery: 87,
          charging: false,
        },
        unit: null,
      },
    ]

    fetchMock.mockResolvedValue(
      jsonResponse({
        measurements,
        pagination: {
          limit: 100,
          returned: 3,
        },
      }),
    )

    const result = await repository.getMeasurements('00000000-0000-4000-8000-000000000001')

    expect(result.measurements).toEqual(measurements)
    expect(result.pagination).toEqual({
      limit: 100,
      returned: 3,
    })
  })

  it('should reject malformed UUID identifiers in home responses', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        homes: [
          {
            homeId: 'not-a-uuid',
            name: 'Mi hogar',
            timezone: 'America/Argentina/Cordoba',
            role: 'OWNER',
          },
        ],
      }),
    )

    await expect(
      repository.getHomes(),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('should reject non-numeric measurement identifiers', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        measurements: [
          {
            ...validMeasurement,
            id: 'measurement-invalid',
          },
        ],
        pagination: {
          limit: 20,
          returned: 1,
        },
      }),
    )

    await expect(
      repository.getMeasurements('00000000-0000-4000-8000-000000000001'),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

})
