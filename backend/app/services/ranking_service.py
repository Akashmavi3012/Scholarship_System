"""Consensus-based 3-model ranking and quota-aware scholarship allocation service."""

from datetime import datetime, timezone
from typing import Any, Dict, List

from app.core.config import settings
from app.db.database import get_connection, row_to_student_dict
from app.ml.predictor import model_registry


def _clamp(value: float, low: float = 0.0, high: float = 100.0) -> float:
    return max(low, min(high, value))


def _score_candidate(student: Dict[str, Any]) -> Dict[str, Any]:
    """Compute per-model rankings scores and composite consensus priority for one applicant."""
    prediction = model_registry.predict_all(
        gpa=float(student["gpa"]),
        exam_score=float(student["exam_score"]),
        family_income=float(student["family_income"]),
        dependents=int(student["dependents"]),
        distance_km=float(student["distance_km"]),
        region=str(student["region"]),
    )

    # 1. Linear Regression dimension: combine financial need (100 - capacity) with academic merit
    capacity_score = prediction["financial_capacity"]["score"]
    need_score = _clamp(100.0 - capacity_score)
    merit_norm = _clamp(((float(student["gpa"]) / 4.0) * 0.6 + (float(student["exam_score"]) / 100.0) * 0.4) * 100.0)
    lr_rank_score = round(0.55 * need_score + 0.45 * merit_norm, 2)

    # 2. Decision Tree dimension: recommended scholarship tier + model probability confidence
    sch = prediction["scholarship_recommendation"]
    tier_base = (sch["tier_index"] / 3.0) * 80.0
    dt_rank_score = round(_clamp(tier_base + sch["confidence"] * 20.0), 2)

    # 3. SVM dimension: expected matriculation likelihood weighted by probability distribution
    enr = prediction["enrollment_likelihood"]
    probs = enr["class_probabilities"]
    svm_expected = (
        probs.get("High", 0.0) * 100.0
        + probs.get("Medium", 0.0) * 60.0
        + probs.get("Low", 0.0) * 20.0
    )
    svm_rank_score = round(_clamp(svm_expected), 2)

    composite_score = round((lr_rank_score * 0.35) + (dt_rank_score * 0.40) + (svm_rank_score * 0.25), 2)

    return {
        "student": row_to_student_dict_safe(student),
        "student_code": student["student_code"],
        "full_name": f"{student['first_name']} {student['last_name']}",
        "email": student["email"],
        "academic_track": student["academic_track"],
        "study_level": student["study_level"],
        "region": student["region"],
        "gpa": student["gpa"],
        "exam_score": student["exam_score"],
        "family_income": student["family_income"],
        "dependents": student["dependents"],
        "requested_aid_tier": student["requested_aid_tier"],
        "financial_capacity_score": capacity_score,
        "recommended_scholarship_tier": sch["tier_label"],
        "recommended_scholarship_pct": sch["percentage"],
        "scholarship_confidence": sch["confidence"],
        "enrollment_likelihood": enr["tier_label"],
        "enrollment_confidence": enr["confidence"],
        "scores": {
            "linear_regression": lr_rank_score,
            "decision_tree": dt_rank_score,
            "svm": svm_rank_score,
            "composite": composite_score,
        },
    }


def row_to_student_dict_safe(student: Dict[str, Any]) -> Dict[str, Any]:
    cleaned = dict(student)
    cleaned.pop("password_hash", None)
    return cleaned


def compute_yearly_ranking(academic_year: int) -> Dict[str, Any]:
    """Rank all pending applicants for a given year across all 3 models and compute consensus."""
    with get_connection() as conn:
        quota_row = conn.execute(
            "SELECT * FROM quotas WHERE academic_year = ?", (academic_year,)
        ).fetchone()
        total_slots = int(quota_row["total_slots"]) if quota_row else settings.default_quota

        approved_count = int(
            conn.execute(
                "SELECT COUNT(*) FROM students WHERE academic_year = ? AND status = 'Approved'",
                (academic_year,),
            ).fetchone()[0]
        )
        remaining_slots = max(0, total_slots - approved_count)

        pending_rows = conn.execute(
            "SELECT * FROM students WHERE academic_year = ? AND status = 'Pending' ORDER BY id ASC",
            (academic_year,),
        ).fetchall()

    candidates = [_score_candidate(dict(row)) for row in pending_rows]
    cutoff = remaining_slots if remaining_slots > 0 else total_slots

    lr_sorted = sorted(candidates, key=lambda c: (-c["scores"]["linear_regression"], -c["scores"]["composite"]))
    dt_sorted = sorted(candidates, key=lambda c: (-c["scores"]["decision_tree"], -c["scores"]["composite"]))
    svm_sorted = sorted(candidates, key=lambda c: (-c["scores"]["svm"], -c["scores"]["composite"]))

    lr_top_codes = {c["student_code"] for c in lr_sorted[:cutoff]}
    dt_top_codes = {c["student_code"] for c in dt_sorted[:cutoff]}
    svm_top_codes = {c["student_code"] for c in svm_sorted[:cutoff]}

    for c in candidates:
        code = c["student_code"]
        votes = sum([code in lr_top_codes, code in dt_top_codes, code in svm_top_codes])
        c["model_votes"] = votes
        c["in_lr_top"] = code in lr_top_codes
        c["in_dt_top"] = code in dt_top_codes
        c["in_svm_top"] = code in svm_top_codes
        c["is_consensus"] = votes == 3

    merged = sorted(
        candidates,
        key=lambda c: (-c["model_votes"], -c["scores"]["composite"], -c["gpa"]),
    )

    for idx, candidate in enumerate(merged, start=1):
        candidate["rank"] = idx
        candidate["within_quota"] = idx <= remaining_slots

    consensus_candidates = [c for c in merged if c["is_consensus"]]

    return {
        "academic_year": academic_year,
        "total_quota": total_slots,
        "approved_count": approved_count,
        "remaining_slots": remaining_slots,
        "pending_count": len(candidates),
        "consensus_count": len(consensus_candidates),
        "consensus_candidates": consensus_candidates,
        "merged_ranking": merged,
        "model_rankings": {
            "linear_regression": lr_sorted[:cutoff],
            "decision_tree": dt_sorted[:cutoff],
            "svm": svm_sorted[:cutoff],
        },
    }


def allocate_candidates(
    academic_year: int,
    student_codes: List[str] | None,
    consensus_only: bool,
    decision_notes: str,
) -> Dict[str, Any]:
    """Approve top-ranked or explicitly selected pending applicants respecting remaining quota."""
    ranking = compute_yearly_ranking(academic_year)
    remaining = ranking["remaining_slots"]

    if remaining <= 0:
        return {
            "academic_year": academic_year,
            "approved": [],
            "skipped_due_to_quota": 0,
            "remaining_slots": 0,
            "message": f"No remaining scholarship slots available for {academic_year}.",
        }

    pool = ranking["consensus_candidates"] if consensus_only else ranking["merged_ranking"]
    if student_codes:
        requested = set(student_codes)
        pool = [c for c in pool if c["student_code"] in requested]

    to_approve = pool[:remaining]
    skipped = max(0, len(pool) - len(to_approve))
    approved_codes = [c["student_code"] for c in to_approve]

    if approved_codes:
        now = datetime.now(timezone.utc).isoformat()
        placeholders = ",".join("?" for _ in approved_codes)
        with get_connection() as conn:
            conn.execute(
                f"""
                UPDATE students
                SET status = 'Approved',
                    decision_notes = ?,
                    updated_at = ?
                WHERE student_code IN ({placeholders}) AND status = 'Pending'
                """,
                [decision_notes, now, *approved_codes],
            )

    return {
        "academic_year": academic_year,
        "approved": approved_codes,
        "approved_count": len(approved_codes),
        "skipped_due_to_quota": skipped,
        "remaining_slots": max(0, remaining - len(approved_codes)),
        "message": f"Approved {len(approved_codes)} applicant(s) for {academic_year}.",
    }
