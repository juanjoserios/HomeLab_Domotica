import { describe, expect, it, vi } from "vitest";

import type { Device } from "../../domain/devices/Device";
import type {
  DeviceCommand,
  DeviceCommandStatus,
} from "../../domain/devices/DeviceCommand";

import type { SetDevicePowerStateDependencies } from "./setDevicePowerState";

import { setDevicePowerState } from "./setDevicePowerState";

function createDevice(overrides: Partial<Device> = {}): Device {
  return {
    id: "living-light",
    homeId: "home-1",
    spaceId: "living-room",
    name: "Iluminación living",
    category: "LIGHT",
    connectionStatus: "ONLINE",
    capabilities: [
      {
        type: "POWER_SWITCH",
        state: "OFF",
      },
    ],
    ...overrides,
  };
}

function createDependencies(
  options: {
    device?: Device | null;
    commandStatus?: DeviceCommandStatus;
  } = {},
) {
  const { device = createDevice(), commandStatus = "CONFIRMED" } = options;

  const findById = vi.fn(async (): Promise<Device | null> => device);

  const save = vi.fn(async (): Promise<void> => {});

  const execute = vi.fn(
    async (command: DeviceCommand): Promise<DeviceCommand> => {
      const result: DeviceCommand = {
        ...command,
        status: commandStatus,
      };

      if (commandStatus === "CONFIRMED") {
        return {
          ...result,
          completedAt: "2026-12-02T20:00:01.000Z",
        };
      }

      return result;
    },
  );

  const dependencies: SetDevicePowerStateDependencies = {
    deviceRepository: {
      findAll: vi.fn(async (): Promise<Device[]> => []),
      findById,
      save,
    },
    deviceControl: {
      execute,
    },
    createCommandId: vi.fn(() => "command-1"),
    getCurrentTimestamp: vi.fn(() => "2026-12-02T20:00:00.000Z"),
  };

  return {
    dependencies,
    findById,
    save,
    execute,
  };
}

describe("setDevicePowerState", () => {
  it("should reject a confirmed response that does not match the requested command", async () => {
    const { dependencies, execute, save } = createDependencies();

    execute.mockResolvedValue({
      id: "command-1",
      deviceId: "another-device",
      type: "SET_POWER_STATE",
      value: "ON",
      status: "CONFIRMED",
      issuedAt: "2026-12-02T20:00:00.000Z",
      completedAt: "2026-12-02T20:00:01.000Z",
    });

    await expect(
      setDevicePowerState(
        {
          deviceId: "living-light",
          targetState: "ON",
        },
        dependencies,
      ),
    ).rejects.toMatchObject({
      name: "DeviceControlError",
      code: "COMMAND_RESPONSE_MISMATCH",
    });

    expect(save).not.toHaveBeenCalled();
  });
  it("should send an ON command to an online device and persist the confirmed state", async () => {
    const device = createDevice();

    const { dependencies, findById, execute, save } = createDependencies({
      device,
    });

    const result = await setDevicePowerState(
      {
        deviceId: "living-light",
        targetState: "ON",
      },
      dependencies,
    );

    expect(findById).toHaveBeenCalledWith("living-light");

    expect(execute).toHaveBeenCalledWith({
      id: "command-1",
      deviceId: "living-light",
      type: "SET_POWER_STATE",
      value: "ON",
      status: "PENDING",
      issuedAt: "2026-12-02T20:00:00.000Z",
    });

    expect(result.status).toBe("CONFIRMED");

    expect(save).toHaveBeenCalledWith({
      ...device,
      capabilities: [
        {
          type: "POWER_SWITCH",
          state: "ON",
        },
      ],
    });
  });

  it("should send an OFF command and persist the confirmed state", async () => {
    const device = createDevice({
      capabilities: [
        {
          type: "POWER_SWITCH",
          state: "ON",
        },
      ],
    });

    const { dependencies, execute, save } = createDependencies({ device });

    const result = await setDevicePowerState(
      {
        deviceId: "living-light",
        targetState: "OFF",
      },
      dependencies,
    );

    expect(execute).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "SET_POWER_STATE",
        value: "OFF",
        deviceId: "living-light",
      }),
    );

    expect(result.status).toBe("CONFIRMED");

    expect(save).toHaveBeenCalledWith({
      ...device,
      capabilities: [
        {
          type: "POWER_SWITCH",
          state: "OFF",
        },
      ],
    });
  });

  it("should reject commands for devices that do not exist", async () => {
    const { dependencies, execute, save } = createDependencies({
      device: null,
    });

    await expect(
      setDevicePowerState(
        {
          deviceId: "unknown-device",
          targetState: "ON",
        },
        dependencies,
      ),
    ).rejects.toMatchObject({
      name: "DeviceControlError",
      code: "DEVICE_NOT_FOUND",
    });

    expect(execute).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(dependencies.createCommandId).not.toHaveBeenCalled();
  });

  it("should reject commands for offline devices", async () => {
    const device = createDevice({
      connectionStatus: "OFFLINE",
    });

    const { dependencies, execute, save } = createDependencies({ device });

    await expect(
      setDevicePowerState(
        {
          deviceId: "living-light",
          targetState: "ON",
        },
        dependencies,
      ),
    ).rejects.toMatchObject({
      name: "DeviceControlError",
      code: "DEVICE_OFFLINE",
    });

    expect(execute).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(dependencies.createCommandId).not.toHaveBeenCalled();
  });

  it("should reject commands when the device does not support power switching", async () => {
    const device = createDevice({
      capabilities: [
        {
          type: "BRIGHTNESS",
          value: 50,
          minValue: 0,
          maxValue: 100,
        },
      ],
    });

    const { dependencies, execute, save } = createDependencies({ device });

    await expect(
      setDevicePowerState(
        {
          deviceId: "living-light",
          targetState: "ON",
        },
        dependencies,
      ),
    ).rejects.toMatchObject({
      name: "DeviceControlError",
      code: "POWER_SWITCH_NOT_SUPPORTED",
    });

    expect(execute).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it("should not persist the device state when the command is not confirmed", async () => {
    const device = createDevice();

    const { dependencies, execute, save } = createDependencies({
      device,
      commandStatus: "SENT",
    });

    const result = await setDevicePowerState(
      {
        deviceId: "living-light",
        targetState: "ON",
      },
      dependencies,
    );

    expect(result.status).toBe("SENT");
    expect(execute).toHaveBeenCalledTimes(1);
    expect(save).not.toHaveBeenCalled();
  });

  it("should propagate errors returned by the device control adapter", async () => {
    const adapterError = new Error("Device communication failed");

    const { dependencies, execute, save } = createDependencies();

    execute.mockRejectedValue(adapterError);

    await expect(
      setDevicePowerState(
        {
          deviceId: "living-light",
          targetState: "ON",
        },
        dependencies,
      ),
    ).rejects.toBe(adapterError);

    expect(save).not.toHaveBeenCalled();
  });
});
