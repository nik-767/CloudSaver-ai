import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { AlertCircle, CheckCircle, X, Lightbulb, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { formatCurrency, getPriorityColor } from '../lib/utils'
import { getImportedData, generateRecommendationsFromImport } from '../lib/importedData'

export default function Recommendations() {
  const queryClient = useQueryClient()
  const [useImportedData, setUseImportedData] = useState(false)
  const [importedRecommendations, setImportedRecommendations] = useState(null)

  // Check for imported data on mount
  useEffect(() => {
    const imported = getImportedData()
    if (imported) {
      const generated = generateRecommendationsFromImport(imported)
      setImportedRecommendations(generated)
      setUseImportedData(true)
    }
  }, [])

  const { data: recommendations, isLoading } = useQuery({
    queryKey: ['recommendations', useImportedData],
    queryFn: async () => {
      if (useImportedData && importedRecommendations) {
        return importedRecommendations
      }
      const response = await api.get('/recommendations')
      return response.data
    },
    enabled: !useImportedData,
    initialData: useImportedData ? importedRecommendations : undefined
  })

  const { data: summary } = useQuery({
    queryKey: ['recommendations-summary', useImportedData],
    queryFn: async () => {
      if (useImportedData && importedRecommendations) {
        const total = importedRecommendations.reduce((sum, r) => sum + r.potential_savings_monthly, 0)
        return {
          total_recommendations: importedRecommendations.length,
          total_potential_savings: total,
          high_priority: importedRecommendations.filter(r => r.priority === 'high').length,
          medium_priority: importedRecommendations.filter(r => r.priority === 'medium').length,
          low_priority: importedRecommendations.filter(r => r.priority === 'low').length
        }
      }
      const response = await api.get('/recommendations/summary')
      return response.data
    },
    enabled: !useImportedData,
    initialData: useImportedData && importedRecommendations ? {
      total_recommendations: importedRecommendations.length,
      total_potential_savings: importedRecommendations.reduce((sum, r) => sum + r.potential_savings_monthly, 0),
      high_priority: importedRecommendations.filter(r => r.priority === 'high').length,
      medium_priority: importedRecommendations.filter(r => r.priority === 'medium').length,
      low_priority: importedRecommendations.filter(r => r.priority === 'low').length
    } : undefined
  })

  const generateMutation = useMutation({
    mutationFn: async () => {
      await api.post('/recommendations/generate')
    },
    onSuccess: () => {
      toast.success('Recommendations generated successfully')
      queryClient.invalidateQueries(['recommendations'])
      queryClient.invalidateQueries(['recommendations-summary'])
    },
    onError: () => {
      toast.error('Failed to generate recommendations')
    },
  })

  const applyMutation = useMutation({
    mutationFn: async (id) => {
      await api.post(`/recommendations/${id}/apply`)
    },
    onSuccess: () => {
      toast.success('Recommendation applied')
      queryClient.invalidateQueries(['recommendations'])
      queryClient.invalidateQueries(['dashboard-stats'])
    },
    onError: () => {
      toast.error('Failed to apply recommendation')
    },
  })

  const dismissMutation = useMutation({
    mutationFn: async (id) => {
      await api.post(`/recommendations/${id}/dismiss`)
    },
    onSuccess: () => {
      toast.success('Recommendation dismissed')
      queryClient.invalidateQueries(['recommendations'])
    },
    onError: () => {
      toast.error('Failed to dismiss recommendation')
    },
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Cost Optimization Recommendations</h1>
          <p className="text-gray-600 mt-1">AI-powered suggestions to reduce your cloud spending</p>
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
          <Lightbulb className="h-5 w-5 mr-2" />
          {generateMutation.isPending ? 'Generating...' : 'Generate New'}
        </button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="card">
            <p className="text-sm font-medium text-gray-600">Total Recommendations</p>
            <p className="text-3xl font-bold text-gray-900 mt-2">{summary.total_recommendations}</p>
          </div>
          <div className="card">
            <p className="text-sm font-medium text-gray-600">Potential Savings</p>
            <p className="text-3xl font-bold text-green-600 mt-2">
              {formatCurrency(summary.total_savings_potential)}
            </p>
            <p className="text-xs text-gray-500 mt-1">Per month</p>
          </div>
          <div className="card">
            <p className="text-sm font-medium text-gray-600">High Priority</p>
            <p className="text-3xl font-bold text-red-600 mt-2">
              {summary.by_priority?.high?.count || 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {formatCurrency(summary.by_priority?.high?.savings || 0)} savings
            </p>
          </div>
          <div className="card">
            <p className="text-sm font-medium text-gray-600">Medium Priority</p>
            <p className="text-3xl font-bold text-yellow-600 mt-2">
              {summary.by_priority?.medium?.count || 0}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {formatCurrency(summary.by_priority?.medium?.savings || 0)} savings
            </p>
          </div>
        </div>
      )}

      {/* Recommendations List */}
      {recommendations?.length === 0 ? (
        <div className="card text-center py-12">
          <Lightbulb className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Recommendations Yet</h3>
          <p className="text-gray-600 mb-6">Generate recommendations to discover cost-saving opportunities</p>
          <button
            onClick={() => generateMutation.mutate()}
            disabled={generateMutation.isPending}
            className="btn-primary"
          >
            <Lightbulb className="h-5 w-5 mr-2" />
            Generate Recommendations
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {recommendations?.map((rec) => (
            <div key={rec.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <span className={`inline-block px-2 py-1 text-xs font-semibold rounded ${getPriorityColor(rec.priority)}`}>
                      {rec.priority?.toUpperCase()}
                    </span>
                    <span className="inline-block px-2 py-1 text-xs font-semibold rounded bg-blue-100 text-blue-800">
                      {rec.type}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{rec.title}</h3>
                  <p className="text-gray-600 mb-3">{rec.description}</p>
                  
                  <div className="flex items-center space-x-6">
                    <div>
                      <p className="text-sm text-gray-500">Potential Savings</p>
                      <p className="text-xl font-bold text-green-600">
                        {formatCurrency(rec.potential_savings)}
                        <span className="text-sm text-gray-500 font-normal">/month</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Action</p>
                      <p className="text-sm font-medium text-gray-900 capitalize">{rec.action}</p>
                    </div>
                  </div>
                </div>

                <div className="flex space-x-2 ml-4">
                  <button
                    onClick={() => applyMutation.mutate(rec.id)}
                    disabled={applyMutation.isPending}
                    className="btn-primary"
                    title="Apply recommendation"
                  >
                    <CheckCircle className="h-5 w-5" />
                  </button>
                  <button
                    onClick={() => dismissMutation.mutate(rec.id)}
                    disabled={dismissMutation.isPending}
                    className="btn-secondary"
                    title="Dismiss recommendation"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
