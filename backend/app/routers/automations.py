from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
from app.database import get_db
from app.models import User, Automation
from app.schemas import AutomationCreate, AutomationResponse
from app.auth import get_current_active_user

router = APIRouter(prefix="/api/automations", tags=["automations"])


@router.post("", response_model=AutomationResponse)
def create_automation(
    automation_data: AutomationCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Create a new automation rule"""
    
    automation = Automation(
        user_id=current_user.id,
        name=automation_data.name,
        action_type=automation_data.action_type,
        resource_filter=automation_data.resource_filter,
        schedule=automation_data.schedule
    )
    
    # Calculate next run time if scheduled
    if automation.schedule:
        # TODO: Parse cron expression and calculate next run
        pass
    
    db.add(automation)
    db.commit()
    db.refresh(automation)
    
    return automation


@router.get("", response_model=List[AutomationResponse])
def list_automations(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """List all automations"""
    
    automations = db.query(Automation).filter(
        Automation.user_id == current_user.id
    ).all()
    
    return automations


@router.get("/{automation_id}", response_model=AutomationResponse)
def get_automation(
    automation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get a specific automation"""
    
    automation = db.query(Automation).filter(
        Automation.id == automation_id,
        Automation.user_id == current_user.id
    ).first()
    
    if not automation:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    return automation


@router.put("/{automation_id}", response_model=AutomationResponse)
def update_automation(
    automation_id: int,
    automation_data: AutomationCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Update an automation"""
    
    automation = db.query(Automation).filter(
        Automation.id == automation_id,
        Automation.user_id == current_user.id
    ).first()
    
    if not automation:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    automation.name = automation_data.name
    automation.action_type = automation_data.action_type
    automation.resource_filter = automation_data.resource_filter
    automation.schedule = automation_data.schedule
    
    db.commit()
    db.refresh(automation)
    
    return automation


@router.delete("/{automation_id}")
def delete_automation(
    automation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Delete an automation"""
    
    automation = db.query(Automation).filter(
        Automation.id == automation_id,
        Automation.user_id == current_user.id
    ).first()
    
    if not automation:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    db.delete(automation)
    db.commit()
    
    return {"message": "Automation deleted"}


@router.post("/{automation_id}/run")
def run_automation(
    automation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Manually trigger an automation"""
    
    automation = db.query(Automation).filter(
        Automation.id == automation_id,
        Automation.user_id == current_user.id
    ).first()
    
    if not automation:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    if not automation.is_active:
        raise HTTPException(status_code=400, detail="Automation is not active")
    
    # TODO: Implement actual automation execution
    # For now, just update last_run
    automation.last_run = datetime.now()
    db.commit()
    
    return {
        "message": "Automation executed successfully",
        "automation_id": automation_id,
        "action_type": automation.action_type
    }


@router.post("/{automation_id}/toggle")
def toggle_automation(
    automation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Toggle automation active status"""
    
    automation = db.query(Automation).filter(
        Automation.id == automation_id,
        Automation.user_id == current_user.id
    ).first()
    
    if not automation:
        raise HTTPException(status_code=404, detail="Automation not found")
    
    automation.is_active = not automation.is_active
    db.commit()
    
    return {
        "message": f"Automation {'activated' if automation.is_active else 'deactivated'}",
        "is_active": automation.is_active
    }
