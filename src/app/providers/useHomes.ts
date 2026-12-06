import { useContext } from 'react'

import { HomeContext } from './HomeContext'

export function useHomes() {
  const context = useContext(HomeContext)

  if (!context) {
    throw new Error(
      'useHomes debe utilizarse dentro de un HomeProvider',
    )
  }

  return context
}
