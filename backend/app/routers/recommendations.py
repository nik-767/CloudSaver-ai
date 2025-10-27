from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import User, Recommendation, Resource
from app.schemas import RecommendationResponse
from app.auth import get_current_active_user
from app.ml.optimizer import ResourceOptimizer

router = APIRouter(prefix="/api/recommendations", tags=["recommendations"])


@router.get("", response_model=List[RecommendationResponse])
def get_recommendations(
    priority: str = None,
    rec_type: str = None,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get cost optimization recommendations"""
    
    # Get user's cloud account IDs
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return []
    
    # Query recommendations
    query = db.query(Recommendation).join(Resource).filter(
        Resource.cloud_account_id.in_(account_ids),
        Recommendation.is_dismissed == False
    )
    
    if priority:
        query = query.filter(Recommendation.priority == priority)
    
    if rec_type:
        query = query.filter(Recommendation.type == rec_type)
    
    recommendations = query.order_by(
        Recommendation.potential_savings.desc()
    ).all()
    
    return recommendations


@router.post("/generate")
def generate_recommendations(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Generate new recommendations based on current resources"""
    
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return {"message": "No cloud accounts found"}
    
    # Get all resources
    resources = db.query(Resource).filter(
        Resource.cloud_account_id.in_(account_ids)
    ).all()
    
    # Use AI optimizer to generate recommendations
    optimizer = ResourceOptimizer()
    
    resource_dicts = [
        {
            'resource_id': r.id,
            'resource_type': r.resource_type,
            'resource_name': r.resource_name,
            'service': r.service,
            'utilization': r.utilization,
            'is_orphaned': r.is_orphaned,
            'cost_per_day': r.cost_per_day or 10
        }
        for r in resources
    ]
    
    recommendations = optimizer.analyze_resources(resource_dicts)
    
    # Save recommendations to database
    for rec_data in recommendations:
        # Check if recommendation already exists
        existing = db.query(Recommendation).filter(
            Recommendation.resource_id == rec_data['resource_id'],
            Recommendation.type == rec_data['type'],
            Recommendation.is_dismissed == False
        ).first()
        
        if not existing:
            recommendation = Recommendation(
                resource_id=rec_data['resource_id'],
                type=rec_data['type'],
                title=rec_data['title'],
                description=rec_data['description'],
                potential_savings=rec_data['potential_savings'],
                priority=rec_data['priority'],
                action=rec_data['action']
            )
            db.add(recommendation)
    
    db.commit()
    
    return {"message": f"Generated {len(recommendations)} recommendations"}


@router.post("/{recommendation_id}/apply")
def apply_recommendation(
    recommendation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Apply a recommendation"""
    
    recommendation = db.query(Recommendation).join(Resource).join(
        Resource.cloud_account
    ).filter(
        Recommendation.id == recommendation_id,
        Resource.cloud_account.has(user_id=current_user.id)
    ).first()
    
    if not recommendation:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    
    # TODO: Implement actual resource actions (stop, resize, delete)
    # For now, just mark as applied
    recommendation.is_applied = True
    db.commit()
    
    return {"message": "Recommendation applied successfully"}


@router.post("/{recommendation_id}/dismiss")
def dismiss_recommendation(
    recommendation_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Dismiss a recommendation"""
    
    recommendation = db.query(Recommendation).join(Resource).join(
        Resource.cloud_account
    ).filter(
        Recommendation.id == recommendation_id,
        Resource.cloud_account.has(user_id=current_user.id)
    ).first()
    
    if not recommendation:
        raise HTTPException(status_code=404, detail="Recommendation not found")
    
    recommendation.is_dismissed = True
    db.commit()
    
    return {"message": "Recommendation dismissed"}


@router.get("/summary")
def get_recommendations_summary(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get summary of recommendations"""
    
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return {
            "total_recommendations": 0,
            "total_savings_potential": 0,
            "by_priority": {},
            "by_type": {}
        }
    
    # Count by priority
    from sqlalchemy import func
    
    by_priority = db.query(
        Recommendation.priority,
        func.count(Recommendation.id).label('count'),
        func.sum(Recommendation.potential_savings).label('savings')
    ).join(Resource).filter(
        Resource.cloud_account_id.in_(account_ids),
        Recommendation.is_dismissed == False,
        Recommendation.is_applied == False
    ).group_by(Recommendation.priority).all()
    
    by_type = db.query(
        Recommendation.type,
        func.count(Recommendation.id).label('count'),
        func.sum(Recommendation.potential_savings).label('savings')
    ).join(Resource).filter(
        Resource.cloud_account_id.in_(account_ids),
        Recommendation.is_dismissed == False,
        Recommendation.is_applied == False
    ).group_by(Recommendation.type).all()
    
    total_savings = sum(item.savings or 0 for item in by_priority)
    total_count = sum(item.count for item in by_priority)
    
    return {
        "total_recommendations": total_count,
        "total_savings_potential": float(total_savings),
        "by_priority": {
            item.priority: {
                "count": item.count,
                "savings": float(item.savings or 0)
            }
            for item in by_priority
        },
        "by_type": {
            item.type: {
                "count": item.count,
                "savings": float(item.savings or 0)
            }
            for item in by_type
        }
    }
