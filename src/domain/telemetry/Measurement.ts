export type MeasurementQuality = "VALID" | "SUSPECT" | "INVALID";

export type MeasurementSource = "SIMULATED" | "PHYSICAL";

export type MeasurementType =
  | "TEMPERATURE"
  | "HUMIDITY"
  | "POWER"
  | "ILLUMINANCE"
  | "MOTION"
  | "AIR_QUALITY"
  | "PRESENCE";

export interface Measurement {
  id: string;

  homeId: string;
  deviceId: string;
  capabilityId: string;

  spaceIdAtMeasurement: string;

  type: MeasurementType;
  value: number;
  unit: string;

  measuredAt: string;
  receivedAt: string;

  source: MeasurementSource;
  quality: MeasurementQuality;
}
