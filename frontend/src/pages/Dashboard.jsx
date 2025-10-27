import { useQuery } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Server, 
  AlertCircle,
  Zap,
  Upload 
} from 'lucide-react'
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts'
import api from '../lib/api'
import { formatCurrency, formatPercent } from '../lib/utils'

const COLORS = ['#0ea5e9', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444']

// Helper: Check if we have imported data
const getImportedData = () => {
  try {
    const dataSource = localStorage.getItem('dataSource')
    if (dataSource === 'imported') {
      const data = localStorage.getItem('importedCloudData')
      if (data) {
        const parsed = JSON.parse(data)
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : null
      }
    }
  } catch (e) {
    console.error('Error reading imported data:', e)
  }
  return null
}

// Helper: Calculate stats from imported data
const calculateStatsFromImport = (data) => {
  const totalCost = data.reduce((sum, row) => sum + (row.cost || 0), 0)
  
  // Group by date for trend
  const costByDate = {}
  data.forEach(row => {
    const date = row.date?.split('T')[0] || 'Unknown'
    costByDate[date] = (costByDate[date] || 0) + (row.cost || 0)
  })
  
  // Group by service
  const costByService = {}
  data.forEach(row => {
    const service = row.service || 'Unknown'
    costByService[service] = (costByService[service] || 0) + (row.cost || 0)
  })
  
  return {
    stats: {
      total_cost_current_month: totalCost,
      total_cost_last_month: totalCost * 0.92, // Estimate
      cost_change_percentage: 8.7,
      active_resources: data.length,
      idle_resources: 0,
      total_savings_potential: totalCost * 0.25,
      top_services: Object.entries(costByService)
        .map(([name, cost]) => ({ name, cost }))
        .sort((a, b) => b.cost - a.cost)
        .slice(0, 5)
    },
    costTrend: Object.entries(costByDate)
      .map(([date, cost]) => ({ date, cost }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    serviceBreakdown: Object.entries(costByService)
      .map(([service, cost]) => ({ 
        provider: data.find(d => d.service === service)?.provider || 'Unknown',
        service, 
        cost 
      }))
  }
}

export default function Dashboard() {
  const [useImportedData, setUseImportedData] = useState(false)
  const [importedStats, setImportedStats] = useState(null)

  // Check for imported data on mount
  useEffect(() => {
    const imported = getImportedData()
    if (imported) {
      const calculated = calculateStatsFromImport(imported)
      setImportedStats(calculated)
      setUseImportedData(true)
    }
  }, [])

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats', useImportedData],
    queryFn: async () => {
      if (useImportedData && importedStats) {
        return importedStats.stats
      }
      const response = await api.get('/dashboard/stats')
      return response.data
    },
    enabled: !useImportedData, // Only fetch API if not using imported data
    initialData: useImportedData ? importedStats?.stats : undefined
  })

  const { data: costTrend } = useQuery({
    queryKey: ['cost-trend', useImportedData],
    queryFn: async () => {
      if (useImportedData && importedStats) {
        return importedStats.costTrend
      }
      const response = await api.get('/dashboard/cost-trend?days=30')
      return response.data
    },
    enabled: !useImportedData,
    initialData: useImportedData ? importedStats?.costTrend : undefined
  })

  const { data: serviceBreakdown } = useQuery({
    queryKey: ['service-breakdown', useImportedData],
    queryFn: async () => {
      if (useImportedData && importedStats) {
        return importedStats.serviceBreakdown
      }
      const response = await api.get('/dashboard/service-breakdown')
      return response.data
    },
    enabled: !useImportedData,
    initialData: useImportedData ? importedStats?.serviceBreakdown : undefined
  })

  const clearImportedData = () => {
    localStorage.removeItem('importedCloudData')
    localStorage.removeItem('dataSource')
    setUseImportedData(false)
    setImportedStats(null)
    window.location.reload()
  }

  if (statsLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600 mt-1">Monitor your cloud costs and optimization opportunities</p>
          </div>
          {useImportedData && (
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                <Upload className="h-4 w-4 mr-1" />
                Using Imported Data
              </span>
              <button
                onClick={clearImportedData}
                className="text-sm text-gray-600 hover:text-gray-900 underline"
              >
                Use Demo Data
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Current Month Cost"
          value={formatCurrency(stats?.total_cost_current_month || 0)}
          change={stats?.cost_change_percentage || 0}
          icon={DollarSign}
          iconColor="bg-blue-500"
        />
        <StatCard
          title="Last Month Cost"
          value={formatCurrency(stats?.total_cost_last_month || 0)}
          icon={TrendingUp}
          iconColor="bg-purple-500"
        />
        <StatCard
          title="Active Resources"
          value={stats?.active_resources || 0}
          subtitle={`${stats?.idle_resources || 0} idle`}
          icon={Server}
          iconColor="bg-green-500"
        />
        <StatCard
          title="Savings Potential"
          value={formatCurrency(stats?.total_savings_potential || 0)}
          subtitle="Per month"
          icon={Zap}
          iconColor="bg-yellow-500"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cost Trend */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Cost Trend (30 Days)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={costTrend || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="date" 
                tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              />
              <YAxis />
              <Tooltip 
                formatter={(value) => formatCurrency(value)}
                labelFormatter={(date) => new Date(date).toLocaleDateString()}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="cost" 
                stroke="#0ea5e9" 
                strokeWidth={2}
                name="Daily Cost"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top Services */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Top Services by Cost</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats?.top_services || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => formatCurrency(value)} />
              <Legend />
              <Bar dataKey="cost" fill="#0ea5e9" name="Cost" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Cost by Region */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Cost by Region</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={stats?.cost_by_region || []}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="cost"
              >
                {(stats?.cost_by_region || []).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Service Breakdown */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Service Breakdown by Provider</h3>
          <div className="space-y-3 max-h-[300px] overflow-y-auto">
            {(serviceBreakdown || []).slice(0, 10).map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{item.service}</p>
                    <p className="text-xs text-gray-500">{item.provider.toUpperCase()}</p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {formatCurrency(item.cost)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ActionButton
            title="View Recommendations"
            description="AI-powered cost optimization suggestions"
            href="/recommendations"
            icon={AlertCircle}
            color="text-yellow-600"
          />
          <ActionButton
            title="Check Forecasts"
            description="Predict future cloud spending"
            href="/forecasts"
            icon={TrendingUp}
            color="text-blue-600"
          />
          <ActionButton
            title="Run Simulator"
            description="Test what-if scenarios"
            href="/simulator"
            icon={Zap}
            color="text-purple-600"
          />
        </div>
      </div>
    </div>
  )
}

function StatCard({ title, value, change, subtitle, icon: Icon, iconColor }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
          {change !== undefined && (
            <div className="flex items-center mt-2">
              {change >= 0 ? (
                <TrendingUp className="h-4 w-4 text-red-500 mr-1" />
              ) : (
                <TrendingDown className="h-4 w-4 text-green-500 mr-1" />
              )}
              <span className={`text-sm font-medium ${change >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatPercent(Math.abs(change))}
              </span>
              <span className="text-sm text-gray-500 ml-1">vs last month</span>
            </div>
          )}
          {subtitle && (
            <p className="text-sm text-gray-500 mt-2">{subtitle}</p>
          )}
        </div>
        <div className={`p-3 rounded-lg ${iconColor}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </div>
  )
}

function ActionButton({ title, description, href, icon: Icon, color }) {
  return (
    <a
      href={href}
      className="flex items-start p-4 border border-gray-200 rounded-lg hover:border-primary-300 hover:bg-primary-50 transition-all"
    >
      <Icon className={`h-6 w-6 ${color} mr-3 flex-shrink-0`} />
      <div>
        <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
        <p className="text-xs text-gray-600 mt-1">{description}</p>
      </div>
    </a>
  )
}
