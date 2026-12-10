import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import type {
  DeviceCommandRepository,
} from '../../application/ports/DeviceCommandRepository'

import type {
  HomeDeviceCommand,
  HomeDeviceCommandRequest,
  HomeDeviceCommandStatus,
} from '../../domain/devices/HomeDeviceCommand'

import HttpDeviceCommandRepository, {
  DeviceCommandApiError,
} from '../../infrastructure/devices/HttpDeviceCommandRepository'

import { useHomes } from './useHomes'
import { useHomeData } from './useHomeData'

import {
  HomeDeviceCommandContext,
  type HomeDeviceCommandOperation,
  type HomeDeviceCommandOperationStatus,
} from './HomeDeviceCommandContext'

interface HomeDeviceCommandProviderProps {
  children: ReactNode
  repository?: DeviceCommandRepository
  pollIntervalMs?: number
  createIdempotencyKey?: () => string
  onUnauthorized?: () => Promise<void>
}

const defaultRepository: DeviceCommandRepository =
  new HttpDeviceCommandRepository()

const DEFAULT_POLL_INTERVAL_MS = 800

function createIdempotencyKey(): string {
  if (
    typeof crypto === 'undefined' ||
    typeof crypto.randomUUID !== 'function'
  ) {
    throw new Error(
      'El navegador no permite generar una clave segura para la orden.',
    )
  }

  return crypto.randomUUID()
}

function isTerminalStatus(
  status: HomeDeviceCommandStatus,
): boolean {
  return (
    status === 'ACKNOWLEDGED' ||
    status === 'FAILED' ||
    status === 'CANCELLED' ||
    status === 'TIMEOUT'
  )
}

function getOperationStatus(
  status: HomeDeviceCommandStatus,
): HomeDeviceCommandOperationStatus {
  switch (status) {
    case 'ACKNOWLEDGED':
      return 'ACKNOWLEDGED'

    case 'FAILED':
      return 'FAILED'

    case 'CANCELLED':
      return 'CANCELLED'

    case 'TIMEOUT':
      return 'TIMEOUT'

    case 'PENDING':
    case 'SENT':
      return 'PENDING'
  }
}

function getTerminalMessage(
  command: HomeDeviceCommand,
): string {
  switch (command.status) {
    case 'ACKNOWLEDGED':
      return 'El dispositivo confirmó la ejecución de la orden.'

    case 'FAILED':
      return (
        command.errorMessage ??
        'El dispositivo rechazó o no pudo ejecutar la orden.'
      )

    case 'CANCELLED':
      return 'La orden fue cancelada.'

    case 'TIMEOUT':
      return (
        command.errorMessage ??
        'La orden venció sin recibir confirmación del dispositivo.'
      )

    case 'PENDING':
    case 'SENT':
      return 'La orden sigue pendiente de confirmación.'
  }
}

function getErrorMessage(cause: unknown): string {
  if (cause instanceof Error) {
    return cause.message
  }

  return 'No se pudo procesar la orden del dispositivo.'
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds)
  })
}

export function HomeDeviceCommandProvider({
  children,
  repository = defaultRepository,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
  createIdempotencyKey: createKey = createIdempotencyKey,
  onUnauthorized,
}: HomeDeviceCommandProviderProps) {
  const { selectedHomeId } = useHomes()
  const { refresh } = useHomeData()

  const [operationsByDevice, setOperationsByDevice] =
    useState<Record<string, HomeDeviceCommandOperation>>({})

  // Impide órdenes concurrentes incluso antes del siguiente render.
  const lockedDevicesRef = useRef(new Set<string>())
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
    }
  }, [])

  const publishOperation = useCallback(
    (
      deviceId: string,
      operation: HomeDeviceCommandOperation,
    ) => {
      if (!mountedRef.current) {
        return
      }

      setOperationsByDevice((current) => ({
        ...current,
        [deviceId]: operation,
      }))
    },
    [],
  )

  const executeCommand = useCallback(
    async (
      deviceId: string,
      command: HomeDeviceCommandRequest,
    ): Promise<void> => {
      if (lockedDevicesRef.current.has(deviceId)) {
        return
      }

      if (!selectedHomeId) {
        publishOperation(deviceId, {
          command: null,
          status: 'ERROR',
          isBusy: false,
          message: 'No hay un hogar seleccionado.',
        })

        return
      }

      lockedDevicesRef.current.add(deviceId)

      publishOperation(deviceId, {
        command: null,
        status: 'SUBMITTING',
        isBusy: true,
        message: 'Enviando orden al backend...',
      })

      let submittedCommand: HomeDeviceCommand

      try {
        submittedCommand = await repository.send({
          homeId: selectedHomeId,
          deviceId,
          command,
          idempotencyKey: createKey(),
        })
      } catch (cause) {
        const isAmbiguousFailure =
          cause instanceof DeviceCommandApiError &&
          (cause.status === 0 || cause.status >= 500)

        if (isAmbiguousFailure) {
          // El backend pudo haber recibido la orden aunque se haya
          // perdido la respuesta. Mantenemos bloqueado el dispositivo.
          publishOperation(deviceId, {
            command: null,
            status: 'UNKNOWN',
            isBusy: true,
            message:
              'No pudimos confirmar la recepción de la orden. No la repitas; verificá el estado del dispositivo.',
          })

          return
        }

        lockedDevicesRef.current.delete(deviceId)

        if (
          cause instanceof DeviceCommandApiError &&
          cause.status === 401 &&
          onUnauthorized
        ) {
          await onUnauthorized()
        }

        publishOperation(deviceId, {
          command: null,
          status: 'ERROR',
          isBusy: false,
          message: getErrorMessage(cause),
        })

        return
      }

      if (isTerminalStatus(submittedCommand.status)) {
        lockedDevicesRef.current.delete(deviceId)

        publishOperation(deviceId, {
          command: submittedCommand,
          status: getOperationStatus(submittedCommand.status),
          isBusy: false,
          message: getTerminalMessage(submittedCommand),
        })

        if (submittedCommand.status === 'ACKNOWLEDGED') {
          await refresh()
        }

        return
      }

      publishOperation(deviceId, {
        command: submittedCommand,
        status: 'PENDING',
        isBusy: true,
        message: getTerminalMessage(submittedCommand),
      })

      // Consultamos el estado persistido hasta obtener un resultado
      // terminal. Ante errores transitorios seguimos verificando:
      // no interpretamos la falta de respuesta como rechazo.
      while (mountedRef.current) {
        await wait(Math.max(100, pollIntervalMs))

        if (!mountedRef.current) {
          return
        }

        let latestCommand: HomeDeviceCommand

        try {
          latestCommand = await repository.get(
            selectedHomeId,
            submittedCommand.id,
          )
        } catch (cause) {
          if (
            cause instanceof DeviceCommandApiError &&
            cause.status === 401
          ) {
            if (onUnauthorized) {
              await onUnauthorized()
            }

            publishOperation(deviceId, {
              command: submittedCommand,
              status: 'UNKNOWN',
              isBusy: true,
              message:
                'La sesión dejó de estar disponible. La orden todavía no tiene un resultado confirmado.',
            })

            return
          }

          publishOperation(deviceId, {
            command: submittedCommand,
            status: 'UNKNOWN',
            isBusy: true,
            message:
              'Esperando confirmación. No se enviará otra orden mientras el resultado sea incierto.',
          })

          continue
        }

        if (!mountedRef.current) {
          return
        }

        if (isTerminalStatus(latestCommand.status)) {
          lockedDevicesRef.current.delete(deviceId)

          publishOperation(deviceId, {
            command: latestCommand,
            status: getOperationStatus(latestCommand.status),
            isBusy: false,
            message: getTerminalMessage(latestCommand),
          })

          if (latestCommand.status === 'ACKNOWLEDGED') {
            await refresh()
          }

          return
        }

        publishOperation(deviceId, {
          command: latestCommand,
          status: 'PENDING',
          isBusy: true,
          message: getTerminalMessage(latestCommand),
        })
      }
    },
    [
      selectedHomeId,
      repository,
      createKey,
      pollIntervalMs,
      refresh,
      onUnauthorized,
      publishOperation,
    ],
  )

  const clearOperation = useCallback(
    (deviceId: string) => {
      if (lockedDevicesRef.current.has(deviceId)) {
        return
      }

      setOperationsByDevice((current) => {
        const next = { ...current }
        delete next[deviceId]
        return next
      })
    },
    [],
  )

  const contextValue = useMemo(
    () => ({
      operationsByDevice,
      executeCommand,
      clearOperation,
    }),
    [
      operationsByDevice,
      executeCommand,
      clearOperation,
    ],
  )

  return (
    <HomeDeviceCommandContext.Provider value={contextValue}>
      {children}
    </HomeDeviceCommandContext.Provider>
  )
}
