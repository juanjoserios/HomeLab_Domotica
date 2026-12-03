import type { DevicePowerState } from "./DeviceCapability";

export type DeviceCommandStatus =
  | "PENDING"
  | "SENT"
  | "CONFIRMED"
  | "FAILED"
  | "TIMED_OUT";

interface DeviceCommandBase {
  id: string;
  deviceId: string;
  status: DeviceCommandStatus;
  issuedAt: string;
  completedAt?: string;
}

export type DeviceCommand =
  | (DeviceCommandBase & {
      type: "SET_POWER_STATE";
      value: DevicePowerState;
    })
  | (DeviceCommandBase & {
      type: "SET_BRIGHTNESS";
      value: number;
    });
