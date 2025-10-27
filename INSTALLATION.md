# CloudSaver AI - Installation Guide

This guide provides detailed instructions for installing and running CloudSaver AI.

## Table of Contents

1. [System Requirements](#system-requirements)
2. [Docker Installation (Recommended)](#docker-installation-recommended)
3. [Manual Installation](#manual-installation)
4. [Database Setup](#database-setup)
5. [Cloud Provider Setup](#cloud-provider-setup)
6. [Troubleshooting](#troubleshooting)

## System Requirements

### Minimum Requirements
- **OS**: Linux, macOS, or Windows 10/11
- **RAM**: 4GB minimum, 8GB recommended
- **Disk**: 10GB free space
- **CPU**: 2 cores minimum

### Software Requirements

#### For Docker Installation
- Docker 20.10+
- Docker Compose 2.0+

#### For Manual Installation
- Python 3.11+
- Node.js 18+
- PostgreSQL 15+
- Redis 7+

## Docker Installation (Recommended)

### Step 1: Install Docker

#### Ubuntu/Debian
```bash
sudo apt-get update
sudo apt-get install docker.io docker-compose-plugin
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker $USER
```

#### macOS
Download and install [Docker Desktop for Mac](https://www.docker.com/products/docker-desktop)

#### Windows
Download and install [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop)

### Step 2: Clone Repository

```bash
git clone <repository-url>
cd cloudsaver-ai
```

### Step 3: Configure Environment

```bash
# Copy example environment file
cp backend/.env.example backend/.env

# Edit with your preferred editor
nano backend/.env  # or vim, code, etc.
```

Required configuration:
```env
DATABASE_URL=postgresql://cloudsaver:cloudsaver_password@db:5432/cloudsaver_db
SECRET_KEY=<generate-a-secure-random-string-min-32-chars>
```

### Step 4: Start Services

```bash
# Start all services in detached mode
docker-compose up -d

# View logs
docker-compose logs -f

# Check service status
docker-compose ps
```

### Step 5: Verify Installation

1. **Backend API**: http://localhost:8000
   - Should show: `{"name":"CloudSaver AI","version":"1.0.0","status":"running"}`

2. **API Documentation**: http://localhost:8000/docs
   - Interactive Swagger UI

3. **Frontend**: http://localhost
   - CloudSaver AI login page

### Step 6: Create Admin User

1. Navigate to http://localhost/register
2. Fill in user details
3. Click "Create Account"
4. Login with your credentials

## Manual Installation

### Step 1: Install PostgreSQL

#### Ubuntu/Debian
```bash
sudo apt-get update
sudo apt-get install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

#### macOS
```bash
brew install postgresql@15
brew services start postgresql@15
```

#### Windows
Download and install from [PostgreSQL official site](https://www.postgresql.org/download/windows/)

### Step 2: Install Redis

#### Ubuntu/Debian
```bash
sudo apt-get install redis-server
sudo systemctl start redis
sudo systemctl enable redis
```

#### macOS
```bash
brew install redis
brew services start redis
```

#### Windows
Download from [Redis official site](https://redis.io/download) or use WSL

### Step 3: Setup Database

```bash
# Connect to PostgreSQL
sudo -u postgres psql

# Create database and user
CREATE DATABASE cloudsaver_db;
CREATE USER cloudsaver WITH PASSWORD 'cloudsaver_password';
GRANT ALL PRIVILEGES ON DATABASE cloudsaver_db TO cloudsaver;
\q
```

### Step 4: Backend Setup

```bash
cd cloudsaver-ai/backend

# Create virtual environment
python3.11 -m venv venv

# Activate virtual environment
# On Linux/macOS:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file
cp .env.example .env
# Edit .env with your configuration

# Initialize database tables
python -c "from app.database import Base, engine; Base.metadata.create_all(bind=engine)"

# Start backend server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Backend should now be running at http://localhost:8000

### Step 5: Frontend Setup

Open a new terminal:

```bash
cd cloudsaver-ai/frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend should now be running at http://localhost:3000

## Database Setup

### Create Tables Manually

```sql
-- Connect to database
psql -U cloudsaver -d cloudsaver_db

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR UNIQUE NOT NULL,
    username VARCHAR UNIQUE NOT NULL,
    hashed_password VARCHAR NOT NULL,
    full_name VARCHAR,
    is_active BOOLEAN DEFAULT TRUE,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE
);

-- Cloud accounts table
CREATE TABLE cloud_accounts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    provider VARCHAR NOT NULL,
    account_name VARCHAR NOT NULL,
    account_id VARCHAR,
    credentials JSONB,
    is_active BOOLEAN DEFAULT TRUE,
    last_sync TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE
);

-- Add other tables as defined in models.py
```

### Run Migrations with Alembic (Optional)

```bash
cd backend

# Initialize Alembic
alembic init alembic

# Edit alembic.ini and set:
# sqlalchemy.url = postgresql://cloudsaver:cloudsaver_password@localhost/cloudsaver_db

# Create first migration
alembic revision --autogenerate -m "Initial migration"

# Apply migrations
alembic upgrade head
```

## Cloud Provider Setup

### AWS Configuration

1. Create IAM user with programmatic access
2. Attach policies:
   - `ViewOnlyAccess` (for cost data)
   - `CostExplorerReadOnlyAccess`
   - `EC2ReadOnlyAccess`

3. Add credentials to `.env`:
```env
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
AWS_REGION=us-east-1
```

### Azure Configuration

1. Create Azure AD App Registration
2. Assign roles:
   - Reader
   - Cost Management Reader

3. Add credentials to `.env`:
```env
AZURE_SUBSCRIPTION_ID=your-subscription-id
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
AZURE_CLIENT_SECRET=your-client-secret
```

### Google Cloud Configuration

1. Create service account in GCP Console
2. Grant roles:
   - Billing Account Viewer
   - Compute Viewer

3. Download JSON key file

4. Add to `.env`:
```env
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
GOOGLE_PROJECT_ID=your-project-id
```

### Render Configuration

1. Get API key from Render Dashboard
2. Add to `.env`:
```env
RENDER_API_KEY=your-render-api-key
```

### Netlify Configuration

1. Create personal access token in Netlify
2. Add to `.env`:
```env
NETLIFY_ACCESS_TOKEN=your-netlify-token
```

## Troubleshooting

### Port Already in Use

If ports 80, 8000, 5432, or 6379 are in use:

```bash
# Check what's using the port
sudo lsof -i :8000

# Kill the process
sudo kill -9 <PID>

# Or change port in docker-compose.yml
```

### Database Connection Error

```bash
# Check if PostgreSQL is running
sudo systemctl status postgresql

# Check connection
psql -U cloudsaver -d cloudsaver_db -h localhost

# Reset password if needed
sudo -u postgres psql
ALTER USER cloudsaver WITH PASSWORD 'new_password';
```

### Docker Permission Denied

```bash
# Add user to docker group
sudo usermod -aG docker $USER

# Log out and log back in
```

### Frontend Build Errors

```bash
cd frontend

# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear cache
npm cache clean --force
```

### Backend Module Not Found

```bash
cd backend

# Ensure virtual environment is activated
source venv/bin/activate

# Reinstall dependencies
pip install --upgrade pip
pip install -r requirements.txt
```

### Database Migration Issues

```bash
# Drop all tables and recreate
python -c "from app.database import Base, engine; Base.metadata.drop_all(bind=engine); Base.metadata.create_all(bind=engine)"
```

## Next Steps

After successful installation:

1. **Create your first user** at http://localhost/register
2. **Add a cloud account** in the Cloud Accounts section
3. **Sync data** to fetch cost information
4. **Generate recommendations** to discover savings
5. **Create budgets** to track spending
6. **Run simulations** to model cost scenarios

## Getting Help

If you encounter issues not covered in this guide:

1. Check the [FAQ](FAQ.md)
2. Review [GitHub Issues](https://github.com/your-repo/issues)
3. Join our [Discord community](#)
4. Contact support at support@cloudsaver.ai

---

Happy cloud cost optimizing! 🚀
