"""
Forecasting Model - Trend prediction for deterioration
Uses Linear Regression and Random Forest Regressor
"""

import os
import pickle
import logging
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.preprocessing import StandardScaler

logger = logging.getLogger(__name__)


class ForecastModel:
    """Predicts severity growth over 6-12 months."""

    def __init__(self, model_dir="./saved_models"):
        self.model_dir = model_dir
        self.lr_model = None
        self.rf_model = None
        self.scaler = StandardScaler()
        self.metrics = {}
        os.makedirs(model_dir, exist_ok=True)

    def generate_training_data(self, n_samples=1000):
        """Generate synthetic deterioration trend data."""
        np.random.seed(42)

        building_age = np.random.randint(1, 80, n_samples)
        current_severity = np.random.uniform(0.1, 0.9, n_samples)
        maintenance_years = np.random.randint(0, 15, n_samples)
        moisture_level = np.random.uniform(20, 95, n_samples)
        defect_severity_idx = np.random.randint(0, 4, n_samples)  # 0=low, 1=med, 2=high, 3=critical

        X = np.column_stack([
            building_age,
            current_severity,
            maintenance_years,
            moisture_level,
            defect_severity_idx,
        ])

        # Target: severity in 6 months
        severity_6m = (
            current_severity
            + 0.002 * building_age
            + 0.01 * maintenance_years
            + 0.001 * moisture_level
            + 0.05 * defect_severity_idx
            + np.random.normal(0, 0.02, n_samples)
        ).clip(0, 1)

        # Target: severity in 12 months
        severity_12m = (
            current_severity
            + 0.004 * building_age
            + 0.02 * maintenance_years
            + 0.002 * moisture_level
            + 0.10 * defect_severity_idx
            + np.random.normal(0, 0.03, n_samples)
        ).clip(0, 1)

        return X, severity_6m, severity_12m

    def train(self):
        """Train forecasting models."""
        logger.info("Training forecasting models...")

        X, y_6m, y_12m = self.generate_training_data()

        X_scaled = self.scaler.fit_transform(X)

        X_train, X_test, y6_train, y6_test, y12_train, y12_test = train_test_split(
            X_scaled, y_6m, y_12m, test_size=0.2, random_state=42
        )

        # Linear Regression
        self.lr_model = LinearRegression()
        self.lr_model.fit(X_train, y6_train)
        lr_pred_6m = self.lr_model.predict(X_test)

        # Random Forest
        self.rf_model = RandomForestRegressor(
            n_estimators=100, max_depth=10, random_state=42, n_jobs=-1
        )
        self.rf_model.fit(X_train, y6_train)
        rf_pred_6m = self.rf_model.predict(X_test)

        self.metrics = {
            "lr_mse_6m": float(mean_squared_error(y6_test, lr_pred_6m)),
            "lr_r2_6m": float(r2_score(y6_test, lr_pred_6m)),
            "rf_mse_6m": float(mean_squared_error(y6_test, rf_pred_6m)),
            "rf_r2_6m": float(r2_score(y6_test, rf_pred_6m)),
        }

        logger.info(f"Forecast Model Metrics: {self.metrics}")
        self.save()
        return self.metrics

    def predict(self, building_age: int, current_severity: float,
                maintenance_years: int, moisture_level: float,
                defect_severity_idx: int = 1) -> dict:
        """Predict deterioration trend."""
        if self.lr_model is None:
            self.load()

        X = np.array([[building_age, current_severity, maintenance_years,
                        moisture_level, defect_severity_idx]])
        X_scaled = self.scaler.transform(X)

        # Predict 6 and 12 month severity
        lr_6m = float(np.clip(self.lr_model.predict(X_scaled)[0], 0, 1))
        rf_6m = float(np.clip(self.rf_model.predict(X_scaled)[0], 0, 1))

        # Estimate 12 month (extrapolate)
        growth_rate = (rf_6m - current_severity) / 6
        rf_12m = float(np.clip(current_severity + growth_rate * 12, 0, 1))
        lr_12m = float(np.clip(current_severity + (lr_6m - current_severity) * 2, 0, 1))

        # Generate monthly trend
        monthly_trend = []
        for month in range(1, 13):
            severity = current_severity + growth_rate * month
            monthly_trend.append({
                "month": month,
                "predicted_severity": round(float(np.clip(severity, 0, 1)), 4),
                "risk_level": "critical" if severity > 0.75 else "high" if severity > 0.5 else "medium" if severity > 0.25 else "low"
            })

        return {
            "current_severity": round(current_severity, 4),
            "predicted_6_months": {
                "linear_regression": round(lr_6m, 4),
                "random_forest": round(rf_6m, 4),
                "ensemble": round((lr_6m + rf_6m) / 2, 4),
            },
            "predicted_12_months": {
                "linear_regression": round(lr_12m, 4),
                "random_forest": round(rf_12m, 4),
                "ensemble": round((lr_12m + rf_12m) / 2, 4),
            },
            "monthly_trend": monthly_trend,
            "growth_rate_per_month": round(growth_rate, 4),
            "deterioration_rate": "rapid" if growth_rate > 0.03 else "moderate" if growth_rate > 0.01 else "slow",
        }

    def save(self):
        """Save models."""
        with open(os.path.join(self.model_dir, "forecast_model.pkl"), 'wb') as f:
            pickle.dump({
                'lr_model': self.lr_model,
                'rf_model': self.rf_model,
                'scaler': self.scaler,
                'metrics': self.metrics,
            }, f)
        logger.info("Forecast model saved")

    def load(self):
        """Load models."""
        path = os.path.join(self.model_dir, "forecast_model.pkl")
        if not os.path.exists(path):
            raise FileNotFoundError(f"Forecast model not found. Run training first.")

        with open(path, 'rb') as f:
            data = pickle.load(f)

        self.lr_model = data['lr_model']
        self.rf_model = data['rf_model']
        self.scaler = data['scaler']
        self.metrics = data.get('metrics', {})
        logger.info("Forecast model loaded")

    def is_trained(self) -> bool:
        return os.path.exists(os.path.join(self.model_dir, "forecast_model.pkl"))
