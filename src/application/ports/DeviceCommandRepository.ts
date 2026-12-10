import type {
  HomeDeviceCommand,
  SendHomeDeviceCommandInput,
} from '../../domain/devices/HomeDeviceCommand'

export interface DeviceCommandRepository {
  send(
    input: SendHomeDeviceCommandInput,
  ): Promise<HomeDeviceCommand>

  get(
    homeId: string,
    commandId: string,
  ): Promise<HomeDeviceCommand>
}
