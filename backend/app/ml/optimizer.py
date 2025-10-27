from typing import List, Dict, Any
import numpy as np
from datetime import datetime, timedelta


class ResourceOptimizer:
    """AI-driven resource optimization and recommendations"""
    
    def __init__(self):
        self.idle_threshold = 5  # CPU utilization %
        self.underutilized_threshold = 20  # CPU utilization %
        self.idle_duration_days = 7  # Days to consider idle
    
    def analyze_resources(self, resources: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Analyze resources and generate recommendations"""
        recommendations = []
        
        for resource in resources:
            resource_recs = self._analyze_single_resource(resource)
            recommendations.extend(resource_recs)
        
        return recommendations
    
    def _analyze_single_resource(self, resource: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Analyze a single resource"""
        recommendations = []
        
        # Check for idle resources
        if resource.get('utilization', 0) < self.idle_threshold:
            recommendations.append({
                'resource_id': resource['resource_id'],
                'type': 'idle',
                'title': f"Idle {resource['resource_type']}: {resource.get('resource_name', resource['resource_id'])}",
                'description': f"This resource has been running with less than {self.idle_threshold}% CPU utilization. Consider shutting it down to save costs.",
                'potential_savings': self._calculate_savings(resource, 'shutdown'),
                'priority': 'high',
                'action': 'shutdown',
                'severity': 'high'
            })
        
        # Check for underutilized resources
        elif resource.get('utilization', 0) < self.underutilized_threshold:
            recommendations.append({
                'resource_id': resource['resource_id'],
                'type': 'underutilized',
                'title': f"Underutilized {resource['resource_type']}: {resource.get('resource_name', resource['resource_id'])}",
                'description': f"This resource is underutilized ({resource.get('utilization', 0):.1f}% utilization). Consider downsizing to a smaller instance type.",
                'potential_savings': self._calculate_savings(resource, 'downsize'),
                'priority': 'medium',
                'action': 'downsize',
                'severity': 'medium'
            })
        
        # Check for orphaned resources
        if resource.get('is_orphaned', False):
            recommendations.append({
                'resource_id': resource['resource_id'],
                'type': 'orphaned',
                'title': f"Orphaned {resource['resource_type']}: {resource.get('resource_name', resource['resource_id'])}",
                'description': "This resource is not attached to any running instance and is incurring unnecessary costs.",
                'potential_savings': self._calculate_orphaned_savings(resource),
                'priority': 'high',
                'action': 'delete',
                'severity': 'high'
            })
        
        return recommendations
    
    def _calculate_savings(self, resource: Dict[str, Any], action: str) -> float:
        """Calculate potential savings for a resource action"""
        base_cost = resource.get('cost_per_day', 10)  # Default daily cost
        
        if action == 'shutdown':
            # Save 100% by shutting down
            monthly_savings = base_cost * 30
        elif action == 'downsize':
            # Save ~40-60% by downsizing
            monthly_savings = base_cost * 30 * 0.5
        else:
            monthly_savings = 0
        
        return round(monthly_savings, 2)
    
    def _calculate_orphaned_savings(self, resource: Dict[str, Any]) -> float:
        """Calculate savings for orphaned resources"""
        # Estimate cost based on resource type and size
        if resource['resource_type'] in ['EBS Volume', 'Disk', 'Persistent Disk']:
            size_gb = resource.get('size', 100)
            cost_per_gb_month = 0.10
            return round(size_gb * cost_per_gb_month, 2)
        elif resource['resource_type'] == 'Elastic IP':
            return 3.60  # ~$0.005/hour for unused EIP
        else:
            return 5.0  # Default estimate
    
    def rightsizing_recommendations(self, resource: Dict[str, Any], historical_utilization: List[float]) -> Dict[str, Any]:
        """Provide instance rightsizing recommendations"""
        avg_util = np.mean(historical_utilization)
        max_util = np.max(historical_utilization)
        
        instance_type = resource.get('instance_type', '')
        
        # Simple rightsizing logic
        if avg_util < 10 and max_util < 30:
            target_size = self._get_smaller_instance_type(instance_type)
            savings_percent = 50
        elif avg_util < 20 and max_util < 50:
            target_size = self._get_smaller_instance_type(instance_type)
            savings_percent = 30
        else:
            target_size = instance_type
            savings_percent = 0
        
        return {
            'current_instance': instance_type,
            'recommended_instance': target_size,
            'avg_utilization': round(avg_util, 2),
            'max_utilization': round(max_util, 2),
            'estimated_savings_percent': savings_percent
        }
    
    def _get_smaller_instance_type(self, current_type: str) -> str:
        """Suggest a smaller instance type"""
        # Simplified instance type downgrade mapping
        downgrades = {
            # AWS
            'm5.large': 'm5.medium',
            'm5.xlarge': 'm5.large',
            't3.medium': 't3.small',
            't3.large': 't3.medium',
            'c5.xlarge': 'c5.large',
            
            # Azure
            'Standard_D2s_v3': 'Standard_B2s',
            'Standard_E4s_v3': 'Standard_D2s_v3',
            
            # GCP
            'n1-standard-2': 'n1-standard-1',
            'n2-standard-4': 'n2-standard-2'
        }
        
        return downgrades.get(current_type, current_type)
    
    def schedule_recommendation(self, resource: Dict[str, Any], usage_pattern: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Recommend scheduling for start/stop based on usage patterns"""
        # Analyze hourly usage patterns
        hourly_usage = {}
        for entry in usage_pattern:
            hour = entry['timestamp'].hour
            if hour not in hourly_usage:
                hourly_usage[hour] = []
            hourly_usage[hour].append(entry['usage'])
        
        # Find low-usage hours
        low_usage_hours = []
        for hour, usage_list in hourly_usage.items():
            avg_usage = np.mean(usage_list)
            if avg_usage < 10:  # Less than 10% usage
                low_usage_hours.append(hour)
        
        if len(low_usage_hours) >= 8:  # At least 8 hours of low usage
            return {
                'recommendation': 'schedule_start_stop',
                'stop_time': f"{min(low_usage_hours):02d}:00",
                'start_time': f"{max(low_usage_hours):02d}:00",
                'estimated_savings': resource.get('cost_per_day', 10) * (len(low_usage_hours) / 24) * 30,
                'description': f"Resource shows low usage during {len(low_usage_hours)} hours per day. Consider scheduling automatic stop/start."
            }
        
        return None
    
    def reserved_instance_recommendations(self, resources: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Recommend reserved instances for steady-state workloads"""
        recommendations = []
        
        # Group resources by type
        resource_types = {}
        for resource in resources:
            if resource.get('status') == 'running':
                instance_type = resource.get('instance_type', 'unknown')
                if instance_type not in resource_types:
                    resource_types[instance_type] = []
                resource_types[instance_type].append(resource)
        
        # Recommend reserved instances for stable workloads
        for instance_type, instances in resource_types.items():
            if len(instances) >= 1:
                # Calculate potential savings with reserved instances (typically 30-50% discount)
                on_demand_cost = sum(inst.get('cost_per_day', 10) for inst in instances) * 365
                reserved_cost = on_demand_cost * 0.65  # 35% discount
                savings = on_demand_cost - reserved_cost
                
                recommendations.append({
                    'type': 'reserved_instance',
                    'instance_type': instance_type,
                    'quantity': len(instances),
                    'current_annual_cost': round(on_demand_cost, 2),
                    'reserved_annual_cost': round(reserved_cost, 2),
                    'potential_annual_savings': round(savings, 2),
                    'savings_percent': 35,
                    'commitment': '1-year or 3-year',
                    'priority': 'high' if savings > 5000 else 'medium'
                })
        
        return recommendations
