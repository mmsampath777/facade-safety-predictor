"""
Image Prediction Route - POST /predict/image
"""

import logging
from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel
from models.model_registry import get_image_model

logger = logging.getLogger(__name__)
router = APIRouter()

ALLOWED_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp", "image/bmp"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


class ImagePredictionResponse(BaseModel):
    predicted_class: str
    confidence: float
    crack_probability: float
    corrosion_probability: float
    moisture_probability: float
    healthy_probability: float
    all_probabilities: dict
    image_risk_score: float
    recommendation: str
    model_type: str = "ResNet18 Transfer Learning"


def get_recommendation(risk_score: float) -> str:
    if risk_score > 0.75:
        return "⚠️ IMMEDIATE REPAIR REQUIRED - Critical visual defects detected. Emergency structural assessment needed."
    elif risk_score > 0.5:
        return "🔧 SCHEDULE MAINTENANCE - Visible defects require attention. Plan repair within 30 days."
    else:
        return "✅ ROUTINE INSPECTION - Minimal visual defects. Continue regular monitoring."


@router.post("/image", response_model=ImagePredictionResponse)
async def predict_image(file: UploadFile = File(...)):
    """Predict defect type from façade image."""
    try:
        # Validate file type
        if file.content_type not in ALLOWED_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid file type: {file.content_type}. Allowed: {ALLOWED_TYPES}"
            )

        # Read file
        image_bytes = await file.read()

        if len(image_bytes) > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail="File too large. Max 10MB.")

        if len(image_bytes) == 0:
            raise HTTPException(status_code=400, detail="Empty file uploaded.")

        # Get model
        image_model = get_image_model()

        if not image_model.is_trained():
            raise HTTPException(
                status_code=503,
                detail="Image model not trained. Please run training first."
            )

        result = image_model.predict(image_bytes)

        return ImagePredictionResponse(
            predicted_class=result["predicted_class"],
            confidence=result["confidence"],
            crack_probability=result["crack_probability"],
            corrosion_probability=result["corrosion_probability"],
            moisture_probability=result["moisture_probability"],
            healthy_probability=result["healthy_probability"],
            all_probabilities=result["all_probabilities"],
            image_risk_score=result["image_risk_score"],
            recommendation=get_recommendation(result["image_risk_score"]),
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Image prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
