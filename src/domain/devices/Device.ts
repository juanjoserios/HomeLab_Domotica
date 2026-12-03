import type { DeviceCapability } from "./DeviceCapability";

export type DeviceCategory =
  | "LIGHT"
  | "SMART_PLUG"
  | "AIR_CONDITIONER"
  | "FAN"
  | "BLIND"
  | "OTHER";

export type DeviceConnectionStatus = "ONLINE" | "OFFLINE" | "UNKNOWN";

export interface Device {
  id: string;
  homeId: string;
  spaceId: string;
  name: string;
  category: DeviceCategory;
  connectionStatus: DeviceConnectionStatus;
  capabilities: DeviceCapability[];
}
