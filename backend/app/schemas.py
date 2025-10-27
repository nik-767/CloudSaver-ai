from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


# User schemas
class UserBase(BaseModel):
    email: EmailStr
    username: str
    full_name: Optional[str] = None


class UserCreate(UserBase):
    password: str


class UserResponse(UserBase):
    id: int
    is_active: bool
    is_admin: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class TokenData(BaseModel):
    username: Optional[str] = None


# Cloud Account schemas
class CloudAccountBase(BaseModel):
    provider: str
    account_name: str
    account_id: Optional[str] = None


class CloudAccountCreate(CloudAccountBase):
    credentials: Dict[str, Any]


class CloudAccountResponse(CloudAccountBase):
    id: int
    is_active: bool
    last_sync: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


# Cost Record schemas
class CostRecordResponse(BaseModel):
    id: int
    date: datetime
    service: str
    region: Optional[str] = None
    project: Optional[str] = None
    cost: float
    usage_amount: Optional[float] = None
    usage_unit: Optional[str] = None
    
    class Config:
        from_attributes = True


# Resource schemas
class ResourceResponse(BaseModel):
    id: int
    resource_id: str
    resource_type: str
    resource_name: Optional[str] = None
    service: str
    region: Optional[str] = None
    status: Optional[str] = None
    cost_per_day: Optional[float] = None
    utilization: Optional[float] = None
    is_idle: bool
    is_underutilized: bool
    is_orphaned: bool
    
    class Config:
        from_attributes = True


# Recommendation schemas
class RecommendationResponse(BaseModel):
    id: int
    resource_id: int
    type: str
    title: str
    description: Optional[str] = None
    potential_savings: Optional[float] = None
    priority: Optional[str] = None
    action: Optional[str] = None
    is_applied: bool
    is_dismissed: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


# Budget schemas
class BudgetCreate(BaseModel):
    name: str
    amount: float
    period: str
    cloud_account_id: Optional[int] = None
    service_filter: Optional[str] = None
    alert_threshold: float = 80.0


class BudgetResponse(BudgetCreate):
    id: int
    user_id: int
    is_active: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


# Alert schemas
class AlertResponse(BaseModel):
    id: int
    severity: str
    message: str
    current_spend: Optional[float] = None
    threshold_percent: Optional[float] = None
    is_read: bool
    sent_at: datetime
    
    class Config:
        from_attributes = True


# Forecast schemas
class ForecastResponse(BaseModel):
    id: int
    forecast_date: datetime
    predicted_cost: float
    confidence_lower: Optional[float] = None
    confidence_upper: Optional[float] = None
    
    class Config:
        from_attributes = True


# Automation schemas
class AutomationCreate(BaseModel):
    name: str
    action_type: str
    resource_filter: Dict[str, Any]
    schedule: Optional[str] = None


class AutomationResponse(AutomationCreate):
    id: int
    user_id: int
    is_active: bool
    last_run: Optional[datetime] = None
    next_run: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True


# Dashboard schemas
class DashboardStats(BaseModel):
    total_cost_current_month: float
    total_cost_last_month: float
    cost_change_percentage: float
    active_resources: int
    idle_resources: int
    total_savings_potential: float
    top_services: List[Dict[str, Any]]
    cost_by_region: List[Dict[str, Any]]
    cost_by_project: List[Dict[str, Any]]


# Savings simulator
class SimulatorRequest(BaseModel):
    scenario: str
    parameters: Dict[str, Any]


class SimulatorResponse(BaseModel):
    current_cost: float
    projected_cost: float
    savings: float
    savings_percentage: float
    details: Dict[str, Any]
