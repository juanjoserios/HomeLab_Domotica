import { createContext } from 'react'

import type {
  HomeSummary,
} from '../../domain/homes/Home'

export type HomeLoadStatus =
  | 'loading'
  | 'ready'
  | 'error'

export interface HomeContextValue {
  status: HomeLoadStatus
  homes: HomeSummary[]
  selectedHome: HomeSummary | null
  selectedHomeId: string | null
  error: string | null
  selectHome: (homeId: string) => void
  retryHomes: () => Promise<void>
}

export const HomeContext =
  createContext<HomeContextValue | null>(null)
