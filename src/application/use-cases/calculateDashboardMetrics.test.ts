import { describe, expect, it } from "vitest";

import type { Measurement } from "../../domain/telemetry/Measurement";

import {
  getValidMeasurements,
  calculateDashboardMetrics,
} from "./calculateDashboardMetrics";

function createMeasurement(overrides: Partial<Measurement> = {}): Measurement {
  return {
    id: "measurement-1",
    homeId: "home-1",
    deviceId: "device-1",
    capabilityId: "capability-1",
    spaceIdAtMeasurement: "living-room",
    type: "TEMPERATURE",
    value: 20,
    unit: "°C",
    measuredAt: "2026-12-02T12:00:00.000Z",
    receivedAt: "2026-12-02T12:00:00.000Z",
    source: "SIMULATED",
    quality: "VALID",
    ...overrides,
  };
}

describe("getValidMeasurements", () => {
  it("should return only measurements with VALID quality", () => {
    const validMeasurement = createMeasurement({
      id: "valid-1",
      quality: "VALID",
    });

    const suspectMeasurement = createMeasurement({
      id: "suspect-1",
      quality: "SUSPECT",
    });

    const invalidMeasurement = createMeasurement({
      id: "invalid-1",
      quality: "INVALID",
    });

    const result = getValidMeasurements([
      validMeasurement,
      suspectMeasurement,
      invalidMeasurement,
    ]);

    expect(result).toEqual([validMeasurement]);
  });

  it("should return an empty array when there are no valid measurements", () => {
    const measurements = [
      createMeasurement({
        id: "suspect-1",
        quality: "SUSPECT",
      }),
      createMeasurement({
        id: "invalid-1",
        quality: "INVALID",
      }),
    ];

    expect(getValidMeasurements(measurements)).toEqual([]);
  });
});

describe("calculateDashboardMetrics", () => {
  it("should calculate average temperature, humidity and electric consumption", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-1",
        type: "TEMPERATURE",
        value: 20,
        unit: "°C",
      }),
      createMeasurement({
        id: "temperature-2",
        type: "TEMPERATURE",
        value: 24,
        unit: "°C",
      }),
      createMeasurement({
        id: "humidity-1",
        type: "HUMIDITY",
        value: 40,
        unit: "%",
      }),
      createMeasurement({
        id: "humidity-2",
        type: "HUMIDITY",
        value: 60,
        unit: "%",
      }),
      createMeasurement({
        id: "power-1",
        type: "POWER",
        value: 1500,
        unit: "W",
      }),
    ];

    const result = calculateDashboardMetrics(measurements);

    expect(result).toEqual({
      averageTemperature: 22,
      averageHumidity: 50,
      electricConsumption: 1.5,
    });
  });

  it("should calculate decimal averages using realistic home measurements", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-1",
        type: "TEMPERATURE",
        value: 23.8,
      }),
      createMeasurement({
        id: "temperature-2",
        type: "TEMPERATURE",
        value: 24.2,
      }),
      createMeasurement({
        id: "temperature-3",
        type: "TEMPERATURE",
        value: 22.9,
      }),
      createMeasurement({
        id: "temperature-4",
        type: "TEMPERATURE",
        value: 23.1,
      }),
      createMeasurement({
        id: "humidity-1",
        type: "HUMIDITY",
        value: 46,
        unit: "%",
      }),
      createMeasurement({
        id: "humidity-2",
        type: "HUMIDITY",
        value: 51,
        unit: "%",
      }),
      createMeasurement({
        id: "humidity-3",
        type: "HUMIDITY",
        value: 47,
        unit: "%",
      }),
      createMeasurement({
        id: "humidity-4",
        type: "HUMIDITY",
        value: 58,
        unit: "%",
      }),
      createMeasurement({
        id: "power-1",
        type: "POWER",
        value: 1280,
        unit: "W",
      }),
    ];

    const result = calculateDashboardMetrics(measurements);

    expect(result).toEqual({
      averageTemperature: 23.5,
      averageHumidity: 50.5,
      electricConsumption: 1.28,
    });
  });

  it("should return null when there are no measurements", () => {
    const result = calculateDashboardMetrics([]);

    expect(result).toEqual({
      averageTemperature: null,
      averageHumidity: null,
      electricConsumption: null,
    });
  });

  it("should return null for metrics without corresponding measurements", () => {
    const measurements = [
      createMeasurement({
        type: "TEMPERATURE",
        value: 23,
      }),
    ];

    const result = calculateDashboardMetrics(measurements);

    expect(result).toEqual({
      averageTemperature: 23,
      averageHumidity: null,
      electricConsumption: null,
    });
  });

  it("should preserve zero as a valid measurement value", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-1",
        type: "TEMPERATURE",
        value: 0,
      }),
      createMeasurement({
        id: "humidity-1",
        type: "HUMIDITY",
        value: 0,
        unit: "%",
      }),
      createMeasurement({
        id: "power-1",
        type: "POWER",
        value: 0,
        unit: "W",
      }),
    ];

    const result = calculateDashboardMetrics(measurements);

    expect(result).toEqual({
      averageTemperature: 0,
      averageHumidity: 0,
      electricConsumption: 0,
    });
  });

  it("should exclude suspect and invalid measurements from the final metrics", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-valid",
        type: "TEMPERATURE",
        value: 22,
        quality: "VALID",
      }),
      createMeasurement({
        id: "temperature-suspect",
        type: "TEMPERATURE",
        value: 100,
        quality: "SUSPECT",
      }),
      createMeasurement({
        id: "temperature-invalid",
        type: "TEMPERATURE",
        value: 200,
        quality: "INVALID",
      }),
      createMeasurement({
        id: "humidity-valid",
        type: "HUMIDITY",
        value: 50,
        quality: "VALID",
        unit: "%",
      }),
      createMeasurement({
        id: "power-valid",
        type: "POWER",
        value: 2000,
        quality: "VALID",
        unit: "W",
      }),
      createMeasurement({
        id: "power-invalid",
        type: "POWER",
        value: 9000,
        quality: "INVALID",
        unit: "W",
      }),
    ];

    const validMeasurements = getValidMeasurements(measurements);

    const result = calculateDashboardMetrics(validMeasurements);

    expect(result).toEqual({
      averageTemperature: 22,
      averageHumidity: 50,
      electricConsumption: 2,
    });
  });
});
