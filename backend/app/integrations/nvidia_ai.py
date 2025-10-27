"""
NVIDIA AI API Integration for Enhanced Features
Supports: NVIDIA NIM, AI Playground, and other NVIDIA AI APIs
"""

import os
import httpx
from typing import Dict, Any, List
from app.config import settings


class NVIDIAAIIntegration:
    """Integration with NVIDIA AI APIs for enhanced intelligence"""
    
    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.getenv('NVIDIA_API_KEY')
        self.base_url = "https://integrate.api.nvidia.com/v1"
        
    async def generate_cost_insights(self, cost_data: Dict[str, Any]) -> str:
        """
        Use NVIDIA's LLM to generate natural language insights about costs
        
        Args:
            cost_data: Dictionary with cost information
            
        Returns:
            Natural language explanation of cost patterns
        """
        try:
            prompt = f"""
            Analyze this cloud cost data and provide insights:
            
            Current Month Cost: ${cost_data.get('current_cost', 0):.2f}
            Last Month Cost: ${cost_data.get('last_month_cost', 0):.2f}
            Change: {cost_data.get('change_percentage', 0):.1f}%
            Top Services: {', '.join(cost_data.get('top_services', []))}
            
            Provide 3-5 actionable insights about what's driving costs and how to optimize.
            """
            
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
            
            payload = {
                "model": "meta/llama-3.1-70b-instruct",  # Or other NVIDIA models
                "messages": [
                    {"role": "system", "content": "You are a cloud cost optimization expert."},
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.7,
                "max_tokens": 500
            }
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload,
                    timeout=30.0
                )
                
                if response.status_code == 200:
                    result = response.json()
                    return result['choices'][0]['message']['content']
                else:
                    return self._fallback_insights(cost_data)
                    
        except Exception as e:
            print(f"NVIDIA AI API error: {e}")
            return self._fallback_insights(cost_data)
    
    async def enhance_recommendations(self, recommendation: Dict[str, Any]) -> str:
        """
        Use NVIDIA AI to enhance recommendation descriptions
        
        Args:
            recommendation: Basic recommendation data
            
        Returns:
            Enhanced, detailed recommendation explanation
        """
        try:
            prompt = f"""
            Enhance this cloud optimization recommendation:
            
            Type: {recommendation.get('type')}
            Resource: {recommendation.get('resource_name')}
            Current State: {recommendation.get('description')}
            Potential Savings: ${recommendation.get('savings', 0):.2f}/month
            
            Provide a clear, actionable explanation with:
            1. Why this matters
            2. Specific steps to implement
            3. Potential risks to consider
            Keep it concise (2-3 sentences).
            """
            
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
            
            payload = {
                "model": "meta/llama-3.1-70b-instruct",
                "messages": [
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.5,
                "max_tokens": 200
            }
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload,
                    timeout=30.0
                )
                
                if response.status_code == 200:
                    result = response.json()
                    return result['choices'][0]['message']['content']
                else:
                    return recommendation.get('description', '')
                    
        except Exception as e:
            print(f"NVIDIA AI API error: {e}")
            return recommendation.get('description', '')
    
    async def anomaly_detection(self, time_series_data: List[float]) -> Dict[str, Any]:
        """
        Use NVIDIA AI for advanced anomaly detection in cost patterns
        
        Args:
            time_series_data: List of daily costs
            
        Returns:
            Anomaly detection results
        """
        # This could use NVIDIA's GPU-accelerated models for faster processing
        # For now, return structured analysis
        
        try:
            import numpy as np
            
            data = np.array(time_series_data)
            mean = np.mean(data)
            std = np.std(data)
            
            # Identify anomalies (values > 2 standard deviations)
            anomalies = []
            for i, value in enumerate(data):
                if abs(value - mean) > 2 * std:
                    anomalies.append({
                        'day': i + 1,
                        'value': float(value),
                        'deviation': float(abs(value - mean) / std),
                        'severity': 'high' if abs(value - mean) > 3 * std else 'medium'
                    })
            
            return {
                'anomalies_found': len(anomalies),
                'anomalies': anomalies,
                'baseline_mean': float(mean),
                'baseline_std': float(std)
            }
            
        except Exception as e:
            print(f"Anomaly detection error: {e}")
            return {'anomalies_found': 0, 'anomalies': []}
    
    async def natural_language_query(self, query: str, context: Dict[str, Any]) -> str:
        """
        Allow users to ask questions in natural language
        
        Args:
            query: User's question (e.g., "Why did my costs increase?")
            context: Current cost and resource data
            
        Returns:
            Natural language answer
        """
        try:
            prompt = f"""
            User Question: {query}
            
            Context:
            {self._format_context(context)}
            
            Provide a clear, helpful answer based on the data.
            """
            
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
            
            payload = {
                "model": "meta/llama-3.1-70b-instruct",
                "messages": [
                    {"role": "system", "content": "You are a cloud cost analysis assistant."},
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.7,
                "max_tokens": 300
            }
            
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload,
                    timeout=30.0
                )
                
                if response.status_code == 200:
                    result = response.json()
                    return result['choices'][0]['message']['content']
                else:
                    return "I couldn't process that query. Please try rephrasing."
                    
        except Exception as e:
            print(f"NVIDIA AI API error: {e}")
            return "An error occurred processing your query."
    
    def _fallback_insights(self, cost_data: Dict[str, Any]) -> str:
        """Generate basic insights without AI API"""
        change = cost_data.get('change_percentage', 0)
        
        insights = []
        
        if change > 10:
            insights.append(f"• Costs increased by {change:.1f}% - investigate new resource deployments")
        elif change < -10:
            insights.append(f"• Costs decreased by {abs(change):.1f}% - good optimization progress")
        
        insights.append(f"• Focus on top services: {', '.join(cost_data.get('top_services', [])[:3])}")
        insights.append("• Review idle resources for immediate savings opportunities")
        
        return "\n".join(insights)
    
    def _format_context(self, context: Dict[str, Any]) -> str:
        """Format context data for LLM"""
        return "\n".join([f"{key}: {value}" for key, value in context.items()])


# Example usage function
async def get_ai_enhanced_insights(cost_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Get AI-enhanced insights using NVIDIA API
    
    Usage:
        insights = await get_ai_enhanced_insights({
            'current_cost': 5000,
            'last_month_cost': 4500,
            'change_percentage': 11.1,
            'top_services': ['EC2', 'RDS', 'S3']
        })
    """
    nvidia_ai = NVIDIAAIIntegration()
    
    return {
        'insights': await nvidia_ai.generate_cost_insights(cost_data),
        'anomalies': await nvidia_ai.anomaly_detection([100, 120, 110, 500, 115]),  # Example data
        'ai_powered': True
    }
