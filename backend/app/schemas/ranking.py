"""Consensus ranking schemas."""

from typing import List, Optional
from pydantic import BaseModel, Field


class BatchAllocationRequest(BaseModel):
    academic_year: int = Field(..., ge=2020, le=2035)
    student_codes: Optional[List[str]] = None
    consensus_only: bool = False
    decision_notes: str = Field(
        default="Approved via 3-model consensus scholarship allocation.",
        max_length=400,
    )
