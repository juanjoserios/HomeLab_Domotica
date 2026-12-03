import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import type { Device } from '../../domain/devices/Device'
import type { DevicePowerState } from '../../domain/devices/DeviceCapability'
import type { DeviceCommand } from '../../domain/devices/DeviceCommand'

import InMemoryDeviceRepository from '../../infrastructure/devices/InMemoryDeviceRepository'
import SimulatedDeviceControlAdapter from '../../infrastructure/devices/SimulatedDeviceControlAdapter'
import { initialDevices } from '../../infrastructure/devices/initialDevices'

import { setDevicePowerState } from '../../application/use-cases/setDevicePowerState'

import { DeviceContext } from './DeviceContext'

interface DeviceProviderProps {
  children: ReactNode
}

export function DeviceProvider({
  children,
}: DeviceProviderProps) {
  // Creamos una única instancia del repositorio para este Provider.
  const [deviceRepository] = useState(
    () => new InMemoryDeviceRepository(initialDevices),
  )

  // Creamos una única instancia del adaptador de control.
  const [deviceControl] = useState(
    () => new SimulatedDeviceControlAdapter(),
  )

  const [devices, setDevices] = useState<Device[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Cargamos los dispositivos iniciales.
  useEffect(() => {
    let cancelled = false

    async function loadDevices() {
      try {
        const loadedDevices = await deviceRepository.findAll()

        if (!cancelled) {
          setDevices(loadedDevices)
          setError(null)
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'No se pudieron cargar los dispositivos',
          )
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadDevices()

    return () => {
      cancelled = true
    }
  }, [deviceRepository])

  // Ejecutamos las órdenes y sincronizamos el estado confirmado.
  const setPowerState = useCallback(
    async (
      deviceId: string,
      targetState: DevicePowerState,
    ): Promise<DeviceCommand> => {
      setError(null)

      try {
        const command = await setDevicePowerState(
          {
            deviceId,
            targetState,
          },
          {
            deviceRepository,
            deviceControl,
            createCommandId: () => crypto.randomUUID(),
            getCurrentTimestamp: () => new Date().toISOString(),
          },
        )

        if (command.status === 'CONFIRMED') {
          const updatedDevices = await deviceRepository.findAll()
          setDevices(updatedDevices)
        }

        return command
      } catch (cause) {
        const message =
          cause instanceof Error
            ? cause.message
            : 'No se pudo ejecutar la orden'

        setError(message)

        throw cause
      }
    },
    [deviceRepository, deviceControl],
  )

  const contextValue = useMemo(
    () => ({
      devices,
      isLoading,
      error,
      setPowerState,
    }),
    [devices, isLoading, error, setPowerState],
  )

  return (
    <DeviceContext.Provider value={contextValue}>
      {children}
    </DeviceContext.Provider>
  )
}