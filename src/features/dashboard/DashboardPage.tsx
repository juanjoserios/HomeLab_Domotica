import {
  useAuth,
} from '../../app/providers/useAuth'

import {
  useHomes,
} from '../../app/providers/useHomes'

import {
  useHomeData,
} from '../../app/providers/useHomeData'

import {
  useHomeDeviceCommands,
} from '../../app/providers/useHomeDeviceCommands'

import { calculateHomeDashboardData } from '../../application/use-cases/calculateHomeDashboardData'

import HomeSelector from '../homes/HomeSelector'
import HomeDeviceCard from '../devices/HomeDeviceCard'

import './dashboard.css'

import type {
  HomeMeasurement,
} from '../../domain/homes/Home'

function formatMetric(
  value: number | null,
  decimals: number,
): string {
  return value === null
    ? '--'
    : new Intl.NumberFormat('es-AR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(value)
}

function formatMeasurement(
  measurement: HomeMeasurement | undefined,
): string {
  if (
    !measurement ||
    typeof measurement.value !== 'number' ||
    !Number.isFinite(measurement.value)
  ) {
    return '--'
  }

  const value = new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 1,
  }).format(measurement.value)

  return `${value}${measurement.unit ? ` ${measurement.unit}` : ''}`
}

type RoomSensorStatus = "INVALID" | "UNAVAILABLE";

function formatRoomMeasurement(
  measurement: HomeMeasurement | undefined,
  status: RoomSensorStatus | null | undefined,
): string {
  if (measurement) {
    return formatMeasurement(measurement);
  }

  if (status === "UNAVAILABLE") {
    return "Sin comunicación";
  }

  if (status === "INVALID") {
    return "Inválida";
  }

  return "--";
}

function formatTimestamp(value: string | null): string {
  if (!value) {
    return 'Pendiente'
  }

  const date = new Date(value)

  if (!Number.isFinite(date.getTime())) {
    return 'Fecha desconocida'
  }

  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date)
}

function DashboardPage() {
  const {
    user,
    logout,
    isLoggingOut,
    error: authError,
  } = useAuth()

  const {
    status: homesStatus,
    selectedHome,
  } = useHomes()

  const {
    status: dataStatus,
    spaces,
    devices,
    measurements,
    error: dataError,
    isRefreshing,
    lastUpdatedAt,
    refresh,
  } = useHomeData()

  const {
    operationsByDevice,
    executeCommand,
    clearOperation,
  } = useHomeDeviceCommands()

  const {
    latestBySpaceCapability,
    latestByDevice,
    sensorStatusBySpace,
    metrics,
  } = calculateHomeDashboardData(measurements, devices)

  const {
    averageTemperature,
    averageHumidity,
    totalPowerWatts,
    activeDevices,
  } = metrics

  const hasPowerMeasurements = totalPowerWatts !== null

  const overviewMetrics = [
    {
      id: 'average-temperature',
      label: 'Temperatura promedio',
      value: formatMetric(averageTemperature, 1),
      unit: averageTemperature === null ? '' : '°C',
      detail: 'Última lectura válida por instancia',
    },
    {
      id: 'average-humidity',
      label: 'Humedad promedio',
      value: formatMetric(averageHumidity, 0),
      unit: averageHumidity === null ? '' : '%',
      detail: 'Última lectura válida por instancia',
    },
    {
      id: 'electric-consumption',
      label: 'Potencia eléctrica',
      value: hasPowerMeasurements
        ? formatMetric(totalPowerWatts! / 1000, 2)
        : '--',
      unit: hasPowerMeasurements ? 'kW' : '',
      detail: 'Potencia instantánea agregada',
    },
    {
      id: 'active-devices',
      label: 'Dispositivos conectados',
      value:
        dataStatus === 'loading'
          ? '--'
          : String(activeDevices),
      unit:
        dataStatus === 'loading'
          ? ''
          : `/ ${devices.length}`,
      detail: 'Estado informado por el backend',
    },
  ]

  const showInitialLoading =
    homesStatus === 'loading' ||
    dataStatus === 'loading'

  return (
    <main className="dashboard">
      <header className="dashboard-header">
        <div>
          <span className="eyebrow">HOMELAB / SMART HOME</span>

          <h1>{selectedHome?.name ?? 'Mi hogar'}</h1>

          <p>Monitoreo de dispositivos y telemetría</p>

          <HomeSelector />
        </div>

        <div className="header-actions">
          <div className="header-status">
            <span
              className={`status-indicator ${
                dataStatus === 'error'
                  ? 'status-indicator-error'
                  : dataStatus === 'loading'
                    ? 'status-indicator-loading'
                    : ''
              }`}
            />

            <span>
              {dataStatus === 'ready'
                ? 'Datos del backend'
                : dataStatus === 'loading'
                  ? 'Sincronizando'
                  : 'Datos no disponibles'}
            </span>

            <span className="simulation-label">
              API / MQTT
            </span>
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

      {dataError && (
        <div className="home-data-error" role="alert">
          <p>{dataError}</p>

          <button
            type="button"
            onClick={() => {
              void refresh()
            }}
            disabled={isRefreshing}
          >
            Reintentar consulta
          </button>
        </div>
      )}

      <section className="dashboard-overview">
        <div className="section-heading">
          <div>
            <h2>Resumen general</h2>
            <p>Indicadores calculados a partir de telemetría válida</p>
          </div>

          <div className="dashboard-data-actions">
            <span>
              Actualización automática cada 3 segundos
            </span>

            <button
              type="button"
              onClick={() => {
                void refresh()
              }}
              disabled={isRefreshing || !selectedHome}
            >
              {isRefreshing ? 'Actualizando...' : 'Actualizar'}
            </button>
          </div>
        </div>

        <div className="overview-grid">
          {overviewMetrics.map((metric) => (
            <article
              className="overview-card"
              key={metric.id}
            >
              <span className="card-label">
                {metric.label}
              </span>

              <strong>
                {metric.value}
                {metric.unit && <small>{metric.unit}</small>}
              </strong>

              <span className="card-detail">
                {metric.detail}
              </span>
            </article>
          ))}
        </div>
      </section>

      <section className="dashboard-content">
        <div className="section-heading">
          <div>
            <h2>Ambientes</h2>
            <p>Espacios registrados, mediciones válidas y estado de sensores</p>
          </div>
        </div>

        {showInitialLoading ? (
          <p className="home-data-message">
            Cargando ambientes...
          </p>
        ) : spaces.length === 0 ? (
          <p className="home-data-message">
            No hay ambientes registrados en este hogar.
          </p>
        ) : (
          <div className="rooms-grid">
            {spaces.map((space) => {
              const temperature =
                latestBySpaceCapability.get(
                  `${space.id}:TEMPERATURE`,
                )

              const humidity =
                latestBySpaceCapability.get(
                  `${space.id}:HUMIDITY`,
                )

              const sensorStatus =
                sensorStatusBySpace.get(space.id)

              const temperatureStatus =
                sensorStatus?.temperature

              const humidityStatus =
                sensorStatus?.humidity

              const hasSensorIssue = Boolean(
                temperatureStatus || humidityStatus,
              )

              const hasValidMeasurement = Boolean(
                temperature || humidity,
              )

              const roomStatusLabel = hasSensorIssue
                ? hasValidMeasurement
                  ? 'Datos parciales'
                  : 'Revisar sensor'
                : hasValidMeasurement
                  ? 'Con datos'
                  : 'Sin mediciones'

              return (
                <article
                  className="room-card"
                  key={space.id}
                >
                  <span className="room-icon">⌂</span>

                  <div className="home-room-information">
                    <h3>{space.name}</h3>

                    <p>
                      Temperatura{' '}
                      {formatRoomMeasurement(
                        temperature,
                        temperatureStatus,
                      )}
                      {' · '}
                      Humedad{' '}
                      {formatRoomMeasurement(
                        humidity,
                        humidityStatus,
                      )}
                    </p>
                  </div>

                  <span
                    className={`room-status ${
                      hasSensorIssue ? 'room-status-warning' : ''
                    }`}
                  >
                    {roomStatusLabel}
                  </span>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section className="dashboard-content">
        <div className="section-heading">
          <div>
            <h2>Dispositivos</h2>
            <p>
              Estados reportados, conectividad y origen de telemetría
            </p>
          </div>
        </div>

        {showInitialLoading ? (
          <p className="home-data-message">
            Cargando dispositivos...
          </p>
        ) : devices.length === 0 ? (
          <p className="home-data-message">
            No hay dispositivos registrados en este hogar.
          </p>
        ) : (
          <div className="home-devices-grid">
            {devices.map((device) => {
              const spaceName =
                spaces.find(
                  (space) => space.id === device.spaceId,
                )?.name ??
                device.spaceName ??
                'Sin ambiente asignado'

              return (
                <HomeDeviceCard
                  key={device.id}
                  device={device}
                  spaceName={spaceName}
                  latestMeasurement={
                    latestByDevice.get(device.id) ?? null
                  }
                  commandOperation={
                    operationsByDevice[device.id] ?? null
                  }
                  onCommand={(command) => executeCommand(device.id, command)}
                  onClearCommand={() => clearOperation(device.id)}
                />
              )
            })}
          </div>
        )}
      </section>

      <footer className="dashboard-footer">
        <span>HomeLab Smart Home</span>

        <span>
          V1.2 · Lectura de telemetría del backend
          {' · '}
          Última consulta: {formatTimestamp(lastUpdatedAt)}
        </span>
      </footer>
    </main>
  )
}

export default DashboardPage
