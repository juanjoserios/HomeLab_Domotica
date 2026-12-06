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

const DEVICE_STATUS_LABELS: Record<HomeDevice['status'], string> = {
  ONLINE: 'En línea',
  OFFLINE: 'Desconectado',
  UNAVAILABLE: 'No disponible',
}

const MEASUREMENT_SOURCE_LABELS: Record<
  HomeMeasurement['source'],
  string
> = {
  SIMULATED: 'Simulado',
  PHYSICAL: 'Físico',
}

const MEASUREMENT_QUALITY_LABELS: Record<
  HomeMeasurement['quality'],
  string
> = {
  VALID: 'Válida',
  SUSPECT: 'Sospechosa',
  INVALID: 'Inválida',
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
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(date)
}

function HomeDeviceCard({
  device,
  spaceName,
  latestMeasurement,
}: HomeDeviceCardProps) {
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
          const reportedValue = capability.state?.reportedValue
          const reportedAt = capability.state?.reportedAt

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

              {reportedAt && (
                <time
                  className="home-device-capability-reported-at"
                  dateTime={reportedAt}
                >
                  Reportado: {formatTimestamp(reportedAt)}
                </time>
              )}
            </div>
          )
        })}
      </div>

      <section
        className="home-device-observation"
        aria-label="Última observación de telemetría"
      >
        {latestMeasurement ? (
          <>
            <div className="home-device-observation-heading">
              <strong>Última observación registrada</strong>

              <span>
                Capacidad: {latestMeasurement.capabilityName}
                {' · '}
                Instancia: {latestMeasurement.instanceKey}
              </span>
            </div>

            <div className="home-device-observation-metadata">
              <span>
                Origen: {MEASUREMENT_SOURCE_LABELS[latestMeasurement.source]}
              </span>

              <span
                className={`home-device-quality home-device-quality-${latestMeasurement.quality.toLowerCase()}`}
              >
                Calidad de la observación:{' '}
                {MEASUREMENT_QUALITY_LABELS[latestMeasurement.quality]}
              </span>

              <time dateTime={latestMeasurement.measuredAt}>
                Medición: {formatTimestamp(latestMeasurement.measuredAt)}
              </time>

              <time dateTime={latestMeasurement.receivedAt}>
                Recepción: {formatTimestamp(latestMeasurement.receivedAt)}
              </time>
            </div>
          </>
        ) : (
          <div className="home-device-observation-heading">
            <strong>Sin mediciones registradas</strong>
          </div>
        )}
      </section>

      <footer className="home-device-footer">
        {device.lastSeenAt ? (
          <time dateTime={device.lastSeenAt}>
            Última comunicación registrada:{' '}
            {formatTimestamp(device.lastSeenAt)}
          </time>
        ) : (
          <span>Sin comunicación registrada</span>
        )}
      </footer>
    </article>
  )
}

export default HomeDeviceCard
