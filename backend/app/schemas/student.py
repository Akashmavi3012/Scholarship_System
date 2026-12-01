"""Student applicant schemas."""

from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator


StudyLevel = Literal["High School", "Associate", "Bachelor", "Master"]
AcademicTrack = Literal["STEM", "Engineering", "Computer Science", "Business", "Health Sciences", "Humanities"]
RequestedAidTier = Literal["Full (100%)", "Half (50%)", "Partial (25%)", "None"]
RegionOption = Literal["Northeast", "Midwest", "South", "West", "International"]
ApplicationStatus = Literal["Pending", "Approved", "Waitlisted", "Rejected"]


class StudentCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=60)
    last_name: str = Field(..., min_length=1, max_length=60)
    email: str = Field(..., pattern=r"^[\w\.-]+@[\w\.-]+\.\w+$", max_length=120)
    password: str = Field(default="Student@2026!", min_length=6, max_length=128)
    phone: Optional[str] = Field(default=None, max_length=30)
    city_address: Optional[str] = Field(default=None, max_length=160)
    region: RegionOption = "Northeast"
    academic_year: int = Field(default=2026, ge=2020, le=2035)
    study_level: StudyLevel = "High School"
    academic_track: AcademicTrack = "Computer Science"
    requested_aid_tier: RequestedAidTier = "Half (50%)"
    gpa: float = Field(..., ge=0.0, le=4.0, description="Cumulative GPA on a 4.0 scale")
    exam_score: float = Field(..., ge=0.0, le=100.0, description="Standardized admissions exam score (0-100)")
    family_income: float = Field(..., ge=0.0, le=2_000_000.0, description="Annual household income in USD")
    dependents: int = Field(..., ge=0, le=15, description="Household dependents")
    distance_km: float = Field(..., ge=0.0, le=20_000.0, description="Distance from campus in km")

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        return v.strip().lower()


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=60)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=60)
    phone: Optional[str] = Field(default=None, max_length=30)
    city_address: Optional[str] = Field(default=None, max_length=160)
    region: Optional[RegionOption] = None
    academic_year: Optional[int] = Field(default=None, ge=2020, le=2035)
    study_level: Optional[StudyLevel] = None
    academic_track: Optional[AcademicTrack] = None
    requested_aid_tier: Optional[RequestedAidTier] = None
    gpa: Optional[float] = Field(default=None, ge=0.0, le=4.0)
    exam_score: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    family_income: Optional[float] = Field(default=None, ge=0.0, le=2_000_000.0)
    dependents: Optional[int] = Field(default=None, ge=0, le=15)
    distance_km: Optional[float] = Field(default=None, ge=0.0, le=20_000.0)


class StudentStatusDecision(BaseModel):
    status: ApplicationStatus
    decision_notes: Optional[str] = Field(default=None, max_length=500)


class StudentResponse(BaseModel):
    id: int
    student_code: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    city_address: Optional[str] = None
    region: str
    academic_year: int
    study_level: str
    academic_track: str
    requested_aid_tier: str
    gpa: float
    exam_score: float
    family_income: float
    dependents: int
    distance_km: float
    status: str
    decision_notes: Optional[str] = None
    financial_capacity_score: Optional[float] = None
    recommended_scholarship_tier: Optional[str] = None
    recommended_scholarship_pct: Optional[int] = None
    scholarship_confidence: Optional[float] = None
    enrollment_likelihood: Optional[str] = None
    enrollment_confidence: Optional[float] = None
    created_at: str
    updated_at: str
