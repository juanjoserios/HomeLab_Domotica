import type { Device } from "../../domain/devices/Device";
import type { DeviceCommand } from "../../domain/devices/DeviceCommand";
import type { DevicePowerState } from "../../domain/devices/DeviceCapability";

import type { DeviceControl } from "../ports/DeviceControl";
import type { DeviceRepository } from "../ports/DeviceRepository";

export interface SetDevicePowerStateInput {
  deviceId: string;
  targetState: DevicePowerState;
}

export interface SetDevicePowerStateDependencies {
  deviceRepository: DeviceRepository;
  deviceControl: DeviceControl;
  createCommandId: () => string;
  getCurrentTimestamp: () => string;
}

export type DeviceControlErrorCode =
  | "DEVICE_NOT_FOUND"
  | "DEVICE_OFFLINE"
  | "POWER_SWITCH_NOT_SUPPORTED"
  | "COMMAND_RESPONSE_MISMATCH";

export class DeviceControlError extends Error {
  public readonly code: DeviceControlErrorCode;

  constructor(code: DeviceControlErrorCode, message: string) {
    super(message);

    this.name = "DeviceControlError";
    this.code = code;
  }
}

export async function setDevicePowerState(
  input: SetDevicePowerStateInput,
  dependencies: SetDevicePowerStateDependencies,
): Promise<DeviceCommand> {
  const { deviceId, targetState } = input;

  // Recuperamos el estado actual del dispositivo.
  const device = await dependencies.deviceRepository.findById(deviceId);

  if (!device) {
    throw new DeviceControlError(
      "DEVICE_NOT_FOUND",
      `Device ${deviceId} was not found`,
    );
  }

  // No enviamos órdenes a dispositivos desconectados.
  if (device.connectionStatus !== "ONLINE") {
    throw new DeviceControlError(
      "DEVICE_OFFLINE",
      `Device ${device.id} is not online`,
    );
  }

  // Verificamos que admita encendido y apagado.
  const supportsPowerSwitch = device.capabilities.some(
    (capability) => capability.type === "POWER_SWITCH",
  );

  if (!supportsPowerSwitch) {
    throw new DeviceControlError(
      "POWER_SWITCH_NOT_SUPPORTED",
      `Device ${device.id} does not support power control`,
    );
  }

  // Construimos una orden explícita.
  const command: DeviceCommand = {
    id: dependencies.createCommandId(),
    deviceId: device.id,
    type: "SET_POWER_STATE",
    value: targetState,
    status: "PENDING",
    issuedAt: dependencies.getCurrentTimestamp(),
  };

  // Enviamos la orden al adaptador correspondiente.
  const executedCommand = await dependencies.deviceControl.execute(command);
  const responseMatchesCommand =
    executedCommand.id === command.id &&
    executedCommand.deviceId === command.deviceId &&
    executedCommand.type === command.type &&
    executedCommand.value === command.value;

  if (!responseMatchesCommand) {
    throw new DeviceControlError(
      "COMMAND_RESPONSE_MISMATCH",
      `Device control adapter returned an invalid response for command ${command.id}`,
    );
  }

  // Actualizamos el estado solamente cuando existe confirmación.
  if (executedCommand.status === "CONFIRMED") {
    const updatedDevice: Device = {
      ...device,
      capabilities: device.capabilities.map((capability) => {
        if (capability.type !== "POWER_SWITCH") {
          return capability;
        }

        return {
          ...capability,
          state: targetState,
        };
      }),
    };

    await dependencies.deviceRepository.save(updatedDevice);
  }

  return executedCommand;
}
