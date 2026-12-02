import DashboardPage from '../features/dashboard/DashboardPage'
import { TelemetryProvider } from './providers/TelemetryProvider'
import './app.css'

function App() {
  return (
    <TelemetryProvider>
      <DashboardPage />
    </TelemetryProvider>
  )
}

export default App