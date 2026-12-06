export type HomeRole =
  | 'OWNER'
  | 'ADMIN'
  | 'MEMBER'
  | 'VIEWER'

export interface HomeSummary {
  homeId: string
  name: string
  timezone: string
  role: HomeRole
}

export interface HomeSpace {
  id: string
  homeId: string
  name: string
  description: string | null
}

export type HomeDeviceStatus =
  | 'ONLINE'
  | 'OFFLINE'
  | 'UNAVAILABLE'

export type HomeCapabilityDataType =
  | 'NUMBER'
  | 'BOOLEAN'
  | 'STRING'
  | 'JSON'

export interface HomeDeviceCapabilityState {
  desiredValue: unknown
  reportedValue: unknown
  reportedAt: string | null
  updatedAt: string
}

export interface HomeDeviceCapability {
  id: string
  code: string
  name: string
  dataType: HomeCapabilityDataType
  unit: string | null
  isControllable: boolean
  instanceKey: string
  config: Record<string, unknown>
  state: HomeDeviceCapabilityState | null
}

export interface HomeDevice {
  id: string
  homeId: string
  spaceId: string | null
  spaceName: string | null
  deviceKey: string
  name: string
  manufacturer: string | null
  model: string | null
  firmwareVersion: string | null
  protocolVersion: string | null
  status: HomeDeviceStatus
  lastSeenAt: string | null
  capabilities: HomeDeviceCapability[]
}

export type HomeMeasurementSource =
  | 'PHYSICAL'
  | 'SIMULATED'

export type HomeMeasurementQuality =
  | 'VALID'
  | 'SUSPECT'
  | 'INVALID'

export interface HomeMeasurement {
  id: string
  homeId: string
  deviceId: string
  deviceName: string
  capabilityId: string
  capabilityCode: string
  capabilityName: string
  instanceKey: string
  spaceIdAtMeasurement: string | null
  value: unknown
  unit: string | null
  measuredAt: string
  receivedAt: string
  source: HomeMeasurementSource
  quality: HomeMeasurementQuality
}

export interface HomeMeasurementQuery {
  limit?: number
  from?: string
  to?: string
}

export interface HomeMeasurementResult {
  measurements: HomeMeasurement[]
  pagination: {
    limit: number
    returned: number
  }
}
