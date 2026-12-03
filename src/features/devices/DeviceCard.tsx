import { useState } from 'react'

import type { Device } from '../../domain/devices/Device'
import type { DevicePowerState } from '../../domain/devices/DeviceCapability'
import type { DeviceCommand } from '../../domain/devices/DeviceCommand'

interface DeviceCardProps {
  device: Device
  roomName: string
  icon: string
  categoryLabel: string
  onSetPowerState: (
    deviceId: string,
    targetState: DevicePowerState,
  ) => Promise<DeviceCommand>
}

function DeviceCard({
  device,
  roomName,
  icon,
  categoryLabel,
  onSetPowerState,
}: DeviceCardProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const powerCapability = device.capabilities.find(
    (capability) => capability.type === 'POWER_SWITCH',
  )

  const isOnline = device.connectionStatus === 'ONLINE'

  const currentState = powerCapability?.state

  const targetState: DevicePowerState =
    currentState === 'ON' ? 'OFF' : 'ON'

  async function handlePowerChange() {
    if (!powerCapability || !isOnline || isSubmitting) {
      return
    }

    setIsSubmitting(true)

    try {
      await onSetPowerState(device.id, targetState)
    } catch {
      // El DeviceProvider administra y expone los errores.
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <article className="device-card">
      <span className="device-icon">{icon}</span>

      <div className="device-information">
        <h3>{device.name}</h3>

        <p>
          {roomName} · {categoryLabel}
        </p>

        <span
          className={`device-state device-${currentState?.toLowerCase() ?? 'unknown'}`}
        >
          {currentState === 'ON'
            ? 'Encendido'
            : currentState === 'OFF'
              ? 'Apagado'
              : 'Sin control de encendido'}
        </span>

        <span
          className={`device-connection device-connection-${device.connectionStatus.toLowerCase()}`}
        >
          {device.connectionStatus === 'ONLINE'
            ? 'Conectado'
            : device.connectionStatus === 'OFFLINE'
              ? 'Desconectado'
              : 'Conexión desconocida'}
        </span>
      </div>

      {powerCapability && (
        <button
          type="button"
          className={`device-control-button ${
            currentState === 'ON'
              ? 'device-control-off'
              : 'device-control-on'
          }`}
          onClick={() => {
            void handlePowerChange()
          }}
          disabled={!isOnline || isSubmitting}
          aria-label={
            isSubmitting
              ? `Procesando ${device.name}`
              : `${targetState === 'ON' ? 'Encender' : 'Apagar'} ${device.name}`
          }
          aria-busy={isSubmitting}
        >
          {isSubmitting
            ? 'Procesando...'
            : targetState === 'ON'
              ? 'Encender'
              : 'Apagar'}
        </button>
      )}

      {!powerCapability && (
        <span className="device-no-control">
          Sin control disponible
        </span>
      )}
    </article>
  )
}

export default DeviceCard