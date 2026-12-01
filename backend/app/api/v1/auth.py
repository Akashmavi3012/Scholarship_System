"""Authentication API endpoints for administrators and student applicants."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import create_access_token, get_current_user, verify_password
from app.db.database import get_connection, row_to_student_dict
from app.schemas.auth import LoginRequest, TokenResponse, UserProfile

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/admin/login", response_model=TokenResponse)
def admin_login(payload: LoginRequest) -> TokenResponse:
    email = payload.email.strip().lower()
    with get_connection() as conn:
        user_row = conn.execute(
            "SELECT * FROM users WHERE email = ? AND role = 'admin'",
            (email,),
        ).fetchone()

    if not user_row or not verify_password(payload.password, user_row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid administrator email or password.",
        )

    token = create_access_token(
        {
            "sub": str(user_row["id"]),
            "email": user_row["email"],
            "role": "admin",
            "full_name": user_row["full_name"],
        }
    )
    return TokenResponse(
        access_token=token,
        user=UserProfile(
            id=str(user_row["id"]),
            email=user_row["email"],
            role="admin",
            full_name=user_row["full_name"],
        ),
    )


@router.post("/student/login", response_model=TokenResponse)
def student_login(payload: LoginRequest) -> TokenResponse:
    email = payload.email.strip().lower()
    with get_connection() as conn:
        student_row = conn.execute(
            "SELECT * FROM students WHERE email = ?",
            (email,),
        ).fetchone()

    if not student_row or not verify_password(payload.password, student_row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid applicant email or password.",
        )

    full_name = f"{student_row['first_name']} {student_row['last_name']}"
    token = create_access_token(
        {
            "sub": student_row["student_code"],
            "email": student_row["email"],
            "role": "student",
            "full_name": full_name,
            "student_code": student_row["student_code"],
        }
    )
    return TokenResponse(
        access_token=token,
        user=UserProfile(
            id=str(student_row["id"]),
            email=student_row["email"],
            role="student",
            full_name=full_name,
            student_code=student_row["student_code"],
        ),
    )


@router.get("/me")
def get_authenticated_session(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") == "student":
        with get_connection() as conn:
            row = conn.execute(
                "SELECT * FROM students WHERE student_code = ?",
                (user.get("student_code"),),
            ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Applicant record not found.")
        return {"role": "student", "user": user, "student": row_to_student_dict(row)}
    return {"role": user.get("role"), "user": user}
