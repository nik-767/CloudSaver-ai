# CloudSaver AI ☁️💰

![CloudSaver AI](https://img.shields.io/badge/CloudSaver-AI-blue)
![Python](https://img.shields.io/badge/Python-3.11-green)
![React](https://img.shields.io/badge/React-18-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.104-teal)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue)

An AI-powered cloud cost optimization platform that integrates with AWS, Azure, Google Cloud, Render, and Netlify to track expenses, provide intelligent recommendations, and automate resource management.

## ✨ Features

### 🎯 Core Capabilities

- **Multi-Cloud Support**: AWS, Azure, GCP, Render, and Netlify integration
- **Real-time Cost Dashboard**: Comprehensive cost tracking with usage breakdown by service, region, and project
- **AI-Driven Recommendations**: Machine learning algorithms identify:
  - Idle resources (low CPU utilization)
  - Underutilized servers
  - Orphaned storage (unattached volumes, unused IPs)
  - Reserved instance opportunities
- **Cost Forecasting**: ML-powered predictions with confidence intervals using Gradient Boosting
- **Budget Management**: Set spending limits with customizable alerts
- **What-If Simulator**: Model cost-saving scenarios before implementation
- **Automation**: One-click and scheduled resource management
- **Team Reports**: Export cost analysis and recommendations
- **Secure Authentication**: JWT-based auth with GDPR-compliant data storage

### 🤖 AI/ML Models

1. **Cost Predictor** (`GradientBoostingRegressor`)
   - Time-series forecasting with lag features
   - Rolling statistics for trend analysis
   - 95% confidence intervals
   - 30-day ahead predictions

2. **Resource Optimizer**
   - Idle resource detection (< 5% utilization)
   - Underutilization analysis (5-20% utilization)
   - Orphaned resource identification
   - Rightsizing recommendations
   - Reserved instance analysis

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     CloudSaver AI                            │
├─────────────────────────────────────────────────────────────┤
│  Frontend (React + Vite + TailwindCSS)                      │
│  ├─ Dashboard with real-time charts                         │
│  ├─ Cost tracking & analytics                               │
│  ├─ AI recommendations UI                                   │
│  └─ Responsive, modern interface                            │
├─────────────────────────────────────────────────────────────┤
│  Backend (FastAPI + Python)                                 │
│  ├─ RESTful API endpoints                                   │
│  ├─ JWT authentication                                      │
│  ├─ Cloud provider integrations                             │
│  └─ Background task processing                              │
├─────────────────────────────────────────────────────────────┤
│  AI/ML Layer                                                │
│  ├─ Cost prediction models (sklearn)                        │
│  ├─ Resource optimization engine                            │
│  └─ Recommendation generation                               │
├─────────────────────────────────────────────────────────────┤
│  Data Layer                                                 │
│  ├─ PostgreSQL (primary database)                           │
│  ├─ Redis (caching & sessions)                              │
│  └─ Encrypted credential storage                            │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- (Optional) Python 3.11+ and Node.js 18+ for local development

### Using Docker (Recommended)

1. **Clone the repository**
```bash
git clone <repository-url>
cd cloudsaver-ai
```

2. **Configure environment variables**
```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your cloud provider credentials
```

3. **Start all services**
```bash
docker-compose up -d
```

4. **Access the application**
- Frontend: http://localhost
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

5. **Create your first user**
- Navigate to http://localhost/register
- Create an account
- Start adding cloud accounts!

### Local Development

#### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up database
# Ensure PostgreSQL is running on localhost:5432

# Run migrations (create tables)
python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"

# Start the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will be available at http://localhost:3000

## 📊 API Documentation

Once the backend is running, visit http://localhost:8000/docs for interactive API documentation (Swagger UI).

### Key Endpoints

#### Authentication
- `POST /api/auth/register` - Create new user
- `POST /api/auth/login` - Login and get JWT token
- `GET /api/auth/me` - Get current user info

#### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics
- `GET /api/dashboard/cost-trend` - Get cost trend data
- `GET /api/dashboard/service-breakdown` - Get service breakdown

#### Cloud Accounts
- `POST /api/cloud-accounts` - Add cloud account
- `GET /api/cloud-accounts` - List cloud accounts
- `POST /api/cloud-accounts/{id}/sync` - Sync account data

#### Recommendations
- `GET /api/recommendations` - Get optimization recommendations
- `POST /api/recommendations/generate` - Generate new recommendations
- `POST /api/recommendations/{id}/apply` - Apply recommendation
- `POST /api/recommendations/{id}/dismiss` - Dismiss recommendation

#### Forecasts
- `GET /api/forecasts/chart` - Get forecast chart data
- `POST /api/forecasts/generate` - Generate cost forecasts

#### Budgets
- `POST /api/budgets` - Create budget
- `GET /api/budgets` - List budgets
- `POST /api/budgets/{id}/check` - Check budget status

#### Simulator
- `POST /api/simulator/what-if` - Run cost-saving simulation

#### Automations
- `POST /api/automations` - Create automation
- `GET /api/automations` - List automations
- `POST /api/automations/{id}/run` - Execute automation

## 🔧 Configuration

### Cloud Provider Credentials

#### AWS
```env
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
```

#### Azure
```env
AZURE_SUBSCRIPTION_ID=your-subscription-id
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
AZURE_CLIENT_SECRET=your-client-secret
```

#### Google Cloud
```env
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
GOOGLE_PROJECT_ID=your-project-id
```

#### Render
```env
RENDER_API_KEY=your-render-api-key
```

#### Netlify
```env
NETLIFY_ACCESS_TOKEN=your-netlify-token
```

### Database Configuration

```env
DATABASE_URL=postgresql://user:password@localhost:5432/cloudsaver_db
```

### Security Configuration

```env
SECRET_KEY=your-secret-key-min-32-characters
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

## 🎨 UI Screenshots

### Dashboard
Real-time cost monitoring with interactive charts showing:
- Current month vs last month costs
- Cost trends over time
- Top services by spend
- Cost distribution by region and project

### Recommendations
AI-powered suggestions with:
- Priority levels (High, Medium, Low)
- Potential monthly savings
- One-click application
- Detailed explanations

### Forecasts
Machine learning predictions featuring:
- 30-day cost forecasts
- Confidence intervals
- Historical vs predicted comparison
- Trend analysis

### Simulator
Interactive what-if scenarios:
- Shutdown idle resources
- Downsize underutilized instances
- Remove orphaned resources
- Reserved instance savings
- Scheduled start/stop

## 🧪 Testing

### Backend Tests
```bash
cd backend
pytest
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 📦 Deployment

### Production Deployment

1. **Update environment variables** for production
2. **Set strong SECRET_KEY**
3. **Use production database** (managed PostgreSQL)
4. **Enable HTTPS** (use nginx with SSL certificates)
5. **Set up monitoring** (e.g., Prometheus + Grafana)

### Deploy to Cloud

#### AWS ECS/Fargate
```bash
# Build and push images to ECR
docker build -f Dockerfile.backend -t your-ecr/cloudsaver-backend .
docker push your-ecr/cloudsaver-backend

docker build -f Dockerfile.frontend -t your-ecr/cloudsaver-frontend .
docker push your-ecr/cloudsaver-frontend

# Deploy using ECS task definitions
```

#### Google Cloud Run
```bash
gcloud builds submit --tag gcr.io/your-project/cloudsaver-backend backend/
gcloud run deploy cloudsaver-backend --image gcr.io/your-project/cloudsaver-backend

gcloud builds submit --tag gcr.io/your-project/cloudsaver-frontend frontend/
gcloud run deploy cloudsaver-frontend --image gcr.io/your-project/cloudsaver-frontend
```

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- FastAPI for the excellent web framework
- React ecosystem for frontend tools
- scikit-learn for ML capabilities
- Recharts for beautiful data visualization
- TailwindCSS for modern styling

## 📞 Support

For questions, issues, or feature requests, please open an issue on GitHub.

## 🔮 Roadmap

- [ ] Multi-user team collaboration
- [ ] Cost allocation tags
- [ ] Custom alert channels (Slack, Teams, Email)
- [ ] Enhanced ML models with Prophet for seasonality
- [ ] Mobile app (React Native)
- [ ] Kubernetes cluster cost optimization
- [ ] Carbon footprint tracking
- [ ] Cost anomaly detection
- [ ] Integration with more cloud providers (DigitalOcean, Linode, etc.)
- [ ] Advanced reporting with PDF export

---

Made with ❤️ for cloud cost optimization
