// Helper functions for working with imported data

export const getImportedData = () => {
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

export const hasImportedData = () => {
  return getImportedData() !== null
}

// Generate recommendations from imported data
export const generateRecommendationsFromImport = (data) => {
  const totalCost = data.reduce((sum, row) => sum + (row.cost || 0), 0)
  
  // Group by service to find highest costs
  const serviceMap = {}
  data.forEach(row => {
    const service = row.service || 'Unknown'
    if (!serviceMap[service]) {
      serviceMap[service] = { cost: 0, resources: [] }
    }
    serviceMap[service].cost += row.cost || 0
    serviceMap[service].resources.push(row.resource)
  })
  
  const recommendations = []
  let id = 1
  
  // Generate recommendations based on services
  Object.entries(serviceMap).forEach(([service, info]) => {
    const savingsPercent = 0.3 // 30% potential savings
    const monthlySavings = info.cost * savingsPercent
    
    recommendations.push({
      id: id++,
      title: `Optimize ${service} Usage`,
      description: `Right-size your ${service} resources to reduce costs`,
      priority: info.cost > 50 ? 'high' : info.cost > 20 ? 'medium' : 'low',
      potential_savings_monthly: monthlySavings,
      resource_type: service,
      resource_id: info.resources[0] || 'N/A',
      status: 'pending',
      impact: 'High',
      effort: 'Low',
      implementation_steps: [
        `Review ${service} resource utilization`,
        'Identify underutilized instances',
        'Right-size or terminate unused resources',
        'Monitor savings'
      ]
    })
  })
  
  // Add general recommendations
  if (totalCost > 100) {
    recommendations.push({
      id: id++,
      title: 'Consider Reserved Instances',
      description: 'Save up to 60% with 1-year or 3-year commitments for steady workloads',
      priority: 'high',
      potential_savings_monthly: totalCost * 0.4,
      resource_type: 'Compute',
      resource_id: 'All instances',
      status: 'pending',
      impact: 'High',
      effort: 'Medium',
      implementation_steps: [
        'Analyze usage patterns',
        'Calculate ROI for reserved instances',
        'Purchase reservations',
        'Track savings'
      ]
    })
  }
  
  return recommendations.sort((a, b) => b.potential_savings_monthly - a.potential_savings_monthly)
}

// Generate forecast from imported data
export const generateForecastFromImport = (data) => {
  // Sort by date
  const sorted = [...data].sort((a, b) => (a.date || '').localeCompare(b.date || ''))
  
  // Group by date
  const dateMap = {}
  sorted.forEach(row => {
    const date = row.date?.split('T')[0] || '2024-01-01'
    dateMap[date] = (dateMap[date] || 0) + (row.cost || 0)
  })
  
  const historical = Object.entries(dateMap).map(([date, cost]) => ({
    date,
    cost
  }))
  
  // Generate forecast (simple linear projection)
  const avgCost = historical.reduce((sum, item) => sum + item.cost, 0) / historical.length
  const forecast = []
  const lastDate = new Date(historical[historical.length - 1]?.date || new Date())
  
  for (let i = 1; i <= 30; i++) {
    const forecastDate = new Date(lastDate)
    forecastDate.setDate(forecastDate.getDate() + i)
    const dateStr = forecastDate.toISOString().split('T')[0]
    
    // Add some variance
    const variance = (Math.random() - 0.5) * 0.2
    const predictedCost = avgCost * (1 + variance)
    
    forecast.push({
      date: dateStr,
      predicted_cost: predictedCost,
      confidence_lower: predictedCost * 0.85,
      confidence_upper: predictedCost * 1.15
    })
  }
  
  return { historical, forecast }
}

// Generate budgets from imported data
export const generateBudgetsFromImport = (data) => {
  const totalCost = data.reduce((sum, row) => sum + (row.cost || 0), 0)
  
  // Group by provider
  const providerMap = {}
  data.forEach(row => {
    const provider = row.provider || 'Unknown'
    providerMap[provider] = (providerMap[provider] || 0) + (row.cost || 0)
  })
  
  const budgets = []
  let id = 1
  
  // Create budget for each provider
  Object.entries(providerMap).forEach(([provider, spent]) => {
    const limit = spent * 1.2 // 20% buffer
    budgets.push({
      id: id++,
      name: `${provider} Monthly Budget`,
      amount: limit,
      period: 'monthly',
      current_spending: spent,
      alert_threshold: 80,
      alert_enabled: true,
      status: spent / limit > 0.8 ? 'warning' : 'ok'
    })
  })
  
  // Add total budget
  const totalLimit = totalCost * 1.2
  budgets.push({
    id: id++,
    name: 'Total Cloud Budget',
    amount: totalLimit,
    period: 'monthly',
    current_spending: totalCost,
    alert_threshold: 80,
    alert_enabled: true,
    status: totalCost / totalLimit > 0.8 ? 'warning' : 'ok'
  })
  
  return budgets
}

// Generate automations from imported data
export const generateAutomationsFromImport = (data) => {
  const services = [...new Set(data.map(row => row.service))].filter(Boolean)
  
  const automations = [
    {
      id: 1,
      name: 'Shutdown Non-Production Instances',
      action_type: 'shutdown',
      resource_filter: {
        services: services.slice(0, 2),
        tags: { environment: 'dev' }
      },
      schedule: '0 20 * * 1-5', // 8 PM on weekdays
      is_active: true,
      last_run: new Date().toISOString(),
      next_run: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date(Date.now() - 86400000 * 30).toISOString()
    },
    {
      id: 2,
      name: 'Scale Down During Off-Peak',
      action_type: 'scale',
      resource_filter: {
        services: services.slice(0, 1),
        tags: { auto_scale: 'enabled' }
      },
      schedule: '0 22 * * *', // 10 PM daily
      is_active: true,
      last_run: new Date(Date.now() - 86400000).toISOString(),
      next_run: new Date(Date.now() + 43200000).toISOString(),
      created_at: new Date(Date.now() - 86400000 * 20).toISOString()
    },
    {
      id: 3,
      name: 'Delete Old Snapshots',
      action_type: 'delete',
      resource_filter: {
        services: ['All storage'],
        age_days: 30
      },
      schedule: '0 2 * * 0', // 2 AM on Sundays
      is_active: false,
      last_run: new Date(Date.now() - 604800000).toISOString(),
      next_run: new Date(Date.now() + 172800000).toISOString(),
      created_at: new Date(Date.now() - 86400000 * 50).toISOString()
    }
  ]
  
  return automations
}
