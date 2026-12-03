import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Measurement } from "../../domain/telemetry/Measurement";

import SimulatedTelemetryAdapter from "./SimulatedTelemetryAdapter";

const MEASUREMENT_COUNT = 9;
const UPDATE_INTERVAL = 5000;

describe("SimulatedTelemetryAdapter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("should send initial measurements and broadcast updates to all subscribers", () => {
    const adapter = new SimulatedTelemetryAdapter();

    const firstListener = vi.fn();
    const secondListener = vi.fn();

    expect(vi.getTimerCount()).toBe(0);

    const unsubscribeFirst = adapter.subscribe(firstListener);

    expect(firstListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT);
    expect(vi.getTimerCount()).toBe(1);

    const unsubscribeSecond = adapter.subscribe(secondListener);

    expect(secondListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT);
    expect(firstListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT);

    // Una segunda suscripción no debe crear otro intervalo.
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(UPDATE_INTERVAL);

    // Ambos suscriptores reciben las nueve mediciones actualizadas.
    expect(firstListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT * 2);
    expect(secondListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT * 2);

    // Limpiamos ambas suscripciones.
    unsubscribeFirst();
    unsubscribeSecond();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("should keep generating measurements while at least one subscriber remains", () => {
    const adapter = new SimulatedTelemetryAdapter();

    const firstListener = vi.fn();
    const secondListener = vi.fn();

    const unsubscribeFirst = adapter.subscribe(firstListener);
    const unsubscribeSecond = adapter.subscribe(secondListener);

    unsubscribeFirst();

    vi.advanceTimersByTime(UPDATE_INTERVAL);

    // El primer suscriptor ya no recibe actualizaciones.
    expect(firstListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT);

    // El segundo continúa recibiendo las mediciones.
    expect(secondListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT * 2);

    // El generador sigue activo.
    expect(vi.getTimerCount()).toBe(1);

    unsubscribeSecond();

    // Al desconectarse el último suscriptor, se detiene.
    expect(vi.getTimerCount()).toBe(0);

    vi.advanceTimersByTime(UPDATE_INTERVAL);

    // No deben generarse nuevas notificaciones.
    expect(secondListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT * 2);
  });

  it("should restart the generator when a new subscriber connects after all previous subscribers disconnected", () => {
    const adapter = new SimulatedTelemetryAdapter();

    const firstListener = vi.fn();
    const secondListener = vi.fn();

    const unsubscribeFirst = adapter.subscribe(firstListener);

    unsubscribeFirst();

    expect(vi.getTimerCount()).toBe(0);

    const unsubscribeSecond = adapter.subscribe(secondListener);

    expect(secondListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT);
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(UPDATE_INTERVAL);

    expect(secondListener).toHaveBeenCalledTimes(MEASUREMENT_COUNT * 2);

    unsubscribeSecond();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("should update temperature, humidity and power measurements on each tick", () => {
    const adapter = new SimulatedTelemetryAdapter();
    const receivedMeasurements: Measurement[] = [];

    const unsubscribe = adapter.subscribe((measurement) => {
      receivedMeasurements.push(measurement);
    });

    const measurementIds = [
      "measurement-living-temperature",
      "measurement-living-humidity",
      "measurement-home-power",
    ];

    const initialMeasurements = measurementIds.map((id) => {
      const measurement = receivedMeasurements.find((item) => item.id === id);

      if (!measurement) {
        throw new Error(`Initial measurement not found: ${id}`);
      }

      return measurement;
    });

    vi.advanceTimersByTime(UPDATE_INTERVAL * 2);

    for (const initialMeasurement of initialMeasurements) {
      const updates = receivedMeasurements.filter(
        (measurement) => measurement.id === initialMeasurement.id,
      );

      const latestMeasurement = updates[updates.length - 1];

      expect(latestMeasurement.value).not.toBe(initialMeasurement.value);

      expect(latestMeasurement.measuredAt).not.toBe(
        initialMeasurement.measuredAt,
      );

      expect(latestMeasurement.receivedAt).toBe(latestMeasurement.measuredAt);

      expect(latestMeasurement.source).toBe("SIMULATED");
      expect(latestMeasurement.quality).toBe("VALID");
    }

    unsubscribe();

    expect(vi.getTimerCount()).toBe(0);
  });
  it("should isolate internal measurements from subscriber mutations", () => {
    const adapter = new SimulatedTelemetryAdapter();

    const firstMeasurements: Measurement[] = [];

    const unsubscribeFirst = adapter.subscribe((measurement) => {
      firstMeasurements.push(measurement);
    });

    const firstTemperature = firstMeasurements.find(
      (measurement) => measurement.id === "measurement-living-temperature",
    );

    if (!firstTemperature) {
      throw new Error("Initial temperature measurement not found");
    }

    // Intentamos modificar una medición recibida.
    firstTemperature.value = 999;

    const secondMeasurements: Measurement[] = [];

    const unsubscribeSecond = adapter.subscribe((measurement) => {
      secondMeasurements.push(measurement);
    });

    const secondTemperature = secondMeasurements.find(
      (measurement) => measurement.id === "measurement-living-temperature",
    );

    expect(secondTemperature?.value).toBe(23.8);
    expect(secondTemperature).not.toBe(firstTemperature);

    // Verificamos que una actualización posterior tampoco conserve
    // la modificación realizada por el primer suscriptor.
    vi.advanceTimersByTime(UPDATE_INTERVAL);

    const latestTemperature = secondMeasurements
      .filter(
        (measurement) => measurement.id === "measurement-living-temperature",
      )
      .at(-1);

    expect(latestTemperature?.value).not.toBe(999);

    unsubscribeFirst();
    unsubscribeSecond();

    expect(vi.getTimerCount()).toBe(0);
  });
});
