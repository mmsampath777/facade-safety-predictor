"""Training script - run this to train all models before starting the server."""

import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

def main():
    logger.info("=" * 60)
    logger.info("AI-Powered Façade Safety Predictor - Model Training")
    logger.info("=" * 60)

    # Step 1: Generate dataset
    logger.info("\n[1/5] Generating synthetic inspection dataset...")
    from dataset.generate_dataset import generate_dataset
    df = generate_dataset(n_samples=1200, output_dir="./dataset")
    logger.info(f"✓ Dataset generated: {len(df)} samples")

    # Step 2: Train NLP model
    logger.info("\n[2/5] Training NLP model (TF-IDF + Logistic Regression)...")
    from models.nlp_model import NLPModel
    nlp = NLPModel(model_dir="./saved_models")
    nlp_metrics = nlp.train(df)
    logger.info(f"✓ NLP Model - Accuracy: {nlp_metrics['defect_accuracy']:.4f}, F1: {nlp_metrics['defect_f1']:.4f}")

    # Step 3: Train Image model
    logger.info("\n[3/5] Training Image model (ResNet18 Transfer Learning)...")
    from models.image_model import ImageModel
    img = ImageModel(model_dir="./saved_models")
    img_metrics = img.train(epochs=5, batch_size=32)
    logger.info(f"✓ Image Model - Accuracy: {img_metrics['accuracy']:.4f}, F1: {img_metrics['f1']:.4f}")

    # Step 4: Train Fusion model
    logger.info("\n[4/5] Training Fusion models (Early + Attention)...")
    from models.fusion_model import FusionModel
    fusion = FusionModel(model_dir="./saved_models")
    fusion_metrics = fusion.train(n_samples=500, epochs=10)
    logger.info(f"✓ Fusion Model - Early F1: {fusion_metrics['early_fusion_f1']:.4f}, Attention F1: {fusion_metrics['attention_fusion_f1']:.4f}")

    # Step 5: Train Forecast model
    logger.info("\n[5/5] Training Forecast model (Linear Regression + Random Forest)...")
    from models.forecast_model import ForecastModel
    forecast = ForecastModel(model_dir="./saved_models")
    forecast_metrics = forecast.train()
    logger.info(f"✓ Forecast Model - LR R²: {forecast_metrics['lr_r2_6m']:.4f}, RF R²: {forecast_metrics['rf_r2_6m']:.4f}")

    logger.info("\n" + "=" * 60)
    logger.info("✅ ALL MODELS TRAINED SUCCESSFULLY!")
    logger.info("=" * 60)
    logger.info("\nYou can now start the server with:")
    logger.info("  python main.py")
    logger.info("  or: uvicorn main:app --reload --port 8000")

if __name__ == "__main__":
    main()
