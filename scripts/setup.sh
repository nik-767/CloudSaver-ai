#!/bin/bash

# CloudSaver AI - Quick Setup Script

set -e

echo "🚀 CloudSaver AI - Quick Setup"
echo "================================"
echo ""

# Check for Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker not found. Please install Docker first."
    echo "Visit: https://docs.docker.com/get-docker/"
    exit 1
fi

if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "❌ Docker Compose not found. Please install Docker Compose first."
    exit 1
fi

echo "✅ Docker found"
echo ""

# Check if .env exists
if [ ! -f "backend/.env" ]; then
    echo "📝 Creating environment configuration..."
    cp backend/.env.example backend/.env
    
    # Generate a random secret key
    SECRET_KEY=$(openssl rand -hex 32)
    
    # Update .env with generated secret
    if [[ "$OSTYPE" == "darwin"* ]]; then
        sed -i '' "s/your-secret-key-change-this-in-production/$SECRET_KEY/" backend/.env
    else
        sed -i "s/your-secret-key-change-this-in-production/$SECRET_KEY/" backend/.env
    fi
    
    echo "✅ Environment configured with secure secret key"
else
    echo "✅ Environment configuration found"
fi

echo ""
echo "🏗️  Building and starting services..."
echo "This may take a few minutes on first run..."
echo ""

# Build and start services
docker-compose up -d --build

echo ""
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check if services are running
if docker-compose ps | grep -q "Up"; then
    echo ""
    echo "🎉 CloudSaver AI is ready!"
    echo ""
    echo "📱 Access the application:"
    echo "   Frontend:  http://localhost"
    echo "   Backend:   http://localhost:8000"
    echo "   API Docs:  http://localhost:8000/docs"
    echo ""
    echo "📝 Next steps:"
    echo "   1. Open http://localhost in your browser"
    echo "   2. Create an account"
    echo "   3. Add your cloud accounts"
    echo "   4. Start optimizing costs!"
    echo ""
    echo "📖 For more information, see README.md"
    echo ""
else
    echo ""
    echo "⚠️  Services may not have started correctly."
    echo "Run 'docker-compose logs' to see detailed logs."
    echo ""
fi
