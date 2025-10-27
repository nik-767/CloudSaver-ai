import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import CloudAccounts from './pages/CloudAccounts'
import Recommendations from './pages/Recommendations'
import Forecasts from './pages/Forecasts'
import Budgets from './pages/Budgets'
import Simulator from './pages/Simulator'
import Automations from './pages/Automations'
import DataImport from './pages/DataImport'

function PrivateRoute({ children }) {
  const { token } = useAuthStore()
  return token ? children : <Navigate to="/login" replace />
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      
      <Route path="/" element={
        <PrivateRoute>
          <Layout />
        </PrivateRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="cloud-accounts" element={<CloudAccounts />} />
        <Route path="recommendations" element={<Recommendations />} />
        <Route path="forecasts" element={<Forecasts />} />
        <Route path="budgets" element={<Budgets />} />
        <Route path="simulator" element={<Simulator />} />
        <Route path="automations" element={<Automations />} />
        <Route path="import-data" element={<DataImport />} />
      </Route>
    </Routes>
  )
}

export default App
