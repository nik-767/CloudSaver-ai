import boto3
from datetime import datetime, timedelta
from typing import List, Dict, Any
from app.config import settings


class AWSIntegration:
    def __init__(self, access_key: str = None, secret_key: str = None, region: str = None):
        self.access_key = access_key or settings.AWS_ACCESS_KEY_ID
        self.secret_key = secret_key or settings.AWS_SECRET_ACCESS_KEY
        self.region = region or settings.AWS_REGION
        
    def get_cost_and_usage(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Fetch cost and usage data from AWS Cost Explorer"""
        try:
            client = boto3.client(
                'ce',
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                region_name=self.region
            )
            
            response = client.get_cost_and_usage(
                TimePeriod={
                    'Start': start_date.strftime('%Y-%m-%d'),
                    'End': end_date.strftime('%Y-%m-%d')
                },
                Granularity='DAILY',
                Metrics=['UnblendedCost'],
                GroupBy=[
                    {'Type': 'DIMENSION', 'Key': 'SERVICE'},
                    {'Type': 'DIMENSION', 'Key': 'REGION'}
                ]
            )
            
            costs = []
            for result in response['ResultsByTime']:
                date = datetime.strptime(result['TimePeriod']['Start'], '%Y-%m-%d')
                for group in result['Groups']:
                    service = group['Keys'][0]
                    region = group['Keys'][1]
                    cost = float(group['Metrics']['UnblendedCost']['Amount'])
                    
                    costs.append({
                        'date': date,
                        'service': service,
                        'region': region,
                        'cost': cost,
                        'currency': group['Metrics']['UnblendedCost']['Unit']
                    })
            
            return costs
        except Exception as e:
            print(f"Error fetching AWS costs: {e}")
            # Return mock data for demo purposes
            return self._generate_mock_data(start_date, end_date)
    
    def get_ec2_instances(self) -> List[Dict[str, Any]]:
        """Fetch EC2 instances with utilization data"""
        try:
            ec2 = boto3.client(
                'ec2',
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                region_name=self.region
            )
            
            cloudwatch = boto3.client(
                'cloudwatch',
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                region_name=self.region
            )
            
            response = ec2.describe_instances()
            instances = []
            
            for reservation in response['Reservations']:
                for instance in reservation['Instances']:
                    # Get CPU utilization
                    cpu_stats = cloudwatch.get_metric_statistics(
                        Namespace='AWS/EC2',
                        MetricName='CPUUtilization',
                        Dimensions=[{'Name': 'InstanceId', 'Value': instance['InstanceId']}],
                        StartTime=datetime.utcnow() - timedelta(days=7),
                        EndTime=datetime.utcnow(),
                        Period=3600,
                        Statistics=['Average']
                    )
                    
                    avg_cpu = sum(p['Average'] for p in cpu_stats['Datapoints']) / len(cpu_stats['Datapoints']) if cpu_stats['Datapoints'] else 0
                    
                    instances.append({
                        'resource_id': instance['InstanceId'],
                        'resource_type': 'EC2',
                        'resource_name': next((tag['Value'] for tag in instance.get('Tags', []) if tag['Key'] == 'Name'), None),
                        'service': 'EC2',
                        'region': self.region,
                        'status': instance['State']['Name'],
                        'instance_type': instance['InstanceType'],
                        'utilization': avg_cpu,
                        'is_idle': avg_cpu < 5,
                        'is_underutilized': 5 <= avg_cpu < 20,
                        'launch_time': instance['LaunchTime']
                    })
            
            return instances
        except Exception as e:
            print(f"Error fetching EC2 instances: {e}")
            return self._generate_mock_instances()
    
    def get_orphaned_resources(self) -> List[Dict[str, Any]]:
        """Find orphaned resources like unattached EBS volumes, unused elastic IPs, etc."""
        try:
            ec2 = boto3.client(
                'ec2',
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                region_name=self.region
            )
            
            orphaned = []
            
            # Unattached EBS volumes
            volumes = ec2.describe_volumes(Filters=[{'Name': 'status', 'Values': ['available']}])
            for volume in volumes['Volumes']:
                orphaned.append({
                    'resource_id': volume['VolumeId'],
                    'resource_type': 'EBS Volume',
                    'service': 'EBS',
                    'region': self.region,
                    'status': 'available',
                    'size': volume['Size'],
                    'is_orphaned': True
                })
            
            # Unused Elastic IPs
            addresses = ec2.describe_addresses()
            for address in addresses['Addresses']:
                if 'InstanceId' not in address:
                    orphaned.append({
                        'resource_id': address.get('AllocationId', address.get('PublicIp')),
                        'resource_type': 'Elastic IP',
                        'service': 'EC2',
                        'region': self.region,
                        'status': 'unassociated',
                        'is_orphaned': True
                    })
            
            return orphaned
        except Exception as e:
            print(f"Error fetching orphaned resources: {e}")
            return []
    
    def stop_instance(self, instance_id: str) -> bool:
        """Stop an EC2 instance"""
        try:
            ec2 = boto3.client(
                'ec2',
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                region_name=self.region
            )
            ec2.stop_instances(InstanceIds=[instance_id])
            return True
        except Exception as e:
            print(f"Error stopping instance: {e}")
            return False
    
    def _generate_mock_data(self, start_date: datetime, end_date: datetime) -> List[Dict[str, Any]]:
        """Generate mock cost data for demo"""
        import random
        
        services = ['EC2', 'S3', 'RDS', 'Lambda', 'CloudFront', 'DynamoDB']
        regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1']
        costs = []
        
        current_date = start_date
        while current_date <= end_date:
            for service in services:
                for region in regions:
                    costs.append({
                        'date': current_date,
                        'service': service,
                        'region': region,
                        'cost': random.uniform(10, 500),
                        'currency': 'USD'
                    })
            current_date += timedelta(days=1)
        
        return costs
    
    def _generate_mock_instances(self) -> List[Dict[str, Any]]:
        """Generate mock instance data for demo"""
        import random
        
        instance_types = ['t3.micro', 't3.small', 't3.medium', 'm5.large', 'c5.xlarge']
        instances = []
        
        for i in range(10):
            utilization = random.uniform(0, 100)
            instances.append({
                'resource_id': f'i-{random.randint(100000000000, 999999999999):012x}',
                'resource_type': 'EC2',
                'resource_name': f'instance-{i+1}',
                'service': 'EC2',
                'region': 'us-east-1',
                'status': 'running',
                'instance_type': random.choice(instance_types),
                'utilization': utilization,
                'is_idle': utilization < 5,
                'is_underutilized': 5 <= utilization < 20,
                'launch_time': datetime.utcnow() - timedelta(days=random.randint(1, 365))
            })
        
        return instances
