import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import type {
  HomeReadRepository,
} from '../../application/ports/HomeReadRepository'

import type {
  HomeDevice,
  HomeMeasurement,
  HomeSpace,
} from '../../domain/homes/Home'

import HttpHomeReadRepository, {
  HomeReadApiError,
} from '../../infrastructure/homes/HttpHomeReadRepository'

import { useHomes } from './useHomes'

import {
  HomeDataContext,
  type HomeDataStatus,
} from './HomeDataContext'

interface HomeDataProviderProps {
  children: ReactNode
  repository?: HomeReadRepository
  pollIntervalMs?: number
  onUnauthorized?: () => Promise<void>
}

interface HomeDataSnapshot {
  homeId: string
  spaces: HomeSpace[]
  devices: HomeDevice[]
  measurements: HomeMeasurement[]
  lastUpdatedAt: string
}

interface HomeDataError {
  homeId: string
  message: string
}

const defaultRepository: HomeReadRepository =
  new HttpHomeReadRepository()

const DEFAULT_POLL_INTERVAL_MS = 3000
const MAX_MEASUREMENTS = 100

function getErrorMessage(cause: unknown): string {
  if (cause instanceof Error) {
    return cause.message
  }

  return 'Ocurrió un error inesperado al consultar los datos del hogar.'
}

export function HomeDataProvider({
  children,
  repository = defaultRepository,
  pollIntervalMs = DEFAULT_POLL_INTERVAL_MS,
  onUnauthorized,
}: HomeDataProviderProps) {
  const {
    status: homesStatus,
    selectedHomeId,
    error: homesError,
  } = useHomes()

  const [snapshot, setSnapshot] =
    useState<HomeDataSnapshot | null>(null)

  const [loadError, setLoadError] =
    useState<HomeDataError | null>(null)

  const [isRefreshing, setIsRefreshing] =
    useState(false)

  const requestIdRef = useRef(0)
  const requestInFlightRef = useRef(false)

  const refresh = useCallback(async () => {
    const homeId = selectedHomeId

    if (!homeId || requestInFlightRef.current) {
      return
    }

    requestInFlightRef.current = true
    const requestId = ++requestIdRef.current

    setIsRefreshing(true)

    try {
      const [spaces, devices, measurementResult] = await Promise.all([
        repository.getSpaces(homeId),
        repository.getDevices(homeId),
        repository.getMeasurements(homeId, {
          limit: MAX_MEASUREMENTS,
        }),
      ])

      if (requestId !== requestIdRef.current) {
        return
      }

      setSnapshot({
        homeId,
        spaces,
        devices,
        measurements: measurementResult.measurements,
        lastUpdatedAt: new Date().toISOString(),
      })

      setLoadError(null)
    } catch (cause) {
      if (requestId !== requestIdRef.current) {
        return
      }

      if (
        cause instanceof HomeReadApiError &&
        cause.status === 401 &&
        onUnauthorized
      ) {
        await onUnauthorized()
        return
      }

      setLoadError({
        homeId,
        message: getErrorMessage(cause),
      })
    } finally {
      requestInFlightRef.current = false
      setIsRefreshing(false)
    }
  }, [repository, selectedHomeId, onUnauthorized])

  useEffect(() => {
    if (!selectedHomeId) {
      return
    }

    let cancelled = false

    void Promise.resolve().then(() => {
      if (!cancelled) {
        void refresh()
      }
    })

    const interval = setInterval(() => {
      if (!cancelled) {
        void refresh()
      }
    }, pollIntervalMs)

    return () => {
      cancelled = true
      requestIdRef.current += 1
      clearInterval(interval)
    }
  }, [pollIntervalMs, refresh, selectedHomeId])

  const visibleSnapshot =
    snapshot?.homeId === selectedHomeId
      ? snapshot
      : null

  const currentError =
    homesStatus === 'error'
      ? homesError
      : loadError?.homeId === selectedHomeId
        ? loadError.message
        : null

  let status: HomeDataStatus

  if (homesStatus === 'loading') {
    status = 'loading'
  } else if (homesStatus === 'error') {
    status = 'error'
  } else if (!selectedHomeId || visibleSnapshot) {
    status = 'ready'
  } else if (currentError) {
    status = 'error'
  } else {
    status = 'loading'
  }

  const contextValue = useMemo(
    () => ({
      status,
      spaces: visibleSnapshot?.spaces ?? [],
      devices: visibleSnapshot?.devices ?? [],
      measurements: visibleSnapshot?.measurements ?? [],
      error: currentError,
      isRefreshing,
      lastUpdatedAt: visibleSnapshot?.lastUpdatedAt ?? null,
      refresh,
    }),
    [
      status,
      visibleSnapshot,
      currentError,
      isRefreshing,
      refresh,
    ],
  )

  return (
    <HomeDataContext.Provider value={contextValue}>
      {children}
    </HomeDataContext.Provider>
  )
}
