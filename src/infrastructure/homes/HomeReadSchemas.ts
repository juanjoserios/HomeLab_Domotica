import { z } from 'zod'

const idSchema = z.uuid()
const measurementIdSchema = z.string().regex(/^[1-9]\d*$/)
const dateTimeSchema = z.iso.datetime()
const nullableDateTimeSchema = dateTimeSchema.nullable()

const requiredUnknownSchema = z.unknown().refine(
  (value) => value !== undefined,
  'El campo es obligatorio.',
)

const homeRoleSchema = z.enum([
  'OWNER',
  'ADMIN',
  'MEMBER',
  'VIEWER',
])

const deviceStatusSchema = z.enum([
  'ONLINE',
  'OFFLINE',
  'UNAVAILABLE',
])

const capabilityDataTypeSchema = z.enum([
  'NUMBER',
  'BOOLEAN',
  'STRING',
  'JSON',
])

const measurementSourceSchema = z.enum([
  'PHYSICAL',
  'SIMULATED',
])

const measurementQualitySchema = z.enum([
  'VALID',
  'SUSPECT',
  'INVALID',
])

const homeSummarySchema = z.object({
  homeId: idSchema,
  name: z.string(),
  timezone: z.string().min(1),
  role: homeRoleSchema,
}).strict()

const homeSpaceSchema = z.object({
  id: idSchema,
  homeId: idSchema,
  name: z.string(),
  description: z.string().nullable(),
}).strict()

const homeDeviceCapabilityStateSchema = z.object({
  desiredValue: requiredUnknownSchema,
  reportedValue: requiredUnknownSchema,
  reportedAt: nullableDateTimeSchema,
  updatedAt: dateTimeSchema,
}).strict()

const homeDeviceCapabilitySchema = z.object({
  id: idSchema,
  code: z.string(),
  name: z.string(),
  dataType: capabilityDataTypeSchema,
  unit: z.string().nullable(),
  isControllable: z.boolean(),
  instanceKey: z.string(),
  config: z.record(z.string(), z.unknown()),
  state: homeDeviceCapabilityStateSchema.nullable(),
}).strict()

const homeDeviceSchema = z.object({
  id: idSchema,
  homeId: idSchema,
  spaceId: idSchema.nullable(),
  spaceName: z.string().nullable(),
  deviceKey: z.string(),
  name: z.string(),
  manufacturer: z.string().nullable(),
  model: z.string().nullable(),
  firmwareVersion: z.string().nullable(),
  protocolVersion: z.string().nullable(),
  status: deviceStatusSchema,
  lastSeenAt: nullableDateTimeSchema,
  capabilities: z.array(homeDeviceCapabilitySchema),
}).strict()

const homeMeasurementSchema = z.object({
  id: measurementIdSchema,
  homeId: idSchema,
  deviceId: idSchema,
  deviceName: z.string(),
  capabilityId: idSchema,
  capabilityCode: z.string(),
  capabilityName: z.string(),
  instanceKey: z.string(),
  spaceIdAtMeasurement: idSchema.nullable(),
  value: requiredUnknownSchema,
  unit: z.string().nullable(),
  measuredAt: dateTimeSchema,
  receivedAt: dateTimeSchema,
  source: measurementSourceSchema,
  quality: measurementQualitySchema,
}).strict()

const paginationSchema = z.object({
  limit: z.number().int().min(1).max(500),
  returned: z.number().int().min(0).max(500),
}).strict()

export const homeSummariesResponseSchema = z.object({
  homes: z.array(homeSummarySchema),
}).strict()

export const homeSpacesResponseSchema = z.object({
  spaces: z.array(homeSpaceSchema),
}).strict()

export const homeDevicesResponseSchema = z.object({
  devices: z.array(homeDeviceSchema),
}).strict()

export const homeMeasurementsResponseSchema = z.object({
  measurements: z.array(homeMeasurementSchema),
  pagination: paginationSchema,
}).strict().superRefine((response, context) => {
  if (
    response.pagination.returned !==
    response.measurements.length
  ) {
    context.addIssue({
      code: 'custom',
      path: ['pagination', 'returned'],
      message: 'La cantidad informada no coincide con las mediciones.',
    })
  }

  if (
    response.pagination.returned >
    response.pagination.limit
  ) {
    context.addIssue({
      code: 'custom',
      path: ['pagination', 'returned'],
      message: 'La cantidad de resultados supera el límite solicitado.',
    })
  }
})
