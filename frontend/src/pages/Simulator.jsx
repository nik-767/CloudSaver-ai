import { useState, useEffect } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Calculator, TrendingDown, DollarSign, Upload } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { formatCurrency, formatPercent } from '../lib/utils'
import { getImportedData } from '../lib/importedData'

const SCENARIOS = [
  {
    id: 'shutdown_idle',
    name: 'Shutdown Idle Resources',
    description: 'Automatically stop resources with low utilization',
    icon: '⏸️',
  },
  {
    id: 'downsize_underutilized',
    name: 'Downsize Underutilized Resources',
    description: 'Reduce instance sizes for resources with low CPU usage',
    icon: '📉',
  },
  {
    id: 'remove_orphaned',
    name: 'Remove Orphaned Resources',
    description: 'Delete unattached volumes, unused IPs, and other orphaned resources',
    icon: '🗑️',
  },
  {
    id: 'reserved_instances',
    name: 'Reserved Instances',
    description: 'Commit to 1 or 3-year reserved instances for steady-state workloads',
    icon: '📋',
  },
  {
    id: 'schedule_resources',
    name: 'Schedule Start/Stop',
    description: 'Automatically start and stop resources based on usage patterns',
    icon: '⏰',
  },
]

const COLORS = ['#0ea5e9', '#8b5cf6', '#ec4899', '#f59e0b']

export default function Simulator() {
  const [selectedScenario, setSelectedScenario] = useState('shutdown_idle')
  const [parameters, setParameters] = useState({})
  const [result, setResult] = useState(null)
  const [useImportedData, setUseImportedData] = useState(false)
  const [importedData, setImportedData] = useState(null)

  // Check for imported data on mount
  useEffect(() => {
    const imported = getImportedData()
    if (imported) {
      console.log('✅ Simulator: Imported data detected', { records: imported.length, totalCost: imported.reduce((sum, r) => sum + (r.cost || 0), 0) })
      setImportedData(imported)
      setUseImportedData(true)
    } else {
      console.log('ℹ️ Simulator: No imported data found, will use API')
    }
  }, [])

  const simulateMutation = useMutation({
    mutationFn: async (data) => {
      // If using imported data, simulate locally
      if (useImportedData && importedData) {
        // Simulate async behavior with slight delay
        await new Promise(resolve => setTimeout(resolve, 300))
        return simulateLocally(data.scenario, data.parameters)
      }
      const response = await api.post('/simulator/what-if', data)
      return response.data
    },
    onSuccess: (data) => {
      setResult(data)
      toast.success('Simulation completed')
    },
    onError: () => {
      toast.error('Failed to run simulation')
    },
  })

  // Local simulation function for imported data
  const simulateLocally = (scenario, params) => {
    console.log('🧪 Running local simulation:', { scenario, params, dataRecords: importedData.length })
    const totalCost = importedData.reduce((sum, row) => sum + (row.cost || 0), 0)
    let savings = 0
    let details = {}

    switch (scenario) {
      case 'shutdown_idle':
        savings = totalCost * 0.30 // 30% savings
        details = {
          scenario: 'Shutdown Idle Resources',
          assumption: '30% of resources are idle during off-hours',
          affected_resources: importedData.length,
          monthly_savings: savings
        }
        break

      case 'downsize_underutilized':
        savings = totalCost * 0.40 // 40% savings
        details = {
          scenario: 'Downsize Underutilized Resources',
          assumption: 'Right-sizing can reduce costs by 40%',
          affected_resources: Math.floor(importedData.length * 0.6),
          monthly_savings: savings
        }
        break

      case 'remove_orphaned':
        savings = Math.min(totalCost * 0.15, 150) // 15% or max $150
        details = {
          scenario: 'Remove Orphaned Resources',
          assumption: 'Unused storage, IPs, and snapshots',
          estimated_orphaned: Math.floor(importedData.length * 0.2),
          monthly_savings: savings
        }
        break

      case 'reserved_instances':
        const discount = (params.discount_percentage || 35) / 100
        savings = totalCost * discount
        details = {
          scenario: 'Reserved Instances',
          discount_percentage: params.discount_percentage || 35,
          commitment_months: params.commitment_months || 12,
          upfront_cost: 0,
          monthly_savings: savings,
          annual_savings: savings * 12,
          roi_months: 2
        }
        break

      case 'schedule_resources':
        const hoursOff = params.hours_off_per_day || 12
        const savingsPercent = hoursOff / 24
        savings = totalCost * savingsPercent
        details = {
          scenario: 'Schedule Start/Stop',
          hours_off_per_day: hoursOff,
          savings_percentage: (savingsPercent * 100).toFixed(1) + '%',
          affected_resources: importedData.length,
          monthly_savings: savings
        }
        break

      default:
        savings = totalCost * 0.25
    }

    const result = {
      current_cost: totalCost,
      projected_cost: totalCost - savings,
      savings: savings,
      savings_percentage: savings / totalCost,
      details: details
    }
    
    console.log('✅ Simulation result:', result)
    return result
  }

  const handleSimulate = () => {
    simulateMutation.mutate({
      scenario: selectedScenario,
      parameters,
    })
  }

  const chartData = result ? [
    { name: 'Current Cost', value: result.current_cost, fill: COLORS[0] },
    { name: 'Savings', value: result.savings, fill: COLORS[1] },
  ] : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Savings Simulator</h1>
          <p className="text-gray-600 mt-1">Model "what if" scenarios to predict cost savings</p>
        </div>
        {useImportedData && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            <Upload className="h-4 w-4 mr-1" />
            Using Imported Data ({formatCurrency(importedData.reduce((sum, r) => sum + (r.cost || 0), 0))})
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scenario Selection */}
        <div className="lg:col-span-1">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Select Scenario</h3>
            <div className="space-y-2">
              {SCENARIOS.map((scenario) => (
                <button
                  key={scenario.id}
                  onClick={() => {
                    setSelectedScenario(scenario.id)
                    setParameters({})
                    setResult(null)
                  }}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    selectedScenario === scenario.id
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-start">
                    <span className="text-2xl mr-3">{scenario.icon}</span>
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900">{scenario.name}</h4>
                      <p className="text-sm text-gray-600 mt-1">{scenario.description}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Parameters & Results */}
        <div className="lg:col-span-2 space-y-6">
          {/* Parameters */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Parameters</h3>
            
            {selectedScenario === 'reserved_instances' && (
              <div className="space-y-4">
                <div>
                  <label className="label">Discount Percentage</label>
                  <input
                    type="number"
                    min="1"
                    max="75"
                    className="input"
                    placeholder="35"
                    value={parameters.discount_percentage || ''}
                    onChange={(e) => setParameters({ ...parameters, discount_percentage: parseInt(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="label">Commitment Period (months)</label>
                  <select
                    className="input"
                    value={parameters.commitment_months || 12}
                    onChange={(e) => setParameters({ ...parameters, commitment_months: parseInt(e.target.value) })}
                  >
                    <option value="12">1 Year</option>
                    <option value="36">3 Years</option>
                  </select>
                </div>
              </div>
            )}

            {selectedScenario === 'schedule_resources' && (
              <div>
                <label className="label">Hours Off Per Day</label>
                <input
                  type="number"
                  min="1"
                  max="23"
                  className="input"
                  placeholder="12"
                  value={parameters.hours_off_per_day || ''}
                  onChange={(e) => setParameters({ ...parameters, hours_off_per_day: parseInt(e.target.value) })}
                />
                <p className="text-sm text-gray-500 mt-1">
                  How many hours per day should resources be stopped?
                </p>
              </div>
            )}

            {!['reserved_instances', 'schedule_resources'].includes(selectedScenario) && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  This scenario will automatically calculate savings based on your current resources.
                  No additional parameters required.
                </p>
              </div>
            )}

            <button
              onClick={handleSimulate}
              disabled={simulateMutation.isPending}
              className="btn-primary w-full mt-4"
            >
              <Calculator className="h-5 w-5 mr-2" />
              {simulateMutation.isPending ? 'Simulating...' : 'Run Simulation'}
            </button>
          </div>

          {/* Results */}
          {result && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-blue-600">Current Cost</p>
                      <p className="text-2xl font-bold text-blue-900 mt-1">
                        {formatCurrency(result.current_cost)}
                      </p>
                    </div>
                    <DollarSign className="h-8 w-8 text-blue-600" />
                  </div>
                </div>

                <div className="card bg-gradient-to-br from-purple-50 to-purple-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-purple-600">Projected Cost</p>
                      <p className="text-2xl font-bold text-purple-900 mt-1">
                        {formatCurrency(result.projected_cost)}
                      </p>
                    </div>
                    <TrendingDown className="h-8 w-8 text-purple-600" />
                  </div>
                </div>

                <div className="card bg-gradient-to-br from-green-50 to-green-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-600">Total Savings</p>
                      <p className="text-2xl font-bold text-green-900 mt-1">
                        {formatCurrency(result.savings)}
                      </p>
                      <p className="text-xs text-green-600 mt-1">
                        {formatPercent(result.savings_percentage)}
                      </p>
                    </div>
                    <Calculator className="h-8 w-8 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold mb-4">Cost Comparison</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value, percent }) => `${name}: ${formatCurrency(value)} (${(percent * 100).toFixed(0)}%)`}
                      outerRadius={100}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="card">
                <h3 className="text-lg font-semibold mb-4">Scenario Details</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <pre className="text-sm text-gray-800 whitespace-pre-wrap">
                    {JSON.stringify(result.details, null, 2)}
                  </pre>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
