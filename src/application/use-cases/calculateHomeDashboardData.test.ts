import { describe, expect, it } from "vitest";

import type {
  HomeDevice,
  HomeMeasurement,
} from "../../domain/homes/Home";

import { calculateHomeDashboardData } from "./calculateHomeDashboardData";

function createMeasurement(
  overrides: Partial<HomeMeasurement> = {},
): HomeMeasurement {
  return {
    id: "measurement-1",
    homeId: "home-1",
    deviceId: "device-1",
    deviceName: "Dispositivo de prueba",
    capabilityId: "capability-1",
    capabilityCode: "TEMPERATURE",
    capabilityName: "Temperatura",
    instanceKey: "default",
    spaceIdAtMeasurement: "living-room",
    value: 20,
    unit: "°C",
    measuredAt: "2026-12-06T10:00:00.000Z",
    receivedAt: "2026-12-06T10:00:01.000Z",
    source: "SIMULATED",
    quality: "VALID",
    ...overrides,
  };
}

function createDevice(
  overrides: Partial<HomeDevice> = {},
): HomeDevice {
  return {
    id: "device-1",
    homeId: "home-1",
    spaceId: "living-room",
    spaceName: "Living",
    deviceKey: "device-key-1",
    name: "Dispositivo de prueba",
    manufacturer: null,
    model: null,
    firmwareVersion: null,
    protocolVersion: null,
    status: "ONLINE",
    lastSeenAt: null,
    capabilities: [],
    ...overrides,
  };
}

function createBooleanCapability(
  id: string,
  code: string,
  reportedValue: boolean,
): HomeDevice["capabilities"][number] {
  return {
    id,
    code,
    name: code,
    dataType: "BOOLEAN",
    unit: null,
    isControllable: false,
    instanceKey: "default",
    config: {},
    state: {
      desiredValue: null,
      reportedValue,
      reportedAt: "2026-12-06T10:00:00.000Z",
      updatedAt: "2026-12-06T10:00:01.000Z",
    },
  };
}

describe("calculateHomeDashboardData", () => {
  it("calcula promedios y potencia usando la última lectura de cada instancia", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-old",
        capabilityId: "temperature-1",
        instanceKey: "sensor-a",
        value: 10,
      }),
      createMeasurement({
        id: "temperature-new",
        capabilityId: "temperature-1",
        instanceKey: "sensor-a",
        value: 20,
        measuredAt: "2026-12-06T10:01:00.000Z",
      }),
      createMeasurement({
        id: "temperature-b",
        capabilityId: "temperature-2",
        instanceKey: "sensor-b",
        value: 30,
      }),
      createMeasurement({
        id: "humidity-a",
        capabilityId: "humidity-1",
        capabilityCode: "HUMIDITY",
        value: 40,
        unit: "%",
      }),
      createMeasurement({
        id: "humidity-b",
        capabilityId: "humidity-2",
        capabilityCode: "HUMIDITY",
        value: 60,
        unit: "%",
      }),
      createMeasurement({
        id: "power-a",
        capabilityId: "power-1",
        capabilityCode: "ELECTRIC_POWER",
        value: 1000,
        unit: "W",
      }),
      createMeasurement({
        id: "power-b",
        capabilityId: "power-2",
        capabilityCode: "ELECTRIC_POWER",
        value: 500,
        unit: "W",
      }),
    ];

    const result = calculateHomeDashboardData(
      measurements,
      [createDevice()],
    );

    expect(result.metrics).toEqual({
      averageTemperature: 25,
      averageHumidity: 50,
      totalPowerWatts: 1500,
      activeDevices: 1,
    });

    expect(result.latestByCapabilityInstance.size).toBe(6);
    expect(
      result.latestByCapabilityInstance.get(
        "device-1:temperature-1:sensor-a",
      )?.value,
    ).toBe(20);
  });

  it("excluye mediciones SUSPECT e INVALID de las métricas", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-valid",
        value: 22,
      }),
      createMeasurement({
        id: "temperature-suspect",
        capabilityId: "temperature-2",
        value: 100,
        quality: "SUSPECT",
      }),
      createMeasurement({
        id: "humidity-invalid",
        capabilityId: "humidity-1",
        capabilityCode: "HUMIDITY",
        value: 90,
        quality: "INVALID",
      }),
      createMeasurement({
        id: "power-valid",
        capabilityId: "power-1",
        capabilityCode: "ELECTRIC_POWER",
        value: 2000,
      }),
      createMeasurement({
        id: "power-invalid",
        capabilityId: "power-2",
        capabilityCode: "ELECTRIC_POWER",
        value: 9000,
        quality: "INVALID",
      }),
    ];

    const result = calculateHomeDashboardData(
      measurements,
      [],
    );

    expect(result.metrics).toEqual({
      averageTemperature: 22,
      averageHumidity: null,
      totalPowerWatts: 2000,
      activeDevices: 0,
    });
  });

  it("devuelve null cuando no existen mediciones para las métricas", () => {
    const result = calculateHomeDashboardData([], []);

    expect(result.metrics).toEqual({
      averageTemperature: null,
      averageHumidity: null,
      totalPowerWatts: null,
      activeDevices: 0,
    });

    expect(result.latestByCapabilityInstance.size).toBe(0);
    expect(result.latestBySpaceCapability.size).toBe(0);
    expect(result.latestByDevice.size).toBe(0);
  });

  it("conserva el cero como valor válido", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-zero",
        value: 0,
      }),
      createMeasurement({
        id: "humidity-zero",
        capabilityId: "humidity-1",
        capabilityCode: "HUMIDITY",
        value: 0,
        unit: "%",
      }),
      createMeasurement({
        id: "power-zero",
        capabilityId: "power-1",
        capabilityCode: "ELECTRIC_POWER",
        value: 0,
        unit: "W",
      }),
    ];

    const result = calculateHomeDashboardData(
      measurements,
      [],
    );

    expect(result.metrics).toEqual({
      averageTemperature: 0,
      averageHumidity: 0,
      totalPowerWatts: 0,
      activeDevices: 0,
    });
  });

  it("no mezcla mediciones de instancias distintas al calcular promedios", () => {
    const measurements = [
      createMeasurement({
        id: "sensor-a-old",
        capabilityId: "temperature-1",
        instanceKey: "sensor-a",
        value: 10,
      }),
      createMeasurement({
        id: "sensor-a-new",
        capabilityId: "temperature-1",
        instanceKey: "sensor-a",
        value: 20,
        measuredAt: "2026-12-06T10:02:00.000Z",
      }),
      createMeasurement({
        id: "sensor-b",
        capabilityId: "temperature-2",
        instanceKey: "sensor-b",
        value: 40,
      }),
    ];

    const result = calculateHomeDashboardData(
      measurements,
      [],
    );

    expect(result.metrics.averageTemperature).toBe(30);
    expect(result.latestByCapabilityInstance.size).toBe(2);
  });

  it("conserva la última lectura por ambiente y capacidad", () => {
    const measurements = [
      createMeasurement({
        id: "living-old",
        value: 20,
        spaceIdAtMeasurement: "living-room",
      }),
      createMeasurement({
        id: "living-new",
        value: 24,
        spaceIdAtMeasurement: "living-room",
        measuredAt: "2026-12-06T10:02:00.000Z",
      }),
      createMeasurement({
        id: "kitchen",
        value: 26,
        spaceIdAtMeasurement: "kitchen",
      }),
    ];

    const result = calculateHomeDashboardData(
      measurements,
      [],
    );

    expect(
      result.latestBySpaceCapability.get(
        "living-room:TEMPERATURE",
      )?.value,
    ).toBe(24);

    expect(
      result.latestBySpaceCapability.get(
        "kitchen:TEMPERATURE",
      )?.value,
    ).toBe(26);
  });

  it("cuenta únicamente dispositivos ONLINE", () => {
    const devices = [
      createDevice({ id: "online", status: "ONLINE" }),
      createDevice({ id: "offline", status: "OFFLINE" }),
      createDevice({ id: "unavailable", status: "UNAVAILABLE" }),
    ];

    const result = calculateHomeDashboardData([], devices);

    expect(result.metrics.activeDevices).toBe(1);
  });

  it("conserva la última telemetría por dispositivo independientemente de su calidad", () => {
    const measurements = [
      createMeasurement({
        id: "valid-old",
        value: 20,
      }),
      createMeasurement({
        id: "invalid-new",
        value: 100,
        quality: "INVALID",
        measuredAt: "2026-12-06T10:02:00.000Z",
      }),
    ];

    const result = calculateHomeDashboardData(
      measurements,
      [],
    );

    expect(
      result.latestByDevice.get("device-1")?.id,
    ).toBe("invalid-new");

    expect(result.metrics.averageTemperature).toBe(20);
  });

  it("excluye temperatura inválida y conserva humedad válida", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-reading",
        value: 25,
      }),
      createMeasurement({
        id: "humidity-reading",
        capabilityId: "humidity-1",
        capabilityCode: "HUMIDITY",
        value: 40,
        unit: "%",
      }),
    ];

    const device = createDevice({
      capabilities: [
        createBooleanCapability(
          "communication",
          "SENSOR_COMMUNICATION_AVAILABLE",
          true,
        ),
        createBooleanCapability(
          "temperature-valid",
          "TEMPERATURE_VALID",
          false,
        ),
        createBooleanCapability(
          "humidity-valid",
          "HUMIDITY_VALID",
          true,
        ),
      ],
    });

    const result = calculateHomeDashboardData(
      measurements,
      [device],
    );

    expect(
      result.latestByCapabilityInstance.has(
        "device-1:capability-1:default",
      ),
    ).toBe(false);

    expect(
      result.latestByCapabilityInstance.get(
        "device-1:humidity-1:default",
      )?.value,
    ).toBe(40);

    expect(result.metrics.averageTemperature).toBeNull();
    expect(result.metrics.averageHumidity).toBe(40);

    expect(
      result.sensorStatusBySpace.get("living-room"),
    ).toEqual({
      temperature: "INVALID",
      humidity: null,
    });
  });

  it("excluye humedad inválida y conserva temperatura válida", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-reading",
        value: 25,
      }),
      createMeasurement({
        id: "humidity-reading",
        capabilityId: "humidity-1",
        capabilityCode: "HUMIDITY",
        value: 40,
        unit: "%",
      }),
    ];

    const device = createDevice({
      capabilities: [
        createBooleanCapability(
          "communication",
          "SENSOR_COMMUNICATION_AVAILABLE",
          true,
        ),
        createBooleanCapability(
          "temperature-valid",
          "TEMPERATURE_VALID",
          true,
        ),
        createBooleanCapability(
          "humidity-valid",
          "HUMIDITY_VALID",
          false,
        ),
      ],
    });

    const result = calculateHomeDashboardData(
      measurements,
      [device],
    );

    expect(
      result.latestByCapabilityInstance.get(
        "device-1:capability-1:default",
      )?.value,
    ).toBe(25);

    expect(
      result.latestByCapabilityInstance.has(
        "device-1:humidity-1:default",
      ),
    ).toBe(false);

    expect(result.metrics.averageTemperature).toBe(25);
    expect(result.metrics.averageHumidity).toBeNull();

    expect(
      result.sensorStatusBySpace.get("living-room"),
    ).toEqual({
      temperature: null,
      humidity: "INVALID",
    });
  });

  it("invalida ambas mediciones cuando se pierde la comunicación con el sensor", () => {
    const measurements = [
      createMeasurement({
        id: "temperature-reading",
        value: 25,
      }),
      createMeasurement({
        id: "humidity-reading",
        capabilityId: "humidity-1",
        capabilityCode: "HUMIDITY",
        value: 40,
        unit: "%",
      }),
    ];

    const device = createDevice({
      capabilities: [
        createBooleanCapability(
          "communication",
          "SENSOR_COMMUNICATION_AVAILABLE",
          false,
        ),
        createBooleanCapability(
          "temperature-valid",
          "TEMPERATURE_VALID",
          true,
        ),
        createBooleanCapability(
          "humidity-valid",
          "HUMIDITY_VALID",
          true,
        ),
      ],
    });

    const result = calculateHomeDashboardData(
      measurements,
      [device],
    );

    expect(result.latestByCapabilityInstance.size).toBe(0);
    expect(result.latestBySpaceCapability.size).toBe(0);
    expect(result.metrics.averageTemperature).toBeNull();
    expect(result.metrics.averageHumidity).toBeNull();

    expect(
      result.sensorStatusBySpace.get("living-room"),
    ).toEqual({
      temperature: "UNAVAILABLE",
      humidity: "UNAVAILABLE",
    });

    expect(
      result.latestByDevice.get("device-1")?.id,
    ).toBe("temperature-reading");
  });

});
