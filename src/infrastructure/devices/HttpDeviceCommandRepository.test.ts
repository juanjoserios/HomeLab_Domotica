import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import HttpDeviceCommandRepository from './HttpDeviceCommandRepository'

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

const HOME_ID = '10000000-0000-4000-8000-000000000001'
const DEVICE_ID = '20000000-0000-4000-8000-000000000002'
const COMMAND_ID = '40000000-0000-4000-8000-000000000004'

const command = {
  id: COMMAND_ID,
  homeId: HOME_ID,
  deviceId: DEVICE_ID,
  commandType: 'SET_TARGET_TEMPERATURE',
  capabilityCode: 'TARGET_TEMPERATURE',
  reportedCapabilityCode: 'TARGET_TEMPERATURE',
  desiredValue: 23.5,
  status: 'SENT',
  createdAt: '2026-12-09T10:00:00.000Z',
  sentAt: '2026-12-09T10:00:01.000Z',
  completedAt: null,
  errorCode: null,
  errorMessage: null,
}

const fetchMock = vi.fn()

describe('HttpDeviceCommandRepository', () => {
  const repository = new HttpDeviceCommandRepository()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)

    document.cookie =
      'homelab_csrf=csrf-test-token; path=/'
  })

  afterEach(() => {
    document.cookie =
      'homelab_csrf=; Max-Age=0; path=/'

    vi.unstubAllGlobals()
  })

  it('sends a command with the authenticated session and CSRF protection', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ command }, 202),
    )

    const result = await repository.send({
      homeId: HOME_ID,
      deviceId: DEVICE_ID,
      command: {
        commandType: 'SET_TARGET_TEMPERATURE',
        value: 23.5,
      },
      idempotencyKey: 'test-command-001',
    })

    expect(result).toEqual(command)

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/homes/${HOME_ID}/devices/${DEVICE_ID}/commands`,
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'x-csrf-token': 'csrf-test-token',
          'Idempotency-Key': 'test-command-001',
        },
        body: JSON.stringify({
          commandType: 'SET_TARGET_TEMPERATURE',
          value: 23.5,
        }),
      }),
    )
  })

  it('sends thermostat mode commands', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        command: {
          ...command,
          commandType: 'SET_THERMOSTAT_MODE',
          capabilityCode: 'THERMOSTAT_MODE',
          reportedCapabilityCode: 'THERMOSTAT_MODE',
          desiredValue: 'MANUAL',
        },
      }, 202),
    )

    const result = await repository.send({
      homeId: HOME_ID,
      deviceId: DEVICE_ID,
      command: {
        commandType: 'SET_THERMOSTAT_MODE',
        value: 'MANUAL',
      },
      idempotencyKey: 'test-mode-001',
    })

    expect(result.commandType).toBe('SET_THERMOSTAT_MODE')
    expect(result.desiredValue).toBe('MANUAL')
  })

  it('sends relay commands using the separate control capability', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        command: {
          ...command,
          commandType: 'SET_RELAY',
          capabilityCode: 'RELAY_CONTROL',
          reportedCapabilityCode: 'RELAY_OUTPUT',
          desiredValue: true,
        },
      }, 202),
    )

    const result = await repository.send({
      homeId: HOME_ID,
      deviceId: DEVICE_ID,
      command: {
        commandType: 'SET_RELAY',
        value: true,
      },
      idempotencyKey: 'test-relay-001',
    })

    expect(result.capabilityCode).toBe('RELAY_CONTROL')
    expect(result.reportedCapabilityCode).toBe('RELAY_OUTPUT')
  })

  it('retrieves the persisted command status', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ command }),
    )

    const result = await repository.get(HOME_ID, COMMAND_ID)

    expect(result).toEqual(command)

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/homes/${HOME_ID}/commands/${COMMAND_ID}`,
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      }),
    )
  })

  it('rejects command submissions without a CSRF cookie', async () => {
    document.cookie =
      'homelab_csrf=; Max-Age=0; path=/'

    await expect(
      repository.send({
        homeId: HOME_ID,
        deviceId: DEVICE_ID,
        command: {
          commandType: 'SET_RELAY',
          value: true,
        },
        idempotencyKey: 'test-no-csrf',
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: 'csrf_token_missing',
    })

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('translates backend permission errors', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        error: 'insufficient_permissions',
        message: 'Not allowed.',
      }, 403),
    )

    await expect(
      repository.send({
        homeId: HOME_ID,
        deviceId: DEVICE_ID,
        command: {
          commandType: 'SET_RELAY',
          value: true,
        },
        idempotencyKey: 'test-forbidden',
      }),
    ).rejects.toMatchObject({
      status: 403,
      code: 'insufficient_permissions',
      message: 'No tenés permisos para controlar este dispositivo.',
    })
  })

  it('preserves device conflict messages', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        error: 'invalid_operating_mode',
        message: 'This command requires MANUAL mode.',
      }, 409),
    )

    await expect(
      repository.send({
        homeId: HOME_ID,
        deviceId: DEVICE_ID,
        command: {
          commandType: 'SET_RELAY',
          value: true,
        },
        idempotencyKey: 'test-mode-conflict',
      }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'invalid_operating_mode',
      message: 'This command requires MANUAL mode.',
    })
  })

  it('rejects malformed command responses', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        command: {
          ...command,
          status: 'UNKNOWN',
        },
      }),
    )

    await expect(
      repository.get(HOME_ID, COMMAND_ID),
    ).rejects.toMatchObject({
      status: 502,
      code: 'invalid_response',
    })
  })

  it('translates network failures', async () => {
    fetchMock.mockRejectedValue(
      new TypeError('Failed to fetch'),
    )

    await expect(
      repository.get(HOME_ID, COMMAND_ID),
    ).rejects.toMatchObject({
      status: 0,
      code: 'network_error',
    })
  })
})
