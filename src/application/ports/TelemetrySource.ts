import type { Measurement } from "../../domain/telemetry/Measurement";

export interface TelemetrySource {
  subscribe(listener: (measurement: Measurement) => void): () => void;
}
