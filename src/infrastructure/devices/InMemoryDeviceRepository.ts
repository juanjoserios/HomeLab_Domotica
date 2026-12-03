import type { Device } from "../../domain/devices/Device";
import type { DeviceRepository } from "../../application/ports/DeviceRepository";

class InMemoryDeviceRepository implements DeviceRepository {
  private readonly devices: Map<string, Device>;

  constructor(initialDevices: Device[] = []) {
    this.devices = new Map(
      initialDevices.map((device) => [device.id, this.cloneDevice(device)]),
    );
  }

  async findAll(): Promise<Device[]> {
    return Array.from(this.devices.values()).map((device) =>
      this.cloneDevice(device),
    );
  }

  async findById(deviceId: string): Promise<Device | null> {
    const device = this.devices.get(deviceId);

    if (!device) {
      return null;
    }

    return this.cloneDevice(device);
  }

  async save(device: Device): Promise<void> {
    this.devices.set(device.id, this.cloneDevice(device));
  }

  private cloneDevice(device: Device): Device {
    return {
      ...device,
      capabilities: device.capabilities.map((capability) => ({
        ...capability,
      })),
    };
  }
}

export default InMemoryDeviceRepository;
