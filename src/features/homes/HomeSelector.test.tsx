// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react'

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import type {
  HomeContextValue,
} from '../../app/providers/HomeContext'

import { useHomes } from '../../app/providers/useHomes'

import HomeSelector from './HomeSelector'

vi.mock('../../app/providers/useHomes', () => ({
  useHomes: vi.fn(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const homes = [
  {
    homeId: 'home-1',
    name: 'Casa principal',
    timezone: 'America/Argentina/Buenos_Aires',
    role: 'OWNER' as const,
  },
  {
    homeId: 'home-2',
    name: 'Casa secundaria',
    timezone: 'America/Argentina/Buenos_Aires',
    role: 'MEMBER' as const,
  },
]

function createContextValue(
  overrides: Partial<HomeContextValue> = {},
): HomeContextValue {
  return {
    status: 'ready',
    homes,
    selectedHome: homes[0],
    selectedHomeId: 'home-1',
    error: null,
    selectHome: vi.fn(),
    retryHomes: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  }
}

function renderSelector(
  value: HomeContextValue = createContextValue(),
) {
  vi.mocked(useHomes).mockReturnValue(value)

  return render(<HomeSelector />)
}

describe('HomeSelector', () => {
  it('representa el estado de carga', () => {
    renderSelector(
      createContextValue({
        status: 'loading',
      }),
    )

    expect(
      screen.getByRole('status'),
    ).toHaveTextContent('Cargando hogares')
  })

  it('permite seleccionar otro hogar disponible', () => {
    const context = createContextValue()

    renderSelector(context)

    fireEvent.change(
      screen.getByLabelText('Hogar activo'),
      {
        target: {
          value: 'home-2',
        },
      },
    )

    expect(context.selectHome).toHaveBeenCalledWith('home-2')
  })

  it('representa una cuenta sin hogares', () => {
    renderSelector(
      createContextValue({
        homes: [],
        selectedHome: null,
        selectedHomeId: null,
      }),
    )

    expect(
      screen.getByText(
        'Esta cuenta todavía no tiene hogares disponibles.',
      ),
    ).toBeInTheDocument()
  })

  it('permite reintentar cuando falla la consulta', () => {
    const context = createContextValue({
      status: 'error',
      error: 'Error de conexión',
    })

    renderSelector(context)

    expect(
      screen.getByRole('alert'),
    ).toHaveTextContent('Error de conexión')

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Reintentar',
      }),
    )

    expect(context.retryHomes).toHaveBeenCalledOnce()
  })
})
