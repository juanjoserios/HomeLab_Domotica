import type {
  HomeDevice,
  HomeMeasurement,
} from '../../domain/homes/Home'

interface HomeDeviceCardProps {
  device: HomeDevice
  spaceName: string
  latestMeasurement: HomeMeasurement | null
}

const CAPABILITY_LABELS: Record<string, string> = {
  TEMPERATURE: 'Temperatura',
  TARGET_TEMPERATURE: 'Temperatura objetivo',
  THERMOSTAT_MODE: 'Modo',
  THERMOSTAT_STATE: 'Estado del termostato',
  RELAY_OUTPUT: 'Salida del relé',
  HUMIDITY: 'Humedad',
  ELECTRIC_POWER: 'Potencia eléctrica',
  ELECTRIC_ENERGY: 'Energía consumida',
  CO2_CONCENTRATION: 'CO₂',
  PM25_CONCENTRATION: 'Partículas PM2.5',
  MOTION_DETECTED: 'Movimiento',
  PRESENCE_DETECTED: 'Presencia',
  DOOR_CONTACT: 'Contacto de puerta',
  ILLUMINANCE: 'Iluminancia',
}

function formatCapabilityValue(
  code: string,
  value: unknown,
  unit: string | null,
): string {
  if (value === null || value === undefined) {
    return 'Sin dato'
  }

  if (typeof value === 'number') {
    const formatted = new Intl.NumberFormat('es-AR', {
      maximumFractionDigits: 2,
    }).format(value)

    return unit ? `${formatted} ${unit}` : formatted
  }

  if (typeof value === 'boolean') {
    if (code === 'RELAY_OUTPUT') {
      return value ? 'Encendido' : 'Apagado'
    }

    return value ? 'Sí' : 'No'
  }

  if (typeof value === 'string') {
    if (code === 'THERMOSTAT_MODE') {
      return value === 'AUTO'
        ? 'Automático'
        : value === 'MANUAL'
          ? 'Manual'
          : value
    }

    if (code === 'THERMOSTAT_STATE') {
      switch (value) {
        case 'ACTIVE':
          return 'Activo'
        case 'IDLE':
          return 'En espera'
        case 'SENSOR_INVALID':
          return 'Falla de sensor'
        case 'CONFIG_INVALID':
          return 'Configuración inválida'
        default:
          return value
      }
    }

    return value
  }

  try {
    return JSON.stringify(value) ?? 'Disponible'
  } catch {
    return 'Disponible'
  }
}

function formatTimestamp(value: string): string {
  const date = new Date(value)

  if (!Number.isFinite(date.getTime())) {
    return 'Fecha desconocida'
  }

  return new Intl.DateTimeFormat('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date)
}

const DEVICE_STATUS_LABELS: Record<HomeDevice['status'], string> = {
  ONLINE: 'En línea',
  OFFLINE: 'Desconectado',
  UNAVAILABLE: 'No disponible',
}

function HomeDeviceCard({
  device,
  spaceName,
  latestMeasurement,
}: HomeDeviceCardProps) {
  const sourceLabel =
    latestMeasurement?.source === 'SIMULATED'
      ? 'Simulado'
      : latestMeasurement?.source === 'PHYSICAL'
        ? 'Físico'
        : 'Sin telemetría'

  const qualityLabel =
    latestMeasurement?.quality ?? 'Sin datos'

  return (
    <article className="home-device-card">
      <header className="home-device-header">
        <div className="home-device-information">
          <h3>{device.name}</h3>

          <p>
            {spaceName}
            {device.model ? ` · ${device.model}` : ''}
          </p>
        </div>

        <span
          className={`home-device-status home-device-status-${device.status.toLowerCase()}`}
        >
          {DEVICE_STATUS_LABELS[device.status]}
        </span>
      </header>

      <div className="home-device-capabilities">
        {device.capabilities.map((capability) => {
          const reportedValue =
            capability.state?.reportedValue

          return (
            <div
              className="home-device-capability"
              key={capability.id}
            >
              <span>
                {CAPABILITY_LABELS[capability.code] ??
                  capability.name}
              </span>

              <strong>
                {formatCapabilityValue(
                  capability.code,
                  reportedValue,
                  capability.unit,
                )}
              </strong>
            </div>
          )
        })}
      </div>

      <footer className="home-device-footer">
        <span>Origen: {sourceLabel}</span>
        <span>Calidad: {qualityLabel}</span>

        {latestMeasurement && (
          <time dateTime={latestMeasurement.measuredAt}>
            Última lectura: {formatTimestamp(
              latestMeasurement.measuredAt,
            )}
          </time>
        )}

        {!latestMeasurement && (
          <span>Esperando telemetría</span>
        )}
      </footer>
    </article>
  )
}

export default HomeDeviceCard
