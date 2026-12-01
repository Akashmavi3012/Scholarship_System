"""Yearly quota schemas."""

from typing import Optional
from pydantic import BaseModel, Field


class QuotaUpsert(BaseModel):
    total_slots: int = Field(..., ge=0, le=5000)
    budget_notes: Optional[str] = Field(default=None, max_length=300)


class QuotaResponse(BaseModel):
    academic_year: int
    total_slots: int
    budget_notes: Optional[str] = None
    approved_count: int = 0
    remaining_slots: int = 0
    updated_at: str
    created_at: str
