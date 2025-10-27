// Simple mock backend for testing frontend
const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Mock data
const mockUser = {
  id: 1,
  username: 'demo',
  email: 'demo@cloudsaver.ai',
  full_name: 'Demo User',
  is_active: true,
  is_admin: false
};

// Auth endpoints
app.post('/api/auth/login', (req, res) => {
  res.json({
    access_token: 'mock-jwt-token-' + Date.now(),
    token_type: 'bearer'
  });
});

app.post('/api/auth/register', (req, res) => {
  res.json(mockUser);
});

app.get('/api/auth/me', (req, res) => {
  res.json(mockUser);
});

// Dashboard endpoints
app.get('/api/dashboard/stats', (req, res) => {
  res.json({
    total_cost_current_month: 4567.89,
    total_cost_last_month: 4123.45,
    cost_change_percentage: 10.8,
    active_resources: 42,
    idle_resources: 8,
    total_savings_potential: 1234.56,
    top_services: [
      { name: 'EC2', cost: 1500 },
      { name: 'RDS', cost: 800 },
      { name: 'S3', cost: 400 },
    ],
    cost_by_region: [
      { name: 'us-east-1', cost: 2000 },
      { name: 'us-west-2', cost: 1500 },
    ],
    cost_by_project: [
      { name: 'Production', cost: 3000 },
      { name: 'Staging', cost: 1000 },
    ]
  });
});

app.get('/api/dashboard/cost-trend', (req, res) => {
  const data = [];
  for (let i = 30; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    data.push({
      date: date.toISOString(),
      cost: 100 + Math.random() * 100
    });
  }
  res.json(data);
});

app.get('/api/dashboard/service-breakdown', (req, res) => {
  res.json([
    { provider: 'aws', service: 'EC2', cost: 1500 },
    { provider: 'aws', service: 'RDS', cost: 800 },
    { provider: 'azure', service: 'Virtual Machines', cost: 600 },
  ]);
});

// Cloud accounts
app.get('/api/cloud-accounts', (req, res) => {
  res.json([
    {
      id: 1,
      provider: 'aws',
      account_name: 'Production AWS',
      account_id: 'aws-123456789',
      is_active: true,
      last_sync: new Date(Date.now() - 3600000).toISOString(),
      created_at: new Date(Date.now() - 86400000 * 30).toISOString(),
      monthly_cost: 3200.50,
      resources_count: 28
    },
    {
      id: 2,
      provider: 'azure',
      account_name: 'Azure Development',
      account_id: 'azure-sub-456',
      is_active: true,
      last_sync: new Date(Date.now() - 7200000).toISOString(),
      created_at: new Date(Date.now() - 86400000 * 45).toISOString(),
      monthly_cost: 1150.75,
      resources_count: 14
    },
    {
      id: 3,
      provider: 'gcp',
      account_name: 'GCP Analytics',
      account_id: 'gcp-project-789',
      is_active: true,
      last_sync: new Date(Date.now() - 1800000).toISOString(),
      created_at: new Date(Date.now() - 86400000 * 60).toISOString(),
      monthly_cost: 217.64,
      resources_count: 8
    }
  ]);
});

app.post('/api/cloud-accounts', (req, res) => {
  res.json({
    id: 4,
    ...req.body,
    is_active: true,
    created_at: new Date().toISOString(),
    monthly_cost: 0,
    resources_count: 0
  });
});

// Recommendations
app.get('/api/recommendations', (req, res) => {
  res.json([
    {
      id: 1,
      type: 'idle',
      title: 'Shutdown Idle EC2 Instance',
      description: 'EC2 instance i-0abc123 in us-east-1 has been running at <5% CPU for 14 days',
      potential_savings: 144.50,
      priority: 'high',
      action: 'shutdown',
      resource: {
        id: 'i-0abc123',
        type: 'EC2',
        name: 'web-server-backup',
        provider: 'aws'
      },
      is_applied: false,
      is_dismissed: false,
      created_at: new Date(Date.now() - 86400000 * 2).toISOString()
    },
    {
      id: 2,
      type: 'underutilized',
      title: 'Downsize RDS Instance',
      description: 'RDS instance db-prod-01 utilization is consistently below 30%. Consider downsizing from db.m5.xlarge to db.m5.large',
      potential_savings: 380.00,
      priority: 'high',
      action: 'downsize',
      resource: {
        id: 'db-prod-01',
        type: 'RDS',
        name: 'production-database',
        provider: 'aws'
      },
      is_applied: false,
      is_dismissed: false,
      created_at: new Date(Date.now() - 86400000 * 3).toISOString()
    },
    {
      id: 3,
      type: 'reserved_instance',
      title: 'Use Reserved Instances',
      description: '5 EC2 instances have been running continuously for 90+ days. Save 35% with 1-year reserved instances',
      potential_savings: 520.00,
      priority: 'medium',
      action: 'purchase_reserved',
      resource: {
        id: 'multi-instances',
        type: 'EC2',
        name: 'multiple-instances',
        provider: 'aws'
      },
      is_applied: false,
      is_dismissed: false,
      created_at: new Date(Date.now() - 86400000 * 5).toISOString()
    },
    {
      id: 4,
      type: 'storage',
      title: 'Move S3 Data to Glacier',
      description: '340GB of S3 data hasn\'t been accessed in 90 days. Move to Glacier for 80% cost reduction',
      potential_savings: 68.00,
      priority: 'medium',
      action: 'migrate_storage',
      resource: {
        id: 's3-old-backups',
        type: 'S3',
        name: 'backup-bucket-2023',
        provider: 'aws'
      },
      is_applied: false,
      is_dismissed: false,
      created_at: new Date(Date.now() - 86400000 * 1).toISOString()
    },
    {
      id: 5,
      type: 'orphaned',
      title: 'Delete Orphaned EBS Volume',
      description: 'Unattached EBS volume vol-xyz123 has been detached for 30+ days',
      potential_savings: 24.00,
      priority: 'low',
      action: 'delete',
      resource: {
        id: 'vol-xyz123',
        type: 'EBS',
        name: 'detached-volume',
        provider: 'aws'
      },
      is_applied: false,
      is_dismissed: false,
      created_at: new Date(Date.now() - 86400000 * 7).toISOString()
    },
    {
      id: 6,
      type: 'rightsizing',
      title: 'Rightsize Azure VM',
      description: 'Azure VM "dev-machine-01" consistently uses only 15% of allocated memory. Downsize to save costs',
      potential_savings: 92.00,
      priority: 'medium',
      action: 'downsize',
      resource: {
        id: 'vm-dev-01',
        type: 'VM',
        name: 'dev-machine-01',
        provider: 'azure'
      },
      is_applied: false,
      is_dismissed: false,
      created_at: new Date(Date.now() - 86400000 * 4).toISOString()
    }
  ]);
});

app.get('/api/recommendations/summary', (req, res) => {
  res.json({
    total_recommendations: 6,
    total_savings_potential: 1228.50,
    by_priority: {
      high: 2,
      medium: 3,
      low: 1
    },
    by_type: {
      idle: 1,
      underutilized: 1,
      reserved_instance: 1,
      storage: 1,
      orphaned: 1,
      rightsizing: 1
    }
  });
});

app.post('/api/recommendations/generate', (req, res) => {
  res.json({ 
    message: 'Successfully generated 6 new recommendations',
    count: 6,
    total_savings: 1228.50
  });
});

// Forecasts
app.get('/api/forecasts/chart', (req, res) => {
  // Generate 30 days of historical data
  const historical = [];
  for (let i = 30; i >= 1; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    historical.push({
      date: date.toISOString().split('T')[0],
      cost: 120 + Math.random() * 80 + Math.sin(i / 7) * 20
    });
  }
  
  // Generate 30 days of forecast data
  const forecast = [];
  const lastCost = historical[historical.length - 1].cost;
  for (let i = 1; i <= 30; i++) {
    const date = new Date();
    date.setDate(date.getDate() + i);
    const predictedCost = lastCost + (i * 2) + Math.sin(i / 7) * 15;
    forecast.push({
      date: date.toISOString().split('T')[0],
      predicted_cost: predictedCost,
      confidence_lower: predictedCost * 0.9,
      confidence_upper: predictedCost * 1.1
    });
  }
  
  res.json({ historical, forecast });
});

app.post('/api/forecasts/generate', (req, res) => {
  res.json({ 
    message: 'Forecasts generated successfully',
    forecast_days: 30,
    predicted_next_month: 5234.67
  });
});

// Budgets
app.get('/api/budgets', (req, res) => {
  res.json([
    {
      id: 1,
      name: 'Monthly AWS Budget',
      amount: 5000.00,
      period: 'monthly',
      current_spend: 4567.89,
      alert_threshold: 80,
      is_active: true,
      status: 'warning',
      percentage_used: 91.4,
      created_at: new Date(Date.now() - 86400000 * 60).toISOString()
    },
    {
      id: 2,
      name: 'Azure Development',
      amount: 1500.00,
      period: 'monthly',
      current_spend: 1150.75,
      alert_threshold: 85,
      is_active: true,
      status: 'on_track',
      percentage_used: 76.7,
      created_at: new Date(Date.now() - 86400000 * 45).toISOString()
    },
    {
      id: 3,
      name: 'Q4 Total Budget',
      amount: 18000.00,
      period: 'quarterly',
      current_spend: 12456.78,
      alert_threshold: 75,
      is_active: true,
      status: 'on_track',
      percentage_used: 69.2,
      created_at: new Date(Date.now() - 86400000 * 80).toISOString()
    }
  ]);
});

app.post('/api/budgets', (req, res) => {
  res.json({ 
    id: Date.now(), 
    ...req.body, 
    current_spend: 0,
    percentage_used: 0,
    status: 'on_track',
    created_at: new Date().toISOString() 
  });
});

// Automations
app.get('/api/automations', (req, res) => {
  res.json([
    {
      id: 1,
      name: 'Shutdown Dev Instances - Weekends',
      action_type: 'shutdown',
      resource_filter: {
        provider: 'aws',
        tags: { environment: 'development' },
        type: 'EC2'
      },
      schedule: '0 20 * * 5', // Every Friday at 8 PM
      is_active: true,
      last_run: new Date(Date.now() - 86400000 * 2).toISOString(),
      next_run: new Date(Date.now() + 86400000 * 5).toISOString(),
      estimated_savings: 320.00,
      created_at: new Date(Date.now() - 86400000 * 30).toISOString()
    },
    {
      id: 2,
      name: 'Scale Down - Off-Peak Hours',
      action_type: 'scale',
      resource_filter: {
        provider: 'aws',
        service: 'RDS',
        tags: { auto_scale: 'enabled' }
      },
      schedule: '0 22 * * *', // Every day at 10 PM
      is_active: true,
      last_run: new Date(Date.now() - 3600000).toISOString(),
      next_run: new Date(Date.now() + 86400000 - 3600000).toISOString(),
      estimated_savings: 180.00,
      created_at: new Date(Date.now() - 86400000 * 20).toISOString()
    },
    {
      id: 3,
      name: 'Delete Old Snapshots',
      action_type: 'delete',
      resource_filter: {
        provider: 'aws',
        type: 'snapshot',
        age_days: 90
      },
      schedule: '0 2 1 * *', // First day of month at 2 AM
      is_active: true,
      last_run: new Date(Date.now() - 86400000 * 15).toISOString(),
      next_run: new Date(Date.now() + 86400000 * 15).toISOString(),
      estimated_savings: 45.00,
      created_at: new Date(Date.now() - 86400000 * 50).toISOString()
    }
  ]);
});

app.post('/api/automations', (req, res) => {
  res.json({ 
    id: Date.now(), 
    ...req.body, 
    last_run: null,
    next_run: new Date(Date.now() + 86400000).toISOString(),
    created_at: new Date().toISOString() 
  });
});

// Simulator
app.post('/api/simulator/what-if', (req, res) => {
  res.json({
    current_cost: 5000,
    projected_cost: 3500,
    savings: 1500,
    savings_percentage: 30,
    details: { scenario: req.body.scenario }
  });
});

// AI Insights endpoints (NVIDIA-powered)
app.get('/api/ai-insights/status', (req, res) => {
  res.json({
    nvidia_api_configured: true,
    features_available: {
      cost_analysis: true,
      anomaly_detection: true,
      enhanced_recommendations: true,
      natural_language_queries: true
    },
    message: 'NVIDIA AI features are enabled'
  });
});

app.get('/api/ai-insights/cost-analysis', (req, res) => {
  res.json({
    insights: `Your costs increased by 10.8% this month, primarily driven by EC2 instances in us-east-1. 

Key findings:
• Three m5.large instances are running at less than 5% CPU utilization - consider shutting them down for $450/month in savings
• RDS database shows consistent usage patterns - excellent candidate for reserved instances (35% discount)
• S3 storage has grown 40% but access patterns show 60% of data hasn't been accessed in 90 days - move to Glacier for 80% cost reduction

Immediate action: Shut down idle EC2 instances to save $450/month with zero impact on operations.`,
    cost_data: {
      current_cost: 4567.89,
      last_month_cost: 4123.45,
      change_percentage: 10.8,
      top_services: ['EC2', 'RDS', 'S3', 'Lambda', 'CloudFront']
    },
    ai_powered: true,
    model: 'NVIDIA LLM (meta/llama-3.1-70b-instruct)'
  });
});

app.get('/api/ai-insights/anomaly-detection', (req, res) => {
  res.json({
    anomalies_found: 2,
    anomalies: [
      {
        day: 15,
        value: 850.00,
        deviation: 2.8,
        severity: 'high',
        explanation: 'Cost spike detected on day 15 - investigation shows new m5.xlarge instances deployed'
      },
      {
        day: 22,
        value: 720.00,
        deviation: 2.1,
        severity: 'medium',
        explanation: 'Unusual S3 data transfer costs - possibly related to data migration'
      }
    ],
    baseline_mean: 152.50,
    baseline_std: 45.30,
    period_days: 30,
    ai_powered: true
  });
});

app.post('/api/ai-insights/ask', (req, res) => {
  const query = req.query.query || req.body.query || 'default';
  
  let answer = '';
  
  if (query.toLowerCase().includes('increase') || query.toLowerCase().includes('spike')) {
    answer = 'Your costs increased primarily due to three factors: 1) New EC2 instances deployed in us-east-1 (40% of increase), 2) Increased RDS database usage during peak hours, and 3) Higher data transfer costs from S3. The good news is that 65% of this increase can be optimized by implementing the recommendations I\'ve identified.';
  } else if (query.toLowerCase().includes('save') || query.toLowerCase().includes('reduce')) {
    answer = 'Based on my analysis, you can save approximately $1,234/month through these actions: Shut down 3 idle EC2 instances ($450), downsize 2 underutilized RDS databases ($380), move cold S3 data to Glacier ($280), and purchase reserved instances for steady-state workloads ($124). Start with the idle instances for immediate impact with zero risk.';
  } else if (query.toLowerCase().includes('reserved')) {
    answer = 'Yes, reserved instances are highly recommended for your workload. You have 5 EC2 instances and 2 RDS databases that have been running continuously for 90+ days. By committing to 1-year reserved instances, you\'ll save 35-40% on these resources, totaling approximately $3,600 annually. The breakeven point is 8 months, so you\'ll see positive ROI even if you only use them for the remainder of the year.';
  } else {
    answer = 'Based on your current cloud usage patterns, I recommend focusing on three areas: 1) Resource rightsizing - you have several oversized instances, 2) Implementing auto-scaling for variable workloads, and 3) Using reserved instances for steady-state resources. These changes can reduce your monthly bill by 20-40% while maintaining or improving performance.';
  }
  
  res.json({
    query: query,
    answer: answer,
    context: {
      current_month_cost: 4567.89,
      top_services: [
        { service: 'EC2', cost: 1500 },
        { service: 'RDS', cost: 800 },
        { service: 'S3', cost: 400 }
      ],
      active_recommendations: 15,
      cloud_accounts: 1
    },
    ai_powered: true,
    model: 'NVIDIA LLM (meta/llama-3.1-70b-instruct)'
  });
});

app.post('/api/ai-insights/enhance-recommendation/:id', (req, res) => {
  res.json({
    original_description: 'This EC2 instance is idle and consuming resources.',
    enhanced_description: `This m5.large EC2 instance (i-0abc123def) has been running continuously for 14 days with an average CPU utilization of only 2.3%. 

Why this matters: You're paying $72/month for a resource that's essentially unused, representing pure waste.

Implementation steps:
1. Verify no critical processes are running (check CloudWatch logs)
2. Create an AMI snapshot for backup (5 minutes)
3. Stop the instance (not terminate, so you can restart if needed)
4. Monitor for 48 hours to ensure no downstream impacts
5. If no issues, terminate the instance after 1 week

Risk assessment: Very low - the instance shows no significant activity and has no dependent services attached.

Estimated time: 15 minutes total effort
Monthly savings: $72 (100% of instance cost)`,
    ai_powered: true,
    model: 'NVIDIA LLM (meta/llama-3.1-70b-instruct)'
  });
});

// Chat endpoint
app.post('/api/chat', (req, res) => {
  const message = req.body.message || '';
  const messageLower = message.toLowerCase();
  
  let response = '';
  
  // Check for off-topic questions
  const offTopicKeywords = ['weather', 'sports', 'cricket', 'football', 'movie', 'music', 'recipe', 'game', 'politics', 'news', 'joke', 'story'];
  if (offTopicKeywords.some(keyword => messageLower.includes(keyword))) {
    response = "I'm only programmed to assist with cloud billing and service-related questions. Please ask something related to your bills, usage, or cloud services.";
  }
  // AWS questions
  else if (messageLower.includes('aws') && (messageLower.includes('high') || messageLower.includes('expensive') || messageLower.includes('spike'))) {
    response = `Based on your current AWS usage, here are the main cost drivers:

**EC2 Instances** ($1,500/month)
- You have 8 running instances
- 3 of them show <5% utilization (idle)
- Shutting down idle instances saves $450/month

**RDS Database** ($800/month)
- db.m5.xlarge running at 28% utilization
- Downsize to db.m5.large for $380/month savings

**S3 Storage** ($400/month)
- 340GB hasn't been accessed in 90+ days
- Move to Glacier for 80% cost reduction ($280 savings)

**Quick wins:**
✓ Stop idle EC2 instances → Save $450/month
✓ Set up billing alerts to catch spikes early
✓ Enable auto-scaling for variable workloads

Would you like details on any of these recommendations?`;
  }
  // Cost reduction questions
  else if (messageLower.includes('save') || messageLower.includes('reduce') || messageLower.includes('optimize') || messageLower.includes('lower')) {
    response = `Here are proven ways to reduce your cloud costs:

**Immediate Actions** (No risk)
1. **Delete idle resources** - $450/month savings
   - 3 EC2 instances at <5% CPU
   - Unattached EBS volumes ($24/month)
   
2. **Right-size instances** - $380/month savings
   - RDS database: xlarge → large
   - Azure VM: Standard_D4_v3 → Standard_D2_v3

3. **Optimize storage** - $280/month savings
   - Move cold S3 data to Glacier
   - Delete old snapshots

**Long-term Savings**
4. **Reserved Instances** - $520/month (35% discount)
   - For your 5 always-on instances
   
5. **Auto-scaling** - $180/month
   - Scale down during off-peak hours

**Total potential savings: $1,810/month**

Check your Recommendations page for specific resources and step-by-step guides!`;
  }
  // Budget questions
  else if (messageLower.includes('budget') || messageLower.includes('alert')) {
    response = `Your current budget status:

**Monthly AWS Budget**: $5,000
- Current spend: $4,567.89 (91.4%)
- ⚠️ **Warning**: You're approaching your limit!

**Recommendations:**
1. Enable budget alerts at 80%, 90%, and 100%
2. Set up daily spend notifications
3. Create separate budgets for Dev, Staging, and Prod

**To create a new budget:**
1. Go to the Budgets page
2. Click "Create Budget"
3. Set your target amount and alert thresholds
4. Choose which accounts/services to track

Would you like help setting up budget alerts?`;
  }
  // Azure/GCP questions
  else if (messageLower.includes('azure') || messageLower.includes('gcp') || messageLower.includes('google cloud')) {
    response = `I can help with Azure and Google Cloud optimization!

**Azure Tips:**
- Use Azure Advisor for personalized recommendations
- Reserved VM Instances: Save up to 72%
- Azure Hybrid Benefit: Save 40% if you have Windows licenses
- Auto-shutdown schedules for dev/test VMs

**GCP Tips:**
- Committed Use Discounts: Save up to 57%
- Preemptible VMs: Save up to 80% for flexible workloads
- Sustained use discounts (automatic)
- Delete unattached persistent disks

**Your current multi-cloud setup:**
- AWS: $3,200/month (3 accounts)
- Azure: $1,150/month (dev environment)
- GCP: $217/month (analytics)

Which platform would you like specific help with?`;
  }
  // Recommendations questions
  else if (messageLower.includes('recommendation')) {
    response = `You currently have **6 active recommendations** with **$1,228.50** in monthly savings potential:

**High Priority** (Act now!)
• Shutdown idle EC2 instance → $144.50/month
• Downsize RDS database → $380/month

**Medium Priority**
• Reserved Instances for 5 EC2s → $520/month
• Move S3 data to Glacier → $68/month
• Rightsize Azure VM → $92/month

**Low Priority**
• Delete orphaned EBS volume → $24/month

Go to the Recommendations page to see detailed implementation steps for each!`;
  }
  // Forecasting questions
  else if (messageLower.includes('forecast') || messageLower.includes('predict') || messageLower.includes('next month')) {
    response = `**Cost Forecast for Next 30 Days:**

Current trajectory: $5,234.67 (14.6% increase)

**Why the increase?**
- Steady growth in EC2 usage (+8%)
- New RDS database deployed
- S3 storage accumulation

**What you can do:**
1. Implement the 6 recommendations → Save $1,228/month
2. With optimizations: Projected cost = $4,006
3. **Net result: $461 SAVINGS instead of increase!**

Your cost trend shows weekly patterns - highest on Wednesdays, lowest on weekends. Consider auto-scaling to match this pattern.

Check the Forecasts page for detailed charts and confidence intervals!`;
  }
  // Generic cloud cost question
  else {
    response = `I'm your CloudSaver AI assistant! I can help with:

**💰 Understanding Your Costs**
- Current spend: $4,567.89 this month
- You have 3 cloud accounts (AWS, Azure, GCP)
- 6 active cost-saving recommendations

**📊 What I can explain:**
- Why your bill is high
- Where your money goes
- How to reduce costs
- Setting up budgets and alerts

**❓ Try asking me:**
- "Why is my AWS bill high?"
- "How can I save money?"
- "Should I use reserved instances?"
- "What's my cost forecast?"

What would you like to know about your cloud costs?`;
  }
  
  res.json({ response });
});

// Health check
app.get('/', (req, res) => {
  res.json({ 
    name: 'CloudSaver AI Mock Backend',
    version: '1.0.0',
    status: 'running',
    nvidia_ai_enabled: true
  });
});

app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    nvidia_ai: 'enabled'
  });
});

const PORT = 8000;
app.listen(PORT, () => {
  console.log(`🚀 Mock backend running at http://localhost:${PORT}`);
  console.log(`📊 API Docs (mock): http://localhost:${PORT}/`);
  console.log(`✅ Frontend can now connect to this backend`);
});
