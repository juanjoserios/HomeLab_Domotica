import { useContext } from 'react'

import {
  HomeDeviceCommandContext,
} from './HomeDeviceCommandContext'

export function useHomeDeviceCommands() {
  const context = useContext(HomeDeviceCommandContext)

  if (!context) {
    throw new Error(
      'useHomeDeviceCommands debe utilizarse dentro de HomeDeviceCommandProvider.',
    )
  }

  return context
}
