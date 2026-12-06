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
import { useHomes } from './useHomes'

afterEach(() => {
  cleanup()
})
const homes: HomeSummary[] = [
  {
    homeId: 'home-1',
    name: 'Casa principal',
    timezone: 'America/Argentina/Buenos_Aires',
    role: 'OWNER',
  },
  {
    homeId: 'home-2',
    name: 'Casa secundaria',
    timezone: 'America/Argentina/Buenos_Aires',
    role: 'VIEWER',
  },
]

function HomeConsumer() {
  const {
    status,
    homes: availableHomes,
    selectedHome,
    error,
    selectHome,
    retryHomes,
  } = useHomes()

  return (
    <section>
      <span data-testid="status">{status}</span>

      <span data-testid="selected-home">
        {selectedHome?.name ?? 'Sin hogar seleccionado'}
      </span>

      <span data-testid="error">
        {error ?? ''}
      </span>

      <span data-testid="home-count">
        {availableHomes.length}
      </span>

      {availableHomes.map((home) => (
        <button
          key={home.homeId}
          type="button"
          onClick={() => selectHome(home.homeId)}
        >
          {home.name}
        </button>
      ))}

      <button
        type="button"
        onClick={() => {
          void retryHomes()
        }}
      >
        Reintentar
      </button>
    </section>
  )
}

function renderProvider(repository: HomeReadRepository) {
  return render(
    <HomeProvider repository={repository}>
      <HomeConsumer />
    </HomeProvider>,
  )
}

describe('HomeProvider', () => {
  it('carga los hogares y selecciona el primero', async () => {
    const repository: HomeReadRepository = {
      getHomes: vi.fn().mockResolvedValue(homes),
      getSpaces: vi.fn(),
      getDevices: vi.fn(),
      getMeasurements: vi.fn(),
    }

    renderProvider(repository)

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent)
        .toBe('ready')
    })

    expect(screen.getByTestId('home-count').textContent)
      .toBe('2')

    expect(screen.getByTestId('selected-home').textContent)
      .toBe('Casa principal')

    expect(repository.getHomes).toHaveBeenCalledOnce()
  })

  it('permite seleccionar otro hogar disponible', async () => {
    const repository: HomeReadRepository = {
      getHomes: vi.fn().mockResolvedValue(homes),
      getSpaces: vi.fn(),
      getDevices: vi.fn(),
      getMeasurements: vi.fn(),
    }

    renderProvider(repository)

    await screen.findByText('Casa secundaria')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Casa secundaria',
      }),
    )

    expect(screen.getByTestId('selected-home').textContent)
      .toBe('Casa secundaria')
  })

  it('representa correctamente una cuenta sin hogares', async () => {
    const repository: HomeReadRepository = {
      getHomes: vi.fn().mockResolvedValue([]),
      getSpaces: vi.fn(),
      getDevices: vi.fn(),
      getMeasurements: vi.fn(),
    }

    renderProvider(repository)

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent)
        .toBe('ready')
    })

    expect(screen.getByTestId('home-count').textContent)
      .toBe('0')

    expect(screen.getByTestId('selected-home').textContent)
      .toBe('Sin hogar seleccionado')
  })

  it('permite reintentar después de un error', async () => {
    const getHomes = vi.fn()
      .mockRejectedValueOnce(new Error('Backend no disponible'))
      .mockResolvedValueOnce(homes)

    const repository: HomeReadRepository = {
      getHomes,
      getSpaces: vi.fn(),
      getDevices: vi.fn(),
      getMeasurements: vi.fn(),
    }

    renderProvider(repository)

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent)
        .toBe('error')
    })

    expect(screen.getByTestId('error').textContent)
      .toBe('Backend no disponible')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Reintentar',
      }),
    )

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent)
        .toBe('ready')
    })

    expect(screen.getByTestId('selected-home').textContent)
      .toBe('Casa principal')

    expect(getHomes).toHaveBeenCalledTimes(2)
  })

  it('ignora la selección de un hogar que no está disponible', async () => {
    const repository: HomeReadRepository = {
      getHomes: vi.fn().mockResolvedValue(homes),
      getSpaces: vi.fn(),
      getDevices: vi.fn(),
      getMeasurements: vi.fn(),
    }

    renderProvider(repository)

    await screen.findByText('Casa secundaria')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Casa principal',
      }),
    )

    expect(screen.getByTestId('selected-home').textContent)
      .toBe('Casa principal')
  })

it('revalida la sesión cuando la consulta de hogares recibe HTTP 401', async () => {
    const repository: HomeReadRepository = {
      getHomes: vi.fn().mockRejectedValue(
        new HomeReadApiError('La sesión ya no es válida.', 401, 'unauthenticated'),
      ),
      getSpaces: vi.fn(),
      getDevices: vi.fn(),
      getMeasurements: vi.fn(),
    }

    const onUnauthorized = vi.fn().mockResolvedValue(undefined)

    render(
      <HomeProvider repository={repository} onUnauthorized={onUnauthorized}>
        <HomeConsumer />
      </HomeProvider>,
    )

    await waitFor(() => {
      expect(onUnauthorized).toHaveBeenCalledOnce()
    })

    expect(screen.getByTestId('error').textContent).toBe('')
  })

  it('no revalida la sesión cuando la consulta de hogares recibe HTTP 503', async () => {
    const repository: HomeReadRepository = {
      getHomes: vi.fn().mockRejectedValue(
        new HomeReadApiError('El backend no está disponible.', 503, 'service_unavailable'),
      ),
      getSpaces: vi.fn(),
      getDevices: vi.fn(),
      getMeasurements: vi.fn(),
    }

    const onUnauthorized = vi.fn().mockResolvedValue(undefined)

    render(
      <HomeProvider repository={repository} onUnauthorized={onUnauthorized}>
        <HomeConsumer />
      </HomeProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('status').textContent).toBe('error')
    })

    expect(onUnauthorized).not.toHaveBeenCalled()
    expect(screen.getByTestId('error').textContent)
      .toBe('El backend no está disponible.')
  })
})
