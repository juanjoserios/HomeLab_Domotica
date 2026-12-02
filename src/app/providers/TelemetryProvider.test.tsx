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
  act,
  cleanup,
  render,
  renderHook,
  screen,
} from '@testing-library/react'

import type { Measurement } from '../../domain/telemetry/Measurement'

import { TelemetryProvider } from './TelemetryProvider'
import { useTelemetry } from './useTelemetry'

const { subscribeMock } = vi.hoisted(() => ({
  subscribeMock: vi.fn(),
}))

vi.mock('../../infrastructure/telemetry/SimulatedTelemetryAdapter', () => ({
  default: class {
    subscribe(listener: (measurement: Measurement) => void) {
      return subscribeMock(listener)
    }
  },
}))

function createMeasurement(
  overrides: Partial<Measurement> = {},
): Measurement {
  return {
    id: 'measurement-1',
    homeId: 'home-1',
    deviceId: 'device-1',
    capabilityId: 'capability-1',
    spaceIdAtMeasurement: 'living-room',
    type: 'TEMPERATURE',
    value: 23.8,
    unit: '°C',
    measuredAt: '2026-12-02T12:00:00.000Z',
    receivedAt: '2026-12-02T12:00:00.000Z',
    source: 'SIMULATED',
    quality: 'VALID',
    ...overrides,
  }
}

function MeasurementConsumer({
  label,
}: {
  label: string
}) {
  const { measurements } = useTelemetry()

  return (
    <output data-testid={label}>
      {measurements
        .map((measurement) => `${measurement.id}:${measurement.value}`)
        .join('|')}
    </output>
  )
}

describe('TelemetryProvider', () => {
  let unsubscribe: ReturnType<typeof vi.fn>

  beforeEach(() => {
    subscribeMock.mockReset()

    unsubscribe = vi.fn()

    subscribeMock.mockReturnValue(unsubscribe)
  })

  afterEach(() => {
    cleanup()
  })

  it('should subscribe to the telemetry source when mounted', () => {
    render(
      <TelemetryProvider>
        <MeasurementConsumer label="consumer" />
      </TelemetryProvider>,
    )

    expect(subscribeMock).toHaveBeenCalledTimes(1)
    expect(subscribeMock).toHaveBeenCalledWith(expect.any(Function))
  })

  it('should propagate measurements to all consumers', () => {
    render(
      <TelemetryProvider>
        <>
          <MeasurementConsumer label="first-consumer" />
          <MeasurementConsumer label="second-consumer" />
        </>
      </TelemetryProvider>,
    )

    const listener = subscribeMock.mock.calls[0][0] as (
      measurement: Measurement,
    ) => void

    const measurement = createMeasurement()

    act(() => {
      listener(measurement)
    })

    expect(screen.getByTestId('first-consumer').textContent)
      .toBe('measurement-1:23.8')

    expect(screen.getByTestId('second-consumer').textContent)
      .toBe('measurement-1:23.8')
  })

  it('should replace an existing measurement instead of creating duplicates', () => {
    render(
      <TelemetryProvider>
        <MeasurementConsumer label="consumer" />
      </TelemetryProvider>,
    )

    const listener = subscribeMock.mock.calls[0][0] as (
      measurement: Measurement,
    ) => void

    const initialMeasurement = createMeasurement({
      value: 23.8,
    })

    const updatedMeasurement = createMeasurement({
      value: 24.5,
      measuredAt: '2026-12-02T12:00:05.000Z',
      receivedAt: '2026-12-02T12:00:05.000Z',
    })

    act(() => {
      listener(initialMeasurement)
      listener(updatedMeasurement)
    })

    expect(screen.getByTestId('consumer').textContent)
      .toBe('measurement-1:24.5')

    expect(
      screen.getByTestId('consumer').textContent?.split('|'),
    ).toHaveLength(1)
  })

  it('should unsubscribe from the telemetry source when unmounted', () => {
    const { unmount } = render(
      <TelemetryProvider>
        <MeasurementConsumer label="consumer" />
      </TelemetryProvider>,
    )

    expect(unsubscribe).not.toHaveBeenCalled()

    unmount()

    expect(unsubscribe).toHaveBeenCalledTimes(1)
  })

  it('should throw an error when useTelemetry is used outside the provider', () => {
    const consoleError = vi.spyOn(console, 'error')
      .mockImplementation(() => {})

    try {
      expect(() => {
        renderHook(() => useTelemetry())
      }).toThrow(
        'useTelemetry debe utilizarse dentro de un TelemetryProvider',
      )
    } finally {
      consoleError.mockRestore()
    }
  })
})