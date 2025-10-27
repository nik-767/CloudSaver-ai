from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.database import get_db
from app.models import User, Budget, Alert, CostRecord
from app.schemas import BudgetCreate, BudgetResponse, AlertResponse
from app.auth import get_current_active_user
from sqlalchemy import func

router = APIRouter(prefix="/api/budgets", tags=["budgets"])


@router.post("", response_model=BudgetResponse)
def create_budget(
    budget_data: BudgetCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Create a new budget"""
    
    budget = Budget(
        user_id=current_user.id,
        name=budget_data.name,
        amount=budget_data.amount,
        period=budget_data.period,
        cloud_account_id=budget_data.cloud_account_id,
        service_filter=budget_data.service_filter,
        alert_threshold=budget_data.alert_threshold
    )
    
    db.add(budget)
    db.commit()
    db.refresh(budget)
    
    return budget


@router.get("", response_model=List[BudgetResponse])
def list_budgets(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """List all budgets"""
    
    budgets = db.query(Budget).filter(
        Budget.user_id == current_user.id
    ).all()
    
    return budgets


@router.get("/{budget_id}", response_model=BudgetResponse)
def get_budget(
    budget_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get a specific budget"""
    
    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == current_user.id
    ).first()
    
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    
    return budget


@router.put("/{budget_id}", response_model=BudgetResponse)
def update_budget(
    budget_id: int,
    budget_data: BudgetCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update a budget"""
    
    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == current_user.id
    ).first()
    
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    
    budget.name = budget_data.name
    budget.amount = budget_data.amount
    budget.period = budget_data.period
    budget.cloud_account_id = budget_data.cloud_account_id
    budget.service_filter = budget_data.service_filter
    budget.alert_threshold = budget_data.alert_threshold
    
    db.commit()
    db.refresh(budget)
    
    return budget


@router.delete("/{budget_id}")
def delete_budget(
    budget_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Delete a budget"""
    
    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == current_user.id
    ).first()
    
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    
    db.delete(budget)
    db.commit()
    
    return {"message": "Budget deleted"}


@router.get("/{budget_id}/alerts", response_model=List[AlertResponse])
def get_budget_alerts(
    budget_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get alerts for a budget"""
    
    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == current_user.id
    ).first()
    
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    
    alerts = db.query(Alert).filter(
        Alert.budget_id == budget_id
    ).order_by(Alert.sent_at.desc()).all()
    
    return alerts


@router.post("/{budget_id}/check")
def check_budget(
    budget_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Check budget and create alert if threshold exceeded"""
    
    budget = db.query(Budget).filter(
        Budget.id == budget_id,
        Budget.user_id == current_user.id
    ).first()
    
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")
    
    # Calculate current spend for the period
    if budget.period == "monthly":
        start_date = datetime.now().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    elif budget.period == "quarterly":
        month = datetime.now().month
        quarter_start_month = ((month - 1) // 3) * 3 + 1
        start_date = datetime.now().replace(month=quarter_start_month, day=1, hour=0, minute=0, second=0, microsecond=0)
    else:  # yearly
        start_date = datetime.now().replace(month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Query costs
    query = db.query(func.sum(CostRecord.cost)).filter(
        CostRecord.date >= start_date
    )
    
    if budget.cloud_account_id:
        query = query.filter(CostRecord.cloud_account_id == budget.cloud_account_id)
    else:
        # All user's accounts
        account_ids = [acc.id for acc in current_user.cloud_accounts]
        query = query.filter(CostRecord.cloud_account_id.in_(account_ids))
    
    if budget.service_filter:
        query = query.filter(CostRecord.service == budget.service_filter)
    
    current_spend = query.scalar() or 0
    
    # Calculate percentage
    spend_percentage = (current_spend / budget.amount) * 100 if budget.amount > 0 else 0
    
    # Check if alert needed
    if spend_percentage >= budget.alert_threshold:
        # Check if alert already sent recently
        recent_alert = db.query(Alert).filter(
            Alert.budget_id == budget_id,
            Alert.sent_at >= datetime.now() - timedelta(hours=24)
        ).first()
        
        if not recent_alert:
            # Determine severity
            if spend_percentage >= 100:
                severity = "critical"
            elif spend_percentage >= 90:
                severity = "warning"
            else:
                severity = "info"
            
            alert = Alert(
                budget_id=budget_id,
                severity=severity,
                message=f"Budget '{budget.name}' has reached {spend_percentage:.1f}% ({current_spend:.2f} of {budget.amount:.2f})",
                current_spend=current_spend,
                threshold_percent=spend_percentage
            )
            
            db.add(alert)
            db.commit()
            
            return {
                "alert_created": True,
                "current_spend": float(current_spend),
                "budget_amount": float(budget.amount),
                "percentage": float(spend_percentage),
                "severity": severity
            }
    
    return {
        "alert_created": False,
        "current_spend": float(current_spend),
        "budget_amount": float(budget.amount),
        "percentage": float(spend_percentage)
    }


from datetime import timedelta
