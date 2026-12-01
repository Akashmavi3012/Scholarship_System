"""Canonical feature definitions and mappings shared by ML training and inference."""

from typing import Any, Dict, List

NUMERIC_FEATURES: List[str] = [
    "gpa",
    "exam_score",
    "family_income",
    "dependents",
    "distance_km",
]

CATEGORICAL_FEATURES: List[str] = ["region"]

ALL_FEATURES: List[str] = NUMERIC_FEATURES + CATEGORICAL_FEATURES

VALID_REGIONS: List[str] = [
    "Northeast",
    "Midwest",
    "South",
    "West",
    "International",
]

SCHOLARSHIP_TIERS: Dict[int, Dict[str, Any]] = {
    0: {"label": "None", "percentage": 0, "description": "Standard tuition (no institutional aid)"},
    1: {"label": "Partial (25%)", "percentage": 25, "description": "25% tuition grant"},
    2: {"label": "Half (50%)", "percentage": 50, "description": "50% tuition scholarship"},
    3: {"label": "Full (100%)", "percentage": 100, "description": "100% full-tuition scholarship"},
}

ENROLLMENT_TIERS: Dict[int, Dict[str, Any]] = {
    0: {"label": "Low", "description": "Lower likelihood of matriculation without targeted aid"},
    1: {"label": "Medium", "description": "Moderate matriculation probability"},
    2: {"label": "High", "description": "Strong likelihood of matriculation upon offer"},
}


def build_feature_row(
    gpa: float,
    exam_score: float,
    family_income: float,
    dependents: int,
    distance_km: float,
    region: str = "Northeast",
) -> Dict[str, Any]:
    """Normalize raw applicant attributes into the canonical feature dictionary."""
    clean_region = region if region in VALID_REGIONS else "Northeast"
    return {
        "gpa": float(max(0.0, min(4.0, gpa))),
        "exam_score": float(max(0.0, min(100.0, exam_score))),
        "family_income": float(max(0.0, family_income)),
        "dependents": int(max(0, min(15, dependents))),
        "distance_km": float(max(0.0, distance_km)),
        "region": clean_region,
    }
