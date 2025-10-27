from datetime import datetime, timedelta
from typing import List, Dict, Any
from app.config import settings
import random


class AzureIntegration:
    def __init__(self, subscription_id: str = None, tenant_id: str = None, 
                 client_id: str = None, client_secret: str = None):
        self.subscription_id = subscription_id or settings.AZURE_SUBSCRIPTION_ID
        self.tenant_id = tenant_id or settings.AZURE_TENANT_ID
        self.client_id = client_id or settings.AZURE_CLIENT_ID
        self.client_secret = client_secret or settings.AZURE_CLIENT_SECRET
    
    def get_cost_and_usage(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Fetch cost and usage data from Azure Cost Management"""
        try:
            # In production, use Azure SDK:
            # from azure.identity import ClientSecretCredential
            # from azure.mgmt.consumption import ConsumptionManagementClient
            
            # For demo, return mock data
            return self._generate_mock_data(start_date, end_date)
        except Exception as e:
            print(f"Error fetching Azure costs: {e}")
            return self._generate_mock_data(start_date, end_date)
    
    def get_virtual_machines(self) -> List[Dict[str, Any]]:
        """Fetch Azure VMs with utilization data"""
        try:
            # In production, use Azure SDK
            return self._generate_mock_vms()
        except Exception as e:
            print(f"Error fetching Azure VMs: {e}")
            return self._generate_mock_vms()
    
    def get_orphaned_resources(self) -> List[Dict[str, Any]]:
        """Find orphaned Azure resources"""
        orphaned = []
        
        # Mock orphaned disks
        for i in range(3):
            orphaned.append({
                'resource_id': f'disk-{random.randint(1000, 9999)}',
                'resource_type': 'Disk',
                'service': 'Azure Storage',
                'region': 'eastus',
                'status': 'unattached',
                'size': random.choice([128, 256, 512]),
                'is_orphaned': True
            })
        
        return orphaned
    
    def stop_vm(self, vm_id: str) -> bool:
        """Stop an Azure VM"""
        try:
            print(f"Stopping Azure VM: {vm_id}")
            return True
        except Exception as e:
            print(f"Error stopping VM: {e}")
            return False
    
    def _generate_mock_data(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Generate mock cost data for demo"""
        services = ['Virtual Machines', 'Storage', 'SQL Database', 'App Service', 'Azure Functions']
        regions = ['eastus', 'westus', 'northeurope', 'southeastasia']
        costs = []
        
        current_date = start_date
        while current_date <= end_date:
            for service in services:
                for region in regions:
                    costs.append({
                        'date': current_date,
                        'service': service,
                        'region': region,
                        'cost': random.uniform(5, 300),
                        'currency': 'USD'
                    })
            current_date += timedelta(days=1)
        
        return costs
    
    def _generate_mock_vms(self) -> List[Dict[str, Any]]:
        """Generate mock VM data for demo"""
        vm_sizes = ['Standard_B2s', 'Standard_D2s_v3', 'Standard_E4s_v3']
        vms = []
        
        for i in range(8):
            utilization = random.uniform(0, 100)
            vms.append({
                'resource_id': f'vm-{random.randint(1000, 9999)}',
                'resource_type': 'Virtual Machine',
                'resource_name': f'vm-prod-{i+1}',
                'service': 'Virtual Machines',
                'region': 'eastus',
                'status': 'running',
                'instance_type': random.choice(vm_sizes),
                'utilization': utilization,
                'is_idle': utilization < 5,
                'is_underutilized': 5 <= utilization < 20
            })
        
        return vms
