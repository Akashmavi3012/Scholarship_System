"""ML prediction and what-if simulation endpoints."""

from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException

from app.core.security import get_current_user
from app.db.database import get_connection, row_to_student_dict
from app.ml.predictor import model_registry
from app.schemas.prediction import FullPredictionResponse, SimulationRequest

router = APIRouter(prefix="/predictions", tags=["Predictions"])


@router.post("/simulate", response_model=FullPredictionResponse)
def simulate_applicant_prediction(payload: SimulationRequest) -> Dict[str, Any]:
    """Evaluate arbitrary applicant inputs across all 3 trained ML models."""
    return model_registry.predict_all(
        gpa=payload.gpa,
        exam_score=payload.exam_score,
        family_income=payload.family_income,
        dependents=payload.dependents,
        distance_km=payload.distance_km,
        region=payload.region,
    )


@router.get("/student/{student_code}")
def predict_for_student(
    student_code: str,
    user: dict = Depends(get_current_user),
) -> Dict[str, Any]:
    if user.get("role") != "admin" and user.get("student_code") != student_code:
        raise HTTPException(status_code=403, detail="Access denied.")

    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM students WHERE student_code = ?", (student_code,)
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Applicant not found.")

    student = row_to_student_dict(row)
    prediction = model_registry.predict_all(
        gpa=student["gpa"],
        exam_score=student["exam_score"],
        family_income=student["family_income"],
        dependents=student["dependents"],
        distance_km=student["distance_km"],
        region=student["region"],
    )
    return {"student": student, "prediction": prediction}
