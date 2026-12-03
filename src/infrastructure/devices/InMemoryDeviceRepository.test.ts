import { describe, expect, it } from "vitest";

import type { Device } from "../../domain/devices/Device";

import InMemoryDeviceRepository from "./InMemoryDeviceRepository";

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
      {
        type: "BRIGHTNESS",
        value: 50,
        minValue: 0,
        maxValue: 100,
      },
    ],
    ...overrides,
  };
}

function setPowerState(device: Device, state: "ON" | "OFF"): void {
  const capability = device.capabilities.find(
    (item) => item.type === "POWER_SWITCH",
  );

  if (!capability) {
    throw new Error("Power switch capability not found");
  }

  capability.state = state;
}

describe("InMemoryDeviceRepository", () => {
  it("should retrieve an existing device", async () => {
    const device = createDevice();

    const repository = new InMemoryDeviceRepository([device]);

    const result = await repository.findById("living-light");

    expect(result).toEqual(device);
  });

  it("should return all registered devices", async () => {
    const livingLight = createDevice();

    const kitchenLight = createDevice({
      id: "kitchen-light",
      spaceId: "kitchen",
      name: "Iluminación cocina",
    });

    const repository = new InMemoryDeviceRepository([
      livingLight,
      kitchenLight,
    ]);

    const result = await repository.findAll();

    expect(result).toEqual([livingLight, kitchenLight]);

    expect(result).toHaveLength(2);
  });

  it("should return an empty array when no devices are registered", async () => {
    const repository = new InMemoryDeviceRepository();

    const result = await repository.findAll();

    expect(result).toEqual([]);
  });

  it("should return null when the device does not exist", async () => {
    const repository = new InMemoryDeviceRepository();

    const result = await repository.findById("unknown-device");

    expect(result).toBeNull();
  });

  it("should persist updated device states", async () => {
    const device = createDevice();

    const repository = new InMemoryDeviceRepository([device]);

    const updatedDevice: Device = {
      ...device,
      capabilities: device.capabilities.map((capability) => {
        if (capability.type === "POWER_SWITCH") {
          return {
            ...capability,
            state: "ON",
          };
        }

        return capability;
      }),
    };

    await repository.save(updatedDevice);

    const result = await repository.findById("living-light");

    expect(result).toEqual(updatedDevice);
  });

  it("should allow saving new devices", async () => {
    const repository = new InMemoryDeviceRepository();

    const newDevice = createDevice({
      id: "kitchen-light",
      spaceId: "kitchen",
      name: "Iluminación cocina",
    });

    await repository.save(newDevice);

    const result = await repository.findById("kitchen-light");

    expect(result).toEqual(newDevice);
  });

  it("should protect stored devices from external mutations", async () => {
    const originalDevice = createDevice();

    const repository = new InMemoryDeviceRepository([originalDevice]);

    // Modificar el objeto original no debe afectar al repositorio.
    setPowerState(originalDevice, "ON");

    const firstRead = await repository.findById("living-light");

    expect(firstRead?.capabilities).toContainEqual({
      type: "POWER_SWITCH",
      state: "OFF",
    });

    if (!firstRead) {
      throw new Error("Device was not found");
    }

    // Modificar un objeto recuperado tampoco altera el repositorio.
    setPowerState(firstRead, "ON");

    const secondRead = await repository.findById("living-light");

    expect(secondRead?.capabilities).toContainEqual({
      type: "POWER_SWITCH",
      state: "OFF",
    });

    // save también debe almacenar una copia independiente.
    const deviceToSave = createDevice({
      capabilities: [
        {
          type: "POWER_SWITCH",
          state: "ON",
        },
      ],
    });

    await repository.save(deviceToSave);

    setPowerState(deviceToSave, "OFF");

    const thirdRead = await repository.findById("living-light");

    expect(thirdRead?.capabilities).toContainEqual({
      type: "POWER_SWITCH",
      state: "ON",
    });
  });
});
