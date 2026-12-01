"""Unit tests for the ML predictor, training artifacts, and feature normalization."""

from app.ml.features import build_feature_row
from app.ml.predictor import model_registry


def test_feature_normalization_clamps_bounds() -> None:
    row = build_feature_row(
        gpa=4.7,
        exam_score=115.0,
        family_income=-500.0,
        dependents=20,
        distance_km=-10.0,
        region="UnknownRegion",
    )
    assert row["gpa"] == 4.0
    assert row["exam_score"] == 100.0
    assert row["family_income"] == 0.0
    assert row["dependents"] == 15
    assert row["distance_km"] == 0.0
    assert row["region"] == "Northeast"


def test_predictions_are_bounded_and_coherent() -> None:
    model_registry.ensure_loaded()

    high_need = model_registry.predict_all(
        gpa=3.9,
        exam_score=94.0,
        family_income=18_000.0,
        dependents=4,
        distance_km=25.0,
        region="Northeast",
    )
    high_cap = model_registry.predict_all(
        gpa=2.8,
        exam_score=65.0,
        family_income=150_000.0,
        dependents=0,
        distance_km=25.0,
        region="Midwest",
    )

    assert 0.0 <= high_need["financial_capacity"]["score"] <= 100.0
    assert 0.0 <= high_cap["financial_capacity"]["score"] <= 100.0
    assert high_cap["financial_capacity"]["score"] > high_need["financial_capacity"]["score"]

    assert high_need["scholarship_recommendation"]["percentage"] in {0, 25, 50, 100}
    assert high_need["enrollment_likelihood"]["tier_label"] in {"Low", "Medium", "High"}
    assert abs(sum(high_need["scholarship_recommendation"]["class_probabilities"].values()) - 1.0) < 1e-2
    assert abs(sum(high_need["enrollment_likelihood"]["class_probabilities"].values()) - 1.0) < 1e-2
