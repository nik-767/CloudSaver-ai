from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime
import json
from app.database import get_db, SessionLocal
from app.models import User, CloudAccount, CostRecord, Resource
from app.schemas import CloudAccountCreate, CloudAccountResponse
from app.auth import get_current_active_user
from app.integrations.aws import AWSIntegration
from app.integrations.azure import AzureIntegration
from app.integrations.gcp import GCPIntegration
from app.security import encrypt_data, decrypt_data

router = APIRouter(prefix="/api/cloud-accounts", tags=["cloud accounts"])


@router.post("", response_model=CloudAccountResponse)
def create_cloud_account(
    account_data: CloudAccountCreate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Add a new cloud account"""
    # Encrypt credentials before storing
    credentials_str = json.dumps(account_data.credentials)
    encrypted_credentials = encrypt_data(credentials_str)
    new_account = CloudAccount(
        user_id=current_user.id,
        provider=account_data.provider,
        account_name=account_data.account_name,
        account_id=account_data.account_id,
        credentials=encrypted_credentials
    )
    
    db.add(new_account)
    db.commit()
    db.refresh(new_account)
    
    return new_account


@router.get("", response_model=List[CloudAccountResponse])
def list_cloud_accounts(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """List all cloud accounts for the current user"""
    accounts = db.query(CloudAccount).filter(
        CloudAccount.user_id == current_user.id
    ).all()
    
    return accounts


@router.get("/{account_id}", response_model=CloudAccountResponse)
def get_cloud_account(
    account_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Get a specific cloud account"""
    account = db.query(CloudAccount).filter(
        CloudAccount.id == account_id,
        CloudAccount.user_id == current_user.id
    ).first()
    
    if not account:
        raise HTTPException(status_code=404, detail="Cloud account not found")
    
    return account


@router.post("/{account_id}/sync")
async def sync_cloud_account(
    account_id: int,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Sync data from a cloud provider"""
    account = db.query(CloudAccount).filter(
        CloudAccount.id == account_id,
        CloudAccount.user_id == current_user.id
    ).first()
    
    if not account:
        raise HTTPException(status_code=404, detail="Cloud account not found")
    
    # Add sync task to background
    background_tasks.add_task(sync_account_data, account_id)
    
    return {"message": "Sync started", "account_id": account_id}


@router.delete("/{account_id}")
def delete_cloud_account(
    account_id: int,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Delete a cloud account"""
    account = db.query(CloudAccount).filter(
        CloudAccount.id == account_id,
        CloudAccount.user_id == current_user.id
    ).first()
    
    if not account:
        raise HTTPException(status_code=404, detail="Cloud account not found")
    
    db.delete(account)
    db.commit()
    
    return {"message": "Cloud account deleted"}


def sync_account_data(account_id: int):
    """Background task to sync cloud account data"""
    db = SessionLocal()
    account = db.query(CloudAccount).filter(CloudAccount.id == account_id).first()
    
    if not account:
        db.close()
        return
    
    try:
        # Decrypt credentials
        decrypted_credentials_str = decrypt_data(account.credentials)
        credentials = json.loads(decrypted_credentials_str)

        if account.provider == "aws":
            integration = AWSIntegration(
                access_key=credentials.get("access_key"),
                secret_key=credentials.get("secret_key"),
                region=credentials.get("region", "us-east-1")
            )
            
            # Sync costs
            start_date = datetime.utcnow() - timedelta(days=30)
            end_date = datetime.now()
            costs = integration.get_cost_and_usage(start_date, end_date)
            
            for cost_data in costs:
                cost_record = CostRecord(
                    cloud_account_id=account.id,
                    date=cost_data['date'],
                    service=cost_data['service'],
                    region=cost_data.get('region'),
                    cost=cost_data['cost']
                )
                db.add(cost_record)
            
            # Sync resources
            instances = integration.get_ec2_instances()
            for instance in instances:
                resource = Resource(
                    cloud_account_id=account.id,
                    resource_id=instance['resource_id'],
                    resource_type=instance['resource_type'],
                    resource_name=instance.get('resource_name'),
                    service=instance['service'],
                    region=instance.get('region'),
                    status=instance.get('status'),
                    utilization=instance.get('utilization'),
                    is_idle=instance.get('is_idle', False),
                    is_underutilized=instance.get('is_underutilized', False)
                )
                db.add(resource)
            
            # Sync orphaned resources
            orphaned = integration.get_orphaned_resources()
            for orphaned_resource in orphaned:
                resource = Resource(
                    cloud_account_id=account.id,
                    resource_id=orphaned_resource['resource_id'],
                    resource_type=orphaned_resource['resource_type'],
                    service=orphaned_resource['service'],
                    region=orphaned_resource.get('region'),
                    status=orphaned_resource.get('status'),
                    is_orphaned=True
                )
                db.add(resource)
        
        elif account.provider == "azure":
            integration = AzureIntegration(
                subscription_id=credentials.get("subscription_id"),
                tenant_id=credentials.get("tenant_id"),
                client_id=credentials.get("client_id"),
                client_secret=credentials.get("client_secret")
            )
            
            # Similar sync logic for Azure
            start_date = datetime.utcnow() - timedelta(days=30)
            end_date = datetime.utcnow()
            costs = integration.get_cost_and_usage(start_date, end_date)
            
            for cost_data in costs:
                cost_record = CostRecord(
                    cloud_account_id=account.id,
                    date=cost_data['date'],
                    service=cost_data['service'],
                    region=cost_data.get('region'),
                    cost=cost_data['cost']
                )
                db.add(cost_record)
        
        elif account.provider == "gcp":
            integration = GCPIntegration(
                project_id=credentials.get("project_id"),
                credentials_path=credentials.get("credentials_path")
            )
            
            # Similar sync logic for GCP
            start_date = datetime.utcnow() - timedelta(days=30)
            end_date = datetime.utcnow()
            costs = integration.get_cost_and_usage(start_date, end_date)
            
            for cost_data in costs:
                cost_record = CostRecord(
                    cloud_account_id=account.id,
                    date=cost_data['date'],
                    service=cost_data['service'],
                    region=cost_data.get('region'),
                    cost=cost_data['cost']
                )
                db.add(cost_record)
        
        account.last_sync = datetime.utcnow()
        db.commit()
        
    except Exception as e:
        print(f"Error syncing account {account_id}: {e}")
        db.rollback()
    finally:
        db.close()
