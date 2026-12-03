import { createContext } from "react";

import type { Device } from "../../domain/devices/Device";
import type { DevicePowerState } from "../../domain/devices/DeviceCapability";
import type { DeviceCommand } from "../../domain/devices/DeviceCommand";

export interface DeviceContextValue {
  devices: Device[];
  isLoading: boolean;
  error: string | null;

  setPowerState: (
    deviceId: string,
    targetState: DevicePowerState,
  ) => Promise<DeviceCommand>;
}

export const DeviceContext = createContext<DeviceContextValue | null>(null);
