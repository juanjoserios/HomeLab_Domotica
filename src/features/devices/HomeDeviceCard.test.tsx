// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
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
    {
      id: 'cap-humidity',
      code: 'HUMIDITY',
      name: 'Humedad ambiental',
      dataType: 'NUMBER',
      unit: '%',
      isControllable: false,
      instanceKey: 'default',
      config: {},
      state: {
        desiredValue: null,
        reportedValue: 45,
        reportedAt: '2026-12-06T01:00:00.000Z',
        updatedAt: '2026-12-06T01:00:01.000Z',
      },
    },
    {
      id: 'cap-temperature-valid',
      code: 'TEMPERATURE_VALID',
      name: 'Validez de temperatura',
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
    {
      id: 'cap-humidity-valid',
      code: 'HUMIDITY_VALID',
      name: 'Validez de humedad',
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
    {
      id: 'cap-sensor-communication',
      code: 'SENSOR_COMMUNICATION_AVAILABLE',
      name: 'Comunicación con sensor',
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
    {
      id: 'cap-actuator-fault',
      code: 'ACTUATOR_FAULT',
      name: 'Falla del actuador',
      dataType: 'BOOLEAN',
      unit: null,
      isControllable: false,
      instanceKey: 'default',
      config: {},
      state: {
        desiredValue: null,
        reportedValue: false,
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

    expect(screen.getAllByText(/Reportado:/)).toHaveLength(10)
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

  it('interpreta los cuatro estados de sensores y actuador', () => {
    render(
      <HomeDeviceCard
        device={device}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={latestMeasurement}
      />,
    )

    const temperatureValidity = screen
      .getByText('Validez de temperatura')
      .closest('.home-device-capability')

    const humidityValidity = screen
      .getByText('Validez de humedad')
      .closest('.home-device-capability')

    const sensorCommunication = screen
      .getByText('Comunicación con sensor')
      .closest('.home-device-capability')

    const actuatorFault = screen
      .getByText('Falla del actuador')
      .closest('.home-device-capability')

    expect(temperatureValidity).not.toBeNull()
    expect(humidityValidity).not.toBeNull()
    expect(sensorCommunication).not.toBeNull()
    expect(actuatorFault).not.toBeNull()

    expect(
      within(temperatureValidity as HTMLElement).getByText('Válida'),
    ).toBeInTheDocument()

    expect(
      within(humidityValidity as HTMLElement).getByText('Válida'),
    ).toBeInTheDocument()

    expect(
      within(sensorCommunication as HTMLElement).getByText('Disponible'),
    ).toBeInTheDocument()

    expect(
      within(actuatorFault as HTMLElement).getByText('Sin falla'),
    ).toBeInTheDocument()
  })

  it('no presenta una temperatura anterior como actual cuando el flag la invalida', () => {
    const invalidTemperatureDevice: HomeDevice = {
      ...device,
      capabilities: device.capabilities.map((capability) =>
        capability.code === 'TEMPERATURE_VALID'
          ? {
              ...capability,
              state: {
                ...capability.state!,
                reportedValue: false,
              },
            }
          : capability,
      ),
    }

    render(
      <HomeDeviceCard
        device={invalidTemperatureDevice}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={latestMeasurement}
      />,
    )

    const temperatureCard = screen
      .getByText('Temperatura')
      .closest('.home-device-capability')

    const humidityCard = screen
      .getByText('Humedad')
      .closest('.home-device-capability')

    expect(temperatureCard).not.toBeNull()
    expect(humidityCard).not.toBeNull()

    expect(
      within(temperatureCard as HTMLElement).getByText('Inválida'),
    ).toBeInTheDocument()

    expect(
      within(temperatureCard as HTMLElement).queryByText('26 °C'),
    ).not.toBeInTheDocument()

    expect(
      within(humidityCard as HTMLElement).getByText('45 %'),
    ).toBeInTheDocument()
  })

  it('no presenta temperatura ni humedad como actuales si falla la comunicación', () => {
    const communicationFailureDevice: HomeDevice = {
      ...device,
      capabilities: device.capabilities.map((capability) =>
        capability.code === 'SENSOR_COMMUNICATION_AVAILABLE'
          ? {
              ...capability,
              state: {
                ...capability.state!,
                reportedValue: false,
              },
            }
          : capability,
      ),
    }

    render(
      <HomeDeviceCard
        device={communicationFailureDevice}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={latestMeasurement}
      />,
    )

    const temperatureCard = screen
      .getByText('Temperatura')
      .closest('.home-device-capability')

    const humidityCard = screen
      .getByText('Humedad')
      .closest('.home-device-capability')

    expect(temperatureCard).not.toBeNull()
    expect(humidityCard).not.toBeNull()

    expect(
      within(temperatureCard as HTMLElement).getByText('Sin comunicación'),
    ).toBeInTheDocument()

    expect(
      within(humidityCard as HTMLElement).getByText('Sin comunicación'),
    ).toBeInTheDocument()
  })


  it('permite cambiar el modo y ajustar temperatura en AUTO', async () => {
    const onCommand = vi.fn(
      async () => {},
    )

    render(
      <HomeDeviceCard
        device={device}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={latestMeasurement}
        onCommand={onCommand}
      />,
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Manual' }),
    )

    expect(onCommand).toHaveBeenCalledWith({
      commandType: 'SET_THERMOSTAT_MODE',
      value: 'MANUAL',
    })

    fireEvent.change(
      screen.getByLabelText('Temperatura objetivo (°C)'),
      { target: { value: '25.5' } },
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Aplicar temperatura' }),
    )

    expect(onCommand).toHaveBeenCalledWith({
      commandType: 'SET_TARGET_TEMPERATURE',
      value: 25.5,
    })
  })

  it('permite encender el relé en MANUAL cuando los sensores y el actuador están sanos', () => {
    const manualDevice: HomeDevice = {
      ...device,
      capabilities: [
        ...device.capabilities.map((capability) => {
          if (capability.code === 'THERMOSTAT_MODE') {
            return {
              ...capability,
              state: {
                ...capability.state!,
                reportedValue: 'MANUAL',
              },
            }
          }

          if (capability.code === 'RELAY_OUTPUT') {
            return {
              ...capability,
              state: {
                ...capability.state!,
                reportedValue: false,
              },
            }
          }

          return capability
        }),
        {
          id: 'cap-relay-control',
          code: 'RELAY_CONTROL',
          name: 'Control del relé',
          dataType: 'BOOLEAN',
          unit: null,
          isControllable: true,
          instanceKey: 'default',
          config: {},
          state: {
            desiredValue: null,
            reportedValue: null,
            reportedAt: null,
            updatedAt: '2026-12-06T01:00:01.000Z',
          },
        },
      ],
    }

    const onCommand = vi.fn(
      async () => {},
    )

    render(
      <HomeDeviceCard
        device={manualDevice}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={latestMeasurement}
        onCommand={onCommand}
      />,
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Encender relé' }),
    )

    expect(onCommand).toHaveBeenCalledWith({
      commandType: 'SET_RELAY',
      value: true,
    })
  })

  it('bloquea el encendido del relé ante una falla de sensor pero permite apagarlo', () => {
    const manualDevice: HomeDevice = {
      ...device,
      capabilities: [
        ...device.capabilities.map((capability) => {
          if (capability.code === 'THERMOSTAT_MODE') {
            return {
              ...capability,
              state: {
                ...capability.state!,
                reportedValue: 'MANUAL',
              },
            }
          }

          if (capability.code === 'RELAY_OUTPUT') {
            return {
              ...capability,
              state: {
                ...capability.state!,
                reportedValue: true,
              },
            }
          }

          if (capability.code === 'SENSOR_COMMUNICATION_AVAILABLE') {
            return {
              ...capability,
              state: {
                ...capability.state!,
                reportedValue: false,
              },
            }
          }

          return capability
        }),
        {
          id: 'cap-relay-control',
          code: 'RELAY_CONTROL',
          name: 'Control del relé',
          dataType: 'BOOLEAN',
          unit: null,
          isControllable: true,
          instanceKey: 'default',
          config: {},
          state: null,
        },
      ],
    }

    const onCommand = vi.fn(
      async () => {},
    )

    render(
      <HomeDeviceCard
        device={manualDevice}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={latestMeasurement}
        onCommand={onCommand}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'Encender relé' }),
    ).toBeDisabled()

    expect(
      screen.getByRole('button', { name: 'Apagar relé' }),
    ).toBeEnabled()

    fireEvent.click(
      screen.getByRole('button', { name: 'Apagar relé' }),
    )

    expect(onCommand).toHaveBeenCalledWith({
      commandType: 'SET_RELAY',
      value: false,
    })
  })

  it('bloquea todos los controles cuando el dispositivo está desconectado', () => {
    const onCommand = vi.fn(
      async () => {},
    )

    render(
      <HomeDeviceCard
        device={{
          ...device,
          status: 'OFFLINE',
        }}
        spaceName="Laboratorio CTRL-HL01"
        latestMeasurement={latestMeasurement}
        onCommand={onCommand}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'Manual' }),
    ).toBeDisabled()

    expect(
      screen.getByLabelText('Temperatura objetivo (°C)'),
    ).toBeDisabled()

    expect(onCommand).not.toHaveBeenCalled()
  })

})
