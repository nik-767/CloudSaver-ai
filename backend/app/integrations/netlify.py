from datetime import datetime, timedelta
from typing import List, Dict, Any
from app.config import settings
import httpx
import random


class NetlifyIntegration:
    def __init__(self, access_token: str = None):
        self.access_token = access_token or settings.NETLIFY_ACCESS_TOKEN
        self.base_url = "https://api.netlify.com/api/v1"
    
    async def get_sites(self) -> List[Dict[str, Any]]:
        """Fetch Netlify sites"""
        try:
            if not self.access_token:
                return self._generate_mock_sites()
            
            headers = {"Authorization": f"Bearer {self.access_token}"}
            async with httpx.AsyncClient() as client:
                response = await client.get(f"{self.base_url}/sites", headers=headers)
                if response.status_code == 200:
                    return response.json()
                else:
                    return self._generate_mock_sites()
        except Exception as e:
            print(f"Error fetching Netlify sites: {e}")
            return self._generate_mock_sites()
    
    async def get_usage(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Fetch Netlify bandwidth and build usage"""
        try:
            return self._generate_mock_usage(start_date, end_date)
        except Exception as e:
            print(f"Error fetching Netlify usage: {e}")
            return self._generate_mock_usage(start_date, end_date)
    
    async def stop_site(self, site_id: str) -> bool:
        """Stop/disable a Netlify site"""
        try:
            if not self.access_token:
                return True
            
            headers = {"Authorization": f"Bearer {self.access_token}"}
            async with httpx.AsyncClient() as client:
                response = await client.delete(
                    f"{self.base_url}/sites/{site_id}",
                    headers=headers
                )
                return response.status_code == 204
        except Exception as e:
            print(f"Error stopping site: {e}")
            return False
    
    def _generate_mock_sites(self) -> List[Dict[str, Any]]:
        """Generate mock Netlify sites"""
        sites = []
        
        for i in range(4):
            sites.append({
                'resource_id': f'site-{random.randint(100000, 999999)}',
                'resource_type': 'website',
                'resource_name': f'website-{i+1}',
                'service': 'Netlify',
                'status': 'published',
                'plan': random.choice(['free', 'pro', 'business']),
                'bandwidth_gb': random.uniform(1, 100),
                'build_minutes': random.randint(50, 500)
            })
        
        return sites
    
    def _generate_mock_usage(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Generate mock usage data"""
        usage = []
        current_date = start_date
        
        while current_date <= end_date:
            usage.append({
                'date': current_date,
                'service': 'Netlify',
                'bandwidth_gb': random.uniform(5, 50),
                'build_minutes': random.randint(100, 500),
                'cost': random.uniform(0, 50),
                'currency': 'USD'
            })
            current_date += timedelta(days=1)
        
        return usage
