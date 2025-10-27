import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(num)
}

export function formatDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(date))
}

export function formatPercent(value) {
  return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`
}

export function getProviderColor(provider) {
  const colors = {
    aws: 'bg-orange-100 text-orange-800',
    azure: 'bg-blue-100 text-blue-800',
    gcp: 'bg-red-100 text-red-800',
    render: 'bg-purple-100 text-purple-800',
    netlify: 'bg-teal-100 text-teal-800',
  }
  return colors[provider.toLowerCase()] || 'bg-gray-100 text-gray-800'
}

export function getPriorityColor(priority) {
  const colors = {
    high: 'bg-red-100 text-red-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-green-100 text-green-800',
  }
  return colors[priority.toLowerCase()] || 'bg-gray-100 text-gray-800'
}
