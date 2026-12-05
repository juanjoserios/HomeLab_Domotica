import {
  rooms,
  devicePresentation,
} from './dashboard.data'

import { useTelemetry } from '../../app/providers/useTelemetry'
import { useDevices } from '../../app/providers/useDevices'
import { useAuth } from '../../app/providers/useAuth'

import {
  getValidMeasurements,
  calculateDashboardMetrics,
} from '../../application/use-cases/calculateDashboardMetrics'

import DeviceCard from '../devices/DeviceCard'

import './dashboard.css'

function DashboardPage() {
  const {
    user,
    logout,
    isLoggingOut,
    error: authError,
  } = useAuth()

  const { measurements } = useTelemetry()

  const {
    devices,
    isLoading: devicesLoading,
    error: deviceError,
    setPowerState,
  } = useDevices()

  const validMeasurements = getValidMeasurements(measurements)

  const {
    averageTemperature,
    averageHumidity,
    electricConsumption,
  } = calculateDashboardMetrics(validMeasurements)

  function getRoomMeasurement(
    roomId: string,
    type: 'TEMPERATURE' | 'HUMIDITY',
  ) {
    return validMeasurements.find(
      (measurement) =>
        measurement.spaceIdAtMeasurement === roomId &&
        measurement.type === type,
    )
  }

  const activeDevices = devices.filter((device) =>
    device.capabilities.some(
      (capability) =>
        capability.type === 'POWER_SWITCH' &&
        capability.state === 'ON',
    ),
  ).length

  const overviewMetrics = [
    {
      id: 'average-temperature',
      label: 'Temperatura interior',
      value: averageTemperature?.toFixed(1) ?? '--',
      unit: '°C',
      detail: 'Promedio del hogar',
    },
    {
      id: 'average-humidity',
      label: 'Humedad interior',
      value: averageHumidity?.toFixed(0) ?? '--',
      unit: '%',
      detail: 'Nivel promedio del hogar',
    },
    {
      id: 'electric-consumption',
      label: 'Consumo eléctrico',
      value: electricConsumption?.toFixed(2) ?? '--',
      unit: 'kW',
      detail: 'Potencia instantánea',
    },
    {
      id: 'active-devices',
      label: 'Dispositivos activos',
      value: devicesLoading ? '--' : String(activeDevices),
      unit: devicesLoading ? '' : `/ ${devices.length}`,
      detail: 'Dispositivos registrados',
    },
  ]

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <span className="eyebrow">HOMELAB / SMART HOME</span>
          <h1>Mi hogar</h1>
          <p>Panel general de monitoreo y control</p>
        </div>

        <div className="header-actions">
          <div className="header-status">
            <span className="status-indicator" />
            <span>Sistema operativo</span>
            <span className="simulation-label">SIMULACIÓN</span>
          </div>

          <div className="dashboard-user">
            <div className="dashboard-user-information">
              <span className="dashboard-user-name">
                {user?.displayName ?? user?.email}
              </span>

              <span className="dashboard-user-label">
                Sesión autenticada
              </span>
            </div>

            <button
              className="dashboard-logout-button"
              type="button"
              disabled={isLoggingOut}
              onClick={() => {
                void logout()
              }}
            >
              {isLoggingOut ? 'Saliendo...' : 'Cerrar sesión'}
            </button>
          </div>
        </div>
      </header>

      {authError && (
        <p className="dashboard-auth-error" role="alert">
          {authError}
        </p>
      )}

      <section className="dashboard-overview">
        <div className="section-heading">
          <div>
            <h2>Resumen general</h2>
            <p>Estado actual de tu hogar</p>
          </div>
        </div>

        <div className="overview-grid">
          {overviewMetrics.map((metric) => (
            <article className="overview-card" key={metric.id}>
              <span className="card-label">{metric.label}</span>

              <strong>
                {metric.value}
                {metric.unit && <small>{metric.unit}</small>}
              </strong>

              <span className="card-detail">{metric.detail}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="dashboard-content">
        <div className="section-heading">
          <div>
            <h2>Ambientes</h2>
            <p>Monitoreo por espacio</p>
          </div>
        </div>

        <div className="rooms-grid">
          {rooms.map((room) => {
            const temperature = getRoomMeasurement(
              room.id,
              'TEMPERATURE',
            )

            const humidity = getRoomMeasurement(
              room.id,
              'HUMIDITY',
            )

            return (
              <article className="room-card" key={room.id}>
                <span className="room-icon">{room.icon}</span>

                <div>
                  <h3>{room.name}</h3>
                  <p>
                    Temperatura{' '}
                    {temperature
                      ? `${temperature.value}${temperature.unit}`
                      : '--'}
                    {' · '}
                    Humedad{' '}
                    {humidity
                      ? `${humidity.value}${humidity.unit}`
                      : '--'}
                  </p>
                </div>

                <span className="room-status">
                  {room.status === 'normal'
                    ? 'Normal'
                    : room.status === 'warning'
                      ? 'Atención'
                      : 'Crítico'}
                </span>
              </article>
            )
          })}
        </div>
      </section>

      <section className="dashboard-content">
        <div className="section-heading">
          <div>
            <h2>Dispositivos</h2>
            <p>Estado y control de los equipos del hogar</p>
          </div>
        </div>

        {deviceError && (
          <p className="card-detail" role="alert">
            Error de control: {deviceError}
          </p>
        )}

        {devicesLoading ? (
          <p className="card-detail">
            Cargando dispositivos...
          </p>
        ) : devices.length === 0 ? (
          <p className="card-detail">
            No hay dispositivos registrados.
          </p>
        ) : (
          <div className="devices-grid">
            {devices.map((device) => {
              const roomName =
                rooms.find((room) => room.id === device.spaceId)?.name ??
                device.spaceId

              const presentation = devicePresentation[device.category]

              return (
                <DeviceCard
                  key={device.id}
                  device={device}
                  roomName={roomName}
                  icon={presentation.icon}
                  categoryLabel={presentation.categoryLabel}
                  onSetPowerState={setPowerState}
                />
              )
            })}
          </div>
        )}
      </section>

      <footer className="dashboard-footer">
        <span>HomeLab Smart Home</span>
        <span>V1.1 · Control y telemetría simulados</span>
      </footer>
    </main>
  )
}

export default DashboardPage