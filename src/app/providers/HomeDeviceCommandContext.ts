import { createContext } from 'react'

import type {
  HomeDeviceCommand,
  HomeDeviceCommandRequest,
} from '../../domain/devices/HomeDeviceCommand'

export type HomeDeviceCommandOperationStatus =
  | 'SUBMITTING'
  | 'PENDING'
  | 'ACKNOWLEDGED'
  | 'FAILED'
  | 'CANCELLED'
  | 'TIMEOUT'
  | 'UNKNOWN'
  | 'ERROR'

export interface HomeDeviceCommandOperation {
  command: HomeDeviceCommand | null
  status: HomeDeviceCommandOperationStatus
  isBusy: boolean
  message: string | null
}

export interface HomeDeviceCommandContextValue {
  operationsByDevice: Record<string, HomeDeviceCommandOperation>
  executeCommand: (
    deviceId: string,
    command: HomeDeviceCommandRequest,
  ) => Promise<void>
  clearOperation: (deviceId: string) => void
}

export const HomeDeviceCommandContext =
  createContext<HomeDeviceCommandContextValue | null>(null)
