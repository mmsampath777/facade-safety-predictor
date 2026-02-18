"""
NLP Text Model - SVM/Logistic Regression with TF-IDF
Trains on synthetic inspection reports for defect classification
"""

import os
import re
import pickle
import logging
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, confusion_matrix, classification_report
)
from sklearn.preprocessing import LabelEncoder
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import word_tokenize

logger = logging.getLogger(__name__)

# Download NLTK resources
def download_nltk_resources():
    resources = ['punkt', 'stopwords', 'wordnet', 'omw-1.4', 'punkt_tab']
    for resource in resources:
        try:
            nltk.download(resource, quiet=True)
        except Exception as e:
            logger.warning(f"Could not download {resource}: {e}")

download_nltk_resources()


class TextPreprocessor:
    """NLP preprocessing pipeline."""

    def __init__(self):
        self.lemmatizer = WordNetLemmatizer()
        try:
            self.stop_words = set(stopwords.words('english'))
        except:
            self.stop_words = set()

    def preprocess(self, text: str) -> str:
        """Full preprocessing pipeline."""
        # Lowercase
        text = text.lower()

        # Remove special characters
        text = re.sub(r'[^a-zA-Z\s]', ' ', text)

        # Tokenize
        try:
            tokens = word_tokenize(text)
        except:
            tokens = text.split()

        # Remove stopwords and lemmatize
        tokens = [
            self.lemmatizer.lemmatize(token)
            for token in tokens
            if token not in self.stop_words and len(token) > 2
        ]

        return ' '.join(tokens)

    def preprocess_batch(self, texts):
        return [self.preprocess(t) for t in texts]


class NLPModel:
    """TF-IDF + Logistic Regression/SVM for text classification."""

    def __init__(self, model_type="logistic", model_dir="./saved_models"):
        self.model_type = model_type
        self.model_dir = model_dir
        self.preprocessor = TextPreprocessor()
        self.label_encoder = LabelEncoder()
        self.severity_encoder = LabelEncoder()
        self.pipeline = None
        self.severity_pipeline = None
        self.metrics = {}
        os.makedirs(model_dir, exist_ok=True)

    def build_pipeline(self, model_type="logistic"):
        """Build sklearn pipeline."""
        if model_type == "svm":
            classifier = SVC(kernel='rbf', C=1.0, probability=True, random_state=42)
        else:
            classifier = LogisticRegression(
                max_iter=1000, C=1.0, random_state=42
            )

        pipeline = Pipeline([
            ('tfidf', TfidfVectorizer(
                max_features=5000,
                ngram_range=(1, 2),
                min_df=2,
                max_df=0.95,
                sublinear_tf=True,
            )),
            ('classifier', classifier),
        ])
        return pipeline

    def train(self, df: pd.DataFrame):
        """Train the NLP model."""
        logger.info("Training NLP model...")

        # Preprocess texts
        texts = self.preprocessor.preprocess_batch(df['report_text'].tolist())

        # Encode labels
        defect_labels = self.label_encoder.fit_transform(df['defect_type'])
        severity_labels = self.severity_encoder.fit_transform(df['severity'])

        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            texts, defect_labels, test_size=0.2, random_state=42, stratify=defect_labels
        )
        _, _, ys_train, ys_test = train_test_split(
            texts, severity_labels, test_size=0.2, random_state=42
        )

        # Train defect type classifier
        self.pipeline = self.build_pipeline(self.model_type)
        self.pipeline.fit(X_train, y_train)

        # Train severity classifier
        self.severity_pipeline = self.build_pipeline("logistic")
        self.severity_pipeline.fit(X_train, ys_train)

        # Evaluate
        y_pred = self.pipeline.predict(X_test)
        ys_pred = self.severity_pipeline.predict(X_test)

        self.metrics = {
            "defect_accuracy": float(accuracy_score(y_test, y_pred)),
            "defect_precision": float(precision_score(y_test, y_pred, average='weighted', zero_division=0)),
            "defect_recall": float(recall_score(y_test, y_pred, average='weighted', zero_division=0)),
            "defect_f1": float(f1_score(y_test, y_pred, average='weighted', zero_division=0)),
            "severity_accuracy": float(accuracy_score(ys_test, ys_pred)),
            "confusion_matrix": confusion_matrix(y_test, y_pred).tolist(),
            "classes": self.label_encoder.classes_.tolist(),
            "severity_classes": self.severity_encoder.classes_.tolist(),
        }

        logger.info(f"NLP Model Metrics: {self.metrics}")
        self.save()
        return self.metrics

    def predict(self, text: str) -> dict:
        """Predict defect type and severity from text."""
        if self.pipeline is None:
            self.load()

        processed = self.preprocessor.preprocess(text)

        # Defect type prediction
        defect_probs = self.pipeline.predict_proba([processed])[0]
        defect_idx = np.argmax(defect_probs)
        defect_type = self.label_encoder.classes_[defect_idx]
        defect_confidence = float(defect_probs[defect_idx])

        # Severity prediction
        severity_probs = self.severity_pipeline.predict_proba([processed])[0]
        severity_idx = np.argmax(severity_probs)
        severity = self.severity_encoder.classes_[severity_idx]
        severity_confidence = float(severity_probs[severity_idx])

        # Calculate risk score from severity
        severity_risk_map = {"low": 0.2, "medium": 0.5, "high": 0.75, "critical": 0.95}
        base_risk = severity_risk_map.get(severity, 0.3)

        # Adjust by defect type
        defect_risk_map = {
            "crack": 0.25, "corrosion": 0.20, "spalling": 0.30,
            "moisture_damage": 0.15, "delamination": 0.25,
            "efflorescence": 0.10, "none": 0.0
        }
        defect_risk = defect_risk_map.get(defect_type, 0.1)
        text_risk_score = min(1.0, (base_risk * 0.6 + defect_risk * 0.4) * defect_confidence)

        # All class probabilities
        all_defect_probs = {
            cls: float(prob)
            for cls, prob in zip(self.label_encoder.classes_, defect_probs)
        }
        all_severity_probs = {
            cls: float(prob)
            for cls, prob in zip(self.severity_encoder.classes_, severity_probs)
        }

        return {
            "defect_type": defect_type,
            "defect_confidence": defect_confidence,
            "defect_probabilities": all_defect_probs,
            "severity": severity,
            "severity_confidence": severity_confidence,
            "severity_probabilities": all_severity_probs,
            "text_risk_score": round(text_risk_score, 4),
            "text_embedding": self._get_tfidf_embedding(processed),
        }

    def _get_tfidf_embedding(self, text: str) -> list:
        """Get TF-IDF feature vector (truncated for API response)."""
        try:
            tfidf = self.pipeline.named_steps['tfidf']
            vec = tfidf.transform([text]).toarray()[0]
            # Return top 50 features as embedding representation
            top_indices = np.argsort(vec)[-50:]
            embedding = vec[top_indices].tolist()
            return embedding
        except:
            return [0.0] * 50

    def save(self):
        """Save model to disk."""
        model_path = os.path.join(self.model_dir, "nlp_model.pkl")
        with open(model_path, 'wb') as f:
            pickle.dump({
                'pipeline': self.pipeline,
                'severity_pipeline': self.severity_pipeline,
                'label_encoder': self.label_encoder,
                'severity_encoder': self.severity_encoder,
                'metrics': self.metrics,
            }, f)
        logger.info(f"NLP model saved to {model_path}")

    def load(self):
        """Load model from disk."""
        model_path = os.path.join(self.model_dir, "nlp_model.pkl")
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"NLP model not found at {model_path}. Run training first.")

        with open(model_path, 'rb') as f:
            data = pickle.load(f)

        self.pipeline = data['pipeline']
        self.severity_pipeline = data['severity_pipeline']
        self.label_encoder = data['label_encoder']
        self.severity_encoder = data['severity_encoder']
        self.metrics = data['metrics']
        logger.info("NLP model loaded successfully")

    def is_trained(self) -> bool:
        model_path = os.path.join(self.model_dir, "nlp_model.pkl")
        return os.path.exists(model_path)
