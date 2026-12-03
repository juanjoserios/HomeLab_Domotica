import { describe, expect, it } from "vitest";

import type { DeviceCommand } from "../../domain/devices/DeviceCommand";

import SimulatedDeviceControlAdapter from "./SimulatedDeviceControlAdapter";

type PowerCommand = Extract<DeviceCommand, { type: "SET_POWER_STATE" }>;

type BrightnessCommand = Extract<DeviceCommand, { type: "SET_BRIGHTNESS" }>;

function createPowerCommand(
  overrides: Partial<PowerCommand> = {},
): PowerCommand {
  return {
    id: "command-1",
    deviceId: "living-light",
    type: "SET_POWER_STATE",
    value: "ON",
    status: "PENDING",
    issuedAt: "2026-12-02T20:00:00.000Z",
    ...overrides,
  };
}

function createBrightnessCommand(
  overrides: Partial<BrightnessCommand> = {},
): BrightnessCommand {
  return {
    id: "command-2",
    deviceId: "living-light",
    type: "SET_BRIGHTNESS",
    value: 75,
    status: "PENDING",
    issuedAt: "2026-12-02T20:00:00.000Z",
    ...overrides,
  };
}

describe("SimulatedDeviceControlAdapter", () => {
  it("should confirm a device command", async () => {
    const adapter = new SimulatedDeviceControlAdapter({
      getCurrentTimestamp: () => "2026-12-02T20:00:01.000Z",
    });

    const command = createPowerCommand();

    const result = await adapter.execute(command);

    expect(result).toEqual({
      ...command,
      status: "CONFIRMED",
      completedAt: "2026-12-02T20:00:01.000Z",
    });
  });

  it("should preserve the original command data", async () => {
    const adapter = new SimulatedDeviceControlAdapter({
      getCurrentTimestamp: () => "2026-12-02T20:00:01.000Z",
    });

    const command = createPowerCommand({
      value: "OFF",
      status: "SENT",
    });

    const originalCommand = { ...command };

    await adapter.execute(command);

    expect(command).toEqual(originalCommand);
  });

  it("should preserve brightness commands", async () => {
    const adapter = new SimulatedDeviceControlAdapter({
      getCurrentTimestamp: () => "2026-12-02T20:00:01.000Z",
    });

    const command = createBrightnessCommand({
      value: 75,
    });

    const result = await adapter.execute(command);

    expect(result).toEqual({
      ...command,
      status: "CONFIRMED",
      completedAt: "2026-12-02T20:00:01.000Z",
    });
  });

  it("should generate a valid completion timestamp when no clock is injected", async () => {
    const adapter = new SimulatedDeviceControlAdapter();

    const result = await adapter.execute(createPowerCommand());

    expect(result.completedAt).toBeDefined();

    expect(Number.isNaN(Date.parse(result.completedAt!))).toBe(false);
  });
});
