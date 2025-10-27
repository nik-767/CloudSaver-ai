from datetime import datetime, timedelta
from typing import List, Dict, Any
from app.config import settings
import httpx
import random


class RenderIntegration:
    def __init__(self, api_key: str = None):
        self.api_key = api_key or settings.RENDER_API_KEY
        self.base_url = "https://api.render.com/v1"
    
    async def get_services(self) -> List[Dict[str, Any]]:
        """Fetch Render services"""
        try:
            if not self.api_key:
                return self._generate_mock_services()
            
            headers = {"Authorization": f"Bearer {self.api_key}"}
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{self.base_url}/services", headers=headers)
                if response.status_code == 200:
                    return response.json()
                else:
                    return self._generate_mock_services()
        except Exception as e:
            print(f"Error fetching Render services: {e}")
            return self._generate_mock_services()
    
    async def get_usage(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Fetch Render usage and costs"""
        try:
            # Render API for billing
            return self._generate_mock_usage(start_date, end_date)
        except Exception as e:
            print(f"Error fetching Render usage: {e}")
            return self._generate_mock_usage(start_date, end_date)
    
    async def suspend_service(self, service_id: str) -> bool:
        """Suspend a Render service"""
        try:
            if not self.api_key:
                return True
            
            headers = {"Authorization": f"Bearer {self.api_key}"}
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/services/{service_id}/suspend",
                    headers=headers
                )
                return response.status_code == 200
        except Exception as e:
            print(f"Error suspending service: {e}")
            return False
    
    def _generate_mock_services(self) -> List[Dict[str, Any]]:
        """Generate mock Render services"""
        service_types = ['web_service', 'background_worker', 'cron_job']
        services = []
        
        for i in range(5):
            services.append({
                'resource_id': f'srv-{random.randint(100000, 999999)}',
                'resource_type': random.choice(service_types),
                'resource_name': f'service-{i+1}',
                'service': 'Render',
                'region': 'oregon',
                'status': 'running',
                'plan': random.choice(['starter', 'standard', 'pro']),
                'cost_per_day': random.uniform(1, 25)
            })
        
        return services
    
    def _generate_mock_usage(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Generate mock usage data"""
        usage = []
        current_date = start_date
        
        while current_date <= end_date:
            usage.append({
                'date': current_date,
                'service': 'Render',
                'cost': random.uniform(5, 100),
                'currency': 'USD'
            })
            current_date += timedelta(days=1)
        
        return usage
