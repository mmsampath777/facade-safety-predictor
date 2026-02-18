# AI-Powered Façade and Construction Safety Predictor

A multimodal AI system that combines Text Inspection Reports (NLP) and Façade Images (Computer Vision) to predict construction defects, severity, and risk scores.

## 🚀 Quick Start

### 1. Backend Setup
```powershell
cd backend
# Create a virtual environment
python -m venv venv
.\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Train the models (Required before first run)
python training/train_all.py

# Start the API server
python main.py
```
The API will be available at `http://localhost:8000`.

### 2. Frontend Setup
```powershell
cd frontend
# Install dependencies
npm install

# Start the development server
npm run dev
```
The Dashboard will be available at `http://localhost:5173`.

## 🧠 AI Features
- **NLP Module**: TF-IDF + Logistic Regression/SVM for classifying inspection text into 7 defect types.
- **Vision Module**: ResNet18 Transfer Learning for detecting visual defects (Crack, Corrosion, Moisture).
- **Fusion Layer**: Implements **Early Fusion** (embeddings), **Late Fusion** (weighted scores), and **Attention-based Fusion** (dynamic weights).
- **Forecasting**: Multi-model regressor (LR + Random Forest) predicting deterioration trends over 6–12 months.
- **Recommendation Engine**: Rule-based logic providing maintenance actions, urgency levels, and cost estimates.

## 📊 Dashboard Pages
- **Dashboard**: High-level overview of model performance and system health.
- **Text Analysis**: Direct NLP prediction from textual reports.
- **Image Analysis**: Computer vision analysis of uploaded façade photos.
- **Fusion Predict**: The core multimodal experience combining both inputs.
- **Forecast**: Predictive analytics for building deterioration.
- **Model Metrics**: Detailed breakdown of accuracy, F1-scores, and confusion matrices.
