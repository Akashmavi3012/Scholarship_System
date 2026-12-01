"""Model loader and inference engine for the 3 trained scikit-learn pipelines."""

import json
from pathlib import Path
from typing import Any, Dict, List, Optional

import joblib
import numpy as np
import pandas as pd

from app.core.config import settings
from app.ml.features import (
    ALL_FEATURES,
    ENROLLMENT_TIERS,
    SCHOLARSHIP_TIERS,
    build_feature_row,
)


def _capacity_band(score: float) -> str:
    if score >= 70.0:
        return "High Capacity"
    if score >= 40.0:
        return "Moderate Capacity"
    return "High Financial Need"


class ModelRegistry:
    """Holds the 3 loaded scikit-learn pipelines and evaluation report."""

    def __init__(self, artifacts_dir: Optional[Path] = None) -> None:
        self.artifacts_dir = Path(artifacts_dir or settings.artifacts_dir)
        self.regression_model = None
        self.tree_model = None
        self.svm_model = None
        self.evaluation_report: Dict[str, Any] = {}
        self.loaded: bool = False

    def load(self) -> None:
        """Load trained pipelines and evaluation metadata from disk."""
        reg_path = self.artifacts_dir / "financial_capacity_model.joblib"
        tree_path = self.artifacts_dir / "scholarship_tier_model.joblib"
        svm_path = self.artifacts_dir / "enrollment_svm_model.joblib"
        report_path = self.artifacts_dir / "evaluation_report.json"

        missing = [str(p) for p in (reg_path, tree_path, svm_path, report_path) if not p.exists()]
        if missing:
            raise FileNotFoundError(
                "Missing ML artifacts. Run `python -m app.ml.generate_dataset` and "
                f"`python -m app.ml.train_models` first. Missing: {', '.join(missing)}"
            )

        self.regression_model = joblib.load(reg_path)
        self.tree_model = joblib.load(tree_path)
        self.svm_model = joblib.load(svm_path)
        self.evaluation_report = json.loads(report_path.read_text(encoding="utf-8"))
        self.loaded = True

    def ensure_loaded(self) -> None:
        if not self.loaded:
            self.load()

    def _explain_factors(self, features: Dict[str, Any]) -> List[Dict[str, str]]:
        """Generate transparent factor observations based on actual input values."""
        factors: List[Dict[str, str]] = []
        gpa = features["gpa"]
        exam = features["exam_score"]
        income = features["family_income"]
        dependents = features["dependents"]
        distance = features["distance_km"]

        if gpa >= 3.5:
            factors.append({"factor": "Academic GPA", "impact": "positive", "detail": f"Strong GPA ({gpa:.2f}/4.00) strengthens merit standing"})
        elif gpa < 2.6:
            factors.append({"factor": "Academic GPA", "impact": "caution", "detail": f"GPA ({gpa:.2f}/4.00) limits top-tier merit eligibility"})

        if exam >= 80:
            factors.append({"factor": "Entrance Exam", "impact": "positive", "detail": f"Competitive entrance score ({exam:.1f}/100)"})

        if income <= 35_000:
            factors.append({"factor": "Household Income", "impact": "need", "detail": f"Lower annual income (${income:,.0f}) increases need-based aid priority"})
        elif income >= 95_000:
            factors.append({"factor": "Household Income", "impact": "capacity", "detail": f"Higher household income (${income:,.0f}) indicates greater tuition capacity"})

        if dependents >= 3:
            factors.append({"factor": "Household Dependents", "impact": "need", "detail": f"{dependents} dependents reduce discretionary tuition capacity"})

        if distance >= 250:
            factors.append({"factor": "Relocation Distance", "impact": "caution", "detail": f"{distance:.0f} km from campus increases relocation/matriculation friction"})

        if not factors:
            factors.append({"factor": "Balanced Profile", "impact": "neutral", "detail": "Academic and household indicators fall within the institutional median range"})

        return factors

    def predict_all(
        self,
        gpa: float,
        exam_score: float,
        family_income: float,
        dependents: int,
        distance_km: float,
        region: str = "Northeast",
    ) -> Dict[str, Any]:
        """Run all 3 trained models on a single applicant profile."""
        self.ensure_loaded()
        assert self.regression_model is not None
        assert self.tree_model is not None
        assert self.svm_model is not None

        row = build_feature_row(
            gpa=gpa,
            exam_score=exam_score,
            family_income=family_income,
            dependents=dependents,
            distance_km=distance_km,
            region=region,
        )
        frame = pd.DataFrame([row], columns=ALL_FEATURES)

        # 1. Financial capacity (0-100)
        raw_cap = float(self.regression_model.predict(frame)[0])
        capacity_score = round(float(np.clip(raw_cap, 0.0, 100.0)), 2)

        # 2. Scholarship tier (0-3)
        tree_probs = self.tree_model.predict_proba(frame)[0]
        tree_classes = [int(c) for c in self.tree_model.classes_]
        scholarship_class = int(self.tree_model.predict(frame)[0])
        scholarship_meta = SCHOLARSHIP_TIERS[scholarship_class]
        scholarship_prob_map = {
            SCHOLARSHIP_TIERS[cls]["label"]: round(float(prob), 4)
            for cls, prob in zip(tree_classes, tree_probs)
        }
        scholarship_confidence = round(float(max(tree_probs)), 4)

        # 3. Enrollment likelihood (0-2)
        svm_probs = self.svm_model.predict_proba(frame)[0]
        svm_classes = [int(c) for c in self.svm_model.classes_]
        enroll_class = int(self.svm_model.predict(frame)[0])
        enroll_meta = ENROLLMENT_TIERS[enroll_class]
        enroll_prob_map = {
            ENROLLMENT_TIERS[cls]["label"]: round(float(prob), 4)
            for cls, prob in zip(svm_classes, svm_probs)
        }
        enroll_confidence = round(float(max(svm_probs)), 4)

        return {
            "inputs": row,
            "financial_capacity": {
                "score": capacity_score,
                "band": _capacity_band(capacity_score),
            },
            "scholarship_recommendation": {
                "tier_index": scholarship_class,
                "tier_label": scholarship_meta["label"],
                "percentage": scholarship_meta["percentage"],
                "description": scholarship_meta["description"],
                "confidence": scholarship_confidence,
                "class_probabilities": scholarship_prob_map,
            },
            "enrollment_likelihood": {
                "tier_index": enroll_class,
                "tier_label": enroll_meta["label"],
                "description": enroll_meta["description"],
                "confidence": enroll_confidence,
                "class_probabilities": enroll_prob_map,
            },
            "factors": self._explain_factors(row),
        }


model_registry = ModelRegistry()
