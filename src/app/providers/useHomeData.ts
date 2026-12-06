import { useContext } from 'react'

import { HomeDataContext } from './HomeDataContext'

export function useHomeData() {
  const context = useContext(HomeDataContext)

  if (!context) {
    throw new Error(
      'useHomeData debe utilizarse dentro de HomeDataProvider.',
    )
  }

  return context
}
