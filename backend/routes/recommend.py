"""
Recommendation Route - POST /recommend
Rule-based recommendation engine
"""

import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional

logger = logging.getLogger(__name__)
router = APIRouter()


class RecommendationRequest(BaseModel):
    risk_score: float = Field(..., ge=0.0, le=1.0)
    defect_type: str = Field(default="unknown")
    severity: str = Field(default="medium")
    building_age: int = Field(default=20, ge=0)
    maintenance_years: int = Field(default=3, ge=0)


class RecommendationResponse(BaseModel):
    risk_level: str
    primary_recommendation: str
    action_items: list
    urgency: str
    estimated_cost_range: str
    next_inspection_date: str
    safety_notes: list


RECOMMENDATIONS = {
    "immediate": {
        "risk_level": "CRITICAL",
        "primary_recommendation": "⚠️ IMMEDIATE REPAIR REQUIRED",
        "urgency": "Within 24-48 hours",
        "estimated_cost_range": "$50,000 - $500,000+",
        "next_inspection_date": "After emergency repairs (within 1 week)",
    },
    "scheduled": {
        "risk_level": "HIGH",
        "primary_recommendation": "🔧 SCHEDULE MAINTENANCE",
        "urgency": "Within 30 days",
        "estimated_cost_range": "$10,000 - $100,000",
        "next_inspection_date": "3 months after maintenance",
    },
    "routine": {
        "risk_level": "LOW-MEDIUM",
        "primary_recommendation": "✅ ROUTINE INSPECTION",
        "urgency": "Within 3-6 months",
        "estimated_cost_range": "$1,000 - $15,000",
        "next_inspection_date": "12 months",
    },
}

DEFECT_ACTIONS = {
    "crack": [
        "Perform structural crack survey with crack width measurement",
        "Apply crack injection with epoxy or polyurethane resin",
        "Monitor crack progression with crack gauges",
        "Assess structural integrity with engineering review",
    ],
    "corrosion": [
        "Remove rust and apply anti-corrosion treatment",
        "Replace severely corroded metal components",
        "Apply protective coating system",
        "Check drainage to prevent future moisture accumulation",
    ],
    "moisture_damage": [
        "Identify and seal all water ingress points",
        "Install or repair waterproofing membrane",
        "Improve drainage system",
        "Apply breathable water-repellent coating",
    ],
    "spalling": [
        "Remove all loose and delaminated concrete",
        "Apply concrete repair mortar",
        "Treat exposed reinforcement with corrosion inhibitor",
        "Apply protective surface coating",
    ],
    "delamination": [
        "Conduct hammer sounding survey to map extent",
        "Remove delaminated sections",
        "Apply bonding agent and repair mortar",
        "Monitor for further delamination",
    ],
    "efflorescence": [
        "Clean surface with appropriate chemical treatment",
        "Identify and eliminate moisture source",
        "Apply water-repellent sealant",
        "Monitor for recurrence",
    ],
    "none": [
        "Continue regular inspection schedule",
        "Document current condition for baseline comparison",
        "Perform preventive maintenance",
    ],
}

SAFETY_NOTES = {
    "critical": [
        "⚠️ Erect safety barriers immediately to protect public",
        "⚠️ Notify building authority and obtain emergency permit",
        "⚠️ Engage licensed structural engineer immediately",
        "⚠️ Consider temporary evacuation if structural integrity is compromised",
    ],
    "high": [
        "Install safety netting or debris protection",
        "Restrict access to affected areas",
        "Engage qualified contractor for assessment",
        "Document all defects with photographs",
    ],
    "medium": [
        "Monitor defects at increased frequency",
        "Keep maintenance records up to date",
        "Obtain quotes from qualified contractors",
    ],
    "low": [
        "Maintain regular inspection schedule",
        "Keep maintenance log updated",
        "Review building insurance coverage",
    ],
}


@router.post("/recommend", response_model=RecommendationResponse)
async def get_recommendation(request: RecommendationRequest):
    """Generate maintenance recommendation based on risk assessment."""
    try:
        risk_score = request.risk_score

        # Determine recommendation tier
        if risk_score > 0.75:
            tier = "immediate"
            safety_level = "critical"
        elif risk_score >= 0.5:
            tier = "scheduled"
            safety_level = "high"
        else:
            tier = "routine"
            safety_level = "low" if risk_score < 0.25 else "medium"

        base_rec = RECOMMENDATIONS[tier]

        # Get defect-specific actions
        defect_actions = DEFECT_ACTIONS.get(request.defect_type, DEFECT_ACTIONS["none"])

        # Add age-specific actions
        if request.building_age > 50:
            defect_actions.append("Commission comprehensive building condition survey due to age")
        if request.maintenance_years > 10:
            defect_actions.append("Develop comprehensive maintenance plan - long gap since last maintenance")

        safety_notes = SAFETY_NOTES.get(safety_level, SAFETY_NOTES["low"])

        return RecommendationResponse(
            risk_level=base_rec["risk_level"],
            primary_recommendation=base_rec["primary_recommendation"],
            action_items=defect_actions,
            urgency=base_rec["urgency"],
            estimated_cost_range=base_rec["estimated_cost_range"],
            next_inspection_date=base_rec["next_inspection_date"],
            safety_notes=safety_notes,
        )

    except Exception as e:
        logger.error(f"Recommendation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
