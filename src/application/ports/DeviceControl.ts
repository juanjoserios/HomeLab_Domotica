import type { DeviceCommand } from "../../domain/devices/DeviceCommand";

export interface DeviceControl {
  execute(command: DeviceCommand): Promise<DeviceCommand>;
}
