"""
Fusion Prediction Route - POST /predict/fusion
Combines text and image predictions using all three fusion methods
"""

import logging
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from typing import Optional
from models.model_registry import get_nlp_model, get_image_model, get_fusion_model

logger = logging.getLogger(__name__)
router = APIRouter()


class FusionPredictionResponse(BaseModel):
    text_analysis: dict
    image_analysis: dict
    late_fusion: dict
    attention_fusion: dict
    early_fusion: dict
    ensemble_risk_score: float
    ensemble_severity: str
    final_defect_type: str
    recommendation: str
    confidence_breakdown: dict


def get_recommendation(risk_score: float) -> str:
    if risk_score > 0.75:
        return "⚠️ IMMEDIATE REPAIR REQUIRED - Both visual and textual analysis confirm critical risk. Emergency intervention needed within 24-48 hours."
    elif risk_score > 0.5:
        return "🔧 SCHEDULE MAINTENANCE - Multimodal analysis indicates significant deterioration. Schedule professional assessment within 30 days."
    else:
        return "✅ ROUTINE INSPECTION - Combined analysis shows manageable risk levels. Maintain regular inspection schedule."


@router.post("/fusion", response_model=FusionPredictionResponse)
async def predict_fusion(
    text: str = Form(...),
    file: UploadFile = File(...),
    building_age: int = Form(default=20),
    moisture_level: float = Form(default=50.0),
    maintenance_years: int = Form(default=3),
):
    """
    Multimodal fusion prediction combining text and image analysis.
    Implements Early, Late, and Attention-based fusion.
    """
    try:
        # Get models
        nlp_model = get_nlp_model()
        image_model = get_image_model()
        fusion_model = get_fusion_model()

        if not nlp_model.is_trained():
            raise HTTPException(status_code=503, detail="NLP model not trained.")
        if not image_model.is_trained():
            raise HTTPException(status_code=503, detail="Image model not trained.")

        # Text prediction
        text_result = nlp_model.predict(text)
        age_factor = min(0.2, building_age / 400)
        moisture_factor = min(0.1, moisture_level / 1000)
        maintenance_factor = min(0.15, maintenance_years / 100)
        text_result["text_risk_score"] = min(
            1.0,
            text_result["text_risk_score"] + age_factor + moisture_factor + maintenance_factor
        )

        # Image prediction
        image_bytes = await file.read()
        if len(image_bytes) == 0:
            raise HTTPException(status_code=400, detail="Empty image file.")
        image_result = image_model.predict(image_bytes)

        # Fusion
        fusion_results = fusion_model.predict_all_fusions(text_result, image_result)

        # Confidence breakdown
        confidence_breakdown = {
            "text_confidence": text_result.get("defect_confidence", 0.5),
            "image_confidence": image_result.get("confidence", 0.5),
            "text_risk": text_result.get("text_risk_score", 0.5),
            "image_risk": image_result.get("image_risk_score", 0.5),
            "late_fusion_risk": fusion_results["late_fusion"]["final_risk_score"],
            "attention_fusion_risk": fusion_results["attention_fusion"]["final_risk_score"],
            "early_fusion_risk": fusion_results["early_fusion"]["final_risk_score"],
        }

        return FusionPredictionResponse(
            text_analysis={
                "defect_type": text_result["defect_type"],
                "severity": text_result["severity"],
                "risk_score": text_result["text_risk_score"],
                "confidence": text_result["defect_confidence"],
                "defect_probabilities": text_result["defect_probabilities"],
            },
            image_analysis={
                "predicted_class": image_result["predicted_class"],
                "confidence": image_result["confidence"],
                "crack_probability": image_result["crack_probability"],
                "corrosion_probability": image_result["corrosion_probability"],
                "moisture_probability": image_result["moisture_probability"],
                "risk_score": image_result["image_risk_score"],
            },
            late_fusion=fusion_results["late_fusion"],
            attention_fusion=fusion_results["attention_fusion"],
            early_fusion=fusion_results["early_fusion"],
            ensemble_risk_score=fusion_results["ensemble_risk_score"],
            ensemble_severity=fusion_results["ensemble_severity"],
            final_defect_type=fusion_results["final_defect_type"],
            recommendation=get_recommendation(fusion_results["ensemble_risk_score"]),
            confidence_breakdown=confidence_breakdown,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Fusion prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
