"""Prediction and simulation schemas."""

from typing import Dict, List
from pydantic import BaseModel, Field

from app.schemas.student import RegionOption


class SimulationRequest(BaseModel):
    gpa: float = Field(..., ge=0.0, le=4.0)
    exam_score: float = Field(..., ge=0.0, le=100.0)
    family_income: float = Field(..., ge=0.0, le=2_000_000.0)
    dependents: int = Field(..., ge=0, le=15)
    distance_km: float = Field(..., ge=0.0, le=20_000.0)
    region: RegionOption = "Northeast"


class FactorObservation(BaseModel):
    factor: str
    impact: str
    detail: str


class FinancialCapacityResult(BaseModel):
    score: float
    band: str


class ScholarshipResult(BaseModel):
    tier_index: int
    tier_label: str
    percentage: int
    description: str
    confidence: float
    class_probabilities: Dict[str, float]


class EnrollmentResult(BaseModel):
    tier_index: int
    tier_label: str
    description: str
    confidence: float
    class_probabilities: Dict[str, float]


class FullPredictionResponse(BaseModel):
    inputs: Dict[str, float | int | str]
    financial_capacity: FinancialCapacityResult
    scholarship_recommendation: ScholarshipResult
    enrollment_likelihood: EnrollmentResult
    factors: List[FactorObservation]
