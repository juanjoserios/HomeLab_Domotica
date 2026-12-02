import {
  rooms,
  devices,
} from './dashboard.data'

import { useTelemetry } from '../../app/providers/useTelemetry'
import './dashboard.css'

function DashboardPage() {
  const { measurements } = useTelemetry()

  const validMeasurements = measurements.filter(
    (measurement) => measurement.quality === 'VALID',
  )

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

  const temperatureMeasurements = validMeasurements.filter(
    (measurement) => measurement.type === 'TEMPERATURE',
  )

  const humidityMeasurements = validMeasurements.filter(
    (measurement) => measurement.type === 'HUMIDITY',
  )

  const powerMeasurement = validMeasurements.find(
    (measurement) => measurement.type === 'POWER',
  )

  const averageTemperature =
    temperatureMeasurements.length > 0
      ? temperatureMeasurements.reduce(
          (total, measurement) => total + measurement.value,
          0,
        ) / temperatureMeasurements.length
      : null

  const averageHumidity =
    humidityMeasurements.length > 0
      ? humidityMeasurements.reduce(
          (total, measurement) => total + measurement.value,
          0,
        ) / humidityMeasurements.length
      : null

  const electricConsumption = powerMeasurement
    ? powerMeasurement.value / 1000
    : null

  const activeDevices = devices.filter(
    (device) => device.state === 'on',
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
      value: String(activeDevices),
      unit: '/ 12',
      detail: 'Dispositivos conectados',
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

        <div className="header-status">
          <span className="status-indicator" />
          <span>Sistema operativo</span>
          <span className="simulation-label">SIMULACIÓN</span>
        </div>
      </header>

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
            <p>Estado de los equipos del hogar</p>
          </div>
        </div>

        <div className="devices-grid">
          {devices.map((device) => (
            <article className="device-card" key={device.id}>
              <span className="device-icon">{device.icon}</span>

              <div>
                <h3>{device.name}</h3>
                <p>
                  {device.roomName} · {device.category}
                </p>
              </div>

              <span className={`device-state device-${device.state}`}>
                {device.state === 'on' ? 'Encendido' : 'Apagado'}
              </span>
            </article>
          ))}
        </div>
      </section>

      <footer className="dashboard-footer">
        <span>HomeLab Smart Home</span>
        <span>V1 · Datos simulados</span>
      </footer>
    </main>
  )
}

export default DashboardPage