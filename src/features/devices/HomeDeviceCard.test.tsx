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
  lastSeenAt: '2026-12-06T01:00:01.000Z',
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
        updatedAt: '2026-12-06T01:00:01.000Z',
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
        updatedAt: '2026-12-06T01:00:01.000Z',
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
        updatedAt: '2026-12-06T01:00:01.000Z',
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
        updatedAt: '2026-12-06T01:00:01.000Z',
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
        updatedAt: '2026-12-06T01:00:01.000Z',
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
  receivedAt: '2026-12-06T01:00:01.000Z',
  source: 'SIMULATED',
  quality: 'VALID',
}

describe('HomeDeviceCard', () => {
  it('muestra los estados reportados y la información de la última observación', () => {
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

    expect(screen.getByText('Última observación registrada'))
      .toBeInTheDocument()

    expect(
      screen.getByText(
        'Capacidad: Temperatura ambiente · Instancia: default',
      ),
    ).toBeInTheDocument()

    expect(screen.getByText('Origen: Simulado')).toBeInTheDocument()
    expect(
      screen.getByText('Calidad de la observación: Válida'),
    ).toBeInTheDocument()

    expect(screen.getByText(/Medición:/)).toBeInTheDocument()
    expect(screen.getByText(/Recepción:/)).toBeInTheDocument()
    expect(
      screen.getByText(/Última comunicación registrada:/),
    ).toBeInTheDocument()

    expect(screen.getAllByText(/Reportado:/)).toHaveLength(5)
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
    expect(screen.getByText('Sin mediciones registradas'))
      .toBeInTheDocument()

    expect(screen.getByText(/Última comunicación registrada:/))
      .toBeInTheDocument()

    expect(screen.queryByText(/Reportado:/)).not.toBeInTheDocument()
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

  it('atribuye la calidad a la observación específica y no a todas las capacidades', () => {
    const invalidMeasurement: HomeMeasurement = {
      ...latestMeasurement,
      capabilityName: 'Temperatura ambiente',
      instanceKey: 'sensor-a',
      source: 'PHYSICAL',
      quality: 'INVALID',
    }

    render(
      <HomeDeviceCard
        device={device}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={invalidMeasurement}
      />,
    )

    expect(
      screen.getByText('Capacidad: Temperatura ambiente · Instancia: sensor-a'),
    ).toBeInTheDocument()

    expect(screen.getByText('Origen: Físico')).toBeInTheDocument()

    expect(
      screen.getByText('Calidad de la observación: Inválida'),
    ).toBeInTheDocument()

    // Los estados reportados se muestran por separado de la calidad
    // de esta observación concreta.
    expect(screen.getByText('26 °C')).toBeInTheDocument()
    expect(screen.getByText('24 °C')).toBeInTheDocument()
  })

  it('informa cuando el backend todavía no registró una comunicación', () => {
    render(
      <HomeDeviceCard
        device={{
          ...device,
          lastSeenAt: null,
        }}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={null}
      />,
    )

    expect(
      screen.getByText('Sin comunicación registrada'),
    ).toBeInTheDocument()
  })
})
