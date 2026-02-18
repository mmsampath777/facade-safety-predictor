"""
Computer Vision Model - ResNet18 Transfer Learning
For façade defect detection from images
"""

import os
import io
import logging
import pickle
import numpy as np
from PIL import Image, ImageFilter
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import Dataset, DataLoader, TensorDataset
from torchvision import models, transforms
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score, confusion_matrix
)

logger = logging.getLogger(__name__)

# Device configuration
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
logger.info(f"Using device: {DEVICE}")


class FacadeImagePreprocessor:
    """Image preprocessing pipeline."""

    def __init__(self, img_size=224):
        self.img_size = img_size
        self.train_transform = transforms.Compose([
            transforms.Resize((img_size, img_size)),
            transforms.RandomHorizontalFlip(p=0.5),
            transforms.RandomVerticalFlip(p=0.3),
            transforms.RandomRotation(degrees=15),
            transforms.ColorJitter(brightness=0.3, contrast=0.3, saturation=0.2),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])
        self.val_transform = transforms.Compose([
            transforms.Resize((img_size, img_size)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])

    def preprocess_for_inference(self, image: Image.Image) -> torch.Tensor:
        """Preprocess a single image for inference."""
        if image.mode != 'RGB':
            image = image.convert('RGB')

        # Apply Gaussian noise removal (smoothing)
        image = image.filter(ImageFilter.GaussianBlur(radius=0.5))

        tensor = self.val_transform(image)
        return tensor.unsqueeze(0).to(DEVICE)

    def preprocess_bytes(self, image_bytes: bytes) -> torch.Tensor:
        """Preprocess image from bytes."""
        image = Image.open(io.BytesIO(image_bytes))
        return self.preprocess_for_inference(image)


class ResNet18Classifier(nn.Module):
    """ResNet18-based façade defect classifier."""

    def __init__(self, num_classes=4, pretrained=True):
        super(ResNet18Classifier, self).__init__()
        self.num_classes = num_classes

        # Load pretrained ResNet18
        if pretrained:
            self.backbone = models.resnet18(weights=models.ResNet18_Weights.IMAGENET1K_V1)
        else:
            self.backbone = models.resnet18(weights=None)

        # Get feature dimension
        feature_dim = self.backbone.fc.in_features

        # Replace final layer
        self.backbone.fc = nn.Identity()

        # Custom classifier head
        self.classifier = nn.Sequential(
            nn.Linear(feature_dim, 256),
            nn.ReLU(),
            nn.Dropout(0.4),
            nn.Linear(256, 128),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(128, num_classes),
        )

    def forward(self, x):
        features = self.backbone(x)
        output = self.classifier(features)
        return output

    def get_features(self, x):
        """Extract feature embeddings."""
        return self.backbone(x)


class ImageModel:
    """Complete image model with training and inference."""

    DEFECT_CLASSES = ["crack", "corrosion", "moisture_damage", "healthy"]
    DEFECT_RISK_MAP = {
        "crack": 0.80,
        "corrosion": 0.70,
        "moisture_damage": 0.60,
        "healthy": 0.10,
    }

    def __init__(self, model_dir="./saved_models", num_classes=4):
        self.model_dir = model_dir
        self.num_classes = num_classes
        self.preprocessor = FacadeImagePreprocessor()
        self.model = None
        self.metrics = {}
        os.makedirs(model_dir, exist_ok=True)

    def build_model(self):
        """Build ResNet18 model."""
        self.model = ResNet18Classifier(
            num_classes=self.num_classes,
            pretrained=True
        ).to(DEVICE)
        return self.model

    def generate_synthetic_training_data(self, n_samples=500):
        """Generate synthetic image tensors for demo training."""
        logger.info(f"Generating {n_samples} synthetic image samples for training...")

        # Create synthetic image tensors (simulating different defect patterns)
        X = []
        y = []

        for i in range(n_samples):
            class_idx = i % self.num_classes

            # Create class-specific synthetic patterns
            img_tensor = torch.zeros(3, 224, 224)

            if class_idx == 0:  # crack - dark lines
                img_tensor = torch.rand(3, 224, 224) * 0.3
                # Add crack-like patterns
                for j in range(5):
                    x_start = np.random.randint(0, 200)
                    img_tensor[:, x_start:x_start+2, :] = 0.0
            elif class_idx == 1:  # corrosion - reddish
                img_tensor[0] = torch.rand(224, 224) * 0.8 + 0.2  # Red channel
                img_tensor[1] = torch.rand(224, 224) * 0.3
                img_tensor[2] = torch.rand(224, 224) * 0.2
            elif class_idx == 2:  # moisture - bluish/dark
                img_tensor[0] = torch.rand(224, 224) * 0.3
                img_tensor[1] = torch.rand(224, 224) * 0.4
                img_tensor[2] = torch.rand(224, 224) * 0.7 + 0.3
            else:  # healthy - uniform gray
                val = torch.rand(1).item() * 0.4 + 0.4
                img_tensor = torch.ones(3, 224, 224) * val + torch.rand(3, 224, 224) * 0.1

            X.append(img_tensor)
            y.append(class_idx)

        return torch.stack(X), torch.tensor(y, dtype=torch.long)

    def train(self, epochs=5, batch_size=32):
        """Train the image model."""
        logger.info("Training image model...")

        if self.model is None:
            self.build_model()

        # Generate synthetic training data
        X, y = self.generate_synthetic_training_data(n_samples=600)

        # Split
        split_idx = int(0.8 * len(X))
        X_train, X_val = X[:split_idx], X[split_idx:]
        y_train, y_val = y[:split_idx], y[split_idx:]

        train_dataset = TensorDataset(X_train, y_train)
        val_dataset = TensorDataset(X_val, y_val)

        train_loader = DataLoader(train_dataset, batch_size=batch_size, shuffle=True)
        val_loader = DataLoader(val_dataset, batch_size=batch_size)

        # Optimizer and loss
        optimizer = optim.Adam(self.model.parameters(), lr=0.001, weight_decay=1e-4)
        criterion = nn.CrossEntropyLoss()
        scheduler = optim.lr_scheduler.StepLR(optimizer, step_size=3, gamma=0.5)

        train_losses = []
        val_losses = []

        for epoch in range(epochs):
            # Training phase
            self.model.train()
            train_loss = 0.0
            for batch_X, batch_y in train_loader:
                batch_X, batch_y = batch_X.to(DEVICE), batch_y.to(DEVICE)
                optimizer.zero_grad()
                outputs = self.model(batch_X)
                loss = criterion(outputs, batch_y)
                loss.backward()
                optimizer.step()
                train_loss += loss.item()

            # Validation phase
            self.model.eval()
            val_loss = 0.0
            all_preds = []
            all_labels = []

            with torch.no_grad():
                for batch_X, batch_y in val_loader:
                    batch_X, batch_y = batch_X.to(DEVICE), batch_y.to(DEVICE)
                    outputs = self.model(batch_X)
                    loss = criterion(outputs, batch_y)
                    val_loss += loss.item()
                    preds = torch.argmax(outputs, dim=1).cpu().numpy()
                    all_preds.extend(preds)
                    all_labels.extend(batch_y.cpu().numpy())

            scheduler.step()
            avg_train_loss = train_loss / len(train_loader)
            avg_val_loss = val_loss / len(val_loader)
            train_losses.append(avg_train_loss)
            val_losses.append(avg_val_loss)

            logger.info(f"Epoch {epoch+1}/{epochs} - Train Loss: {avg_train_loss:.4f}, Val Loss: {avg_val_loss:.4f}")

        # Final metrics
        self.metrics = {
            "accuracy": float(accuracy_score(all_labels, all_preds)),
            "precision": float(precision_score(all_labels, all_preds, average='weighted', zero_division=0)),
            "recall": float(recall_score(all_labels, all_preds, average='weighted', zero_division=0)),
            "f1": float(f1_score(all_labels, all_preds, average='weighted', zero_division=0)),
            "confusion_matrix": confusion_matrix(all_labels, all_preds).tolist(),
            "classes": self.DEFECT_CLASSES,
            "train_losses": train_losses,
            "val_losses": val_losses,
        }

        logger.info(f"Image Model Metrics: {self.metrics}")
        self.save()
        return self.metrics

    def predict(self, image_bytes: bytes) -> dict:
        """Predict defect from image bytes."""
        if self.model is None:
            self.load()

        self.model.eval()

        # Preprocess
        tensor = self.preprocessor.preprocess_bytes(image_bytes)

        with torch.no_grad():
            outputs = self.model(tensor)
            probs = torch.softmax(outputs, dim=1)[0].cpu().numpy()
            features = self.model.get_features(tensor)[0].cpu().numpy()

        pred_idx = int(np.argmax(probs))
        pred_class = self.DEFECT_CLASSES[pred_idx]
        confidence = float(probs[pred_idx])

        # Calculate specific probabilities
        crack_prob = float(probs[0]) if len(probs) > 0 else 0.0
        corrosion_prob = float(probs[1]) if len(probs) > 1 else 0.0
        moisture_prob = float(probs[2]) if len(probs) > 2 else 0.0
        healthy_prob = float(probs[3]) if len(probs) > 3 else 0.0

        # Image risk score
        image_risk_score = self.DEFECT_RISK_MAP.get(pred_class, 0.3) * confidence
        image_risk_score = min(1.0, image_risk_score + (1 - healthy_prob) * 0.2)

        return {
            "predicted_class": pred_class,
            "confidence": confidence,
            "crack_probability": crack_prob,
            "corrosion_probability": corrosion_prob,
            "moisture_probability": moisture_prob,
            "healthy_probability": healthy_prob,
            "all_probabilities": {
                cls: float(prob)
                for cls, prob in zip(self.DEFECT_CLASSES, probs)
            },
            "image_risk_score": round(image_risk_score, 4),
            "image_embedding": features[:64].tolist(),  # First 64 features
        }

    def save(self):
        """Save model."""
        model_path = os.path.join(self.model_dir, "image_model.pth")
        torch.save({
            'model_state_dict': self.model.state_dict(),
            'num_classes': self.num_classes,
            'metrics': self.metrics,
            'classes': self.DEFECT_CLASSES,
        }, model_path)
        logger.info(f"Image model saved to {model_path}")

    def load(self):
        """Load model."""
        model_path = os.path.join(self.model_dir, "image_model.pth")
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Image model not found at {model_path}. Run training first.")

        checkpoint = torch.load(model_path, map_location=DEVICE)
        self.num_classes = checkpoint['num_classes']
        self.metrics = checkpoint.get('metrics', {})

        self.model = ResNet18Classifier(
            num_classes=self.num_classes,
            pretrained=False
        ).to(DEVICE)
        self.model.load_state_dict(checkpoint['model_state_dict'])
        self.model.eval()
        logger.info("Image model loaded successfully")

    def is_trained(self) -> bool:
        model_path = os.path.join(self.model_dir, "image_model.pth")
        return os.path.exists(model_path)
