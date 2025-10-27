from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import auth, dashboard, cloud_accounts, recommendations, forecasts, budgets, simulator, automations, ai_insights, chat

# Create database tables (optional - will skip if DB unavailable)
try:
    Base.metadata.create_all(bind=engine)
    print("✓ Database tables created successfully")
except Exception as e:
    print(f"⚠ Warning: Could not create database tables: {e}")
    print("⚠ Backend will run without database. Use mock backend for testing.")

app = FastAPI(
    title="CloudSaver AI",
    description="AI-powered cloud cost optimization platform",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],  # React dev servers
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(cloud_accounts.router)
app.include_router(recommendations.router)
app.include_router(forecasts.router)
app.include_router(budgets.router)
app.include_router(simulator.router)
app.include_router(automations.router)
app.include_router(ai_insights.router)
app.include_router(chat.router)


@app.get("/")
def read_root():
    return {
        "name": "CloudSaver AI",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
