import type {
  HomeDevice,
  HomeMeasurement,
} from "../../domain/homes/Home";

export interface HomeDashboardMetrics {
  averageTemperature: number | null;
  averageHumidity: number | null;
  totalPowerWatts: number | null;
  activeDevices: number;
}

export interface HomeDashboardData {
  latestByCapabilityInstance: Map<string, HomeMeasurement>;
  latestBySpaceCapability: Map<string, HomeMeasurement>;
  latestByDevice: Map<string, HomeMeasurement>;
  metrics: HomeDashboardMetrics;
}

function getLatestMeasurementMap(
  measurements: readonly HomeMeasurement[],
  getKey: (measurement: HomeMeasurement) => string | null,
): Map<string, HomeMeasurement> {
  const latest = new Map<string, HomeMeasurement>();

  for (const measurement of measurements) {
    const key = getKey(measurement);

    if (!key) {
      continue;
    }

    const current = latest.get(key);

    if (
      !current ||
      Date.parse(measurement.measuredAt) >
        Date.parse(current.measuredAt)
    ) {
      latest.set(key, measurement);
    }
  }

  return latest;
}

function calculateAverage(
  measurements: readonly HomeMeasurement[],
  capabilityCode: string,
): number | null {
  const values = measurements
    .filter(
      (measurement) =>
        measurement.capabilityCode === capabilityCode &&
        typeof measurement.value === "number" &&
        Number.isFinite(measurement.value),
    )
    .map((measurement) => measurement.value as number);

  if (values.length === 0) {
    return null;
  }

  return values.reduce((total, value) => total + value, 0) /
    values.length;
}

function calculateTotalPower(
  measurements: readonly HomeMeasurement[],
): number | null {
  const powerMeasurements = measurements.filter(
    (measurement) =>
      measurement.capabilityCode === "ELECTRIC_POWER" &&
      typeof measurement.value === "number" &&
      Number.isFinite(measurement.value),
  );

  if (powerMeasurements.length === 0) {
    return null;
  }

  return powerMeasurements.reduce(
    (total, measurement) =>
      total + (measurement.value as number),
    0,
  );
}

export function calculateHomeDashboardData(
  measurements: readonly HomeMeasurement[],
  devices: readonly HomeDevice[],
): HomeDashboardData {
  const validMeasurements = measurements.filter(
    (measurement) => measurement.quality === "VALID",
  );

  // Cada instancia de capacidad conserva su propia última lectura.
  const latestByCapabilityInstance = getLatestMeasurementMap(
    validMeasurements,
    (measurement) =>
      `${measurement.deviceId}:${measurement.capabilityId}:${measurement.instanceKey}`,
  );

  // En cada ambiente se conserva la última lectura válida por capacidad.
  const latestBySpaceCapability = getLatestMeasurementMap(
    validMeasurements,
    (measurement) =>
      measurement.spaceIdAtMeasurement
        ? `${measurement.spaceIdAtMeasurement}:${measurement.capabilityCode}`
        : null,
  );

  // Este mapa incluye cualquier calidad para informar la última telemetría
  // recibida de cada dispositivo, igual que en la implementación anterior.
  const latestByDevice = getLatestMeasurementMap(
    measurements,
    (measurement) => measurement.deviceId,
  );

  const instanceMeasurements = [
    ...latestByCapabilityInstance.values(),
  ];

  const metrics: HomeDashboardMetrics = {
    averageTemperature: calculateAverage(
      instanceMeasurements,
      "TEMPERATURE",
    ),
    averageHumidity: calculateAverage(
      instanceMeasurements,
      "HUMIDITY",
    ),
    totalPowerWatts: calculateTotalPower(instanceMeasurements),
    activeDevices: devices.filter(
      (device) => device.status === "ONLINE",
    ).length,
  };

  return {
    latestByCapabilityInstance,
    latestBySpaceCapability,
    latestByDevice,
    metrics,
  };
}
