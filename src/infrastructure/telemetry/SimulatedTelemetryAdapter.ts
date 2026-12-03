import type { Measurement } from "../../domain/telemetry/Measurement";
import type { TelemetrySource } from "../../application/ports/TelemetrySource";

type Listener = (measurement: Measurement) => void;

class SimulatedTelemetryAdapter implements TelemetrySource {
  private listeners = new Set<Listener>();
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private readonly initialMeasurements: Measurement[] =
    this.createInitialMeasurements();

  private measurements: Measurement[] = this.initialMeasurements;

  private tick = 0;

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);

    // Entrega las últimas mediciones al nuevo suscriptor.
    for (const measurement of this.measurements) {
      listener({ ...measurement });
    }

    // El generador se inicia solamente cuando aparece
    // el primer suscriptor.
    if (this.intervalId === null) {
      this.start();
    }

    // Cada suscriptor puede desconectarse independientemente.
    return () => {
      this.listeners.delete(listener);

      // El generador se detiene cuando ya no quedan suscriptores.
      if (this.listeners.size === 0) {
        this.stop();
      }
    };
  }

  private start(): void {
    this.intervalId = setInterval(() => {
      this.generateMeasurements();
    }, 5000);
  }

  private stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private generateMeasurements(): void {
    this.tick += 1;

    const now = new Date().toISOString();

    this.measurements = this.initialMeasurements.map((measurement, index) => {
      const amplitude =
        measurement.type === "TEMPERATURE"
          ? 0.3
          : measurement.type === "HUMIDITY"
            ? 2
            : measurement.type === "POWER"
              ? 50
              : 0;

      const variation = Math.sin(this.tick * 0.35 + index) * amplitude;

      const precision = measurement.type === "TEMPERATURE" ? 1 : 0;

      const value = Number((measurement.value + variation).toFixed(precision));

      return {
        ...measurement,
        value,
        measuredAt: now,
        receivedAt: now,
      };
    });

    // Se usa una copia del conjunto para permitir que un
    // suscriptor se desconecte durante una notificación.
    for (const listener of [...this.listeners]) {
      for (const measurement of this.measurements) {
        listener({ ...measurement });
      }
    }
  }

  private createInitialMeasurements(): Measurement[] {
    const now = new Date().toISOString();

    return [
      {
        id: "measurement-living-temperature",
        homeId: "home-1",
        deviceId: "sensor-living-01",
        capabilityId: "living-temperature",
        spaceIdAtMeasurement: "living-room",
        type: "TEMPERATURE",
        value: 23.8,
        unit: "°C",
        measuredAt: now,
        receivedAt: now,
        source: "SIMULATED",
        quality: "VALID",
      },
      {
        id: "measurement-living-humidity",
        homeId: "home-1",
        deviceId: "sensor-living-01",
        capabilityId: "living-humidity",
        spaceIdAtMeasurement: "living-room",
        type: "HUMIDITY",
        value: 46,
        unit: "%",
        measuredAt: now,
        receivedAt: now,
        source: "SIMULATED",
        quality: "VALID",
      },
      {
        id: "measurement-kitchen-temperature",
        homeId: "home-1",
        deviceId: "sensor-kitchen-01",
        capabilityId: "kitchen-temperature",
        spaceIdAtMeasurement: "kitchen",
        type: "TEMPERATURE",
        value: 24.2,
        unit: "°C",
        measuredAt: now,
        receivedAt: now,
        source: "SIMULATED",
        quality: "VALID",
      },
      {
        id: "measurement-kitchen-humidity",
        homeId: "home-1",
        deviceId: "sensor-kitchen-01",
        capabilityId: "kitchen-humidity",
        spaceIdAtMeasurement: "kitchen",
        type: "HUMIDITY",
        value: 51,
        unit: "%",
        measuredAt: now,
        receivedAt: now,
        source: "SIMULATED",
        quality: "VALID",
      },
      {
        id: "measurement-bedroom-temperature",
        homeId: "home-1",
        deviceId: "sensor-bedroom-01",
        capabilityId: "bedroom-temperature",
        spaceIdAtMeasurement: "main-bedroom",
        type: "TEMPERATURE",
        value: 22.9,
        unit: "°C",
        measuredAt: now,
        receivedAt: now,
        source: "SIMULATED",
        quality: "VALID",
      },
      {
        id: "measurement-bedroom-humidity",
        homeId: "home-1",
        deviceId: "sensor-bedroom-01",
        capabilityId: "bedroom-humidity",
        spaceIdAtMeasurement: "main-bedroom",
        type: "HUMIDITY",
        value: 47,
        unit: "%",
        measuredAt: now,
        receivedAt: now,
        source: "SIMULATED",
        quality: "VALID",
      },
      {
        id: "measurement-bathroom-temperature",
        homeId: "home-1",
        deviceId: "sensor-bathroom-01",
        capabilityId: "bathroom-temperature",
        spaceIdAtMeasurement: "bathroom",
        type: "TEMPERATURE",
        value: 23.1,
        unit: "°C",
        measuredAt: now,
        receivedAt: now,
        source: "SIMULATED",
        quality: "VALID",
      },
      {
        id: "measurement-bathroom-humidity",
        homeId: "home-1",
        deviceId: "sensor-bathroom-01",
        capabilityId: "bathroom-humidity",
        spaceIdAtMeasurement: "bathroom",
        type: "HUMIDITY",
        value: 58,
        unit: "%",
        measuredAt: now,
        receivedAt: now,
        source: "SIMULATED",
        quality: "VALID",
      },
      {
        id: "measurement-home-power",
        homeId: "home-1",
        deviceId: "energy-meter-01",
        capabilityId: "home-power",
        spaceIdAtMeasurement: "home",
        type: "POWER",
        value: 1280,
        unit: "W",
        measuredAt: now,
        receivedAt: now,
        source: "SIMULATED",
        quality: "VALID",
      },
    ];
  }
}

export default SimulatedTelemetryAdapter;
