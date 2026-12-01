"""Aggregated admissions, scholarship, and enrollment statistics service."""

from typing import Any, Dict, List

from app.core.config import settings
from app.db.database import get_connection


def get_system_statistics(academic_year: int | None = None) -> Dict[str, Any]:
    """Compute live aggregated statistics from the SQLite database."""
    with get_connection() as conn:
        where_clause = "WHERE academic_year = ?" if academic_year is not None else ""
        params: tuple[Any, ...] = (academic_year,) if academic_year is not None else ()

        rows = conn.execute(f"SELECT * FROM students {where_clause}", params).fetchall()
        quotas = conn.execute("SELECT * FROM quotas ORDER BY academic_year DESC").fetchall()

    students = [dict(r) for r in rows]
    total = len(students)

    status_counts = {"Pending": 0, "Approved": 0, "Waitlisted": 0, "Rejected": 0}
    scholarship_counts = {"None": 0, "Partial (25%)": 0, "Half (50%)": 0, "Full (100%)": 0}
    enrollment_counts = {"Low": 0, "Medium": 0, "High": 0}
    region_counts: Dict[str, int] = {}
    track_counts: Dict[str, int] = {}

    cap_scores: List[float] = []
    gpas: List[float] = []
    incomes: List[float] = []

    for s in students:
        st = s.get("status", "Pending")
        status_counts[st] = status_counts.get(st, 0) + 1

        sch = s.get("recommended_scholarship_tier")
        if sch:
            scholarship_counts[sch] = scholarship_counts.get(sch, 0) + 1

        enr = s.get("enrollment_likelihood")
        if enr:
            enrollment_counts[enr] = enrollment_counts.get(enr, 0) + 1

        reg = s.get("region", "Other")
        region_counts[reg] = region_counts.get(reg, 0) + 1

        trk = s.get("academic_track", "Other")
        track_counts[trk] = track_counts.get(trk, 0) + 1

        if s.get("financial_capacity_score") is not None:
            cap_scores.append(float(s["financial_capacity_score"]))
        gpas.append(float(s["gpa"]))
        incomes.append(float(s["family_income"]))

    reviewed = total - status_counts["Pending"]
    target_year = academic_year or settings.default_year
    quota_map = {int(q["academic_year"]): int(q["total_slots"]) for q in quotas}
    active_quota = quota_map.get(target_year, settings.default_quota)

    approved_in_year = sum(
        1 for s in students if s["academic_year"] == target_year and s["status"] == "Approved"
    )

    return {
        "academic_year": target_year,
        "total_students": total,
        "reviewed_count": reviewed,
        "review_rate": round((reviewed / total) * 100.0, 1) if total else 0.0,
        "mean_financial_capacity": round(sum(cap_scores) / len(cap_scores), 2) if cap_scores else 0.0,
        "mean_gpa": round(sum(gpas) / len(gpas), 2) if gpas else 0.0,
        "mean_family_income": round(sum(incomes) / len(incomes), 0) if incomes else 0.0,
        "active_quota": active_quota,
        "approved_in_active_year": approved_in_year,
        "remaining_quota": max(0, active_quota - approved_in_year),
        "status_distribution": status_counts,
        "scholarship_distribution": scholarship_counts,
        "enrollment_distribution": enrollment_counts,
        "region_distribution": region_counts,
        "track_distribution": track_counts,
    }
