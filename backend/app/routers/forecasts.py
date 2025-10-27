from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime, timedelta
from app.database import get_db
from app.models import User, CostRecord, Forecast
from app.schemas import ForecastResponse
from app.auth import get_current_active_user
from app.ml.predictor import CostPredictor

router = APIRouter(prefix="/api/forecasts", tags=["forecasts"])


@router.get("", response_model=List[ForecastResponse])
def get_forecasts(
    days: int = 30,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get cost forecasts"""
    
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return []
    
    # Check if forecasts exist
    forecasts = db.query(Forecast).filter(
        Forecast.cloud_account_id.in_(account_ids),
        Forecast.forecast_date >= datetime.now()
    ).order_by(Forecast.forecast_date).limit(days).all()
    
    if forecasts:
        return forecasts
    
    # Generate forecasts if not exist
    return []


@router.post("/generate")
def generate_forecasts(
    days: int = 30,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Generate cost forecasts using ML"""
    
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return {"message": "No cloud accounts found"}
    
    # Get historical cost data
    historical_costs = db.query(CostRecord).filter(
        CostRecord.cloud_account_id.in_(account_ids)
    ).order_by(CostRecord.date).all()
    
    if len(historical_costs) < 30:
        raise HTTPException(
            status_code=400,
            detail="Not enough historical data for forecasting (minimum 30 days required)"
        )
    
    # Prepare data for ML model
    cost_data = [
        {
            'date': record.date,
            'cost': record.cost,
            'service': record.service
        }
        for record in historical_costs
    ]
    
    # Use ML predictor
    predictor = CostPredictor()
    predictions = predictor.predict(cost_data, days_ahead=days)
    
    # Save forecasts to database
    for pred in predictions:
        for account_id in account_ids:
            forecast = Forecast(
                cloud_account_id=account_id,
                forecast_date=pred['date'],
                predicted_cost=pred['predicted_cost'] / len(account_ids),  # Distribute across accounts
                confidence_lower=pred['confidence_lower'] / len(account_ids),
                confidence_upper=pred['confidence_upper'] / len(account_ids),
                model_version='v1.0'
            )
            db.add(forecast)
    
    db.commit()
    
    return {"message": f"Generated {days} days of forecasts"}


@router.get("/chart")
def get_forecast_chart(
    days: int = 30,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get forecast data formatted for charts"""
    
    account_ids = [acc.id for acc in current_user.cloud_accounts]
    
    if not account_ids:
        return {"historical": [], "forecast": []}
    
    # Get historical data (last 30 days)
    start_date = datetime.now() - timedelta(days=30)
    from sqlalchemy import func
    
    historical = db.query(
        CostRecord.date,
        func.sum(CostRecord.cost).label('cost')
    ).filter(
        CostRecord.cloud_account_id.in_(account_ids),
        CostRecord.date >= start_date
    ).group_by(CostRecord.date).order_by(CostRecord.date).all()
    
    # Get forecasts
    forecasts = db.query(
        Forecast.forecast_date,
        func.sum(Forecast.predicted_cost).label('predicted_cost'),
        func.sum(Forecast.confidence_lower).label('confidence_lower'),
        func.sum(Forecast.confidence_upper).label('confidence_upper')
    ).filter(
        Forecast.cloud_account_id.in_(account_ids),
        Forecast.forecast_date >= datetime.now()
    ).group_by(Forecast.forecast_date).order_by(Forecast.forecast_date).limit(days).all()
    
    return {
        "historical": [
            {"date": date.isoformat(), "cost": float(cost)}
            for date, cost in historical
        ],
        "forecast": [
            {
                "date": date.isoformat(),
                "predicted_cost": float(pred_cost),
                "confidence_lower": float(conf_lower),
                "confidence_upper": float(conf_upper)
            }
            for date, pred_cost, conf_lower, conf_upper in forecasts
        ]
    }
