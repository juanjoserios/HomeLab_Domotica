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
  DeviceCommandRepository,
} from '../../application/ports/DeviceCommandRepository'

import type {
  HomeDeviceCommand,
} from '../../domain/devices/HomeDeviceCommand'

import {
  HomeContext,
  type HomeContextValue,
} from './HomeContext'

import {
  HomeDataContext,
  type HomeDataContextValue,
} from './HomeDataContext'

import {
  HomeDeviceCommandProvider,
} from './HomeDeviceCommandProvider'

import {
  useHomeDeviceCommands,
} from './useHomeDeviceCommands'

import {
  DeviceCommandApiError,
} from '../../infrastructure/devices/HttpDeviceCommandRepository'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const HOME_ID = '10000000-0000-4000-8000-000000000001'
const DEVICE_ID = '20000000-0000-4000-8000-000000000002'
const COMMAND_ID = '40000000-0000-4000-8000-000000000004'

const acknowledgedCommand: HomeDeviceCommand = {
  id: COMMAND_ID,
  homeId: HOME_ID,
  deviceId: DEVICE_ID,
  commandType: 'SET_TARGET_TEMPERATURE',
  capabilityCode: 'TARGET_TEMPERATURE',
  reportedCapabilityCode: 'TARGET_TEMPERATURE',
  desiredValue: 23.5,
  status: 'ACKNOWLEDGED',
  createdAt: '2026-12-09T10:00:00.000Z',
  sentAt: '2026-12-09T10:00:01.000Z',
  completedAt: '2026-12-09T10:00:02.000Z',
  errorCode: null,
  errorMessage: null,
}

const sentCommand: HomeDeviceCommand = {
  ...acknowledgedCommand,
  status: 'SENT',
  completedAt: null,
}

function createHomeContext(
  selectedHomeId: string | null = HOME_ID,
): HomeContextValue {
  return {
    status: 'ready',
    homes: [],
    selectedHome: null,
    selectedHomeId,
    error: null,
    selectHome: vi.fn(),
    retryHomes: vi.fn(async () => {}),
  }
}

function createHomeDataContext(
  refresh: () => Promise<void>,
): HomeDataContextValue {
  return {
    status: 'ready',
    spaces: [],
    devices: [],
    measurements: [],
    error: null,
    isRefreshing: false,
    lastUpdatedAt: null,
    refresh,
  }
}

function Probe() {
  const {
    operationsByDevice,
    executeCommand,
    clearOperation,
  } = useHomeDeviceCommands()

  const operation = operationsByDevice[DEVICE_ID]

  return (
    <div>
      <button
        type="button"
        onClick={() => {
          void executeCommand(DEVICE_ID, {
            commandType: 'SET_TARGET_TEMPERATURE',
            value: 23.5,
          })
        }}
      >
        Enviar orden
      </button>

      <button
        type="button"
        onClick={() => clearOperation(DEVICE_ID)}
      >
        Limpiar
      </button>

      <output data-testid="operation-status">
        {operation?.status ?? 'IDLE'}
      </output>

      <output data-testid="operation-busy">
        {String(operation?.isBusy ?? false)}
      </output>

      <output data-testid="operation-message">
        {operation?.message ?? ''}
      </output>
    </div>
  )
}

function renderProvider(
  repository: DeviceCommandRepository,
  options: {
    refresh?: () => Promise<void>
    selectedHomeId?: string | null
    pollIntervalMs?: number
  } = {},
) {
  const refresh = options.refresh ?? vi.fn(async () => {})

  return {
    refresh,
    ...render(
      <HomeContext.Provider
        value={createHomeContext(
          options.selectedHomeId === undefined
            ? HOME_ID
            : options.selectedHomeId,
        )}
      >
        <HomeDataContext.Provider
          value={createHomeDataContext(refresh)}
        >
          <HomeDeviceCommandProvider
            repository={repository}
            pollIntervalMs={options.pollIntervalMs ?? 5}
            createIdempotencyKey={() => 'test-idempotency-key'}
          >
            <Probe />
          </HomeDeviceCommandProvider>
        </HomeDataContext.Provider>
      </HomeContext.Provider>,
    ),
  }
}

describe('HomeDeviceCommandProvider', () => {
  it('envía una orden con el hogar seleccionado y actualiza los datos tras un ACK inmediato', async () => {
    const repository: DeviceCommandRepository = {
      send: vi.fn(async () => acknowledgedCommand),
      get: vi.fn(async () => acknowledgedCommand),
    }

    const refresh = vi.fn(async () => {})

    renderProvider(repository, { refresh })

    fireEvent.click(screen.getByRole('button', { name: 'Enviar orden' }))

    await waitFor(() => {
      expect(screen.getByTestId('operation-status'))
        .toHaveTextContent('ACKNOWLEDGED')
    })

    expect(repository.send).toHaveBeenCalledWith({
      homeId: HOME_ID,
      deviceId: DEVICE_ID,
      command: {
        commandType: 'SET_TARGET_TEMPERATURE',
        value: 23.5,
      },
      idempotencyKey: 'test-idempotency-key',
    })

    expect(refresh).toHaveBeenCalledTimes(1)
    expect(screen.getByTestId('operation-busy')).toHaveTextContent('false')
  })

  it('consulta el estado persistido hasta recibir ACKNOWLEDGED', async () => {
    const repository: DeviceCommandRepository = {
      send: vi.fn(async () => sentCommand),
      get: vi.fn(async () => acknowledgedCommand),
    }

    const refresh = vi.fn(async () => {})

    renderProvider(repository, {
      refresh,
      pollIntervalMs: 5,
    })

    fireEvent.click(screen.getByRole('button', { name: 'Enviar orden' }))

    await waitFor(() => {
      expect(screen.getByTestId('operation-status'))
        .toHaveTextContent('ACKNOWLEDGED')
    })

    expect(repository.get).toHaveBeenCalledWith(HOME_ID, COMMAND_ID)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('mantiene bloqueado el dispositivo cuando se pierde la respuesta HTTP', async () => {
    const repository: DeviceCommandRepository = {
      send: vi.fn(async () => {
        throw new DeviceCommandApiError(
          'No se pudo conectar.',
          0,
          'network_error',
        )
      }),
      get: vi.fn(async () => acknowledgedCommand),
    }

    renderProvider(repository)

    fireEvent.click(screen.getByRole('button', { name: 'Enviar orden' }))

    await waitFor(() => {
      expect(screen.getByTestId('operation-status'))
        .toHaveTextContent('UNKNOWN')
    })

    expect(screen.getByTestId('operation-busy')).toHaveTextContent('true')

    fireEvent.click(screen.getByRole('button', { name: 'Enviar orden' }))

    expect(repository.send).toHaveBeenCalledTimes(1)
    expect(repository.get).not.toHaveBeenCalled()
  })

  it('permite reconocer errores HTTP definitivos sin mantener el bloqueo', async () => {
    const repository: DeviceCommandRepository = {
      send: vi.fn(async () => {
        throw new DeviceCommandApiError(
          'El dispositivo no está disponible.',
          409,
          'device_conflict',
        )
      }),
      get: vi.fn(async () => acknowledgedCommand),
    }

    renderProvider(repository)

    fireEvent.click(screen.getByRole('button', { name: 'Enviar orden' }))

    await waitFor(() => {
      expect(screen.getByTestId('operation-status'))
        .toHaveTextContent('ERROR')
    })

    expect(screen.getByTestId('operation-busy')).toHaveTextContent('false')
    expect(screen.getByTestId('operation-message'))
      .toHaveTextContent('El dispositivo no está disponible.')
  })

  it('no envía órdenes cuando no hay un hogar seleccionado', async () => {
    const repository: DeviceCommandRepository = {
      send: vi.fn(async () => acknowledgedCommand),
      get: vi.fn(async () => acknowledgedCommand),
    }

    renderProvider(repository, {
      selectedHomeId: null,
    })

    fireEvent.click(screen.getByRole('button', { name: 'Enviar orden' }))

    expect(screen.getByTestId('operation-status')).toHaveTextContent('ERROR')
    expect(repository.send).not.toHaveBeenCalled()
  })
})
