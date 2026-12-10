import {
  useState,
} from 'react'

import type {
  HomeDevice,
  HomeMeasurement,
} from '../../domain/homes/Home'

import type {
  HomeDeviceCommandRequest,
} from '../../domain/devices/HomeDeviceCommand'

import type {
  HomeDeviceCommandOperation,
} from '../../app/providers/HomeDeviceCommandContext'

interface HomeDeviceCardProps {
  device: HomeDevice
  spaceName: string
  latestMeasurement: HomeMeasurement | null
  commandOperation?: HomeDeviceCommandOperation | null
  onCommand?: (command: HomeDeviceCommandRequest) => Promise<void>
  onClearCommand?: () => void
}

const CAPABILITY_LABELS: Record<string, string> = {
  TEMPERATURE: 'Temperatura',
  TARGET_TEMPERATURE: 'Temperatura objetivo',
  THERMOSTAT_MODE: 'Modo',
  THERMOSTAT_STATE: 'Estado del termostato',
  RELAY_OUTPUT: 'Salida del relé',
  TEMPERATURE_VALID: 'Validez de temperatura',
  HUMIDITY_VALID: 'Validez de humedad',
  SENSOR_COMMUNICATION_AVAILABLE: 'Comunicación con sensor',
  ACTUATOR_FAULT: 'Falla del actuador',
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
    switch (code) {
      case 'RELAY_OUTPUT':
        return value ? 'Encendido' : 'Apagado'
      case 'TEMPERATURE_VALID':
      case 'HUMIDITY_VALID':
        return value ? 'Válida' : 'Inválida'
      case 'SENSOR_COMMUNICATION_AVAILABLE':
        return value ? 'Disponible' : 'Sin comunicación'
      case 'ACTUATOR_FAULT':
        return value ? 'Detectada' : 'Sin falla'
      default:
        return value ? 'Sí' : 'No'
    }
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
        case 'ACTUATOR_FAULT':
          return 'Falla del actuador'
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

function getCapability(
  device: HomeDevice,
  capabilityCode: string,
) {
  return device.capabilities.find(
    (item) => item.code === capabilityCode,
  )
}

function getReportedBoolean(
  device: HomeDevice,
  capabilityCode: string,
): boolean | null {
  const value = getCapability(
    device,
    capabilityCode,
  )?.state?.reportedValue

  return typeof value === 'boolean' ? value : null
}

function formatReportedCapabilityValue(
  device: HomeDevice,
  code: string,
  value: unknown,
  unit: string | null,
): string {
  if (code === 'TEMPERATURE' || code === 'HUMIDITY') {
    if (
      getReportedBoolean(
        device,
        'SENSOR_COMMUNICATION_AVAILABLE',
      ) === false
    ) {
      return 'Sin comunicación'
    }

    const validityCode =
      code === 'TEMPERATURE'
        ? 'TEMPERATURE_VALID'
        : 'HUMIDITY_VALID'

    if (getReportedBoolean(device, validityCode) === false) {
      return 'Inválida'
    }
  }

  return formatCapabilityValue(code, value, unit)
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

function getOperationStatusLabel(
  status: HomeDeviceCommandOperation['status'],
): string {
  switch (status) {
    case 'SUBMITTING':
      return 'Enviando'
    case 'PENDING':
      return 'Esperando confirmación'
    case 'ACKNOWLEDGED':
      return 'Confirmada'
    case 'FAILED':
      return 'Rechazada'
    case 'CANCELLED':
      return 'Cancelada'
    case 'TIMEOUT':
      return 'Tiempo agotado'
    case 'UNKNOWN':
      return 'Resultado incierto'
    case 'ERROR':
      return 'Error'
  }
}

function HomeDeviceCard({
  device,
  spaceName,
  latestMeasurement,
  commandOperation = null,
  onCommand,
  onClearCommand,
}: HomeDeviceCardProps) {
  const modeCapability = getCapability(device, 'THERMOSTAT_MODE')
  const targetCapability = getCapability(device, 'TARGET_TEMPERATURE')
  const relayControlCapability = getCapability(device, 'RELAY_CONTROL')

  const reportedMode = modeCapability?.state?.reportedValue
  const isAutoMode = reportedMode === 'AUTO'
  const isManualMode = reportedMode === 'MANUAL'

  const reportedTarget = targetCapability?.state?.reportedValue
  const reportedTargetInput =
    typeof reportedTarget === 'number'
      ? String(reportedTarget)
      : ''

  const [targetDraft, setTargetDraft] = useState<{
    baseValue: string
    value: string
  } | null>(null)

  // Un nuevo valor reportado sustituye automáticamente el borrador anterior.
  const targetInput =
    targetDraft?.baseValue === reportedTargetInput
      ? targetDraft.value
      : reportedTargetInput

  const [targetInputError, setTargetInputError] = useState<string | null>(
    null,
  )

  const sensorCommunication = getReportedBoolean(
    device,
    'SENSOR_COMMUNICATION_AVAILABLE',
  )

  const temperatureValid = getReportedBoolean(
    device,
    'TEMPERATURE_VALID',
  )

  const actuatorFault = getReportedBoolean(
    device,
    'ACTUATOR_FAULT',
  )

  const relayOutput = getReportedBoolean(
    device,
    'RELAY_OUTPUT',
  )

  const isOnline = device.status === 'ONLINE'
  const isBusy = commandOperation?.isBusy ?? false
  const canOperate = isOnline && !isBusy && Boolean(onCommand)

  const sensorReady =
    sensorCommunication === true &&
    temperatureValid === true &&
    actuatorFault === false

  const canControlMode =
    modeCapability?.isControllable === true &&
    (isAutoMode || isManualMode)

  const canControlTarget =
    targetCapability?.isControllable === true &&
    isAutoMode

  const canControlRelay =
    relayControlCapability?.isControllable === true &&
    isManualMode

  const canTurnRelayOn =
    canOperate &&
    sensorReady &&
    relayOutput !== true

  const canTurnRelayOff =
    canOperate &&
    relayOutput !== false

  const showCommandControls =
    Boolean(onCommand) &&
    (
      canControlMode ||
      canControlTarget ||
      canControlRelay
    )

  function submitTargetTemperature() {
    if (!onCommand || !canOperate || !sensorReady) {
      return
    }

    const value = Number(targetInput)

    if (
      targetInput.trim() === '' ||
      !Number.isFinite(value) ||
      value < -39 ||
      value > 124
    ) {
      setTargetInputError(
        'Ingresá una temperatura válida entre -39 y 124 °C.',
      )
      return
    }

    setTargetInputError(null)

    void onCommand({
      commandType: 'SET_TARGET_TEMPERATURE',
      value: Math.round(value * 10) / 10,
    })
  }

  function changeMode(mode: 'AUTO' | 'MANUAL') {
    if (!onCommand || !canOperate || !canControlMode) {
      return
    }

    if (mode === 'AUTO' && !sensorReady) {
      return
    }

    void onCommand({
      commandType: 'SET_THERMOSTAT_MODE',
      value: mode,
    })
  }

  function setRelay(value: boolean) {
    if (!onCommand || !canOperate) {
      return
    }

    if (value && !sensorReady) {
      return
    }

    void onCommand({
      commandType: 'SET_RELAY',
      value,
    })
  }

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
                {formatReportedCapabilityValue(
                  device,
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

      {showCommandControls && (
        <section
          className="home-device-controls"
          aria-label={`Controles de ${device.name}`}
        >
          <div className="home-device-controls-heading">
            <div>
              <strong>Control del dispositivo</strong>
              <span>
                Modo reportado:{' '}
                {isAutoMode
                  ? 'Automático'
                  : isManualMode
                    ? 'Manual'
                    : 'Desconocido'}
              </span>
            </div>

            {isBusy && (
              <span className="home-device-command-busy">
                En curso
              </span>
            )}
          </div>

          {canControlMode && (
            <div className="home-device-control-group">
              <span className="home-device-control-label">
                Modo de funcionamiento
              </span>

              <div className="home-device-control-actions">
                <button
                  type="button"
                  className={`home-device-control-button ${
                    isAutoMode ? 'is-selected' : ''
                  }`}
                  disabled={
                    !canOperate ||
                    isAutoMode ||
                    !sensorReady
                  }
                  onClick={() => changeMode('AUTO')}
                >
                  Automático
                </button>

                <button
                  type="button"
                  className={`home-device-control-button ${
                    isManualMode ? 'is-selected' : ''
                  }`}
                  disabled={!canOperate || isManualMode}
                  onClick={() => changeMode('MANUAL')}
                >
                  Manual
                </button>
              </div>

              {isAutoMode && !sensorReady && (
                <p className="home-device-control-hint">
                  El modo automático requiere comunicación y mediciones
                  válidas, y ausencia de falla del actuador.
                </p>
              )}
            </div>
          )}

          {canControlTarget && (
            <div className="home-device-control-group">
              <label
                className="home-device-control-label"
                htmlFor={`target-temperature-${device.id}`}
              >
                Temperatura objetivo (°C)
              </label>

              <div className="home-device-control-actions">
                <input
                  id={`target-temperature-${device.id}`}
                  type="number"
                  min="-39"
                  max="124"
                  step="0.1"
                  value={targetInput}
                  disabled={!canOperate || !sensorReady}
                  onChange={(event) => {
                    setTargetDraft({
                      baseValue: reportedTargetInput,
                      value: event.target.value,
                    })
                    setTargetInputError(null)
                  }}
                />

                <button
                  type="button"
                  className="home-device-control-button is-primary"
                  disabled={
                    !canOperate ||
                    !sensorReady ||
                    targetInput.trim() === ''
                  }
                  onClick={submitTargetTemperature}
                >
                  Aplicar temperatura
                </button>
              </div>

              {typeof reportedTarget === 'number' && (
                <p className="home-device-control-hint">
                  Último valor reportado:{' '}
                  {new Intl.NumberFormat('es-AR', {
                    maximumFractionDigits: 1,
                  }).format(reportedTarget)}
                  {' °C'}
                </p>
              )}

              {targetInputError && (
                <p className="home-device-control-error" role="alert">
                  {targetInputError}
                </p>
              )}
            </div>
          )}

          {canControlRelay && (
            <div className="home-device-control-group">
              <span className="home-device-control-label">
                Salida del relé
              </span>

              <div className="home-device-control-actions">
                <button
                  type="button"
                  className="home-device-control-button is-primary"
                  disabled={!canTurnRelayOn}
                  onClick={() => setRelay(true)}
                >
                  Encender relé
                </button>

                <button
                  type="button"
                  className="home-device-control-button"
                  disabled={!canTurnRelayOff}
                  onClick={() => setRelay(false)}
                >
                  Apagar relé
                </button>
              </div>

              {!sensorReady && (
                <p className="home-device-control-hint">
                  El encendido está bloqueado: se requiere sensor disponible,
                  temperatura válida y actuador sin fallas. El apagado sigue
                  disponible.
                </p>
              )}
            </div>
          )}

          {commandOperation && (
            <div
              className={`home-device-command-feedback home-device-command-${commandOperation.status.toLowerCase()}`}
              role={
                commandOperation.status === 'ERROR' ||
                commandOperation.status === 'FAILED' ||
                commandOperation.status === 'UNKNOWN'
                  ? 'alert'
                  : 'status'
              }
              aria-live="polite"
            >
              <div>
                <strong>
                  {getOperationStatusLabel(commandOperation.status)}
                </strong>

                {commandOperation.message && (
                  <p>{commandOperation.message}</p>
                )}
              </div>

              {!commandOperation.isBusy && onClearCommand && (
                <button
                  type="button"
                  className="home-device-command-clear"
                  onClick={onClearCommand}
                >
                  Cerrar
                </button>
              )}
            </div>
          )}
        </section>
      )}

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
