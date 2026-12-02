import { useContext } from "react";
import { TelemetryContext } from "./TelemetryContext";

export function useTelemetry() {
  const context = useContext(TelemetryContext);

  if (context === null) {
    throw new Error(
      "useTelemetry debe utilizarse dentro de un TelemetryProvider",
    );
  }

  return context;
}
