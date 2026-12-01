"""ML model evaluation metrics, comparison, and feature analysis endpoints."""

from typing import Any, Dict

from fastapi import APIRouter

from app.ml.predictor import model_registry

router = APIRouter(prefix="/models", tags=["ML Models"])


@router.get("/evaluation")
def get_model_evaluation() -> Dict[str, Any]:
    """Return live holdout metrics, confusion matrices, and feature weights computed during training."""
    model_registry.ensure_loaded()
    return model_registry.evaluation_report


@router.get("/overview")
def get_models_overview() -> Dict[str, Any]:
    """Return structured architectural documentation paired with live evaluation scores."""
    model_registry.ensure_loaded()
    report = model_registry.evaluation_report
    models = report.get("models", {})

    return {
        "trained_at": report.get("trained_at"),
        "dataset": report.get("dataset"),
        "models": [
            {
                **models.get("linear_regression", {}),
                "role": "Financial Capacity Estimator",
                "algorithm": "OLS Linear Regression + StandardScaler + OneHotEncoder",
                "strengths": [
                    "Fast, deterministic continuous scoring (0-100)",
                    "Transparent signed feature coefficients",
                    "Directly quantifies income vs. dependent burden",
                ],
                "tradeoffs": [
                    "Assumes additive linear effects across scaled inputs",
                    "Less sensitive to non-linear threshold interactions",
                ],
            },
            {
                **models.get("decision_tree", {}),
                "role": "Scholarship Tier Recommender",
                "algorithm": "CART Decision Tree (max_depth=6, min_samples_leaf=30)",
                "strengths": [
                    "Captures non-linear merit-by-need eligibility thresholds",
                    "Produces interpretable Gini feature importances",
                    "Outputs multi-class probabilities across 4 tuition tiers",
                ],
                "tradeoffs": [
                    "Step-wise boundaries can shift near threshold edges",
                    "Depth-constrained to avoid overfitting noisy labels",
                ],
            },
            {
                **models.get("svm", {}),
                "role": "Enrollment Yield Classifier",
                "algorithm": "L2-Regularized Linear SVM Surrogate (SGD log-loss + StandardScaler)",
                "strengths": [
                    "Finds margin-maximizing hyperplanes across standardized features",
                    "Provides calibrated class probabilities (Low / Medium / High)",
                    "Highlights relocation distance and merit impact on yield",
                ],
                "tradeoffs": [
                    "Linear decision boundaries require careful feature scaling",
                    "Sensitive to class overlap in mid-range applicant profiles",
                ],
            },
        ],
    }
