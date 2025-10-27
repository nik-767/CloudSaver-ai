from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, JSON, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base
from datetime import datetime


class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    cloud_accounts = relationship("CloudAccount", back_populates="user")
    budgets = relationship("Budget", back_populates="user")
    reports = relationship("Report", back_populates="user")


class CloudAccount(Base):
    __tablename__ = "cloud_accounts"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    provider = Column(String, nullable=False)  # aws, azure, gcp, render, netlify
    account_name = Column(String, nullable=False)
    account_id = Column(String)
    credentials = Column(Text)  # Encrypted credentials
    is_active = Column(Boolean, default=True)
    last_sync = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    user = relationship("User", back_populates="cloud_accounts")
    cost_records = relationship("CostRecord", back_populates="cloud_account")


class CostRecord(Base):
    __tablename__ = "cost_records"
    
    id = Column(Integer, primary_key=True, index=True)
    cloud_account_id = Column(Integer, ForeignKey("cloud_accounts.id"), nullable=False)
    date = Column(DateTime(timezone=True), nullable=False)
    service = Column(String, nullable=False)
    region = Column(String)
    project = Column(String)
    cost = Column(Float, nullable=False)
    usage_amount = Column(Float)
    usage_unit = Column(String)
    resource_id = Column(String)
    tags = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    cloud_account = relationship("CloudAccount", back_populates="cost_records")


class Resource(Base):
    __tablename__ = "resources"
    
    id = Column(Integer, primary_key=True, index=True)
    cloud_account_id = Column(Integer, ForeignKey("cloud_accounts.id"), nullable=False)
    resource_id = Column(String, nullable=False)
    resource_type = Column(String, nullable=False)
    resource_name = Column(String)
    service = Column(String, nullable=False)
    region = Column(String)
    status = Column(String)
    cost_per_day = Column(Float)
    last_accessed = Column(DateTime(timezone=True))
    utilization = Column(Float)  # Percentage
    is_idle = Column(Boolean, default=False)
    is_underutilized = Column(Boolean, default=False)
    is_orphaned = Column(Boolean, default=False)
    resource_metadata = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    recommendations = relationship("Recommendation", back_populates="resource")


class Recommendation(Base):
    __tablename__ = "recommendations"
    
    id = Column(Integer, primary_key=True, index=True)
    resource_id = Column(Integer, ForeignKey("resources.id"), nullable=False)
    type = Column(String, nullable=False)  # idle, underutilized, orphaned, rightsizing, etc.
    title = Column(String, nullable=False)
    description = Column(Text)
    potential_savings = Column(Float)
    priority = Column(String)  # high, medium, low
    action = Column(String)  # shutdown, downsize, delete, etc.
    is_applied = Column(Boolean, default=False)
    is_dismissed = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    resource = relationship("Resource", back_populates="recommendations")


class Budget(Base):
    __tablename__ = "budgets"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    amount = Column(Float, nullable=False)
    period = Column(String, nullable=False)  # monthly, quarterly, yearly
    cloud_account_id = Column(Integer, ForeignKey("cloud_accounts.id"))
    service_filter = Column(String)
    alert_threshold = Column(Float, default=80.0)  # Percentage
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    user = relationship("User", back_populates="budgets")
    alerts = relationship("Alert", back_populates="budget")


class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True, index=True)
    budget_id = Column(Integer, ForeignKey("budgets.id"), nullable=False)
    severity = Column(String, nullable=False)  # info, warning, critical
    message = Column(Text, nullable=False)
    current_spend = Column(Float)
    threshold_percent = Column(Float)
    is_read = Column(Boolean, default=False)
    sent_at = Column(DateTime(timezone=True), server_default=func.now())
    
    budget = relationship("Budget", back_populates="alerts")


class Forecast(Base):
    __tablename__ = "forecasts"
    
    id = Column(Integer, primary_key=True, index=True)
    cloud_account_id = Column(Integer, ForeignKey("cloud_accounts.id"), nullable=False)
    forecast_date = Column(DateTime(timezone=True), nullable=False)
    predicted_cost = Column(Float, nullable=False)
    confidence_lower = Column(Float)
    confidence_upper = Column(Float)
    model_version = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class Automation(Base):
    __tablename__ = "automations"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    action_type = Column(String, nullable=False)  # shutdown, scale, delete
    resource_filter = Column(JSON)
    schedule = Column(String)  # Cron expression or null for one-click
    is_active = Column(Boolean, default=True)
    last_run = Column(DateTime(timezone=True))
    next_run = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class Report(Base):
    __tablename__ = "reports"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)
    report_type = Column(String, nullable=False)  # cost, usage, savings
    period_start = Column(DateTime(timezone=True), nullable=False)
    period_end = Column(DateTime(timezone=True), nullable=False)
    data = Column(JSON)
    file_path = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    user = relationship("User", back_populates="reports")
