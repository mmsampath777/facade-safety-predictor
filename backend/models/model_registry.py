"""
Model Registry - Singleton pattern for model management
"""

import logging
from models.nlp_model import NLPModel
from models.image_model import ImageModel
from models.fusion_model import FusionModel
from models.forecast_model import ForecastModel

logger = logging.getLogger(__name__)

MODEL_DIR = "./saved_models"

# Singleton instances
_nlp_model: NLPModel = None
_image_model: ImageModel = None
_fusion_model: FusionModel = None
_forecast_model: ForecastModel = None


def get_nlp_model() -> NLPModel:
    global _nlp_model
    if _nlp_model is None:
        _nlp_model = NLPModel(model_dir=MODEL_DIR)
        if _nlp_model.is_trained():
            try:
                _nlp_model.load()
            except Exception as e:
                logger.warning(f"Could not load NLP model: {e}")
    return _nlp_model


def get_image_model() -> ImageModel:
    global _image_model
    if _image_model is None:
        _image_model = ImageModel(model_dir=MODEL_DIR)
        if _image_model.is_trained():
            try:
                _image_model.load()
            except Exception as e:
                logger.warning(f"Could not load image model: {e}")
    return _image_model


def get_fusion_model() -> FusionModel:
    global _fusion_model
    if _fusion_model is None:
        _fusion_model = FusionModel(model_dir=MODEL_DIR)
        if _fusion_model.is_trained():
            try:
                _fusion_model.load()
            except Exception as e:
                logger.warning(f"Could not load fusion model: {e}")
    return _fusion_model


def get_forecast_model() -> ForecastModel:
    global _forecast_model
    if _forecast_model is None:
        _forecast_model = ForecastModel(model_dir=MODEL_DIR)
        if _forecast_model.is_trained():
            try:
                _forecast_model.load()
            except Exception as e:
                logger.warning(f"Could not load forecast model: {e}")
    return _forecast_model


def get_all_metrics() -> dict:
    """Collect metrics from all models."""
    metrics = {}

    nlp = get_nlp_model()
    if nlp.metrics:
        metrics["nlp"] = nlp.metrics

    img = get_image_model()
    if img.metrics:
        metrics["image"] = img.metrics

    fusion = get_fusion_model()
    if fusion.metrics:
        metrics["fusion"] = fusion.metrics

    forecast = get_forecast_model()
    if forecast.metrics:
        metrics["forecast"] = forecast.metrics

    return metrics
