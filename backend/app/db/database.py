"""SQLite database initialization, connection helper, and initial realistic seed data."""

import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Generator, List, Optional

from app.core.config import settings
from app.core.security import hash_password
from app.ml.predictor import model_registry


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_db_path() -> Path:
    path = Path(settings.database_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


@contextmanager
def get_connection() -> Generator[sqlite3.Connection, None, None]:
    conn = sqlite3.connect(str(get_db_path()), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    """Create tables if they do not exist and seed initial records on first boot."""
    with get_connection() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL CHECK(role IN ('admin', 'student')),
                full_name TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS quotas (
                academic_year INTEGER PRIMARY KEY,
                total_slots INTEGER NOT NULL CHECK(total_slots >= 0),
                budget_notes TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS students (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                student_code TEXT NOT NULL UNIQUE,
                first_name TEXT NOT NULL,
                last_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                phone TEXT,
                city_address TEXT,
                region TEXT NOT NULL,
                academic_year INTEGER NOT NULL,
                study_level TEXT NOT NULL,
                academic_track TEXT NOT NULL,
                requested_aid_tier TEXT NOT NULL,
                gpa REAL NOT NULL,
                exam_score REAL NOT NULL,
                family_income REAL NOT NULL,
                dependents INTEGER NOT NULL,
                distance_km REAL NOT NULL,
                status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Approved', 'Waitlisted', 'Rejected')),
                decision_notes TEXT,
                financial_capacity_score REAL,
                recommended_scholarship_tier TEXT,
                recommended_scholarship_pct INTEGER,
                scholarship_confidence REAL,
                enrollment_likelihood TEXT,
                enrollment_confidence REAL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )

    seed_initial_data()


_SEED_APPLICANTS: List[Dict[str, Any]] = [
    {"first_name": "Elena", "last_name": "Vance", "email": "elena.vance@student.edu", "phone": "+1-617-555-0142", "city_address": "Boston, MA", "region": "Northeast", "academic_year": 2026, "study_level": "High School", "academic_track": "Computer Science", "requested_aid_tier": "Full (100%)", "gpa": 3.88, "exam_score": 92.5, "family_income": 24500, "dependents": 3, "distance_km": 18.0, "status": "Pending"},
    {"first_name": "Marcus", "last_name": "Thorne", "email": "marcus.thorne@student.edu", "phone": "+1-312-555-0188", "city_address": "Chicago, IL", "region": "Midwest", "academic_year": 2026, "study_level": "High School", "academic_track": "Engineering", "requested_aid_tier": "Full (100%)", "gpa": 3.92, "exam_score": 94.0, "family_income": 19800, "dependents": 4, "distance_km": 95.0, "status": "Pending"},
    {"first_name": "Priya", "last_name": "Patel", "email": "priya.patel@student.edu", "phone": "+1-404-555-0119", "city_address": "Atlanta, GA", "region": "South", "academic_year": 2026, "study_level": "Bachelor", "academic_track": "STEM", "requested_aid_tier": "Half (50%)", "gpa": 3.74, "exam_score": 88.0, "family_income": 38000, "dependents": 2, "distance_km": 42.0, "status": "Pending"},
    {"first_name": "Liam", "last_name": "O'Connor", "email": "liam.oconnor@student.edu", "phone": "+1-206-555-0164", "city_address": "Seattle, WA", "region": "West", "academic_year": 2026, "study_level": "High School", "academic_track": "Computer Science", "requested_aid_tier": "Half (50%)", "gpa": 3.61, "exam_score": 84.5, "family_income": 47500, "dependents": 2, "distance_km": 115.0, "status": "Pending"},
    {"first_name": "Sofia", "last_name": "Mendoza", "email": "sofia.mendoza@student.edu", "phone": "+1-512-555-0193", "city_address": "Austin, TX", "region": "South", "academic_year": 2026, "study_level": "Associate", "academic_track": "Health Sciences", "requested_aid_tier": "Full (100%)", "gpa": 3.82, "exam_score": 89.0, "family_income": 21200, "dependents": 4, "distance_km": 64.0, "status": "Pending"},
    {"first_name": "Daniel", "last_name": "Kim", "email": "daniel.kim@student.edu", "phone": "+1-415-555-0127", "city_address": "San Francisco, CA", "region": "West", "academic_year": 2026, "study_level": "Master", "academic_track": "Engineering", "requested_aid_tier": "Partial (25%)", "gpa": 3.69, "exam_score": 86.0, "family_income": 88000, "dependents": 1, "distance_km": 29.0, "status": "Approved", "decision_notes": "Strong STEM dossier; approved in early decision wave."},
    {"first_name": "Hannah", "last_name": "Brooks", "email": "hannah.brooks@student.edu", "phone": "+1-215-555-0155", "city_address": "Philadelphia, PA", "region": "Northeast", "academic_year": 2026, "study_level": "High School", "academic_track": "Business", "requested_aid_tier": "Partial (25%)", "gpa": 3.15, "exam_score": 73.0, "family_income": 74000, "dependents": 1, "distance_km": 55.0, "status": "Pending"},
    {"first_name": "Noah", "last_name": "Alvarez", "email": "noah.alvarez@student.edu", "phone": "+1-305-555-0171", "city_address": "Miami, FL", "region": "South", "academic_year": 2026, "study_level": "High School", "academic_track": "Computer Science", "requested_aid_tier": "Full (100%)", "gpa": 3.55, "exam_score": 82.0, "family_income": 28500, "dependents": 3, "distance_km": 180.0, "status": "Pending"},
    {"first_name": "Claire", "last_name": "Dubois", "email": "claire.dubois@student.edu", "phone": "+1-646-555-0130", "city_address": "Montreal, QC", "region": "International", "academic_year": 2026, "study_level": "Bachelor", "academic_track": "Humanities", "requested_aid_tier": "Half (50%)", "gpa": 3.78, "exam_score": 87.0, "family_income": 34000, "dependents": 2, "distance_km": 510.0, "status": "Pending"},
    {"first_name": "Ethan", "last_name": "Wright", "email": "ethan.wright@student.edu", "phone": "+1-614-555-0108", "city_address": "Columbus, OH", "region": "Midwest", "academic_year": 2026, "study_level": "High School", "academic_track": "Engineering", "requested_aid_tier": "Partial (25%)", "gpa": 2.94, "exam_score": 68.5, "family_income": 96000, "dependents": 0, "distance_km": 210.0, "status": "Pending"},
    {"first_name": "Amara", "last_name": "Okafor", "email": "amara.okafor@student.edu", "phone": "+1-202-555-0149", "city_address": "Washington, DC", "region": "Northeast", "academic_year": 2026, "study_level": "Master", "academic_track": "Health Sciences", "requested_aid_tier": "Full (100%)", "gpa": 3.95, "exam_score": 96.0, "family_income": 18400, "dependents": 3, "distance_km": 36.0, "status": "Approved", "decision_notes": "Top percentile academic performance and verified household need."},
    {"first_name": "Lucas", "last_name": "Bennett", "email": "lucas.bennett@student.edu", "phone": "+1-303-555-0182", "city_address": "Denver, CO", "region": "West", "academic_year": 2026, "study_level": "Associate", "academic_track": "Business", "requested_aid_tier": "Half (50%)", "gpa": 3.28, "exam_score": 76.0, "family_income": 52000, "dependents": 2, "distance_km": 145.0, "status": "Pending"},
    {"first_name": "Maya", "last_name": "Lin", "email": "maya.lin@student.edu", "phone": "+1-408-555-0199", "city_address": "San Jose, CA", "region": "West", "academic_year": 2026, "study_level": "High School", "academic_track": "STEM", "requested_aid_tier": "Full (100%)", "gpa": 3.84, "exam_score": 91.0, "family_income": 27000, "dependents": 3, "distance_km": 48.0, "status": "Pending"},
    {"first_name": "Owen", "last_name": "Gallagher", "email": "owen.gallagher@student.edu", "phone": "+1-612-555-0166", "city_address": "Minneapolis, MN", "region": "Midwest", "academic_year": 2026, "study_level": "High School", "academic_track": "Humanities", "requested_aid_tier": "None", "gpa": 2.48, "exam_score": 57.0, "family_income": 124000, "dependents": 1, "distance_km": 320.0, "status": "Rejected", "decision_notes": "Did not meet minimum academic threshold for current cohort."},
    {"first_name": "Zara", "last_name": "Haddad", "email": "zara.haddad@student.edu", "phone": "+1-718-555-0137", "city_address": "New York, NY", "region": "Northeast", "academic_year": 2026, "study_level": "Bachelor", "academic_track": "Computer Science", "requested_aid_tier": "Full (100%)", "gpa": 3.79, "exam_score": 89.5, "family_income": 22500, "dependents": 4, "distance_km": 14.0, "status": "Pending"},
    {"first_name": "Benjamin", "last_name": "Foster", "email": "benjamin.foster@student.edu", "phone": "+1-704-555-0121", "city_address": "Charlotte, NC", "region": "South", "academic_year": 2026, "study_level": "High School", "academic_track": "Business", "requested_aid_tier": "Half (50%)", "gpa": 3.42, "exam_score": 79.0, "family_income": 44000, "dependents": 2, "distance_km": 88.0, "status": "Pending"},
    {"first_name": "Nadia", "last_name": "Kowalski", "email": "nadia.kowalski@student.edu", "phone": "+1-313-555-0174", "city_address": "Detroit, MI", "region": "Midwest", "academic_year": 2026, "study_level": "High School", "academic_track": "Engineering", "requested_aid_tier": "Full (100%)", "gpa": 3.71, "exam_score": 85.0, "family_income": 26400, "dependents": 3, "distance_km": 72.0, "status": "Pending"},
    {"first_name": "Victor", "last_name": "Santos", "email": "victor.santos@student.edu", "phone": "+1-619-555-0158", "city_address": "San Diego, CA", "region": "West", "academic_year": 2026, "study_level": "Bachelor", "academic_track": "STEM", "requested_aid_tier": "Partial (25%)", "gpa": 3.36, "exam_score": 77.5, "family_income": 63500, "dependents": 1, "distance_km": 195.0, "status": "Waitlisted", "decision_notes": "Hold for second-round regional scholarship review."},
    {"first_name": "Grace", "last_name": "Harper", "email": "grace.harper@student.edu", "phone": "+1-615-555-0112", "city_address": "Nashville, TN", "region": "South", "academic_year": 2026, "study_level": "High School", "academic_track": "Health Sciences", "requested_aid_tier": "Half (50%)", "gpa": 3.63, "exam_score": 83.5, "family_income": 36000, "dependents": 2, "distance_km": 58.0, "status": "Approved", "decision_notes": "Approved under regional health sciences grant."},
    {"first_name": "Tariq", "last_name": "Mansour", "email": "tariq.mansour@student.edu", "phone": "+44-20-7946-0821", "city_address": "London, UK", "region": "International", "academic_year": 2026, "study_level": "Master", "academic_track": "Computer Science", "requested_aid_tier": "Half (50%)", "gpa": 3.86, "exam_score": 91.5, "family_income": 41000, "dependents": 1, "distance_km": 1450.0, "status": "Pending"},
    {"first_name": "Chloe", "last_name": "Richardson", "email": "chloe.richardson@student.edu", "phone": "+1-503-555-0185", "city_address": "Portland, OR", "region": "West", "academic_year": 2025, "study_level": "High School", "academic_track": "STEM", "requested_aid_tier": "Full (100%)", "gpa": 3.81, "exam_score": 88.5, "family_income": 29000, "dependents": 3, "distance_km": 67.0, "status": "Approved", "decision_notes": "2025 cohort full scholarship recipient."},
    {"first_name": "Samuel", "last_name": "Adeyemi", "email": "samuel.adeyemi@student.edu", "phone": "+1-713-555-0141", "city_address": "Houston, TX", "region": "South", "academic_year": 2025, "study_level": "Bachelor", "academic_track": "Engineering", "requested_aid_tier": "Half (50%)", "gpa": 3.58, "exam_score": 81.0, "family_income": 43000, "dependents": 2, "distance_km": 105.0, "status": "Approved", "decision_notes": "2025 cohort half-tuition grant."},
]


def seed_initial_data() -> None:
    """Seed admin account, yearly quotas, and initial realistic applicants if empty."""
    now = _utc_now()
    with get_connection() as conn:
        admin_exists = conn.execute(
            "SELECT 1 FROM users WHERE email = ?", (settings.admin_email.lower(),)
        ).fetchone()
        if not admin_exists:
            conn.execute(
                """
                INSERT INTO users (email, password_hash, role, full_name, created_at)
                VALUES (?, ?, 'admin', ?, ?)
                """,
                (settings.admin_email.lower(), hash_password(settings.admin_password), "Admissions Administrator", now),
            )

        quota_count = conn.execute("SELECT COUNT(*) FROM quotas").fetchone()[0]
        if quota_count == 0:
            initial_quotas = [
                (2024, 15, "FY2024 institutional scholarship allocation"),
                (2025, 18, "FY2025 expanded STEM & regional aid pool"),
                (2026, settings.default_quota, "FY2026 active merit-and-need scholarship quota"),
            ]
            for year, slots, notes in initial_quotas:
                conn.execute(
                    """
                    INSERT INTO quotas (academic_year, total_slots, budget_notes, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?)
                    """,
                    (year, slots, notes, now, now),
                )

        student_count = conn.execute("SELECT COUNT(*) FROM students").fetchone()[0]
        if student_count == 0:
            demo_pw_hash = hash_password("Student@2026!")
            for idx, item in enumerate(_SEED_APPLICANTS, start=1):
                code = f"STU-{item['academic_year']}-{idx:04d}"
                pred = model_registry.predict_all(
                    gpa=item["gpa"],
                    exam_score=item["exam_score"],
                    family_income=item["family_income"],
                    dependents=item["dependents"],
                    distance_km=item["distance_km"],
                    region=item["region"],
                )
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
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        code,
                        item["first_name"],
                        item["last_name"],
                        item["email"],
                        demo_pw_hash,
                        item["phone"],
                        item["city_address"],
                        item["region"],
                        item["academic_year"],
                        item["study_level"],
                        item["academic_track"],
                        item["requested_aid_tier"],
                        item["gpa"],
                        item["exam_score"],
                        item["family_income"],
                        item["dependents"],
                        item["distance_km"],
                        item["status"],
                        item.get("decision_notes"),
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


def next_student_code(conn: sqlite3.Connection, academic_year: int) -> str:
    """Generate a sequential unique applicant identifier like STU-2026-0023."""
    row = conn.execute("SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM students").fetchone()
    return f"STU-{academic_year}-{int(row['next_id']):04d}"


def row_to_student_dict(row: sqlite3.Row) -> Dict[str, Any]:
    """Convert a sqlite3.Row into a clean response dictionary (omitting password_hash)."""
    data = dict(row)
    data.pop("password_hash", None)
    return data
