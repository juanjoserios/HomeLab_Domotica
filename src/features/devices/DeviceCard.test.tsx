// @vitest-environment jsdom

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'

import type { Device } from '../../domain/devices/Device'
import type { DeviceCommand } from '../../domain/devices/DeviceCommand'
import type { DevicePowerState } from '../../domain/devices/DeviceCapability'

import DeviceCard from './DeviceCard'

function createDevice(
  overrides: Partial<Device> = {},
): Device {
  return {
    id: 'living-light',
    homeId: 'home-1',
    spaceId: 'living-room',
    name: 'Iluminación living',
    category: 'LIGHT',
    connectionStatus: 'ONLINE',
    capabilities: [
      {
        type: 'POWER_SWITCH',
        state: 'ON',
      },
      {
        type: 'BRIGHTNESS',
        value: 75,
        minValue: 0,
        maxValue: 100,
      },
    ],
    ...overrides,
  }
}

function createCommand(
  targetState: DevicePowerState,
): DeviceCommand {
  return {
    id: 'command-1',
    deviceId: 'living-light',
    type: 'SET_POWER_STATE',
    value: targetState,
    status: 'CONFIRMED',
    issuedAt: '2026-12-02T20:00:00.000Z',
    completedAt: '2026-12-02T20:00:01.000Z',
  }
}

function renderDeviceCard(
  device: Device,
  onSetPowerState: (
    deviceId: string,
    targetState: DevicePowerState,
  ) => Promise<DeviceCommand>,
) {
  return render(
    <DeviceCard
      device={device}
      roomName="Living"
      icon="💡"
      categoryLabel="Iluminación"
      onSetPowerState={onSetPowerState}
    />,
  )
}

describe('DeviceCard', () => {
  afterEach(() => {
    cleanup()
  })

  it('should display the current device state and connection status', () => {
    const device = createDevice()

    const onSetPowerState = vi.fn(
      async (
        _deviceId: string,
        targetState: DevicePowerState,
      ): Promise<DeviceCommand> => createCommand(targetState),
    )

    renderDeviceCard(device, onSetPowerState)

    expect(screen.getByText('Iluminación living')).toBeDefined()
    expect(screen.getByText('Living · Iluminación')).toBeDefined()
    expect(screen.getByText('Encendido')).toBeDefined()
    expect(screen.getByText('Conectado')).toBeDefined()

    expect(
      screen.getByRole('button', {
        name: 'Apagar Iluminación living',
      }),
    ).toBeDefined()
  })

  it('should request OFF when the device is ON', async () => {
    const device = createDevice()

    const onSetPowerState = vi.fn(
      async (
        _deviceId: string,
        targetState: DevicePowerState,
      ): Promise<DeviceCommand> => createCommand(targetState),
    )

    renderDeviceCard(device, onSetPowerState)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Apagar Iluminación living',
      }),
    )

    await waitFor(() => {
      expect(onSetPowerState).toHaveBeenCalledWith(
        'living-light',
        'OFF',
      )
    })
  })

  it('should request ON when the device is OFF', async () => {
    const device = createDevice({
      capabilities: [
        {
          type: 'POWER_SWITCH',
          state: 'OFF',
        },
      ],
    })

    const onSetPowerState = vi.fn(
      async (
        _deviceId: string,
        targetState: DevicePowerState,
      ): Promise<DeviceCommand> => createCommand(targetState),
    )

    renderDeviceCard(device, onSetPowerState)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Encender Iluminación living',
      }),
    )

    await waitFor(() => {
      expect(onSetPowerState).toHaveBeenCalledWith(
        'living-light',
        'ON',
      )
    })
  })

  it('should disable controls when the device is offline', () => {
    const device = createDevice({
      connectionStatus: 'OFFLINE',
    })

    const onSetPowerState = vi.fn(
      async (
        _deviceId: string,
        targetState: DevicePowerState,
      ): Promise<DeviceCommand> => createCommand(targetState),
    )

    renderDeviceCard(device, onSetPowerState)

    expect(screen.getByText('Desconectado')).toBeDefined()

    const button = screen.getByRole('button', {
      name: 'Apagar Iluminación living',
    })

    expect(button).toBeDisabled()

    fireEvent.click(button)

    expect(onSetPowerState).not.toHaveBeenCalled()
  })

  it('should not display a power control when the device lacks POWER_SWITCH capability', () => {
    const device = createDevice({
      capabilities: [
        {
          type: 'BRIGHTNESS',
          value: 75,
          minValue: 0,
          maxValue: 100,
        },
      ],
    })

    const onSetPowerState = vi.fn(
      async (
        _deviceId: string,
        targetState: DevicePowerState,
      ): Promise<DeviceCommand> => createCommand(targetState),
    )

    renderDeviceCard(device, onSetPowerState)

    expect(screen.getByText('Sin control de encendido')).toBeDefined()
    expect(screen.getByText('Sin control disponible')).toBeDefined()

    expect(
      screen.queryByRole('button', {
        name: /Encender|Apagar/,
      }),
    ).toBeNull()
  })

  it('should prevent repeated commands while a request is pending', async () => {
    const device = createDevice()

    let resolveCommand!: (command: DeviceCommand) => void

    const pendingCommand = new Promise<DeviceCommand>((resolve) => {
      resolveCommand = resolve
    })

    const onSetPowerState = vi.fn(
  (): Promise<DeviceCommand> => pendingCommand,
)

    renderDeviceCard(device, onSetPowerState)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Apagar Iluminación living',
      }),
    )

    const processingButton = screen.getByRole('button', {
      name: 'Procesando Iluminación living',
    })

    expect(processingButton).toBeDisabled()
    expect(onSetPowerState).toHaveBeenCalledTimes(1)
    fireEvent.click(processingButton)

    expect(onSetPowerState).toHaveBeenCalledTimes(1)

    await act(async () => {
      resolveCommand(createCommand('OFF'))
      await pendingCommand
    })

    await waitFor(() => {
      expect(
        screen.getByRole('button', {
          name: 'Apagar Iluminación living',
        }),
      ).not.toBeDisabled()
    })
  })

  it('should re-enable the control when a command fails', async () => {
    const device = createDevice()

    const onSetPowerState = vi.fn(
      async (): Promise<DeviceCommand> => {
        throw new Error('Simulated command failure')
      },
    )

    renderDeviceCard(device, onSetPowerState)

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Apagar Iluminación living',
      }),
    )

    await waitFor(() => {
      const button = screen.getByRole('button', {
        name: 'Apagar Iluminación living',
      })

      expect(button).not.toBeDisabled()
    })

    expect(onSetPowerState).toHaveBeenCalledTimes(1)
  })
})