import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from typing import List, Dict, Any, Tuple
from sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor
from sklearn.preprocessing import StandardScaler
import pickle
import os


class CostPredictor:
    """ML model for predicting future cloud costs"""
    
    def __init__(self):
        self.model = GradientBoostingRegressor(
            n_estimators=100,
            learning_rate=0.1,
            max_depth=5,
            random_state=42
        )
        self.scaler = StandardScaler()
        self.is_trained = False
    
    def prepare_features(self, cost_data: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray]:
        """Extract features from cost data"""
        df = cost_data.copy()
        
        # Time-based features
        df['day_of_week'] = df['date'].dt.dayofweek
        df['day_of_month'] = df['date'].dt.day
        df['month'] = df['date'].dt.month
        df['quarter'] = df['date'].dt.quarter
        df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)
        
        # Lag features
        df['cost_lag_1'] = df['cost'].shift(1)
        df['cost_lag_7'] = df['cost'].shift(7)
        df['cost_lag_30'] = df['cost'].shift(30)
        
        # Rolling statistics
        df['cost_rolling_mean_7'] = df['cost'].rolling(window=7, min_periods=1).mean()
        df['cost_rolling_std_7'] = df['cost'].rolling(window=7, min_periods=1).std()
        df['cost_rolling_mean_30'] = df['cost'].rolling(window=30, min_periods=1).mean()
        
        # Fill NaN values
        df = df.fillna(method='bfill').fillna(0)
        
        feature_columns = [
            'day_of_week', 'day_of_month', 'month', 'quarter', 'is_weekend',
            'cost_lag_1', 'cost_lag_7', 'cost_lag_30',
            'cost_rolling_mean_7', 'cost_rolling_std_7', 'cost_rolling_mean_30'
        ]
        
        X = df[feature_columns].values
        y = df['cost'].values
        
        return X, y
    
    def train(self, cost_data: List[Dict[str, Any]]):
        """Train the prediction model"""
        df = pd.DataFrame(cost_data)
        df['date'] = pd.to_datetime(df['date'])
        df = df.sort_values('date')
        
        # Aggregate by date
        daily_costs = df.groupby('date')['cost'].sum().reset_index()
        
        X, y = self.prepare_features(daily_costs)
        
        # Scale features
        X_scaled = self.scaler.fit_transform(X)
        
        # Train model
        self.model.fit(X_scaled, y)
        self.is_trained = True
    
    def predict(self, historical_data: List[Dict[str, Any]], days_ahead: int = 30) -> List[Dict[str, Any]]:
        """Predict future costs"""
        if not self.is_trained:
            # Use simple forecasting if model not trained
            return self._simple_forecast(historical_data, days_ahead)
        
        df = pd.DataFrame(historical_data)
        df['date'] = pd.to_datetime(df['date'])
        df = df.sort_values('date')
        
        daily_costs = df.groupby('date')['cost'].sum().reset_index()
        
        predictions = []
        last_date = daily_costs['date'].max()
        
        for i in range(1, days_ahead + 1):
            pred_date = last_date + timedelta(days=i)
            
            # Create feature row for prediction
            temp_df = daily_costs.copy()
            temp_df = pd.concat([
                temp_df,
                pd.DataFrame([{'date': pred_date, 'cost': 0}])
            ])
            
            X, _ = self.prepare_features(temp_df)
            X_scaled = self.scaler.transform(X[-1:])
            
            predicted_cost = self.model.predict(X_scaled)[0]
            
            # Calculate confidence intervals (simple approach)
            std_error = np.std([r['cost'] for r in historical_data[-30:]]) * 0.2
            confidence_lower = max(0, predicted_cost - 1.96 * std_error)
            confidence_upper = predicted_cost + 1.96 * std_error
            
            predictions.append({
                'date': pred_date,
                'predicted_cost': float(predicted_cost),
                'confidence_lower': float(confidence_lower),
                'confidence_upper': float(confidence_upper)
            })
            
            # Add prediction to historical data for next iteration
            daily_costs = pd.concat([
                daily_costs,
                pd.DataFrame([{'date': pred_date, 'cost': predicted_cost}])
            ])
        
        return predictions
    
    def _simple_forecast(self, historical_data: List[Dict[str, Any]], days_ahead: int) -> List[Dict[str, Any]]:
        """Simple moving average forecast when model isn't trained"""
        df = pd.DataFrame(historical_data)
        df['date'] = pd.to_datetime(df['date'])
        
        daily_costs = df.groupby('date')['cost'].sum().reset_index()
        
        # Calculate moving average
        avg_cost = daily_costs['cost'].tail(30).mean()
        std_cost = daily_costs['cost'].tail(30).std()
        
        last_date = daily_costs['date'].max()
        predictions = []
        
        for i in range(1, days_ahead + 1):
            pred_date = last_date + timedelta(days=i)
            
            # Add some realistic variation
            predicted_cost = avg_cost * (1 + np.random.normal(0, 0.1))
            
            predictions.append({
                'date': pred_date,
                'predicted_cost': float(predicted_cost),
                'confidence_lower': float(max(0, predicted_cost - 1.96 * std_cost)),
                'confidence_upper': float(predicted_cost + 1.96 * std_cost)
            })
        
        return predictions
    
    def save_model(self, path: str):
        """Save trained model to disk"""
        with open(path, 'wb') as f:
            pickle.dump({
                'model': self.model,
                'scaler': self.scaler,
                'is_trained': self.is_trained
            }, f)
    
    def load_model(self, path: str):
        """Load trained model from disk"""
        if os.path.exists(path):
            with open(path, 'rb') as f:
                data = pickle.load(f)
                self.model = data['model']
                self.scaler = data['scaler']
                self.is_trained = data['is_trained']
