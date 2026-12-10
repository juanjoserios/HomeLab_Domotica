export type HomeDeviceCommandStatus =
  | 'PENDING'
  | 'SENT'
  | 'ACKNOWLEDGED'
  | 'FAILED'
  | 'CANCELLED'
  | 'TIMEOUT'

export type HomeDeviceCommandRequest =
  | {
      commandType: 'SET_TARGET_TEMPERATURE'
      value: number
    }
  | {
      commandType: 'SET_THERMOSTAT_MODE'
      value: 'AUTO' | 'MANUAL'
    }
  | {
      commandType: 'SET_RELAY'
      value: boolean
    }

export interface HomeDeviceCommand {
  id: string
  homeId: string
  deviceId: string
  commandType: HomeDeviceCommandRequest['commandType']
  capabilityCode: string
  reportedCapabilityCode: string
  desiredValue: unknown
  status: HomeDeviceCommandStatus
  createdAt: string
  sentAt: string | null
  completedAt: string | null
  errorCode: string | null
  errorMessage: string | null
}

export interface SendHomeDeviceCommandInput {
  homeId: string
  deviceId: string
  command: HomeDeviceCommandRequest
  idempotencyKey: string
}
