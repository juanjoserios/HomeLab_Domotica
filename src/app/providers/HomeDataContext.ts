import { createContext } from 'react'

import type {
  HomeDevice,
  HomeMeasurement,
  HomeSpace,
} from '../../domain/homes/Home'

export type HomeDataStatus =
  | 'loading'
  | 'ready'
  | 'error'

export interface HomeDataContextValue {
  status: HomeDataStatus
  spaces: HomeSpace[]
  devices: HomeDevice[]
  measurements: HomeMeasurement[]
  error: string | null
  isRefreshing: boolean
  lastUpdatedAt: string | null
  refresh: () => Promise<void>
}

export const HomeDataContext =
  createContext<HomeDataContextValue | null>(null)
