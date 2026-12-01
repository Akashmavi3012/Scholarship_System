"""Student applicant CRUD, registration, and admissions decision endpoints."""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import (
    create_access_token,
    get_current_user,
    hash_password,
    require_admin,
)
from app.db.database import get_connection, next_student_code, row_to_student_dict
from app.ml.predictor import model_registry
from app.schemas.student import (
    StudentCreate,
    StudentResponse,
    StudentStatusDecision,
    StudentUpdate,
)

router = APIRouter(prefix="/students", tags=["Students"])


def _insert_student(payload: StudentCreate) -> Dict[str, Any]:
    now = datetime.now(timezone.utc).isoformat()
    pred = model_registry.predict_all(
        gpa=payload.gpa,
        exam_score=payload.exam_score,
        family_income=payload.family_income,
        dependents=payload.dependents,
        distance_km=payload.distance_km,
        region=payload.region,
    )
    with get_connection() as conn:
        existing = conn.execute(
            "SELECT 1 FROM students WHERE email = ?", (payload.email,)
        ).fetchone()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An applicant with this email address already exists.",
            )

        code = next_student_code(conn, payload.academic_year)
        conn.execute(
            """
            INSERT INTO students (
                student_code, first_name, last_name, email, password_hash,
                phone, city_address, region, academic_year, study_level,
                academic_track, requested_aid_tier, gpa, exam_score,
                family_income, dependents, distance_km, status, decision_notes,
                financial_capacity_score, recommended_scholarship_tier,
                recommended_scholarship_pct, scholarship_confidence,
                enrollment_likelihood, enrollment_confidence, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', NULL, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                code,
                payload.first_name.strip(),
                payload.last_name.strip(),
                payload.email,
                hash_password(payload.password),
                payload.phone,
                payload.city_address,
                payload.region,
                payload.academic_year,
                payload.study_level,
                payload.academic_track,
                payload.requested_aid_tier,
                payload.gpa,
                payload.exam_score,
                payload.family_income,
                payload.dependents,
                payload.distance_km,
                pred["financial_capacity"]["score"],
                pred["scholarship_recommendation"]["tier_label"],
                pred["scholarship_recommendation"]["percentage"],
                pred["scholarship_recommendation"]["confidence"],
                pred["enrollment_likelihood"]["tier_label"],
                pred["enrollment_likelihood"]["confidence"],
                now,
                now,
            ),
        )
        created = conn.execute(
            "SELECT * FROM students WHERE student_code = ?", (code,)
        ).fetchone()
        assert created is not None
        return {"student": row_to_student_dict(created), "prediction": pred}


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register_student(payload: StudentCreate) -> Dict[str, Any]:
    """Public student registration endpoint returning an access token and ML assessment."""
    result = _insert_student(payload)
    student = result["student"]
    full_name = f"{student['first_name']} {student['last_name']}"
    token = create_access_token(
        {
            "sub": student["student_code"],
            "email": student["email"],
            "role": "student",
            "full_name": full_name,
            "student_code": student["student_code"],
        }
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "student": student,
        "prediction": result["prediction"],
    }


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_student_as_admin(
    payload: StudentCreate,
    _: dict = Depends(require_admin),
) -> Dict[str, Any]:
    """Create an applicant directly from the administrator dashboard."""
    return _insert_student(payload)


@router.get("/")
def list_students(
    q: Optional[str] = Query(default=None, description="Search by name, email, or student code"),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    academic_year: Optional[int] = Query(default=None),
    scholarship_tier: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    _: dict = Depends(require_admin),
) -> Dict[str, Any]:
    """List applicants with filtering and pagination (admin only)."""
    clauses: List[str] = []
    params: List[Any] = []

    if q:
        like = f"%{q.strip()}%"
        clauses.append("(first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR student_code LIKE ?)")
        params.extend([like, like, like, like])
    if status_filter:
        clauses.append("status = ?")
        params.append(status_filter)
    if academic_year is not None:
        clauses.append("academic_year = ?")
        params.append(academic_year)
    if scholarship_tier:
        clauses.append("recommended_scholarship_tier = ?")
        params.append(scholarship_tier)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    with get_connection() as conn:
        total = int(
            conn.execute(f"SELECT COUNT(*) FROM students {where_sql}", params).fetchone()[0]
        )
        rows = conn.execute(
            f"""
            SELECT * FROM students
            {where_sql}
            ORDER BY id DESC
            LIMIT ? OFFSET ?
            """,
            [*params, limit, offset],
        ).fetchall()

    return {
        "total": total,
        "limit": limit,
        "offset": offset,
        "items": [row_to_student_dict(r) for r in rows],
    }


@router.get("/me")
def get_my_student_record(user: dict = Depends(get_current_user)) -> Dict[str, Any]:
    """Return the signed-in student's profile and full ML assessment."""
    if user.get("role") != "student":
        raise HTTPException(status_code=403, detail="Only student accounts have a personal applicant dossier.")
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM students WHERE student_code = ?",
            (user.get("student_code"),),
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Applicant record not found.")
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


@router.get("/{student_code}", response_model=StudentResponse)
def get_student(student_code: str, user: dict = Depends(get_current_user)) -> Dict[str, Any]:
    if user.get("role") != "admin" and user.get("student_code") != student_code:
        raise HTTPException(status_code=403, detail="Access denied.")
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM students WHERE student_code = ?", (student_code,)
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Applicant not found.")
    return row_to_student_dict(row)


@router.patch("/{student_code}")
def update_student(
    student_code: str,
    payload: StudentUpdate,
    user: dict = Depends(get_current_user),
) -> Dict[str, Any]:
    if user.get("role") != "admin" and user.get("student_code") != student_code:
        raise HTTPException(status_code=403, detail="Access denied.")

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields supplied for update.")

    with get_connection() as conn:
        existing_row = conn.execute(
            "SELECT * FROM students WHERE student_code = ?", (student_code,)
        ).fetchone()
        if not existing_row:
            raise HTTPException(status_code=404, detail="Applicant not found.")

        merged = dict(existing_row)
        merged.update(updates)

        pred = model_registry.predict_all(
            gpa=float(merged["gpa"]),
            exam_score=float(merged["exam_score"]),
            family_income=float(merged["family_income"]),
            dependents=int(merged["dependents"]),
            distance_km=float(merged["distance_km"]),
            region=str(merged["region"]),
        )
        now = datetime.now(timezone.utc).isoformat()

        updates["financial_capacity_score"] = pred["financial_capacity"]["score"]
        updates["recommended_scholarship_tier"] = pred["scholarship_recommendation"]["tier_label"]
        updates["recommended_scholarship_pct"] = pred["scholarship_recommendation"]["percentage"]
        updates["scholarship_confidence"] = pred["scholarship_recommendation"]["confidence"]
        updates["enrollment_likelihood"] = pred["enrollment_likelihood"]["tier_label"]
        updates["enrollment_confidence"] = pred["enrollment_likelihood"]["confidence"]
        updates["updated_at"] = now

        set_clause = ", ".join(f"{col} = ?" for col in updates.keys())
        values = list(updates.values()) + [student_code]
        conn.execute(f"UPDATE students SET {set_clause} WHERE student_code = ?", values)

        updated_row = conn.execute(
            "SELECT * FROM students WHERE student_code = ?", (student_code,)
        ).fetchone()
        assert updated_row is not None
        return {"student": row_to_student_dict(updated_row), "prediction": pred}


@router.post("/{student_code}/decision", response_model=StudentResponse)
def decide_student_status(
    student_code: str,
    payload: StudentStatusDecision,
    _: dict = Depends(require_admin),
) -> Dict[str, Any]:
    """Approve, waitlist, reject, or reopen an applicant's admissions decision."""
    now = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM students WHERE student_code = ?", (student_code,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Applicant not found.")

        conn.execute(
            """
            UPDATE students
            SET status = ?, decision_notes = ?, updated_at = ?
            WHERE student_code = ?
            """,
            (payload.status, payload.decision_notes, now, student_code),
        )
        updated = conn.execute(
            "SELECT * FROM students WHERE student_code = ?", (student_code,)
        ).fetchone()
        assert updated is not None
        return row_to_student_dict(updated)


@router.delete("/{student_code}")
def delete_student(student_code: str, _: dict = Depends(require_admin)) -> Dict[str, Any]:
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM students WHERE student_code = ?", (student_code,)
        )
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Applicant not found.")
    return {"deleted": True, "student_code": student_code}
