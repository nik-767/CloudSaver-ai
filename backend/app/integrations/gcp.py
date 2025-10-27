from datetime import datetime, timedelta
from typing import List, Dict, Any
from app.config import settings
import random


class GCPIntegration:
    def __init__(self, project_id: str = None, credentials_path: str = None):
        self.project_id = project_id or settings.GOOGLE_PROJECT_ID
        self.credentials_path = credentials_path or settings.GOOGLE_APPLICATION_CREDENTIALS
    
    def get_cost_and_usage(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Fetch cost and usage data from GCP Billing"""
        try:
            # In production, use GCP SDK:
            # from google.cloud import billing
            
            # For demo, return mock data
            return self._generate_mock_data(start_date, end_date)
        except Exception as e:
            print(f"Error fetching GCP costs: {e}")
            return self._generate_mock_data(start_date, end_date)
    
    def get_compute_instances(self) -> List[Dict[str, Any]]:
        """Fetch GCP Compute Engine instances"""
        try:
            # In production, use GCP SDK
            return self._generate_mock_instances()
        except Exception as e:
            print(f"Error fetching GCP instances: {e}")
            return self._generate_mock_instances()
    
    def get_orphaned_resources(self) -> List[Dict[str, Any]]:
        """Find orphaned GCP resources"""
        orphaned = []
        
        # Mock orphaned disks
        for i in range(2):
            orphaned.append({
                'resource_id': f'disk-{random.randint(1000, 9999)}',
                'resource_type': 'Persistent Disk',
                'service': 'Compute Engine',
                'region': 'us-central1',
                'status': 'unattached',
                'size': random.choice([100, 200, 500]),
                'is_orphaned': True
            })
        
        return orphaned
    
    def stop_instance(self, instance_id: str, zone: str) -> bool:
        """Stop a GCP Compute Engine instance"""
        try:
            print(f"Stopping GCP instance: {instance_id} in {zone}")
            return True
        except Exception as e:
            print(f"Error stopping instance: {e}")
            return False
    
    def _generate_mock_data(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Generate mock cost data for demo"""
        services = ['Compute Engine', 'Cloud Storage', 'Cloud SQL', 'Cloud Functions', 'Cloud Run']
        regions = ['us-central1', 'us-east1', 'europe-west1', 'asia-southeast1']
        costs = []
        
        current_date = start_date
        while current_date <= end_date:
            for service in services:
                for region in regions:
                    costs.append({
                        'date': current_date,
                        'service': service,
                        'region': region,
                        'cost': random.uniform(8, 400),
                        'currency': 'USD'
                    })
            current_date += timedelta(days=1)
        
        return costs
    
    def _generate_mock_instances(self) -> List[Dict[str, Any]]:
        """Generate mock instance data for demo"""
        machine_types = ['n1-standard-1', 'n1-standard-2', 'n2-standard-4', 'e2-medium']
        instances = []
        
        for i in range(6):
            utilization = random.uniform(0, 100)
            instances.append({
                'resource_id': f'instance-{random.randint(1000000, 9999999)}',
                'resource_type': 'Compute Instance',
                'resource_name': f'instance-{i+1}',
                'service': 'Compute Engine',
                'region': 'us-central1',
                'status': 'RUNNING',
                'instance_type': random.choice(machine_types),
                'utilization': utilization,
                'is_idle': utilization < 5,
                'is_underutilized': 5 <= utilization < 20
            })
        
        return instances
