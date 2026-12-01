"""Train and evaluate the 3 ML pipelines on an 80/20 holdout split and save artifacts."""

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LinearRegression, SGDClassifier
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    mean_absolute_error,
    precision_score,
    r2_score,
    recall_score,
    root_mean_squared_error,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier

from app.core.config import settings
from app.ml.features import (
    ALL_FEATURES,
    CATEGORICAL_FEATURES,
    ENROLLMENT_TIERS,
    NUMERIC_FEATURES,
    SCHOLARSHIP_TIERS,
)
from app.ml.generate_dataset import DEFAULT_ROWS, DEFAULT_SEED, generate_synthetic_dataset


def _build_preprocessor() -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), NUMERIC_FEATURES),
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
        ]
    )


def _format_feature_names(preprocessor: ColumnTransformer) -> List[str]:
    names: List[str] = []
    for raw_name in preprocessor.get_feature_names_out():
        cleaned = raw_name.replace("num__", "").replace("cat__", "")
        names.append(cleaned)
    return names


def train_and_evaluate(
    artifacts_dir: Path | None = None,
    dataset_path: Path | None = None,
    n_rows: int = DEFAULT_ROWS,
    seed: int = DEFAULT_SEED,
) -> Dict[str, Any]:
    """Train all 3 pipelines, compute live holdout metrics, and persist models + report."""
    target_dir = Path(artifacts_dir or settings.artifacts_dir)
    target_dir.mkdir(parents=True, exist_ok=True)

    if dataset_path and dataset_path.exists():
        df = pd.read_csv(dataset_path)
    else:
        df = generate_synthetic_dataset(n_rows=n_rows, seed=seed, output_path=dataset_path)

    X = df[ALL_FEATURES]
    y_capacity = df["financial_capacity_score"]
    y_scholarship = df["scholarship_tier"]
    y_enrollment = df["enrollment_likelihood"]

    idx_train, idx_test = train_test_split(
        df.index,
        test_size=0.20,
        random_state=seed,
        stratify=y_scholarship,
    )

    X_train, X_test = X.loc[idx_train], X.loc[idx_test]

    # 1. Linear Regression: Financial Capacity Score (0-100)
    reg_pipeline = Pipeline(
        steps=[
            ("preprocessor", _build_preprocessor()),
            ("model", LinearRegression()),
        ]
    )
    reg_pipeline.fit(X_train, y_capacity.loc[idx_train])
    reg_preds = np.clip(reg_pipeline.predict(X_test), 0.0, 100.0)
    reg_y_test = y_capacity.loc[idx_test]

    reg_feature_names = _format_feature_names(reg_pipeline.named_steps["preprocessor"])
    reg_coefs = reg_pipeline.named_steps["model"].coef_
    reg_weights = [
        {"feature": name, "weight": round(float(coef), 4)}
        for name, coef in sorted(zip(reg_feature_names, reg_coefs), key=lambda item: abs(item[1]), reverse=True)
    ]

    reg_metrics = {
        "model_key": "linear_regression",
        "display_name": "Linear Regression",
        "task_type": "regression",
        "target": "financial_capacity_score",
        "description": "Predicts continuous household financial capacity score (0-100) from academic and socioeconomic inputs.",
        "r2": round(float(r2_score(reg_y_test, reg_preds)), 4),
        "rmse": round(float(root_mean_squared_error(reg_y_test, reg_preds)), 3),
        "mae": round(float(mean_absolute_error(reg_y_test, reg_preds)), 3),
        "mean_actual": round(float(reg_y_test.mean()), 2),
        "mean_predicted": round(float(reg_preds.mean()), 2),
        "feature_weights": reg_weights,
    }

    # 2. Decision Tree Classifier: Scholarship Tier (None / 25% / 50% / 100%)
    tree_pipeline = Pipeline(
        steps=[
            ("preprocessor", _build_preprocessor()),
            ("model", DecisionTreeClassifier(max_depth=6, min_samples_leaf=30, random_state=seed)),
        ]
    )
    tree_pipeline.fit(X_train, y_scholarship.loc[idx_train])
    tree_preds = tree_pipeline.predict(X_test)
    tree_y_test = y_scholarship.loc[idx_test]

    tree_feature_names = _format_feature_names(tree_pipeline.named_steps["preprocessor"])
    tree_importances = tree_pipeline.named_steps["model"].feature_importances_
    tree_importance_list = [
        {"feature": name, "importance": round(float(imp), 4)}
        for name, imp in sorted(zip(tree_feature_names, tree_importances), key=lambda item: item[1], reverse=True)
    ]

    scholarship_labels = [SCHOLARSHIP_TIERS[i]["label"] for i in sorted(SCHOLARSHIP_TIERS.keys())]
    tree_metrics = {
        "model_key": "decision_tree",
        "display_name": "Decision Tree Classifier",
        "task_type": "classification",
        "target": "scholarship_tier",
        "description": "Recommends tuition grant tier (None, 25%, 50%, 100%) using threshold rules over merit and need.",
        "classes": scholarship_labels,
        "accuracy": round(float(accuracy_score(tree_y_test, tree_preds)), 4),
        "precision_weighted": round(float(precision_score(tree_y_test, tree_preds, average="weighted", zero_division=0)), 4),
        "recall_weighted": round(float(recall_score(tree_y_test, tree_preds, average="weighted", zero_division=0)), 4),
        "f1_weighted": round(float(f1_score(tree_y_test, tree_preds, average="weighted", zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(tree_y_test, tree_preds, labels=[0, 1, 2, 3]).tolist(),
        "feature_importances": tree_importance_list,
    }

    # 3. Linear SVM (SGDClassifier with StandardScaler & log-loss calibration): Enrollment Likelihood
    svm_pipeline = Pipeline(
        steps=[
            ("preprocessor", _build_preprocessor()),
            (
                "model",
                SGDClassifier(
                    loss="log_loss",
                    penalty="l2",
                    alpha=1e-3,
                    max_iter=1000,
                    tol=1e-3,
                    random_state=seed,
                ),
            ),
        ]
    )
    svm_pipeline.fit(X_train, y_enrollment.loc[idx_train])
    svm_preds = svm_pipeline.predict(X_test)
    svm_y_test = y_enrollment.loc[idx_test]

    svm_feature_names = _format_feature_names(svm_pipeline.named_steps["preprocessor"])
    # Average absolute standardized weight across the 3 one-vs-rest hyperplanes
    svm_coef_mag = np.mean(np.abs(svm_pipeline.named_steps["model"].coef_), axis=0)
    svm_weights = [
        {"feature": name, "importance": round(float(w), 4)}
        for name, w in sorted(zip(svm_feature_names, svm_coef_mag), key=lambda item: item[1], reverse=True)
    ]

    enrollment_labels = [ENROLLMENT_TIERS[i]["label"] for i in sorted(ENROLLMENT_TIERS.keys())]
    svm_metrics = {
        "model_key": "svm",
        "display_name": "Support Vector Machine (Linear SGD)",
        "task_type": "classification",
        "target": "enrollment_likelihood",
        "description": "Estimates matriculation likelihood (Low, Medium, High) via L2-regularized margin classification.",
        "classes": enrollment_labels,
        "accuracy": round(float(accuracy_score(svm_y_test, svm_preds)), 4),
        "precision_weighted": round(float(precision_score(svm_y_test, svm_preds, average="weighted", zero_division=0)), 4),
        "recall_weighted": round(float(recall_score(svm_y_test, svm_preds, average="weighted", zero_division=0)), 4),
        "f1_weighted": round(float(f1_score(svm_y_test, svm_preds, average="weighted", zero_division=0)), 4),
        "confusion_matrix": confusion_matrix(svm_y_test, svm_preds, labels=[0, 1, 2]).tolist(),
        "feature_weights": svm_weights,
    }

    # Dataset distribution summary for diagnostics
    dataset_summary = {
        "total_rows": int(len(df)),
        "train_rows": int(len(idx_train)),
        "test_rows": int(len(idx_test)),
        "seed": seed,
        "features": ALL_FEATURES,
        "gpa_mean": round(float(df["gpa"].mean()), 2),
        "exam_score_mean": round(float(df["exam_score"].mean()), 1),
        "family_income_median": round(float(df["family_income"].median()), 0),
        "scholarship_distribution": {
            SCHOLARSHIP_TIERS[int(k)]["label"]: int(v)
            for k, v in df["scholarship_tier"].value_counts().sort_index().items()
        },
        "enrollment_distribution": {
            ENROLLMENT_TIERS[int(k)]["label"]: int(v)
            for k, v in df["enrollment_likelihood"].value_counts().sort_index().items()
        },
    }

    report = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset": dataset_summary,
        "models": {
            "linear_regression": reg_metrics,
            "decision_tree": tree_metrics,
            "svm": svm_metrics,
        },
    }

    joblib.dump(reg_pipeline, target_dir / "financial_capacity_model.joblib")
    joblib.dump(tree_pipeline, target_dir / "scholarship_tier_model.joblib")
    joblib.dump(svm_pipeline, target_dir / "enrollment_svm_model.joblib")
    (target_dir / "evaluation_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")

    return report


if __name__ == "__main__":
    csv_path = Path(__file__).resolve().parents[3] / "admissions_scholarship_dataset.csv"
    report = train_and_evaluate(dataset_path=csv_path)
    print(json.dumps(report["models"], indent=2))
