import type { Device } from "../../domain/devices/Device";

export interface DeviceRepository {
  findAll(): Promise<Device[]>;

  findById(deviceId: string): Promise<Device | null>;

  save(device: Device): Promise<void>;
}
