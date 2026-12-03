import DashboardPage from '../features/dashboard/DashboardPage'

import { TelemetryProvider } from './providers/TelemetryProvider'
import { DeviceProvider } from './providers/DeviceProvider'

import './app.css'

function App() {
  return (
    <div className="app">
      <TelemetryProvider>
        <DeviceProvider>
          <DashboardPage />
        </DeviceProvider>
      </TelemetryProvider>
    </div>
  )
}

export default App