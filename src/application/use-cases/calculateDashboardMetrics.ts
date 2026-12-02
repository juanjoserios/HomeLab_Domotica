import type { Measurement } from "../../domain/telemetry/Measurement";

export interface DashboardMetrics {
  averageTemperature: number | null;
  averageHumidity: number | null;
  electricConsumption: number | null;
}

export function getValidMeasurements(
  measurements: readonly Measurement[],
): Measurement[] {
  return measurements.filter((measurement) => measurement.quality === "VALID");
}

function calculateAverage(measurements: readonly Measurement[]): number | null {
  if (measurements.length === 0) {
    return null;
  }

  const total = measurements.reduce(
    (sum, measurement) => sum + measurement.value,
    0,
  );

  return total / measurements.length;
}

export function calculateDashboardMetrics(
  validMeasurements: readonly Measurement[],
): DashboardMetrics {
  const temperatureMeasurements = validMeasurements.filter(
    (measurement) => measurement.type === "TEMPERATURE",
  );

  const humidityMeasurements = validMeasurements.filter(
    (measurement) => measurement.type === "HUMIDITY",
  );

  const powerMeasurement = validMeasurements.find(
    (measurement) => measurement.type === "POWER",
  );

  return {
    averageTemperature: calculateAverage(temperatureMeasurements),

    averageHumidity: calculateAverage(humidityMeasurements),

    electricConsumption: powerMeasurement
      ? powerMeasurement.value / 1000
      : null,
  };
}
