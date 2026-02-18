"""
AI-Powered Façade and Construction Safety Predictor
Main FastAPI Application
"""

import os
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

from routes.predict_text import router as text_router
from routes.predict_image import router as image_router
from routes.predict_fusion import router as fusion_router
from routes.forecast import router as forecast_router
from routes.recommend import router as recommend_router
from routes.metrics import router as metrics_router
from database import connect_db, disconnect_db

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "./uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs("./saved_models", exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    logger.info("Starting AI-Powered Façade Safety Predictor...")
    await connect_db()
    yield
    logger.info("Shutting down...")
    await disconnect_db()


app = FastAPI(
    title="AI-Powered Façade and Construction Safety Predictor",
    description="Multimodal AI system combining NLP and Computer Vision for façade safety assessment",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files for uploads
if os.path.exists(UPLOAD_DIR):
    app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Include routers
app.include_router(text_router, prefix="/predict", tags=["Text Prediction"])
app.include_router(image_router, prefix="/predict", tags=["Image Prediction"])
app.include_router(fusion_router, prefix="/predict", tags=["Fusion Prediction"])
app.include_router(forecast_router, tags=["Forecasting"])
app.include_router(recommend_router, tags=["Recommendations"])
app.include_router(metrics_router, tags=["Metrics"])


@app.get("/")
async def root():
    return {
        "message": "AI-Powered Façade and Construction Safety Predictor API",
        "version": "1.0.0",
        "endpoints": {
            "text_prediction": "/predict/text",
            "image_prediction": "/predict/image",
            "fusion_prediction": "/predict/fusion",
            "forecast": "/forecast",
            "recommend": "/recommend",
            "metrics": "/metrics",
            "docs": "/docs",
        },
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "facade-safety-predictor"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
