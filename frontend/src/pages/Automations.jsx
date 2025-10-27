import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Play, Pause, Edit2, Trash2, Zap, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { formatDate } from '../lib/utils'
import { getImportedData, generateAutomationsFromImport } from '../lib/importedData'

const ACTION_TYPES = [
  { id: 'shutdown', name: 'Shutdown', icon: '⏸️', description: 'Stop resources' },
  { id: 'scale', name: 'Scale', icon: '📊', description: 'Resize resources' },
  { id: 'delete', name: 'Delete', icon: '🗑️', description: 'Remove resources' },
]

export default function Automations() {
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingAutomation, setEditingAutomation] = useState(null)
  const [useImportedData, setUseImportedData] = useState(false)
  const [importedAutomations, setImportedAutomations] = useState(null)

  // Check for imported data on mount
  useEffect(() => {
    const imported = getImportedData()
    if (imported) {
      console.log('✅ Automations: Imported data detected', { records: imported.length })
      const generated = generateAutomationsFromImport(imported)
      setImportedAutomations(generated)
      setUseImportedData(true)
    } else {
      console.log('ℹ️ Automations: No imported data found, will use API')
    }
  }, [])

  const { data: automations, isLoading } = useQuery({
    queryKey: ['automations', useImportedData, importedAutomations],
    queryFn: async () => {
      if (useImportedData && importedAutomations) {
        console.log('📊 Automations: Using imported data', { count: importedAutomations.length })
        return importedAutomations
      }
      console.log('🌐 Automations: Fetching from API')
      const response = await api.get('/automations')
      return response.data
    }
  })

  const runMutation = useMutation({
    mutationFn: async (id) => {
      if (useImportedData) {
        // Simulate execution with imported data
        await new Promise(resolve => setTimeout(resolve, 500))
        return { success: true }
      }
      await api.post(`/automations/${id}/run`)
    },
    onSuccess: () => {
      toast.success('Automation executed successfully')
      if (!useImportedData) {
        queryClient.invalidateQueries(['automations'])
      }
    },
    onError: () => {
      toast.error('Failed to run automation')
    },
  })

  const toggleMutation = useMutation({
    mutationFn: async (id) => {
      if (useImportedData) {
        // Simulate toggle with imported data
        await new Promise(resolve => setTimeout(resolve, 300))
        const automation = importedAutomations.find(a => a.id === id)
        if (automation) {
          automation.is_active = !automation.is_active
          setImportedAutomations([...importedAutomations])
        }
        return { success: true }
      }
      await api.post(`/automations/${id}/toggle`)
    },
    onSuccess: () => {
      toast.success('Automation status updated')
      if (!useImportedData) {
        queryClient.invalidateQueries(['automations'])
      }
    },
    onError: () => {
      toast.error('Failed to update automation')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      if (useImportedData) {
        // Simulate deletion with imported data
        await new Promise(resolve => setTimeout(resolve, 300))
        const filtered = importedAutomations.filter(a => a.id !== id)
        setImportedAutomations(filtered)
        return { success: true }
      }
      await api.delete(`/automations/${id}`)
    },
    onSuccess: () => {
      toast.success('Automation deleted')
      if (!useImportedData) {
        queryClient.invalidateQueries(['automations'])
      }
    },
    onError: () => {
      toast.error('Failed to delete automation')
    },
  })

  const handleEdit = (automation) => {
    setEditingAutomation(automation)
    setShowModal(true)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {useImportedData && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <Upload className="h-5 w-5 text-blue-600 mr-2" />
            <span className="text-sm font-medium text-blue-900">Using Imported Data - Showing sample automations based on your imported services</span>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Automations</h1>
          <p className="text-gray-600 mt-1">Configure one-click and scheduled resource management</p>
        </div>
        <button
          onClick={() => {
            setEditingAutomation(null)
            setShowModal(true)
          }}
          className="btn-primary"
        >
          <Plus className="h-5 w-5 mr-2" />
          Create Automation
        </button>
      </div>

      {automations?.length === 0 ? (
        <div className="card text-center py-12">
          <Zap className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Automations</h3>
          <p className="text-gray-600 mb-6">Create your first automation to save time and reduce costs</p>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create Automation
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {automations?.map((automation) => (
            <div key={automation.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{automation.name}</h3>
                    <span className={`inline-block px-2 py-1 text-xs font-semibold rounded ${
                      automation.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {automation.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl">
                      {ACTION_TYPES.find(a => a.id === automation.action_type)?.icon || '⚡'}
                    </span>
                    <span className="text-sm text-gray-600 capitalize">{automation.action_type}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                {automation.schedule && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Schedule:</span>
                    <span className="text-gray-900 font-mono text-xs">{automation.schedule}</span>
                  </div>
                )}
                {automation.last_run && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Last Run:</span>
                    <span className="text-gray-900">{formatDate(automation.last_run)}</span>
                  </div>
                )}
                {automation.next_run && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Next Run:</span>
                    <span className="text-gray-900">{formatDate(automation.next_run)}</span>
                  </div>
                )}
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => runMutation.mutate(automation.id)}
                  disabled={runMutation.isPending || !automation.is_active}
                  className="btn-secondary flex-1"
                  title="Run now"
                >
                  <Play className="h-4 w-4 mr-2" />
                  Run
                </button>
                <button
                  onClick={() => toggleMutation.mutate(automation.id)}
                  disabled={toggleMutation.isPending}
                  className="btn-secondary"
                  title={automation.is_active ? 'Pause' : 'Activate'}
                >
                  {automation.is_active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => handleEdit(automation)}
                  className="btn-secondary"
                  title="Edit"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this automation?')) {
                      deleteMutation.mutate(automation.id)
                    }
                  }}
                  className="btn-danger"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <AutomationModal
          automation={editingAutomation}
          useImportedData={useImportedData}
          importedAutomations={importedAutomations}
          setImportedAutomations={setImportedAutomations}
          onClose={() => {
            setShowModal(false)
            setEditingAutomation(null)
          }}
          onSuccess={() => {
            setShowModal(false)
            setEditingAutomation(null)
            // Always invalidate to trigger re-render
            queryClient.invalidateQueries(['automations'])
          }}
        />
      )}
    </div>
  )
}

function AutomationModal({ automation, useImportedData, importedAutomations, setImportedAutomations, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: automation?.name || '',
    action_type: automation?.action_type || 'shutdown',
    resource_filter: automation?.resource_filter || {},
    schedule: automation?.schedule || '',
  })

  const mutation = useMutation({
    mutationFn: async (data) => {
      console.log('💾 Saving automation:', { useImportedData, automation, data })
      
      if (useImportedData) {
        // Handle imported data mode
        await new Promise(resolve => setTimeout(resolve, 300))
        if (automation) {
          // Update existing automation
          console.log('📝 Updating automation in imported data', { id: automation.id })
          const updated = importedAutomations.map(a => 
            a.id === automation.id ? { ...a, ...data } : a
          )
          setImportedAutomations(updated)
          console.log('✅ Automation updated locally')
        } else {
          // Create new automation
          console.log('➕ Creating new automation in imported data')
          const newAutomation = {
            id: Date.now(),
            ...data,
            is_active: true,
            last_run: null,
            next_run: new Date(Date.now() + 86400000).toISOString(),
            created_at: new Date().toISOString()
          }
          setImportedAutomations([...importedAutomations, newAutomation])
          console.log('✅ Automation created locally', newAutomation)
        }
        return { success: true }
      }
      
      // API mode
      console.log('🌐 Calling API to save automation')
      if (automation) {
        const response = await api.put(`/automations/${automation.id}`, data)
        return response.data
      } else {
        const response = await api.post('/automations', data)
        return response.data
      }
    },
    onSuccess: () => {
      console.log('✅ Mutation success')
      toast.success(automation ? 'Automation updated' : 'Automation created')
      onSuccess()
    },
    onError: (error) => {
      console.error('❌ Mutation error:', error)
      toast.error('Failed to save automation')
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    mutation.mutate(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          {automation ? 'Edit Automation' : 'Create Automation'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Automation Name</label>
            <input
              type="text"
              required
              className="input"
              placeholder="Stop dev instances"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Action Type</label>
            <select
              className="input"
              value={formData.action_type}
              onChange={(e) => setFormData({ ...formData, action_type: e.target.value })}
            >
              {ACTION_TYPES.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.icon} {type.name} - {type.description}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Schedule (Optional)</label>
            <input
              type="text"
              className="input"
              placeholder="0 18 * * * (Cron expression)"
              value={formData.schedule}
              onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
            />
            <p className="text-xs text-gray-500 mt-1">
              Leave empty for one-click execution. Use cron format for scheduled runs.
            </p>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-800">
              <strong>Note:</strong> Resource filters can be configured after creation. 
              The automation will apply to resources matching your criteria.
            </p>
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="btn-primary flex-1"
            >
              {mutation.isPending ? 'Saving...' : automation ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
