import { useContext } from "react";

import { DeviceContext } from "./DeviceContext";

export function useDevices() {
  const context = useContext(DeviceContext);

  if (context === null) {
    throw new Error("useDevices debe utilizarse dentro de un DeviceProvider");
  }

  return context;
}
