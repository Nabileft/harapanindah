import { PenggunaProvider } from './features/akun/usePengguna'
import { DashboardPage } from './features/dashboard/DashboardPage'

export default function App() {
  return (
    <PenggunaProvider>
      <DashboardPage />
    </PenggunaProvider>
  )
}
