import type {
  HomeDevice,
  HomeMeasurement,
} from "../../domain/homes/Home";

export type HomeSpaceSensorStatus =
  | "INVALID"
  | "UNAVAILABLE";

export interface HomeSpaceSensorHealth {
  temperature: HomeSpaceSensorStatus | null;
  humidity: HomeSpaceSensorStatus | null;
}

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
  sensorStatusBySpace: Map<string, HomeSpaceSensorHealth>;
  metrics: HomeDashboardMetrics;
}

type EnvironmentalCapability = "TEMPERATURE" | "HUMIDITY";

function getReportedBoolean(
  device: HomeDevice,
  capabilityCode: string,
): boolean | null {
  const capability = device.capabilities.find(
    (item) => item.code === capabilityCode,
  );

  const value = capability?.state?.reportedValue;

  return typeof value === "boolean" ? value : null;
}

function getSensorStatus(
  device: HomeDevice,
  capability: EnvironmentalCapability,
): HomeSpaceSensorStatus | null {
  if (
    getReportedBoolean(
      device,
      "SENSOR_COMMUNICATION_AVAILABLE",
    ) === false
  ) {
    return "UNAVAILABLE";
  }

  const validityCode =
    capability === "TEMPERATURE"
      ? "TEMPERATURE_VALID"
      : "HUMIDITY_VALID";

  if (getReportedBoolean(device, validityCode) === false) {
    return "INVALID";
  }

  // Compatibilidad con dispositivos que todavía no reportan estos flags.
  return null;
}

function combineSensorStatuses(
  current: HomeSpaceSensorStatus | null,
  next: HomeSpaceSensorStatus | null,
): HomeSpaceSensorStatus | null {
  if (current === "UNAVAILABLE" || next === "UNAVAILABLE") {
    return "UNAVAILABLE";
  }

  if (current === "INVALID" || next === "INVALID") {
    return "INVALID";
  }

  return null;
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
  const sensorStatusByDevice = new Map(
    devices.map((device) => [
      device.id,
      {
        temperature: getSensorStatus(device, "TEMPERATURE"),
        humidity: getSensorStatus(device, "HUMIDITY"),
      },
    ]),
  );

  const sensorStatusBySpace = new Map<
    string,
    HomeSpaceSensorHealth
  >();

  for (const device of devices) {
    if (!device.spaceId) {
      continue;
    }

    const status = sensorStatusByDevice.get(device.id);

    if (
      !status ||
      (!status.temperature && !status.humidity)
    ) {
      continue;
    }

    const current = sensorStatusBySpace.get(device.spaceId) ?? {
      temperature: null,
      humidity: null,
    };

    sensorStatusBySpace.set(device.spaceId, {
      temperature: combineSensorStatuses(
        current.temperature,
        status.temperature,
      ),
      humidity: combineSensorStatuses(
        current.humidity,
        status.humidity,
      ),
    });
  }

  const validMeasurements = measurements.filter(
    (measurement) => measurement.quality === "VALID",
  );

  // Se excluyen las lecturas ambientales anteriores cuando el estado
  // actual del dispositivo informa que el sensor no es utilizable.
  // No se elimina ninguna observación histórica del conjunto recibido.
  const currentValidMeasurements = validMeasurements.filter(
    (measurement) => {
      if (
        measurement.capabilityCode !== "TEMPERATURE" &&
        measurement.capabilityCode !== "HUMIDITY"
      ) {
        return true;
      }

      const status = sensorStatusByDevice.get(
        measurement.deviceId,
      );

      if (!status) {
        return true;
      }

      if (measurement.capabilityCode === "TEMPERATURE") {
        return status.temperature === null;
      }

      return status.humidity === null;
    },
  );

  const latestByCapabilityInstance = getLatestMeasurementMap(
    currentValidMeasurements,
    (measurement) =>
      `${measurement.deviceId}:${measurement.capabilityId}:${measurement.instanceKey}`,
  );

  const latestBySpaceCapability = getLatestMeasurementMap(
    currentValidMeasurements,
    (measurement) =>
      measurement.spaceIdAtMeasurement
        ? `${measurement.spaceIdAtMeasurement}:${measurement.capabilityCode}`
        : null,
  );

  // Incluye cualquier calidad: representa la última observación recibida.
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
    sensorStatusBySpace,
    metrics,
  };
}
