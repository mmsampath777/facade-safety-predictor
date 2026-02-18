"""
Metrics Route - GET /metrics
Returns model performance metrics and training status
"""

import logging
import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from models.model_registry import get_all_metrics, get_nlp_model, get_image_model, get_fusion_model, get_forecast_model

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/metrics")
async def get_metrics():
    """Get all model performance metrics."""
    try:
        metrics = get_all_metrics()

        status = {
            "nlp_trained": get_nlp_model().is_trained(),
            "image_trained": get_image_model().is_trained(),
            "fusion_trained": get_fusion_model().is_trained(),
            "forecast_trained": get_forecast_model().is_trained(),
        }

        return {
            "model_status": status,
            "metrics": metrics,
            "all_models_ready": all(status.values()),
        }
    except Exception as e:
        logger.error(f"Metrics error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/train")
async def train_all_models():
    """Train all models (NLP, Image, Fusion, Forecast)."""
    try:
        results = {}

        # 1. Generate dataset
        logger.info("Generating dataset...")
        import sys
        sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
        from dataset.generate_dataset import generate_dataset
        df = generate_dataset(n_samples=1200, output_dir="./dataset")
        results["dataset"] = {"samples": len(df), "status": "generated"}

        # 2. Train NLP model
        logger.info("Training NLP model...")
        nlp_model = get_nlp_model()
        nlp_metrics = nlp_model.train(df)
        results["nlp"] = nlp_metrics

        # 3. Train Image model
        logger.info("Training Image model...")
        image_model = get_image_model()
        image_metrics = image_model.train(epochs=5, batch_size=32)
        results["image"] = image_metrics

        # 4. Train Fusion model
        logger.info("Training Fusion model...")
        fusion_model = get_fusion_model()
        fusion_metrics = fusion_model.train(n_samples=500, epochs=10)
        results["fusion"] = fusion_metrics

        # 5. Train Forecast model
        logger.info("Training Forecast model...")
        forecast_model = get_forecast_model()
        forecast_metrics = forecast_model.train()
        results["forecast"] = forecast_metrics

        return {
            "status": "success",
            "message": "All models trained successfully",
            "results": results,
        }

    except Exception as e:
        logger.error(f"Training error: {e}")
        raise HTTPException(status_code=500, detail=f"Training failed: {str(e)}")
