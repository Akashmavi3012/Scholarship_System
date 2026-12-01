"""Yearly scholarship quota management endpoints."""

from datetime import datetime, timezone
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, HTTPException

from app.core.security import require_admin
from app.db.database import get_connection
from app.schemas.quota import QuotaUpsert

router = APIRouter(prefix="/quotas", tags=["Quotas"])


def _enrich_quota(conn, row) -> Dict[str, Any]:
    year = int(row["academic_year"])
    slots = int(row["total_slots"])
    approved = int(
        conn.execute(
            "SELECT COUNT(*) FROM students WHERE academic_year = ? AND status = 'Approved'",
            (year,),
        ).fetchone()[0]
    )
    return {
        "academic_year": year,
        "total_slots": slots,
        "budget_notes": row["budget_notes"],
        "approved_count": approved,
        "remaining_slots": max(0, slots - approved),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


@router.get("/")
def list_quotas() -> Dict[str, Any]:
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT * FROM quotas ORDER BY academic_year DESC"
        ).fetchall()
        quotas: List[Dict[str, Any]] = [_enrich_quota(conn, r) for r in rows]
    return {"total": len(quotas), "quotas": quotas}


@router.get("/{academic_year}")
def get_quota(academic_year: int) -> Dict[str, Any]:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM quotas WHERE academic_year = ?", (academic_year,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail=f"No quota configured for {academic_year}.")
        return _enrich_quota(conn, row)


@router.put("/{academic_year}")
def upsert_quota(
    academic_year: int,
    payload: QuotaUpsert,
    _: dict = Depends(require_admin),
) -> Dict[str, Any]:
    if academic_year < 2020 or academic_year > 2035:
        raise HTTPException(status_code=400, detail="Academic year must be between 2020 and 2035.")

    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT * FROM quotas WHERE academic_year = ?", (academic_year,)
        ).fetchone()
        if existing:
            conn.execute(
                """
                UPDATE quotas
                SET total_slots = ?, budget_notes = ?, updated_at = ?
                WHERE academic_year = ?
                """,
                (payload.total_slots, payload.budget_notes, now, academic_year),
            )
        else:
            conn.execute(
                """
                INSERT INTO quotas (academic_year, total_slots, budget_notes, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (academic_year, payload.total_slots, payload.budget_notes, now, now),
            )
        row = conn.execute(
            "SELECT * FROM quotas WHERE academic_year = ?", (academic_year,)
        ).fetchone()
        assert row is not None
        return _enrich_quota(conn, row)


@router.delete("/{academic_year}")
def delete_quota(academic_year: int, _: dict = Depends(require_admin)) -> Dict[str, Any]:
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM quotas WHERE academic_year = ?", (academic_year,)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail=f"No quota configured for {academic_year}.")
    return {"deleted": True, "academic_year": academic_year}
