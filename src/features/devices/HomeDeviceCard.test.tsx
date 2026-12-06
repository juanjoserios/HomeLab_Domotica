// @vitest-environment jsdom

import {
  cleanup,
  render,
  screen,
} from '@testing-library/react'

import {
  afterEach,
  describe,
  expect,
  it,
} from 'vitest'

import type {
  HomeDevice,
  HomeMeasurement,
} from '../../domain/homes/Home'

import HomeDeviceCard from './HomeDeviceCard'

afterEach(() => {
  cleanup()
})

const device: HomeDevice = {
  id: 'device-1',
  homeId: 'home-1',
  spaceId: 'space-1',
  spaceName: 'Laboratorio CTRL-HL01',
  deviceKey: 'CTRL-HL01',
  name: 'CTRL-HL01',
  manufacturer: null,
  model: 'CTRL-HL01 Native Linux Simulator',
  firmwareVersion: null,
  protocolVersion: '2',
  status: 'ONLINE',
  lastSeenAt: '2026-12-06T01:00:00.000Z',
  capabilities: [
    {
      id: 'cap-temperature',
      code: 'TEMPERATURE',
      name: 'Temperatura ambiente',
      dataType: 'NUMBER',
      unit: '°C',
      isControllable: false,
      instanceKey: 'default',
      config: {},
      state: {
        desiredValue: null,
        reportedValue: 26,
        reportedAt: '2026-12-06T01:00:00.000Z',
        updatedAt: '2026-12-06T01:00:00.000Z',
      },
    },
    {
      id: 'cap-target',
      code: 'TARGET_TEMPERATURE',
      name: 'Temperatura objetivo',
      dataType: 'NUMBER',
      unit: '°C',
      isControllable: true,
      instanceKey: 'default',
      config: {},
      state: {
        desiredValue: 30,
        reportedValue: 24,
        reportedAt: '2026-12-06T01:00:00.000Z',
        updatedAt: '2026-12-06T01:00:00.000Z',
      },
    },
    {
      id: 'cap-mode',
      code: 'THERMOSTAT_MODE',
      name: 'Modo de funcionamiento',
      dataType: 'STRING',
      unit: null,
      isControllable: true,
      instanceKey: 'default',
      config: {},
      state: {
        desiredValue: null,
        reportedValue: 'AUTO',
        reportedAt: '2026-12-06T01:00:00.000Z',
        updatedAt: '2026-12-06T01:00:00.000Z',
      },
    },
    {
      id: 'cap-state',
      code: 'THERMOSTAT_STATE',
      name: 'Estado del termostato',
      dataType: 'STRING',
      unit: null,
      isControllable: false,
      instanceKey: 'default',
      config: {},
      state: {
        desiredValue: null,
        reportedValue: 'ACTIVE',
        reportedAt: '2026-12-06T01:00:00.000Z',
        updatedAt: '2026-12-06T01:00:00.000Z',
      },
    },
    {
      id: 'cap-relay',
      code: 'RELAY_OUTPUT',
      name: 'Salida del relé',
      dataType: 'BOOLEAN',
      unit: null,
      isControllable: false,
      instanceKey: 'default',
      config: {},
      state: {
        desiredValue: null,
        reportedValue: true,
        reportedAt: '2026-12-06T01:00:00.000Z',
        updatedAt: '2026-12-06T01:00:00.000Z',
      },
    },
  ],
}

const latestMeasurement: HomeMeasurement = {
  id: 'measurement-1',
  homeId: 'home-1',
  deviceId: 'device-1',
  deviceName: 'CTRL-HL01',
  capabilityId: 'cap-temperature',
  capabilityCode: 'TEMPERATURE',
  capabilityName: 'Temperatura ambiente',
  instanceKey: 'default',
  spaceIdAtMeasurement: 'space-1',
  value: 26,
  unit: '°C',
  measuredAt: '2026-12-06T01:00:00.000Z',
  receivedAt: '2026-12-06T01:00:00.010Z',
  source: 'SIMULATED',
  quality: 'VALID',
}

describe('HomeDeviceCard', () => {
  it('muestra los estados reportados y el origen de la telemetría', () => {
    render(
      <HomeDeviceCard
        device={device}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={latestMeasurement}
      />,
    )

    expect(screen.getByText('CTRL-HL01')).toBeInTheDocument()
    expect(screen.getByText('En línea')).toBeInTheDocument()
    expect(screen.getByText('26 °C')).toBeInTheDocument()
    expect(screen.getByText('24 °C')).toBeInTheDocument()
    expect(screen.getByText('Automático')).toBeInTheDocument()
    expect(screen.getByText('Activo')).toBeInTheDocument()
    expect(screen.getByText('Encendido')).toBeInTheDocument()
    expect(screen.getByText('Origen: Simulado')).toBeInTheDocument()
    expect(screen.getByText('Calidad: VALID')).toBeInTheDocument()
  })

  it('no presenta desiredValue como si fuera un estado reportado', () => {
    const deviceWithoutReportedValue: HomeDevice = {
      ...device,
      capabilities: [
        {
          ...device.capabilities[1]!,
          state: {
            desiredValue: 30,
            reportedValue: null,
            reportedAt: null,
            updatedAt: '2026-12-06T01:00:00.000Z',
          },
        },
      ],
    }

    render(
      <HomeDeviceCard
        device={deviceWithoutReportedValue}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={null}
      />,
    )

    expect(screen.getByText('Sin dato')).toBeInTheDocument()
    expect(screen.queryByText('30 °C')).not.toBeInTheDocument()
    expect(screen.getByText('Esperando telemetría')).toBeInTheDocument()
  })

  it('identifica un dispositivo desconectado', () => {
    render(
      <HomeDeviceCard
        device={{ ...device, status: 'OFFLINE' }}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={latestMeasurement}
      />,
    )

    expect(screen.getByText('Desconectado')).toBeInTheDocument()
  })
})
