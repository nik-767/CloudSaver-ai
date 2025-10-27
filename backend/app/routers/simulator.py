from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any
from datetime import datetime, timedelta
from app.database import get_db
from app.models import User, Resource, CostRecord
from app.schemas import SimulatorRequest, SimulatorResponse
from app.auth import get_current_active_user
from sqlalchemy import func

router = APIRouter(prefix="/api/simulator", tags=["simulator"])


@router.post("/what-if", response_model=SimulatorResponse)
def simulate_scenario(
    request: SimulatorRequest,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Simulate 'what if' scenarios for cost savings"""
    
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        raise HTTPException(status_code=400, detail="No cloud accounts found")
    
    # Get current month costs
    current_month_start = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    current_cost = db.query(func.sum(CostRecord.cost)).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= current_month_start
    ).scalar() or 0
    
    # Calculate projected monthly cost
    days_in_month = 30
    days_elapsed = (datetime.now() - current_month_start).days
    if days_elapsed > 0:
        projected_monthly_cost = (current_cost / days_elapsed) * days_in_month
    else:
        projected_monthly_cost = current_cost
    
    # Process different scenarios
    if request.scenario == "shutdown_idle":
        result = _simulate_shutdown_idle(db, account_ids, projected_monthly_cost, request.parameters)
    elif request.scenario == "downsize_underutilized":
        result = _simulate_downsize_underutilized(db, account_ids, projected_monthly_cost, request.parameters)
    elif request.scenario == "remove_orphaned":
        result = _simulate_remove_orphaned(db, account_ids, projected_monthly_cost, request.parameters)
    elif request.scenario == "reserved_instances":
        result = _simulate_reserved_instances(db, account_ids, projected_monthly_cost, request.parameters)
    elif request.scenario == "schedule_resources":
        result = _simulate_schedule_resources(db, account_ids, projected_monthly_cost, request.parameters)
    elif request.scenario == "custom":
        result = _simulate_custom(db, account_ids, projected_monthly_cost, request.parameters)
    else:
        raise HTTPException(status_code=400, detail="Invalid scenario")
    
    return result


def _simulate_shutdown_idle(db: Session, account_ids: list, current_cost: float, params: Dict[str, Any]) -> SimulatorResponse:
    """Simulate shutting down idle resources"""
    
    idle_resources = db.query(Resource).filter(
        Resource.cloud_account_id.in_(account_ids),
        Resource.is_idle == True
    ).all()
    
    total_savings = sum(r.cost_per_day or 10 for r in idle_resources) * 30
    projected_cost = max(0, current_cost - total_savings)
    savings_percentage = (total_savings / current_cost * 100) if current_cost > 0 else 0
    
    return SimulatorResponse(
        current_cost=float(current_cost),
        projected_cost=float(projected_cost),
        savings=float(total_savings),
        savings_percentage=float(savings_percentage),
        details={
            "scenario": "Shutdown Idle Resources",
            "idle_resources_count": len(idle_resources),
            "resources_affected": [
                {
                    "id": r.resource_id,
                    "name": r.resource_name,
                    "type": r.resource_type,
                    "monthly_cost": (r.cost_per_day or 10) * 30
                }
                for r in idle_resources[:10]  # Show top 10
            ]
        }
    )


def _simulate_downsize_underutilized(db: Session, account_ids: list, current_cost: float, params: Dict[str, Any]) -> SimulatorResponse:
    """Simulate downsizing underutilized resources"""
    
    underutilized = db.query(Resource).filter(
        Resource.cloud_account_id.in_(account_ids),
        Resource.is_underutilized == True
    ).all()
    
    # Assume 40% savings from downsizing
    total_savings = sum(r.cost_per_day or 10 for r in underutilized) * 30 * 0.4
    projected_cost = max(0, current_cost - total_savings)
    savings_percentage = (total_savings / current_cost * 100) if current_cost > 0 else 0
    
    return SimulatorResponse(
        current_cost=float(current_cost),
        projected_cost=float(projected_cost),
        savings=float(total_savings),
        savings_percentage=float(savings_percentage),
        details={
            "scenario": "Downsize Underutilized Resources",
            "underutilized_count": len(underutilized),
            "average_savings_per_resource": 40,
            "resources_affected": [
                {
                    "id": r.resource_id,
                    "name": r.resource_name,
                    "type": r.resource_type,
                    "utilization": r.utilization,
                    "current_monthly_cost": (r.cost_per_day or 10) * 30,
                    "projected_monthly_cost": (r.cost_per_day or 10) * 30 * 0.6
                }
                for r in underutilized[:10]
            ]
        }
    )


def _simulate_remove_orphaned(db: Session, account_ids: list, current_cost: float, params: Dict[str, Any]) -> SimulatorResponse:
    """Simulate removing orphaned resources"""
    
    orphaned = db.query(Resource).filter(
        Resource.cloud_account_id.in_(account_ids),
        Resource.is_orphaned == True
    ).all()
    
    total_savings = sum(r.cost_per_day or 5 for r in orphaned) * 30
    projected_cost = max(0, current_cost - total_savings)
    savings_percentage = (total_savings / current_cost * 100) if current_cost > 0 else 0
    
    return SimulatorResponse(
        current_cost=float(current_cost),
        projected_cost=float(projected_cost),
        savings=float(total_savings),
        savings_percentage=float(savings_percentage),
        details={
            "scenario": "Remove Orphaned Resources",
            "orphaned_count": len(orphaned),
            "resources_affected": [
                {
                    "id": r.resource_id,
                    "type": r.resource_type,
                    "monthly_cost": (r.cost_per_day or 5) * 30
                }
                for r in orphaned
            ]
        }
    )


def _simulate_reserved_instances(db: Session, account_ids: list, current_cost: float, params: Dict[str, Any]) -> SimulatorResponse:
    """Simulate using reserved instances"""
    
    # Assume 35% savings with 1-year reserved instances
    discount_percentage = params.get("discount_percentage", 35)
    commitment_months = params.get("commitment_months", 12)
    
    eligible_resources = db.query(Resource).filter(
        Resource.cloud_account_id.in_(account_ids),
        Resource.resource_type.in_(['EC2', 'Virtual Machine', 'Compute Instance'])
    ).all()
    
    eligible_cost = sum(r.cost_per_day or 10 for r in eligible_resources) * 30
    savings_per_month = eligible_cost * (discount_percentage / 100)
    projected_cost = current_cost - savings_per_month
    savings_percentage = (savings_per_month / current_cost * 100) if current_cost > 0 else 0
    
    return SimulatorResponse(
        current_cost=float(current_cost),
        projected_cost=float(projected_cost),
        savings=float(savings_per_month),
        savings_percentage=float(savings_percentage),
        details={
            "scenario": "Reserved Instances",
            "eligible_resources": len(eligible_resources),
            "commitment_months": commitment_months,
            "discount_percentage": discount_percentage,
            "eligible_monthly_cost": float(eligible_cost),
            "total_commitment_savings": float(savings_per_month * commitment_months)
        }
    )


def _simulate_schedule_resources(db: Session, account_ids: list, current_cost: float, params: Dict[str, Any]) -> SimulatorResponse:
    """Simulate scheduling resources (auto start/stop)"""
    
    hours_off = params.get("hours_off_per_day", 12)  # Default 12 hours off
    
    schedulable_resources = db.query(Resource).filter(
        Resource.cloud_account_id.in_(account_ids),
        Resource.resource_type.in_(['EC2', 'Virtual Machine', 'Compute Instance'])
    ).all()
    
    # Calculate savings based on hours off
    savings_percentage_daily = (hours_off / 24) * 100
    total_cost = sum(r.cost_per_day or 10 for r in schedulable_resources) * 30
    total_savings = total_cost * (hours_off / 24)
    projected_cost = current_cost - total_savings
    savings_percentage = (total_savings / current_cost * 100) if current_cost > 0 else 0
    
    return SimulatorResponse(
        current_cost=float(current_cost),
        projected_cost=float(projected_cost),
        savings=float(total_savings),
        savings_percentage=float(savings_percentage),
        details={
            "scenario": "Schedule Resources",
            "schedulable_resources": len(schedulable_resources),
            "hours_off_per_day": hours_off,
            "hours_on_per_day": 24 - hours_off,
            "daily_savings_percentage": float(savings_percentage_daily)
        }
    )


def _simulate_custom(db: Session, account_ids: list, current_cost: float, params: Dict[str, Any]) -> SimulatorResponse:
    """Simulate custom scenario"""
    
    savings_amount = params.get("savings_amount", 0)
    savings_percentage_input = params.get("savings_percentage", 0)
    
    if savings_amount > 0:
        total_savings = savings_amount
    elif savings_percentage_input > 0:
        total_savings = current_cost * (savings_percentage_input / 100)
    else:
        total_savings = 0
    
    projected_cost = max(0, current_cost - total_savings)
    savings_percentage = (total_savings / current_cost * 100) if current_cost > 0 else 0
    
    return SimulatorResponse(
        current_cost=float(current_cost),
        projected_cost=float(projected_cost),
        savings=float(total_savings),
        savings_percentage=float(savings_percentage),
        details={
            "scenario": "Custom",
            "description": params.get("description", "Custom savings scenario")
        }
    )
