"""
Text Prediction Route - POST /predict/text
"""

import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from models.model_registry import get_nlp_model

logger = logging.getLogger(__name__)
router = APIRouter()


class TextPredictionRequest(BaseModel):
    text: str = Field(..., min_length=10, description="Inspection report text")
    building_age: int = Field(default=20, ge=0, le=200)
    moisture_level: float = Field(default=50.0, ge=0, le=100)
    maintenance_years: int = Field(default=3, ge=0, le=50)


class TextPredictionResponse(BaseModel):
    defect_type: str
    defect_confidence: float
    defect_probabilities: dict
    severity: str
    severity_confidence: float
    severity_probabilities: dict
    text_risk_score: float
    recommendation: str
    model_type: str = "TF-IDF + Logistic Regression"


def get_recommendation(risk_score: float) -> str:
    if risk_score > 0.75:
        return "⚠️ IMMEDIATE REPAIR REQUIRED - Critical safety risk detected. Schedule emergency maintenance within 48 hours."
    elif risk_score > 0.5:
        return "🔧 SCHEDULE MAINTENANCE - Significant defects found. Plan maintenance within 30 days."
    else:
        return "✅ ROUTINE INSPECTION - Minor issues detected. Continue regular monitoring schedule."


@router.post("/text", response_model=TextPredictionResponse)
async def predict_text(request: TextPredictionRequest):
    """Predict defect type and risk from inspection report text."""
    try:
        nlp_model = get_nlp_model()

        if not nlp_model.is_trained():
            raise HTTPException(
                status_code=503,
                detail="NLP model not trained. Please run training first via POST /train"
            )

        result = nlp_model.predict(request.text)

        # Adjust risk based on additional features
        age_factor = min(0.2, request.building_age / 400)
        moisture_factor = min(0.1, request.moisture_level / 1000)
        maintenance_factor = min(0.15, request.maintenance_years / 100)

        adjusted_risk = min(1.0, result["text_risk_score"] + age_factor + moisture_factor + maintenance_factor)

        return TextPredictionResponse(
            defect_type=result["defect_type"],
            defect_confidence=result["defect_confidence"],
            defect_probabilities=result["defect_probabilities"],
            severity=result["severity"],
            severity_confidence=result["severity_confidence"],
            severity_probabilities=result["severity_probabilities"],
            text_risk_score=round(adjusted_risk, 4),
            recommendation=get_recommendation(adjusted_risk),
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Text prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
