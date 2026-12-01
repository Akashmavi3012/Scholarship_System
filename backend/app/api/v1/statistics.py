"""Aggregated system statistics endpoints."""

from typing import Any, Dict, Optional

from fastapi import APIRouter, Query

from app.services.statistics_service import get_system_statistics

router = APIRouter(prefix="/statistics", tags=["Statistics"])


@router.get("/summary")
def get_statistics_summary(
    academic_year: Optional[int] = Query(default=None),
) -> Dict[str, Any]:
    """Return live aggregate applicant, scholarship, and quota metrics."""
    return get_system_statistics(academic_year=academic_year)
