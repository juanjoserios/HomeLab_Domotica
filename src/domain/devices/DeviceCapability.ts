export type DevicePowerState = "ON" | "OFF";

export interface PowerSwitchCapability {
  type: "POWER_SWITCH";
  state: DevicePowerState;
}

export interface BrightnessCapability {
  type: "BRIGHTNESS";
  value: number;
  minValue: number;
  maxValue: number;
}

export type DeviceCapability = PowerSwitchCapability | BrightnessCapability;
