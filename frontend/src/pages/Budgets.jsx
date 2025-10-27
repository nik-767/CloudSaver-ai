import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Edit2, Trash2, Wallet, AlertTriangle, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { formatCurrency } from '../lib/utils'
import { getImportedData, generateBudgetsFromImport } from '../lib/importedData'

export default function Budgets() {
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingBudget, setEditingBudget] = useState(null)
  const [useImportedData, setUseImportedData] = useState(false)
  const [importedBudgets, setImportedBudgets] = useState(null)

  // Check for imported data on mount
  useEffect(() => {
    const imported = getImportedData()
    if (imported) {
      const generated = generateBudgetsFromImport(imported)
      setImportedBudgets(generated)
      setUseImportedData(true)
    }
  }, [])

  const { data: budgets, isLoading } = useQuery({
    queryKey: ['budgets', useImportedData],
    queryFn: async () => {
      if (useImportedData && importedBudgets) {
        return importedBudgets
      }
      const response = await api.get('/budgets')
      return response.data
    },
    enabled: !useImportedData,
    initialData: useImportedData ? importedBudgets : undefined
  })

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/budgets/${id}`)
    },
    onSuccess: () => {
      toast.success('Budget deleted')
      queryClient.invalidateQueries(['budgets'])
    },
    onError: () => {
      toast.error('Failed to delete budget')
    },
  })

  const handleEdit = (budget) => {
    setEditingBudget(budget)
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Budget Management</h1>
          <p className="text-gray-600 mt-1">Set spending limits and receive alerts</p>
        </div>
        {useImportedData && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
            <Upload className="h-4 w-4 mr-1" />
            Using Imported Data
          </span>
        )}
        <button
          onClick={() => {
            setEditingBudget(null)
            setShowModal(true)
          }}
          className="btn-primary"
        >
          <Plus className="h-5 w-5 mr-2" />
          Create Budget
        </button>
      </div>

      {budgets?.length === 0 ? (
        <div className="card text-center py-12">
          <Wallet className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Budgets Set</h3>
          <p className="text-gray-600 mb-6">Create your first budget to track spending and get alerts</p>
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create Your First Budget
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {budgets?.map((budget) => (
            <BudgetCard
              key={budget.id}
              budget={budget}
              onEdit={() => handleEdit(budget)}
              onDelete={() => {
                if (confirm('Are you sure you want to delete this budget?')) {
                  deleteMutation.mutate(budget.id)
                }
              }}
            />
          ))}
        </div>
      )}

      {showModal && (
        <BudgetModal
          budget={editingBudget}
          onClose={() => {
            setShowModal(false)
            setEditingBudget(null)
          }}
          onSuccess={() => {
            setShowModal(false)
            setEditingBudget(null)
            queryClient.invalidateQueries(['budgets'])
          }}
        />
      )}
    </div>
  )
}

function BudgetCard({ budget, onEdit, onDelete }) {
  const { data: alerts } = useQuery({
    queryKey: ['budget-alerts', budget.id],
    queryFn: async () => {
      const response = await api.get(`/budgets/${budget.id}/alerts`)
      return response.data
    },
  })

  // Mock current spend calculation
  const currentSpend = budget.amount * 0.65 // 65% of budget for demo
  const percentage = (currentSpend / budget.amount) * 100

  return (
    <div className="card">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-gray-900">{budget.name}</h3>
          <p className="text-sm text-gray-500 capitalize">{budget.period}</p>
        </div>
        <div className="flex space-x-2">
          <button onClick={onEdit} className="text-gray-400 hover:text-gray-600">
            <Edit2 className="h-4 w-4" />
          </button>
          <button onClick={onDelete} className="text-gray-400 hover:text-red-600">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-gray-600">Budget</span>
          <span className="font-semibold">{formatCurrency(budget.amount)}</span>
        </div>
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-gray-600">Current Spend</span>
          <span className="font-semibold">{formatCurrency(currentSpend)}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
          <div
            className={`h-2 rounded-full transition-all ${
              percentage >= 90 ? 'bg-red-500' :
              percentage >= budget.alert_threshold ? 'bg-yellow-500' :
              'bg-green-500'
            }`}
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>
        <p className="text-xs text-gray-500">
          {percentage.toFixed(1)}% of budget used
        </p>
      </div>

      {alerts && alerts.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-start">
            <AlertTriangle className="h-4 w-4 text-yellow-600 mr-2 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-800">Recent Alert</p>
              <p className="text-xs text-yellow-700 mt-1">{alerts[0].message}</p>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 pt-4 border-t border-gray-200 text-sm text-gray-600">
        <p>Alert at {budget.alert_threshold}% of budget</p>
      </div>
    </div>
  )
}

function BudgetModal({ budget, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: budget?.name || '',
    amount: budget?.amount || '',
    period: budget?.period || 'monthly',
    alert_threshold: budget?.alert_threshold || 80,
  })

  const mutation = useMutation({
    mutationFn: async (data) => {
      if (budget) {
        await api.put(`/budgets/${budget.id}`, data)
      } else {
        await api.post('/budgets', data)
      }
    },
    onSuccess: () => {
      toast.success(budget ? 'Budget updated' : 'Budget created')
      onSuccess()
    },
    onError: () => {
      toast.error('Failed to save budget')
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    mutation.mutate({
      ...formData,
      amount: parseFloat(formData.amount),
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          {budget ? 'Edit Budget' : 'Create Budget'}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Budget Name</label>
            <input
              type="text"
              required
              className="input"
              placeholder="Production Environment"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Budget Amount ($)</label>
            <input
              type="number"
              required
              min="0"
              step="0.01"
              className="input"
              placeholder="1000.00"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Period</label>
            <select
              className="input"
              value={formData.period}
              onChange={(e) => setFormData({ ...formData, period: e.target.value })}
            >
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div>
            <label className="label">Alert Threshold (%)</label>
            <input
              type="number"
              required
              min="1"
              max="100"
              className="input"
              value={formData.alert_threshold}
              onChange={(e) => setFormData({ ...formData, alert_threshold: parseFloat(e.target.value) })}
            />
            <p className="text-xs text-gray-500 mt-1">
              Receive an alert when spending reaches this percentage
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
              {mutation.isPending ? 'Saving...' : budget ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
