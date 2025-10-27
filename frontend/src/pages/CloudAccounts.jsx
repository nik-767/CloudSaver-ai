import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, RefreshCw, Cloud } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../lib/api'
import { formatDate, getProviderColor } from '../lib/utils'

const PROVIDERS = [
  { id: 'aws', name: 'Amazon Web Services (AWS)' },
  { id: 'azure', name: 'Microsoft Azure' },
  { id: 'gcp', name: 'Google Cloud Platform (GCP)' },
  { id: 'render', name: 'Render' },
  { id: 'netlify', name: 'Netlify' },
]

export default function CloudAccounts() {
  const queryClient = useQueryClient()
  const [showAddModal, setShowAddModal] = useState(false)

  const { data: accounts, isLoading } = useQuery({
    queryKey: ['cloud-accounts'],
    queryFn: async () => {
      const response = await api.get('/cloud-accounts')
      return response.data
    },
  })

  const syncMutation = useMutation({
    mutationFn: async (accountId) => {
      await api.post(`/cloud-accounts/${accountId}/sync`)
    },
    onSuccess: () => {
      toast.success('Sync started successfully')
      queryClient.invalidateQueries(['cloud-accounts'])
    },
    onError: () => {
      toast.error('Failed to start sync')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (accountId) => {
      await api.delete(`/cloud-accounts/${accountId}`)
    },
    onSuccess: () => {
      toast.success('Cloud account deleted')
      queryClient.invalidateQueries(['cloud-accounts'])
    },
    onError: () => {
      toast.error('Failed to delete account')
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
          <h1 className="text-3xl font-bold text-gray-900">Cloud Accounts</h1>
          <p className="text-gray-600 mt-1">Connect and manage your cloud provider accounts</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Account
        </button>
      </div>

      {accounts?.length === 0 ? (
        <div className="card text-center py-12">
          <Cloud className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Cloud Accounts</h3>
          <p className="text-gray-600 mb-6">Connect your first cloud account to start tracking costs</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary"
          >
            <Plus className="h-5 w-5 mr-2" />
            Add Your First Account
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {accounts?.map((account) => (
            <div key={account.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <span className={`inline-block px-2 py-1 text-xs font-semibold rounded ${getProviderColor(account.provider)}`}>
                    {account.provider.toUpperCase()}
                  </span>
                  <h3 className="text-lg font-semibold text-gray-900 mt-2">{account.account_name}</h3>
                  {account.account_id && (
                    <p className="text-sm text-gray-500">{account.account_id}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Status:</span>
                  <span className={`font-medium ${account.is_active ? 'text-green-600' : 'text-red-600'}`}>
                    {account.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                {account.last_sync && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Last Sync:</span>
                    <span className="text-gray-900">{formatDate(account.last_sync)}</span>
                  </div>
                )}
              </div>

              <div className="flex space-x-2">
                <button
                  onClick={() => syncMutation.mutate(account.id)}
                  disabled={syncMutation.isPending}
                  className="btn-secondary flex-1"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                  Sync
                </button>
                <button
                  onClick={() => {
                    if (confirm('Are you sure you want to delete this account?')) {
                      deleteMutation.mutate(account.id)
                    }
                  }}
                  className="btn-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAddModal && (
        <AddAccountModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false)
            queryClient.invalidateQueries(['cloud-accounts'])
          }}
        />
      )}
    </div>
  )
}

function AddAccountModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    provider: 'aws',
    account_name: '',
    account_id: '',
    credentials: {},
  })

  const createMutation = useMutation({
    mutationFn: async (data) => {
      await api.post('/cloud-accounts', data)
    },
    onSuccess: () => {
      toast.success('Cloud account added successfully')
      onSuccess()
    },
    onError: (error) => {
      toast.error(error.response?.data?.detail || 'Failed to add account')
    },
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    createMutation.mutate(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Add Cloud Account</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Provider</label>
            <select
              className="input"
              value={formData.provider}
              onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
            >
              {PROVIDERS.map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Account Name</label>
            <input
              type="text"
              required
              className="input"
              placeholder="My Production Account"
              value={formData.account_name}
              onChange={(e) => setFormData({ ...formData, account_name: e.target.value })}
            />
          </div>

          <div>
            <label className="label">Account ID (Optional)</label>
            <input
              type="text"
              className="input"
              placeholder="123456789012"
              value={formData.account_id}
              onChange={(e) => setFormData({ ...formData, account_id: e.target.value })}
            />
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-800">
              <strong>Note:</strong> For demo purposes, you can add accounts without credentials. 
              In production, you would provide API keys and credentials here.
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
              disabled={createMutation.isPending}
              className="btn-primary flex-1"
            >
              {createMutation.isPending ? 'Adding...' : 'Add Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
