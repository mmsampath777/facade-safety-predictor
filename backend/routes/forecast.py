"""
Forecast Route - POST /forecast
Predicts deterioration trend over 6-12 months
"""

import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from models.model_registry import get_forecast_model

logger = logging.getLogger(__name__)
router = APIRouter()


class ForecastRequest(BaseModel):
    building_age: int = Field(..., ge=0, le=200, description="Building age in years")
    current_severity: float = Field(..., ge=0.0, le=1.0, description="Current severity score (0-1)")
    maintenance_years: int = Field(default=3, ge=0, le=50)
    moisture_level: float = Field(default=50.0, ge=0, le=100)
    defect_severity_idx: int = Field(default=1, ge=0, le=3, description="0=low, 1=medium, 2=high, 3=critical")


class ForecastResponse(BaseModel):
    current_severity: float
    predicted_6_months: dict
    predicted_12_months: dict
    monthly_trend: list
    growth_rate_per_month: float
    deterioration_rate: str
    risk_trajectory: str
    model_metrics: dict


@router.post("/forecast", response_model=ForecastResponse)
async def forecast_deterioration(request: ForecastRequest):
    """Predict façade deterioration trend over 6-12 months."""
    try:
        forecast_model = get_forecast_model()

        if not forecast_model.is_trained():
            raise HTTPException(
                status_code=503,
                detail="Forecast model not trained. Please run training first."
            )

        result = forecast_model.predict(
            building_age=request.building_age,
            current_severity=request.current_severity,
            maintenance_years=request.maintenance_years,
            moisture_level=request.moisture_level,
            defect_severity_idx=request.defect_severity_idx,
        )

        # Determine risk trajectory
        severity_12m = result["predicted_12_months"]["ensemble"]
        if severity_12m > request.current_severity + 0.2:
            risk_trajectory = "rapidly_deteriorating"
        elif severity_12m > request.current_severity + 0.1:
            risk_trajectory = "moderately_deteriorating"
        elif severity_12m > request.current_severity:
            risk_trajectory = "slowly_deteriorating"
        else:
            risk_trajectory = "stable"

        return ForecastResponse(
            current_severity=result["current_severity"],
            predicted_6_months=result["predicted_6_months"],
            predicted_12_months=result["predicted_12_months"],
            monthly_trend=result["monthly_trend"],
            growth_rate_per_month=result["growth_rate_per_month"],
            deterioration_rate=result["deterioration_rate"],
            risk_trajectory=risk_trajectory,
            model_metrics=forecast_model.metrics,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Forecast error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
