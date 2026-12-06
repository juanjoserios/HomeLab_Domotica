// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import type {
  HomeReadRepository,
} from '../../application/ports/HomeReadRepository'

import type {
  HomeSummary,
} from '../../domain/homes/Home'

import { HomeReadApiError } from '../../infrastructure/homes/HttpHomeReadRepository'

import { HomeProvider } from './HomeProvider'
import { HomeDataProvider } from './HomeDataProvider'
import { useHomeData } from './useHomeData'
import { useHomes } from './useHomes'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const homes: HomeSummary[] = [
  {
    homeId: 'home-1',
    name: 'Casa principal',
    timezone: 'America/Argentina/Cordoba',
    role: 'OWNER',
  },
  {
    homeId: 'home-2',
    name: 'Casa secundaria',
    timezone: 'America/Argentina/Cordoba',
    role: 'VIEWER',
  },
]

function createRepository(): HomeReadRepository {
  return {
    getHomes: vi.fn().mockResolvedValue(homes),

    getSpaces: vi.fn().mockImplementation(
      async (homeId: string) => [
        {
          id: `${homeId}-space`,
          homeId,
          name: `${homeId} espacio`,
          description: null,
        },
      ],
    ),

    getDevices: vi.fn().mockResolvedValue([]),

    getMeasurements: vi.fn().mockResolvedValue({
      measurements: [],
      pagination: {
        limit: 100,
        returned: 0,
      },
    }),
  }
}

function HomeDataConsumer() {
  const {
    status,
    spaces,
    devices,
    measurements,
    error,
    lastUpdatedAt,
    refresh,
  } = useHomeData()

  const { selectHome } = useHomes()

  return (
    <section>
      <span data-testid="data-status">{status}</span>
      <span data-testid="space-name">{spaces[0]?.name ?? ''}</span>
      <span data-testid="device-count">{devices.length}</span>
      <span data-testid="measurement-count">{measurements.length}</span>
      <span data-testid="data-error">{error ?? ''}</span>
      <span data-testid="last-updated">{lastUpdatedAt ?? ''}</span>

      <button
        type="button"
        onClick={() => selectHome('home-2')}
      >
        Cambiar hogar
      </button>

      <button
        type="button"
        onClick={() => {
          void refresh()
        }}
      >
        Actualizar
      </button>
    </section>
  )
}

function renderDataProvider(
  repository: HomeReadRepository,
  pollIntervalMs = 60_000,
  onUnauthorized?: () => Promise<void>,
) {
  return render(
    <HomeProvider
      repository={repository}
      onUnauthorized={onUnauthorized}
    >
      <HomeDataProvider
        repository={repository}
        pollIntervalMs={pollIntervalMs}
        onUnauthorized={onUnauthorized}
      >
        <HomeDataConsumer />
      </HomeDataProvider>
    </HomeProvider>,
  )
}

describe('HomeDataProvider', () => {
  it('carga espacios, dispositivos y mediciones del hogar seleccionado', async () => {
    const repository = createRepository()

    renderDataProvider(repository)

    await screen.findByText('home-1 espacio')

    expect(screen.getByTestId('data-status').textContent)
      .toBe('ready')


    expect(repository.getSpaces).toHaveBeenCalledWith('home-1')
    expect(repository.getDevices).toHaveBeenCalledWith('home-1')

    expect(repository.getMeasurements).toHaveBeenCalledWith(
      'home-1',
      { limit: 100 },
    )

    expect(screen.getByTestId('last-updated').textContent)
      .not.toBe('')
  })

  it('carga los datos del nuevo hogar al cambiar la selección', async () => {
    const repository = createRepository()

    renderDataProvider(repository)

    await screen.findByText('home-1 espacio')

    fireEvent.click(
      screen.getByRole('button', { name: 'Cambiar hogar' }),
    )

    await screen.findByText('home-2 espacio')

    expect(repository.getSpaces).toHaveBeenCalledWith('home-2')

    expect(screen.getByTestId('data-status').textContent)
      .toBe('ready')
  })

  it('permite recuperarse después de un error de consulta', async () => {
    const getSpaces = vi.fn()
      .mockRejectedValueOnce(new Error('Backend no disponible'))
      .mockResolvedValueOnce([
        {
          id: 'home-1-space',
          homeId: 'home-1',
          name: 'Laboratorio',
          description: null,
        },
      ])

    const repository = createRepository()
    repository.getSpaces = getSpaces

    renderDataProvider(repository)

    await waitFor(() => {
      expect(screen.getByTestId('data-status').textContent)
        .toBe('error')
    })

    expect(screen.getByTestId('data-error').textContent)
      .toBe('Backend no disponible')

    fireEvent.click(
      screen.getByRole('button', { name: 'Actualizar' }),
    )

    await screen.findByText('Laboratorio')

    expect(screen.getByTestId('data-status').textContent)
      .toBe('ready')

    expect(screen.getByTestId('data-error').textContent)
      .toBe('')
  })

  it('actualiza periódicamente los datos del hogar', async () => {
    const repository = createRepository()

    renderDataProvider(repository, 40)

    await waitFor(
      () => {
        expect(repository.getDevices).toHaveBeenCalledTimes(2)
      },
      {
        timeout: 1500,
        interval: 10,
      },
    )
  })

it('revalida la sesión cuando una consulta de datos recibe HTTP 401', async () => {
    const repository = createRepository()

    repository.getSpaces = vi.fn().mockRejectedValue(
      new HomeReadApiError('La sesión ya no es válida.', 401, 'unauthenticated'),
    )

    const onUnauthorized = vi.fn().mockResolvedValue(undefined)

    renderDataProvider(repository, 60_000, onUnauthorized)

    await waitFor(() => {
      expect(onUnauthorized).toHaveBeenCalledOnce()
    })

    expect(screen.getByTestId('data-error').textContent).toBe('')
  })

  it('conserva el error de datos cuando una consulta recibe HTTP 503', async () => {
    const repository = createRepository()

    repository.getSpaces = vi.fn().mockRejectedValue(
      new HomeReadApiError('El backend no está disponible.', 503, 'service_unavailable'),
    )

    const onUnauthorized = vi.fn().mockResolvedValue(undefined)

    renderDataProvider(repository, 60_000, onUnauthorized)

    await waitFor(() => {
      expect(screen.getByTestId('data-status').textContent).toBe('error')
    })

    expect(onUnauthorized).not.toHaveBeenCalled()
    expect(screen.getByTestId('data-error').textContent)
      .toBe('El backend no está disponible.')
  })
})
