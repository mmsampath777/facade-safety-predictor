"""
Fusion Model - Combines Text and Image predictions
Implements Early Fusion, Late Fusion, and Attention-based Fusion
"""

import os
import pickle
import logging
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
from sklearn.metrics import accuracy_score, f1_score

logger = logging.getLogger(__name__)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")


class EarlyFusionMLP(nn.Module):
    """Early Fusion: Concatenate text + image embeddings, feed to MLP."""

    def __init__(self, text_dim=50, image_dim=64, num_classes=4):
        super(EarlyFusionMLP, self).__init__()
        input_dim = text_dim + image_dim

        self.mlp = nn.Sequential(
            nn.Linear(input_dim, 256),
            nn.ReLU(),
            nn.BatchNorm1d(256),
            nn.Dropout(0.4),
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(128, 64),
            nn.ReLU(),
            nn.Linear(64, num_classes),
        )

    def forward(self, text_emb, image_emb):
        combined = torch.cat([text_emb, image_emb], dim=1)
        return self.mlp(combined)


class AttentionFusion(nn.Module):
    """Attention-based Fusion: Learn dynamic weights for text vs image."""

    def __init__(self, text_dim=50, image_dim=64, hidden_dim=128, num_classes=4):
        super(AttentionFusion, self).__init__()

        # Project to same dimension
        self.text_proj = nn.Linear(text_dim, hidden_dim)
        self.image_proj = nn.Linear(image_dim, hidden_dim)

        # Attention mechanism
        self.attention = nn.Sequential(
            nn.Linear(hidden_dim * 2, hidden_dim),
            nn.Tanh(),
            nn.Linear(hidden_dim, 2),
            nn.Softmax(dim=1),
        )

        # Classifier
        self.classifier = nn.Sequential(
            nn.Linear(hidden_dim, 64),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(64, num_classes),
        )

    def forward(self, text_emb, image_emb):
        text_feat = torch.relu(self.text_proj(text_emb))
        image_feat = torch.relu(self.image_proj(image_emb))

        # Compute attention weights
        combined = torch.cat([text_feat, image_feat], dim=1)
        weights = self.attention(combined)  # [batch, 2]

        # Weighted combination
        fused = weights[:, 0:1] * text_feat + weights[:, 1:2] * image_feat

        output = self.classifier(fused)
        return output, weights


class FusionModel:
    """Complete fusion model combining text and image predictions."""

    DEFECT_CLASSES = ["crack", "corrosion", "moisture_damage", "healthy"]
    SEVERITY_CLASSES = ["low", "medium", "high", "critical"]

    def __init__(self, model_dir="./saved_models"):
        self.model_dir = model_dir
        self.early_fusion_model = None
        self.attention_fusion_model = None
        self.metrics = {}
        os.makedirs(model_dir, exist_ok=True)

    def late_fusion(self, text_risk: float, image_risk: float,
                    text_result: dict, image_result: dict) -> dict:
        """
        Late Fusion: Weighted combination of risk scores.
        Final_Risk = 0.6 * Text_Risk + 0.4 * Image_Risk
        """
        final_risk = 0.6 * text_risk + 0.4 * image_risk

        # Combine defect predictions
        text_defect = text_result.get("defect_type", "unknown")
        image_defect = image_result.get("predicted_class", "unknown")

        text_conf = text_result.get("defect_confidence", 0.5)
        image_conf = image_result.get("confidence", 0.5)

        # Weighted defect decision
        if text_conf >= image_conf:
            final_defect = text_defect
        else:
            final_defect = image_defect

        # Severity from risk score
        if final_risk > 0.75:
            severity = "critical"
        elif final_risk > 0.5:
            severity = "high"
        elif final_risk > 0.25:
            severity = "medium"
        else:
            severity = "low"

        return {
            "fusion_type": "late",
            "final_risk_score": round(final_risk, 4),
            "final_defect_type": final_defect,
            "final_severity": severity,
            "text_weight": 0.6,
            "image_weight": 0.4,
            "text_risk_contribution": round(0.6 * text_risk, 4),
            "image_risk_contribution": round(0.4 * image_risk, 4),
        }

    def attention_fusion_predict(self, text_embedding: list, image_embedding: list,
                                  text_risk: float, image_risk: float) -> dict:
        """Attention-based fusion with learned weights."""
        if self.attention_fusion_model is None:
            # Fallback to computed attention
            text_emb = np.array(text_embedding[:50])
            image_emb = np.array(image_embedding[:64])

            # Compute attention based on embedding norms
            text_norm = np.linalg.norm(text_emb) + 1e-8
            image_norm = np.linalg.norm(image_emb) + 1e-8
            total = text_norm + image_norm
            text_weight = text_norm / total
            image_weight = image_norm / total
        else:
            self.attention_fusion_model.eval()
            with torch.no_grad():
                text_t = torch.tensor(text_embedding[:50], dtype=torch.float32).unsqueeze(0).to(DEVICE)
                image_t = torch.tensor(image_embedding[:64], dtype=torch.float32).unsqueeze(0).to(DEVICE)
                _, weights = self.attention_fusion_model(text_t, image_t)
                text_weight = float(weights[0, 0].cpu())
                image_weight = float(weights[0, 1].cpu())

        final_risk = text_weight * text_risk + image_weight * image_risk

        if final_risk > 0.75:
            severity = "critical"
        elif final_risk > 0.5:
            severity = "high"
        elif final_risk > 0.25:
            severity = "medium"
        else:
            severity = "low"

        return {
            "fusion_type": "attention",
            "final_risk_score": round(final_risk, 4),
            "final_severity": severity,
            "text_attention_weight": round(text_weight, 4),
            "image_attention_weight": round(image_weight, 4),
        }

    def early_fusion_predict(self, text_embedding: list, image_embedding: list,
                              text_risk: float, image_risk: float) -> dict:
        """Early fusion: concatenate embeddings."""
        if self.early_fusion_model is None:
            # Fallback: simple concatenation + linear combination
            combined_risk = (text_risk + image_risk) / 2.0
        else:
            self.early_fusion_model.eval()
            with torch.no_grad():
                text_t = torch.tensor(text_embedding[:50], dtype=torch.float32).unsqueeze(0).to(DEVICE)
                image_t = torch.tensor(image_embedding[:64], dtype=torch.float32).unsqueeze(0).to(DEVICE)
                output = self.early_fusion_model(text_t, image_t)
                probs = torch.softmax(output, dim=1)[0].cpu().numpy()
                # Map class probabilities to risk
                risk_weights = [0.8, 0.7, 0.6, 0.1]
                combined_risk = float(np.dot(probs, risk_weights[:len(probs)]))

        combined_risk = min(1.0, combined_risk)

        if combined_risk > 0.75:
            severity = "critical"
        elif combined_risk > 0.5:
            severity = "high"
        elif combined_risk > 0.25:
            severity = "medium"
        else:
            severity = "low"

        return {
            "fusion_type": "early",
            "final_risk_score": round(combined_risk, 4),
            "final_severity": severity,
        }

    def predict_all_fusions(self, text_result: dict, image_result: dict) -> dict:
        """Run all three fusion methods and return combined results."""
        text_risk = text_result.get("text_risk_score", 0.5)
        image_risk = image_result.get("image_risk_score", 0.5)
        text_embedding = text_result.get("text_embedding", [0.0] * 50)
        image_embedding = image_result.get("image_embedding", [0.0] * 64)

        # Pad embeddings if needed
        text_embedding = (text_embedding + [0.0] * 50)[:50]
        image_embedding = (image_embedding + [0.0] * 64)[:64]

        late = self.late_fusion(text_risk, image_risk, text_result, image_result)
        attention = self.attention_fusion_predict(text_embedding, image_embedding, text_risk, image_risk)
        early = self.early_fusion_predict(text_embedding, image_embedding, text_risk, image_risk)

        # Final ensemble: average of all three
        final_risk = (late["final_risk_score"] + attention["final_risk_score"] + early["final_risk_score"]) / 3.0

        if final_risk > 0.75:
            final_severity = "critical"
        elif final_risk > 0.5:
            final_severity = "high"
        elif final_risk > 0.25:
            final_severity = "medium"
        else:
            final_severity = "low"

        return {
            "late_fusion": late,
            "attention_fusion": attention,
            "early_fusion": early,
            "ensemble_risk_score": round(final_risk, 4),
            "ensemble_severity": final_severity,
            "final_defect_type": late.get("final_defect_type", text_result.get("defect_type", "unknown")),
            "text_risk_score": text_risk,
            "image_risk_score": image_risk,
        }

    def train(self, n_samples=500, epochs=10):
        """Train early fusion and attention fusion models."""
        logger.info("Training fusion models...")

        # Generate synthetic fusion training data
        text_embs = torch.randn(n_samples, 50)
        image_embs = torch.randn(n_samples, 64)
        labels = torch.randint(0, 4, (n_samples,))

        split_idx = int(0.8 * n_samples)
        X_text_train = text_embs[:split_idx]
        X_image_train = image_embs[:split_idx]
        y_train = labels[:split_idx]
        X_text_val = text_embs[split_idx:]
        X_image_val = image_embs[split_idx:]
        y_val = labels[split_idx:]

        # Train Early Fusion
        self.early_fusion_model = EarlyFusionMLP(text_dim=50, image_dim=64, num_classes=4).to(DEVICE)
        optimizer = optim.Adam(self.early_fusion_model.parameters(), lr=0.001)
        criterion = nn.CrossEntropyLoss()

        for epoch in range(epochs):
            self.early_fusion_model.train()
            optimizer.zero_grad()
            outputs = self.early_fusion_model(X_text_train.to(DEVICE), X_image_train.to(DEVICE))
            loss = criterion(outputs, y_train.to(DEVICE))
            loss.backward()
            optimizer.step()

        # Train Attention Fusion
        self.attention_fusion_model = AttentionFusion(text_dim=50, image_dim=64, num_classes=4).to(DEVICE)
        optimizer2 = optim.Adam(self.attention_fusion_model.parameters(), lr=0.001)

        for epoch in range(epochs):
            self.attention_fusion_model.train()
            optimizer2.zero_grad()
            outputs, _ = self.attention_fusion_model(X_text_train.to(DEVICE), X_image_train.to(DEVICE))
            loss = criterion(outputs, y_train.to(DEVICE))
            loss.backward()
            optimizer2.step()

        # Evaluate
        self.early_fusion_model.eval()
        self.attention_fusion_model.eval()
        with torch.no_grad():
            ef_out = self.early_fusion_model(X_text_val.to(DEVICE), X_image_val.to(DEVICE))
            ef_preds = torch.argmax(ef_out, dim=1).cpu().numpy()

            af_out, _ = self.attention_fusion_model(X_text_val.to(DEVICE), X_image_val.to(DEVICE))
            af_preds = torch.argmax(af_out, dim=1).cpu().numpy()

        y_val_np = y_val.numpy()
        self.metrics = {
            "early_fusion_accuracy": float(accuracy_score(y_val_np, ef_preds)),
            "early_fusion_f1": float(f1_score(y_val_np, ef_preds, average='weighted', zero_division=0)),
            "attention_fusion_accuracy": float(accuracy_score(y_val_np, af_preds)),
            "attention_fusion_f1": float(f1_score(y_val_np, af_preds, average='weighted', zero_division=0)),
        }

        logger.info(f"Fusion Model Metrics: {self.metrics}")
        self.save()
        return self.metrics

    def save(self):
        """Save fusion models."""
        if self.early_fusion_model:
            torch.save(self.early_fusion_model.state_dict(),
                       os.path.join(self.model_dir, "early_fusion.pth"))
        if self.attention_fusion_model:
            torch.save(self.attention_fusion_model.state_dict(),
                       os.path.join(self.model_dir, "attention_fusion.pth"))

        with open(os.path.join(self.model_dir, "fusion_metrics.pkl"), 'wb') as f:
            pickle.dump(self.metrics, f)
        logger.info("Fusion models saved")

    def load(self):
        """Load fusion models."""
        ef_path = os.path.join(self.model_dir, "early_fusion.pth")
        af_path = os.path.join(self.model_dir, "attention_fusion.pth")

        if os.path.exists(ef_path):
            self.early_fusion_model = EarlyFusionMLP(text_dim=50, image_dim=64, num_classes=4).to(DEVICE)
            self.early_fusion_model.load_state_dict(torch.load(ef_path, map_location=DEVICE))
            self.early_fusion_model.eval()

        if os.path.exists(af_path):
            self.attention_fusion_model = AttentionFusion(text_dim=50, image_dim=64, num_classes=4).to(DEVICE)
            self.attention_fusion_model.load_state_dict(torch.load(af_path, map_location=DEVICE))
            self.attention_fusion_model.eval()

        metrics_path = os.path.join(self.model_dir, "fusion_metrics.pkl")
        if os.path.exists(metrics_path):
            with open(metrics_path, 'rb') as f:
                self.metrics = pickle.load(f)

        logger.info("Fusion models loaded")

    def is_trained(self) -> bool:
        return os.path.exists(os.path.join(self.model_dir, "early_fusion.pth"))
