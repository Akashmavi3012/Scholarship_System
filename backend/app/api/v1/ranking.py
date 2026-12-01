"""Consensus ranking and quota-aware allocation API endpoints."""

from typing import Any, Dict

from fastapi import APIRouter, Depends

from app.core.security import require_admin
from app.schemas.ranking import BatchAllocationRequest
from app.services.ranking_service import allocate_candidates, compute_yearly_ranking

router = APIRouter(prefix="/ranking", tags=["Consensus Ranking"])


@router.get("/{academic_year}")
def get_yearly_consensus_ranking(
    academic_year: int,
    _: dict = Depends(require_admin),
) -> Dict[str, Any]:
    """Compute per-model and 3-model consensus ranking for pending applicants in a given year."""
    return compute_yearly_ranking(academic_year)


@router.post("/allocate")
def allocate_scholarships(
    payload: BatchAllocationRequest,
    _: dict = Depends(require_admin),
) -> Dict[str, Any]:
    """Approve top-ranked or consensus candidates up to the remaining yearly quota."""
    return allocate_candidates(
        academic_year=payload.academic_year,
        student_codes=payload.student_codes,
        consensus_only=payload.consensus_only,
        decision_notes=payload.decision_notes,
    )
