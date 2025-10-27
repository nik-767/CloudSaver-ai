from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import List
from app.database import get_db
from app.models import User, CostRecord, Resource, Recommendation, CloudAccount
from app.schemas import DashboardStats
from app.auth import get_current_active_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get dashboard statistics"""
    
    # Get user's cloud accounts
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        # Return empty stats if no accounts
        return DashboardStats(
            total_cost_current_month=0,
            total_cost_last_month=0,
            cost_change_percentage=0,
            active_resources=0,
            idle_resources=0,
            total_savings_potential=0,
            top_services=[],
            cost_by_region=[],
            cost_by_project=[]
        )
    
    # Current month costs
    current_month_start = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    current_month_costs = db.query(func.sum(CostRecord.cost)).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start
    ).scalar() or 0
    
    # Last month costs
    last_month_end = current_month_start - timedelta(days=1)
    last_month_start = last_month_end.replace(day=1)
    last_month_costs = db.query(func.sum(CostRecord.cost)).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= last_month_start,
        CostRecord.date < current_month_start
    ).scalar() or 0
    
    # Calculate percentage change
    if last_month_costs > 0:
        cost_change = ((current_month_costs - last_month_costs) / last_month_costs) * 100
    else:
        cost_change = 0
    
    # Resource counts
    total_resources = db.query(Resource).filter(
        Resource.cloud_account_id.in_(account_ids)
    ).count()
    
    idle_resources = db.query(Resource).filter(
        Resource.cloud_account_id.in_(account_ids),
        Resource.is_idle == True
    ).count()
    
    # Total savings potential
    total_savings = db.query(func.sum(Recommendation.potential_savings)).filter(
        Recommendation.is_applied == False,
        Recommendation.is_dismissed == False
    ).scalar() or 0
    
    # Top services by cost
    top_services_data = db.query(
        CostRecord.service,
        func.sum(CostRecord.cost).label('total_cost')
    ).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start
    ).group_by(CostRecord.service).order_by(func.sum(CostRecord.cost).desc()).limit(5).all()
    
    top_services = [
        {"name": service, "cost": float(cost)}
        for service, cost in top_services_data
    ]
    
    # Cost by region
    cost_by_region_data = db.query(
        CostRecord.region,
        func.sum(CostRecord.cost).label('total_cost')
    ).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start,
        CostRecord.region.isnot(None)
    ).group_by(CostRecord.region).order_by(func.sum(CostRecord.cost).desc()).limit(10).all()
    
    cost_by_region = [
        {"name": region or "Unknown", "cost": float(cost)}
        for region, cost in cost_by_region_data
    ]
    
    # Cost by project
    cost_by_project_data = db.query(
        CostRecord.project,
        func.sum(CostRecord.cost).label('total_cost')
    ).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start,
        CostRecord.project.isnot(None)
    ).group_by(CostRecord.project).order_by(func.sum(CostRecord.cost).desc()).limit(10).all()
    
    cost_by_project = [
        {"name": project or "Untagged", "cost": float(cost)}
        for project, cost in cost_by_project_data
    ]
    
    return DashboardStats(
        total_cost_current_month=float(current_month_costs),
        total_cost_last_month=float(last_month_costs),
        cost_change_percentage=float(cost_change),
        active_resources=total_resources,
        idle_resources=idle_resources,
        total_savings_potential=float(total_savings),
        top_services=top_services,
        cost_by_region=cost_by_region,
        cost_by_project=cost_by_project
    )


@router.get("/cost-trend")
def get_cost_trend(
    days: int = 30,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get cost trend over time"""
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return []
    
    start_date = datetime.now() - timedelta(days=days)
    
    cost_trend = db.query(
        CostRecord.date,
        func.sum(CostRecord.cost).label('total_cost')
    ).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= start_date
    ).group_by(CostRecord.date).order_by(CostRecord.date).all()
    
    return [
        {"date": date.isoformat(), "cost": float(cost)}
        for date, cost in cost_trend
    ]


@router.get("/service-breakdown")
def get_service_breakdown(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get cost breakdown by service"""
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return []
    
    current_month_start = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    service_costs = db.query(
        CloudAccount.provider,
        CostRecord.service,
        func.sum(CostRecord.cost).label('total_cost')
    ).join(CloudAccount).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start
    ).group_by(CloudAccount.provider, CostRecord.service).order_by(
        func.sum(CostRecord.cost).desc()
    ).all()
    
    return [
        {
            "provider": provider,
            "service": service,
            "cost": float(cost)
        }
        for provider, service, cost in service_costs
    ]
