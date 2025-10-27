from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import Optional
from app.database import get_db
from app.models import User, CostRecord, Recommendation
from app.auth import get_current_active_user
from app.integrations.nvidia_ai import NVIDIAAIIntegration
from app.config import settings

router = APIRouter(prefix="/api/ai-insights", tags=["AI Insights"])


@router.get("/cost-analysis")
async def get_ai_cost_analysis(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Get AI-powered cost analysis using NVIDIA API
    Provides natural language insights about cost patterns
    """
    
    # Check if NVIDIA API key is configured
    if not settings.NVIDIA_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="NVIDIA API key not configured. Add NVIDIA_API_KEY to your .env file."
        )
    
    # Get user's cost data
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return {
            "insights": "No cloud accounts connected yet. Add an account to get AI-powered insights.",
            "ai_powered": False
        }
    
    # Current month costs
    current_month_start = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    current_cost = db.query(func.sum(CostRecord.cost)).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start
    ).scalar() or 0
    
    # Last month costs
    last_month_end = current_month_start - timedelta(days=1)
    last_month_start = last_month_end.replace(day=1)
    last_month_cost = db.query(func.sum(CostRecord.cost)).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= last_month_start,
        CostRecord.date < current_month_start
    ).scalar() or 0
    
    # Top services
    top_services_data = db.query(
        CostRecord.service,
        func.sum(CostRecord.cost).label('total_cost')
    ).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start
    ).group_by(CostRecord.service).order_by(
        func.sum(CostRecord.cost).desc()
    ).limit(5).all()
    
    top_services = [service for service, _ in top_services_data]
    
    # Calculate change
    change_percentage = 0
    if last_month_cost > 0:
        change_percentage = ((current_cost - last_month_cost) / last_month_cost) * 100
    
    # Use NVIDIA AI to generate insights
    nvidia_ai = NVIDIAAIIntegration(settings.NVIDIA_API_KEY)
    
    cost_data = {
        'current_cost': float(current_cost),
        'last_month_cost': float(last_month_cost),
        'change_percentage': float(change_percentage),
        'top_services': top_services
    }
    
    insights = await nvidia_ai.generate_cost_insights(cost_data)
    
    return {
        "insights": insights,
        "cost_data": cost_data,
        "ai_powered": True,
        "model": "NVIDIA LLM"
    }


@router.get("/anomaly-detection")
async def detect_cost_anomalies(
    days: int = 30,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Detect unusual cost patterns using NVIDIA AI
    """
    
    if not settings.NVIDIA_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="NVIDIA API key not configured"
        )
    
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return {"anomalies_found": 0, "anomalies": []}
    
    # Get daily costs for the period
    start_date = datetime.now() - timedelta(days=days)
    
    daily_costs = db.query(
        CostRecord.date,
        func.sum(CostRecord.cost).label('total_cost')
    ).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= start_date
    ).group_by(CostRecord.date).order_by(CostRecord.date).all()
    
    # Extract just the cost values
    cost_values = [float(cost) for _, cost in daily_costs]
    
    if len(cost_values) < 7:
        return {
            "anomalies_found": 0,
            "message": "Not enough data for anomaly detection (minimum 7 days required)"
        }
    
    # Use NVIDIA AI for anomaly detection
    nvidia_ai = NVIDIAAIIntegration(settings.NVIDIA_API_KEY)
    anomalies = await nvidia_ai.anomaly_detection(cost_values)
    
    return {
        **anomalies,
        "period_days": days,
        "ai_powered": True
    }


@router.post("/enhance-recommendation/{recommendation_id}")
async def enhance_recommendation(
    recommendation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Enhance a recommendation description using NVIDIA AI
    """
    
    if not settings.NVIDIA_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="NVIDIA API key not configured"
        )
    
    # Get recommendation
    recommendation = db.query(Recommendation).join(Recommendation.resource).filter(
        Recommendation.id == recommendation_id
    ).first()
    
    if not recommendation:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    
    # Use NVIDIA AI to enhance description
    nvidia_ai = NVIDIAAIIntegration(settings.NVIDIA_API_KEY)
    
    rec_data = {
        'type': recommendation.type,
        'resource_name': recommendation.resource.resource_name or recommendation.resource.resource_id,
        'description': recommendation.description,
        'savings': recommendation.potential_savings
    }
    
    enhanced_description = await nvidia_ai.enhance_recommendations(rec_data)
    
    return {
        "original_description": recommendation.description,
        "enhanced_description": enhanced_description,
        "ai_powered": True,
        "model": "NVIDIA LLM"
    }


@router.post("/ask")
async def natural_language_query(
    query: str,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Ask questions about your cloud costs in natural language
    
    Example queries:
    - "Why did my costs increase this month?"
    - "What's my biggest cost driver?"
    - "How can I reduce my AWS spending?"
    """
    
    if not settings.NVIDIA_API_KEY:
        raise HTTPException(
            status_code=503,
            detail="NVIDIA API key not configured"
        )
    
    # Gather context
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    current_month_start = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    current_cost = db.query(func.sum(CostRecord.cost)).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start
    ).scalar() or 0
    
    # Get top services
    top_services = db.query(
        CostRecord.service,
        func.sum(CostRecord.cost).label('cost')
    ).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start
    ).group_by(CostRecord.service).order_by(
        func.sum(CostRecord.cost).desc()
    ).limit(5).all()
    
    # Get recommendations count
    recommendations_count = db.query(Recommendation).join(Recommendation.resource).filter(
        Recommendation.resource.has(cloud_account_id__in=account_ids),
        Recommendation.is_dismissed == False,
        Recommendation.is_applied == False
    ).count()
    
    context = {
        'current_month_cost': float(current_cost),
        'top_services': [{'service': s, 'cost': float(c)} for s, c in top_services],
        'active_recommendations': recommendations_count,
        'cloud_accounts': len(account_ids)
    }
    
    # Use NVIDIA AI to answer
    nvidia_ai = NVIDIAAIIntegration(settings.NVIDIA_API_KEY)
    answer = await nvidia_ai.natural_language_query(query, context)
    
    return {
        "query": query,
        "answer": answer,
        "context": context,
        "ai_powered": True,
        "model": "NVIDIA LLM"
    }


@router.get("/status")
def get_ai_status():
    """Check if NVIDIA AI is configured and available"""
    
    return {
        "nvidia_api_configured": bool(settings.NVIDIA_API_KEY),
        "features_available": {
            "cost_analysis": bool(settings.NVIDIA_API_KEY),
            "anomaly_detection": bool(settings.NVIDIA_API_KEY),
            "enhanced_recommendations": bool(settings.NVIDIA_API_KEY),
            "natural_language_queries": bool(settings.NVIDIA_API_KEY)
        },
        "message": "Add NVIDIA_API_KEY to .env file to enable AI features" if not settings.NVIDIA_API_KEY else "NVIDIA AI features are enabled"
    }
