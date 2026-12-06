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
  HomeSummary,
} from '../../domain/homes/Home'

import HttpHomeReadRepository, {
  HomeReadApiError,
} from '../../infrastructure/homes/HttpHomeReadRepository'

import {
  HomeContext,
  type HomeLoadStatus,
} from './HomeContext'

interface HomeProviderProps {
  children: ReactNode
  repository?: HomeReadRepository
  onUnauthorized?: () => Promise<void>
}

const defaultRepository: HomeReadRepository =
  new HttpHomeReadRepository()

function getErrorMessage(cause: unknown): string {
  if (cause instanceof Error) {
    return cause.message
  }

  return 'Ocurrió un error inesperado al consultar los hogares.'
}

export function HomeProvider({
  children,
  repository = defaultRepository,
  onUnauthorized,
}: HomeProviderProps) {
  const [status, setStatus] =
    useState<HomeLoadStatus>('loading')

  const [homes, setHomes] =
    useState<HomeSummary[]>([])

  const [selectedHomeId, setSelectedHomeId] =
    useState<string | null>(null)

  const [error, setError] =
    useState<string | null>(null)

  const requestIdRef = useRef(0)

  const loadHomes = useCallback(async () => {
    const requestId = ++requestIdRef.current

    setStatus('loading')
    setError(null)

    try {
      const result = await repository.getHomes()

      if (requestId !== requestIdRef.current) {
        return
      }

      setHomes(result)

      setSelectedHomeId((currentId) => {
        if (
          currentId &&
          result.some((home) => home.homeId === currentId)
        ) {
          return currentId
        }

        return result[0]?.homeId ?? null
      })

      setStatus('ready')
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

      setHomes([])
      setSelectedHomeId(null)
      setStatus('error')
      setError(getErrorMessage(cause))
    }
  }, [repository, onUnauthorized])

  useEffect(() => {
    let cancelled = false

    void Promise.resolve().then(() => {
      if (!cancelled) {
        void loadHomes()
      }
    })

    return () => {
      cancelled = true
      requestIdRef.current += 1
    }
  }, [loadHomes])

  const selectHome = useCallback(
    (homeId: string) => {
      const exists = homes.some(
        (home) => home.homeId === homeId,
      )

      if (exists) {
        setSelectedHomeId(homeId)
      }
    },
    [homes],
  )

  const selectedHome = useMemo(
    () =>
      homes.find(
        (home) => home.homeId === selectedHomeId,
      ) ?? null,
    [homes, selectedHomeId],
  )

  const contextValue = useMemo(
    () => ({
      status,
      homes,
      selectedHome,
      selectedHomeId,
      error,
      selectHome,
      retryHomes: loadHomes,
    }),
    [
      status,
      homes,
      selectedHome,
      selectedHomeId,
      error,
      selectHome,
      loadHomes,
    ],
  )

  return (
    <HomeContext.Provider value={contextValue}>
      {children}
    </HomeContext.Provider>
  )
}
