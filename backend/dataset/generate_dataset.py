"""
Synthetic Inspection Report Dataset Generator
Generates 1000+ synthetic façade inspection reports with structured data
"""

import random
import csv
import json
import os
import numpy as np
import pandas as pd
from datetime import datetime

random.seed(42)
np.random.seed(42)

# Templates for report generation
DEFECT_TYPES = ["crack", "corrosion", "spalling", "moisture_damage", "delamination", "efflorescence", "none"]
SEVERITY_LEVELS = ["low", "medium", "high", "critical"]
LOCATIONS = ["north facade", "south facade", "east facade", "west facade", "roof", "foundation", "balcony", "window frame"]
MATERIALS = ["concrete", "brick", "stone", "metal cladding", "glass", "render", "timber"]
WEATHER_CONDITIONS = ["dry", "humid", "wet", "freeze-thaw cycles", "coastal salt exposure"]

CRACK_TEMPLATES = [
    "Hairline cracks observed on {location} of the {material} surface. Width approximately {width}mm.",
    "Structural cracks detected on {location}. Cracks extend {length}cm with {width}mm width.",
    "Multiple diagonal cracks visible on {location}. Pattern suggests {cause}.",
    "Longitudinal cracking found on {location} surface. Crack depth estimated at {depth}mm.",
    "Map cracking (crazing) observed across {location}. Likely due to {cause}.",
]

CORROSION_TEMPLATES = [
    "Rust staining visible on {location}. Metal reinforcement corrosion suspected.",
    "Corrosion of metal cladding on {location}. Surface area affected: {area}%.",
    "Iron oxide deposits found on {location} indicating active corrosion process.",
    "Galvanic corrosion detected at metal-concrete interface on {location}.",
    "Surface rust and pitting observed on {location} metal components.",
]

MOISTURE_TEMPLATES = [
    "Water infiltration detected on {location}. Damp patches covering {area}% of surface.",
    "Efflorescence and moisture staining on {location}. Active water ingress suspected.",
    "Moisture meter readings elevated on {location}: {moisture}% relative humidity.",
    "Water ponding observed near {location}. Drainage system requires inspection.",
    "Condensation and mold growth on {location} interior surface.",
]

SPALLING_TEMPLATES = [
    "Concrete spalling on {location}. Exposed rebar visible in {area}% of affected area.",
    "Surface delamination and spalling detected on {location}. Depth: {depth}mm.",
    "Freeze-thaw spalling on {location}. Multiple fragments detached.",
    "Impact-induced spalling on {location}. Structural integrity assessment required.",
    "Progressive spalling on {location}. Immediate safety barrier recommended.",
]

GOOD_CONDITION_TEMPLATES = [
    "Routine inspection of {location} shows no significant defects. Surface in good condition.",
    "Annual inspection completed. {location} facade shows minor weathering only.",
    "No structural concerns identified on {location}. Maintenance up to date.",
    "Surface coating on {location} intact. Minor aesthetic wear noted.",
    "Inspection reveals {location} in satisfactory condition. Next inspection in 12 months.",
]


def generate_report_text(defect_type, location, material, severity):
    """Generate realistic inspection report text."""
    width = round(random.uniform(0.1, 5.0), 1)
    length = round(random.uniform(5, 100), 1)
    depth = round(random.uniform(1, 30), 1)
    area = round(random.uniform(5, 60), 1)
    moisture = round(random.uniform(60, 95), 1)
    causes = ["thermal expansion", "structural settlement", "overloading", "poor construction", "aging"]
    cause = random.choice(causes)

    if defect_type == "crack":
        template = random.choice(CRACK_TEMPLATES)
        text = template.format(location=location, material=material, width=width,
                               length=length, depth=depth, cause=cause)
    elif defect_type == "corrosion":
        template = random.choice(CORROSION_TEMPLATES)
        text = template.format(location=location, area=area)
    elif defect_type in ["moisture_damage", "efflorescence"]:
        template = random.choice(MOISTURE_TEMPLATES)
        text = template.format(location=location, area=area, moisture=moisture)
    elif defect_type == "spalling":
        template = random.choice(SPALLING_TEMPLATES)
        text = template.format(location=location, area=area, depth=depth)
    else:
        template = random.choice(GOOD_CONDITION_TEMPLATES)
        text = template.format(location=location)

    # Add severity context
    if severity == "critical":
        text += f" URGENT: Immediate structural assessment required. Safety risk identified."
    elif severity == "high":
        text += f" Recommend priority maintenance within 30 days."
    elif severity == "medium":
        text += f" Schedule maintenance within 3 months."
    else:
        text += f" Monitor during next routine inspection."

    return text


def calculate_risk_label(building_age, defect_type, maintenance_years, moisture_level, severity):
    """Calculate risk label based on features."""
    risk_score = 0.0

    # Age factor
    if building_age > 50:
        risk_score += 0.3
    elif building_age > 30:
        risk_score += 0.2
    elif building_age > 15:
        risk_score += 0.1

    # Defect type factor
    defect_risks = {
        "crack": 0.25,
        "corrosion": 0.20,
        "spalling": 0.30,
        "moisture_damage": 0.15,
        "delamination": 0.25,
        "efflorescence": 0.10,
        "none": 0.0,
    }
    risk_score += defect_risks.get(defect_type, 0.1)

    # Maintenance factor
    if maintenance_years > 10:
        risk_score += 0.2
    elif maintenance_years > 5:
        risk_score += 0.1

    # Moisture factor
    if moisture_level > 80:
        risk_score += 0.15
    elif moisture_level > 60:
        risk_score += 0.08

    # Severity factor
    severity_risks = {"critical": 0.3, "high": 0.2, "medium": 0.1, "low": 0.0}
    risk_score += severity_risks.get(severity, 0.0)

    # Add noise
    risk_score += random.uniform(-0.05, 0.05)
    risk_score = max(0.0, min(1.0, risk_score))

    # Classify
    if risk_score > 0.75:
        return "high_risk", risk_score
    elif risk_score > 0.5:
        return "medium_risk", risk_score
    else:
        return "low_risk", risk_score


def generate_dataset(n_samples=1200, output_dir="./dataset"):
    """Generate synthetic inspection dataset."""
    os.makedirs(output_dir, exist_ok=True)

    records = []

    for i in range(n_samples):
        # Random features
        building_age = random.randint(1, 80)
        defect_type = random.choices(
            DEFECT_TYPES,
            weights=[20, 15, 12, 18, 10, 10, 15],
            k=1
        )[0]
        maintenance_years = random.randint(0, 15)
        moisture_level = round(random.uniform(20, 95), 1)
        location = random.choice(LOCATIONS)
        material = random.choice(MATERIALS)

        # Determine severity based on features
        if building_age > 40 and maintenance_years > 8:
            severity = random.choices(SEVERITY_LEVELS, weights=[10, 20, 40, 30], k=1)[0]
        elif building_age > 20:
            severity = random.choices(SEVERITY_LEVELS, weights=[20, 35, 30, 15], k=1)[0]
        else:
            severity = random.choices(SEVERITY_LEVELS, weights=[40, 35, 20, 5], k=1)[0]

        risk_label, risk_score = calculate_risk_label(
            building_age, defect_type, maintenance_years, moisture_level, severity
        )

        # Generate report text
        report_text = generate_report_text(defect_type, location, material, severity)

        record = {
            "id": i + 1,
            "building_age": building_age,
            "defect_type": defect_type,
            "maintenance_years": maintenance_years,
            "moisture_level": moisture_level,
            "severity": severity,
            "location": location,
            "material": material,
            "risk_score": round(risk_score, 3),
            "risk_label": risk_label,
            "report_text": report_text,
            "inspection_date": f"2024-{random.randint(1,12):02d}-{random.randint(1,28):02d}",
        }
        records.append(record)

    df = pd.DataFrame(records)

    # Save CSV
    csv_path = os.path.join(output_dir, "inspection_reports.csv")
    df.to_csv(csv_path, index=False)
    print(f"Saved {len(df)} records to {csv_path}")

    # Save JSON
    json_path = os.path.join(output_dir, "inspection_reports.json")
    df.to_json(json_path, orient="records", indent=2)
    print(f"Saved JSON to {json_path}")

    # Print statistics
    print("\n=== Dataset Statistics ===")
    print(f"Total samples: {len(df)}")
    print(f"\nDefect type distribution:\n{df['defect_type'].value_counts()}")
    print(f"\nRisk label distribution:\n{df['risk_label'].value_counts()}")
    print(f"\nSeverity distribution:\n{df['severity'].value_counts()}")
    print(f"\nRisk score stats:\n{df['risk_score'].describe()}")

    return df


if __name__ == "__main__":
    print("Generating synthetic façade inspection dataset...")
    df = generate_dataset(n_samples=1200)
    print("\nDataset generation complete!")
