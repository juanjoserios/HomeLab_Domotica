import type { DeviceCommand } from "../../domain/devices/DeviceCommand";
import type { DeviceControl } from "../../application/ports/DeviceControl";

interface SimulatedDeviceControlAdapterOptions {
  getCurrentTimestamp?: () => string;
}

class SimulatedDeviceControlAdapter implements DeviceControl {
  private readonly getCurrentTimestamp: () => string;

  constructor(options: SimulatedDeviceControlAdapterOptions = {}) {
    this.getCurrentTimestamp =
      options.getCurrentTimestamp ?? (() => new Date().toISOString());
  }

  async execute(command: DeviceCommand): Promise<DeviceCommand> {
    // Simulamos la confirmación de ejecución del dispositivo.
    return {
      ...command,
      status: "CONFIRMED",
      completedAt: this.getCurrentTimestamp(),
    };
  }
}

export default SimulatedDeviceControlAdapter;
