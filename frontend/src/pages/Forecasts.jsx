import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { TrendingUp, RefreshCw, Upload } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart } from 'recharts'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { formatCurrency, formatDate } from '../lib/utils'
import { getImportedData, generateForecastFromImport } from '../lib/importedData'

export default function Forecasts() {
  const queryClient = useQueryClient()
  const [useImportedData, setUseImportedData] = useState(false)
  const [importedForecast, setImportedForecast] = useState(null)

  // Check for imported data on mount
  useEffect(() => {
    const imported = getImportedData()
    if (imported) {
      const generated = generateForecastFromImport(imported)
      setImportedForecast(generated)
      setUseImportedData(true)
    }
  }, [])

  const { data: forecastData, isLoading } = useQuery({
    queryKey: ['forecast-chart', useImportedData],
    queryFn: async () => {
      if (useImportedData && importedForecast) {
        return importedForecast
      }
      const response = await api.get('/forecasts/chart?days=30')
      return response.data
    },
    enabled: !useImportedData,
    initialData: useImportedData ? importedForecast : undefined
  })

  const generateMutation = useMutation({
    mutationFn: async () => {
      await api.post('/forecasts/generate?days=30')
    },
    onSuccess: () => {
      toast.success('Forecasts generated successfully')
      queryClient.invalidateQueries(['forecast-chart'])
    },
    onError: (error) => {
      toast.error(error.response?.data?.detail || 'Failed to generate forecasts')
    },
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  const combinedData = [
    ...(forecastData?.historical || []).map(item => ({
      date: item.date,
      actual: item.cost,
      type: 'historical'
    })),
    ...(forecastData?.forecast || []).map(item => ({
      date: item.date,
      predicted: item.predicted_cost,
      lower: item.confidence_lower,
      upper: item.confidence_upper,
      type: 'forecast'
    }))
  ]

  const totalPredictedCost = (forecastData?.forecast || []).reduce((sum, item) => sum + item.predicted_cost, 0)
  const avgHistoricalCost = (forecastData?.historical || []).reduce((sum, item) => sum + item.cost, 0) / (forecastData?.historical?.length || 1)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Cost Forecasts</h1>
          <p className="text-gray-600 mt-1">ML-powered predictions of future cloud spending</p>
        </div>
        {useImportedData && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            <Upload className="h-4 w-4 mr-1" />
            Using Imported Data
          </span>
        )}
        <button
          onClick={() => generateMutation.mutate()}
          disabled={generateMutation.isPending}
          className="btn-primary"
        >
          <RefreshCw className={`h-5 w-5 mr-2 ${generateMutation.isPending ? 'animate-spin' : ''}`} />
          {generateMutation.isPending ? 'Generating...' : 'Regenerate'}
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Avg Historical Cost</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                {formatCurrency(avgHistoricalCost)}
              </p>
              <p className="text-xs text-gray-500 mt-1">Per day (last 30 days)</p>
            </div>
            <div className="p-3 rounded-lg bg-blue-100">
              <TrendingUp className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">30-Day Forecast</p>
              <p className="text-2xl font-bold text-primary-600 mt-2">
                {formatCurrency(totalPredictedCost)}
              </p>
              <p className="text-xs text-gray-500 mt-1">Total predicted spend</p>
            </div>
            <div className="p-3 rounded-lg bg-purple-100">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Projected Trend</p>
              <p className="text-2xl font-bold text-green-600 mt-2">
                {totalPredictedCost > avgHistoricalCost * 30 ? '+' : ''}
                {(((totalPredictedCost / (avgHistoricalCost * 30)) - 1) * 100).toFixed(1)}%
              </p>
              <p className="text-xs text-gray-500 mt-1">vs historical average</p>
            </div>
            <div className="p-3 rounded-lg bg-green-100">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Forecast Chart */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Cost Forecast with Confidence Intervals</h3>
        {combinedData.length === 0 ? (
          <div className="text-center py-12">
            <TrendingUp className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Forecast Data</h3>
            <p className="text-gray-600 mb-6">Generate forecasts to see cost predictions</p>
            <button
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              className="btn-primary"
            >
              <RefreshCw className="h-5 w-5 mr-2" />
              Generate Forecasts
            </button>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={combinedData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="date" 
                tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              />
              <YAxis tickFormatter={(value) => `$${value.toFixed(0)}`} />
              <Tooltip 
                formatter={(value) => formatCurrency(value)}
                labelFormatter={(date) => formatDate(date)}
              />
              <Legend />
              
              {/* Confidence interval area */}
              <Area 
                type="monotone" 
                dataKey="upper" 
                stackId="1"
                stroke="none"
                fill="#e0f2fe" 
                fillOpacity={0.5}
                name="Upper Bound"
              />
              <Area 
                type="monotone" 
                dataKey="lower" 
                stackId="1"
                stroke="none"
                fill="#ffffff" 
                fillOpacity={1}
                name="Lower Bound"
              />
              
              {/* Actual costs */}
              <Line 
                type="monotone" 
                dataKey="actual" 
                stroke="#0ea5e9" 
                strokeWidth={2}
                dot={{ r: 3 }}
                name="Actual Cost"
              />
              
              {/* Predicted costs */}
              <Line 
                type="monotone" 
                dataKey="predicted" 
                stroke="#8b5cf6" 
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ r: 3 }}
                name="Predicted Cost"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Insights */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Key Insights</h3>
        <div className="space-y-3">
          <div className="flex items-start">
            <div className="w-2 h-2 rounded-full bg-blue-500 mt-2 mr-3"></div>
            <div>
              <p className="font-medium text-gray-900">Machine Learning Model</p>
              <p className="text-sm text-gray-600">
                Predictions are generated using a Gradient Boosting model trained on your historical cost data, 
                considering usage patterns, time-based trends, and seasonal variations.
              </p>
            </div>
          </div>
          <div className="flex items-start">
            <div className="w-2 h-2 rounded-full bg-purple-500 mt-2 mr-3"></div>
            <div>
              <p className="font-medium text-gray-900">Confidence Intervals</p>
              <p className="text-sm text-gray-600">
                The shaded area represents the 95% confidence interval, showing the range where actual costs are likely to fall.
              </p>
            </div>
          </div>
          <div className="flex items-start">
            <div className="w-2 h-2 rounded-full bg-green-500 mt-2 mr-3"></div>
            <div>
              <p className="font-medium text-gray-900">Actionable Predictions</p>
              <p className="text-sm text-gray-600">
                Use these forecasts to set budgets, plan capacity, and identify potential cost spikes before they occur.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
