import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import type { Measurement } from '../../domain/telemetry/Measurement'
import type { TelemetrySource } from '../../application/ports/TelemetrySource'
import SimulatedTelemetryAdapter from '../../infrastructure/telemetry/SimulatedTelemetryAdapter'
import { TelemetryContext } from './TelemetryContext'

const telemetrySource: TelemetrySource =
  new SimulatedTelemetryAdapter()

interface TelemetryProviderProps {
  children: ReactNode
}

export function TelemetryProvider({
  children,
}: TelemetryProviderProps) {
  const [measurements, setMeasurements] = useState<Measurement[]>([])

  useEffect(() => {
    const unsubscribe = telemetrySource.subscribe((measurement) => {
      setMeasurements((currentMeasurements) => {
        const existingIndex = currentMeasurements.findIndex(
          (current) => current.id === measurement.id,
        )

        if (existingIndex === -1) {
          return [...currentMeasurements, measurement]
        }

        return currentMeasurements.map((current) =>
          current.id === measurement.id ? measurement : current,
        )
      })
    })

    return unsubscribe
  }, [])

  const contextValue = useMemo(
    () => ({ measurements }),
    [measurements],
  )

  return (
    <TelemetryContext.Provider value={contextValue}>
      {children}
    </TelemetryContext.Provider>
  )
}