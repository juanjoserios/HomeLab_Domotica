// @vitest-environment jsdom

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import {
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react'

import { DeviceProvider } from './DeviceProvider'
import { useDevices } from './useDevices'

interface DeviceConsumerProps {
  label: string
  controls?: boolean
}

function DeviceConsumer({
  label,
  controls = false,
}: DeviceConsumerProps) {
  const {
    devices,
    isLoading,
    error,
    setPowerState,
  } = useDevices()

  const livingLight = devices.find(
    (device) => device.id === 'living-light',
  )

  const powerCapability = livingLight?.capabilities.find(
    (capability) => capability.type === 'POWER_SWITCH',
  )

  return (
    <section>
      <output data-testid={`${label}-loading`}>
        {isLoading ? 'loading' : 'ready'}
      </output>

      <output data-testid={`${label}-count`}>
        {devices.length}
      </output>

      <output data-testid={`${label}-power`}>
        {powerCapability?.state ?? 'NOT_FOUND'}
      </output>

      <output data-testid={`${label}-error`}>
        {error ?? ''}
      </output>

      {controls && (
        <>
          <button
            type="button"
            onClick={() => {
              void setPowerState('living-light', 'OFF')
                .catch(() => undefined)
            }}
          >
            Turn off living light
          </button>

          <button
            type="button"
            onClick={() => {
              void setPowerState('missing-device', 'ON')
                .catch(() => undefined)
            }}
          >
            Request missing device
          </button>
        </>
      )}
    </section>
  )
}

describe('DeviceProvider', () => {
  beforeEach(() => {
    vi.stubGlobal('crypto', {
      randomUUID: vi.fn(() => 'command-1'),
    })
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('should load the initial devices', async () => {
    render(
      <DeviceProvider>
        <DeviceConsumer label="first" />
      </DeviceProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('first-loading').textContent)
        .toBe('ready')
    })

    expect(screen.getByTestId('first-count').textContent)
      .toBe('4')

    expect(screen.getByTestId('first-power').textContent)
      .toBe('ON')
  })

  it('should update the device state after a confirmed command', async () => {
    render(
      <DeviceProvider>
        <DeviceConsumer label="first" controls />
      </DeviceProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('first-count').textContent)
        .toBe('4')
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Turn off living light',
      }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('first-power').textContent)
        .toBe('OFF')
    })
  })

  it('should share device updates with all consumers', async () => {
    render(
      <DeviceProvider>
        <>
          <DeviceConsumer label="first" controls />
          <DeviceConsumer label="second" />
        </>
      </DeviceProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('first-count').textContent)
        .toBe('4')

      expect(screen.getByTestId('second-count').textContent)
        .toBe('4')
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Turn off living light',
      }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('first-power').textContent)
        .toBe('OFF')

      expect(screen.getByTestId('second-power').textContent)
        .toBe('OFF')
    })
  })

  it('should expose errors when a device cannot be found', async () => {
    render(
      <DeviceProvider>
        <DeviceConsumer label="first" controls />
      </DeviceProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('first-count').textContent)
        .toBe('4')
    })

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Request missing device',
      }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('first-error').textContent)
        .toContain('Device missing-device was not found')
    })

    expect(screen.getByTestId('first-power').textContent)
      .toBe('ON')
  })

  it('should throw an error when useDevices is used outside the provider', () => {
    const consoleError = vi.spyOn(console, 'error')
      .mockImplementation(() => undefined)

    try {
      expect(() => {
        renderHook(() => useDevices())
      }).toThrow(
        'useDevices debe utilizarse dentro de un DeviceProvider',
      )
    } finally {
      consoleError.mockRestore()
    }
  })
})