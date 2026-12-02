import { createContext } from "react";
import type { Measurement } from "../../domain/telemetry/Measurement";

export interface TelemetryContextValue {
  measurements: Measurement[];
}

export const TelemetryContext = createContext<TelemetryContextValue | null>(
  null,
);
