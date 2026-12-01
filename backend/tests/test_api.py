"""End-to-end API tests covering auth, registration, CRUD, quotas, and consensus ranking."""

from fastapi.testclient import TestClient

from app.core.config import settings


def _admin_headers(client: TestClient) -> dict[str, str]:
    resp = client.post(
        "/api/v1/auth/admin/login",
        json={"email": settings.admin_email, "password": settings.admin_password},
    )
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_health_and_public_endpoints(client: TestClient) -> None:
    health = client.get("/health")
    assert health.status_code == 200
    assert health.json()["models_loaded"] is True

    eval_resp = client.get("/api/v1/models/evaluation")
    assert eval_resp.status_code == 200
    data = eval_resp.json()
    assert "linear_regression" in data["models"]
    assert "decision_tree" in data["models"]
    assert "svm" in data["models"]

    stats_resp = client.get("/api/v1/statistics/summary")
    assert stats_resp.status_code == 200
    assert stats_resp.json()["total_students"] >= 20


def test_simulation_endpoint(client: TestClient) -> None:
    resp = client.post(
        "/api/v1/predictions/simulate",
        json={
            "gpa": 3.75,
            "exam_score": 88.0,
            "family_income": 32000,
            "dependents": 3,
            "distance_km": 40.0,
            "region": "South",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert 0 <= body["financial_capacity"]["score"] <= 100
    assert body["scholarship_recommendation"]["percentage"] in {0, 25, 50, 100}
    assert body["enrollment_likelihood"]["tier_label"] in {"Low", "Medium", "High"}


def test_student_registration_login_and_profile_update(client: TestClient) -> None:
    reg = client.post(
        "/api/v1/students/register",
        json={
            "first_name": "Jordan",
            "last_name": "Reed",
            "email": "jordan.reed@student.edu",
            "password": "Password123!",
            "region": "Midwest",
            "academic_year": 2026,
            "study_level": "High School",
            "academic_track": "Engineering",
            "requested_aid_tier": "Full (100%)",
            "gpa": 3.85,
            "exam_score": 90.0,
            "family_income": 28000,
            "dependents": 3,
            "distance_km": 45.0,
        },
    )
    assert reg.status_code == 201
    reg_body = reg.json()
    student_code = reg_body["student"]["student_code"]
    token = reg_body["access_token"]

    login = client.post(
        "/api/v1/auth/student/login",
        json={"email": "jordan.reed@student.edu", "password": "Password123!"},
    )
    assert login.status_code == 200

    me = client.get("/api/v1/students/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["student"]["student_code"] == student_code

    patch = client.patch(
        f"/api/v1/students/{student_code}",
        headers={"Authorization": f"Bearer {token}"},
        json={"family_income": 110000},
    )
    assert patch.status_code == 200
    assert patch.json()["student"]["family_income"] == 110000


def test_admin_quota_decision_and_consensus_allocation(client: TestClient) -> None:
    headers = _admin_headers(client)

    # Protected route requires auth
    unauth = client.get("/api/v1/students/")
    assert unauth.status_code == 401

    # List applicants
    listing = client.get("/api/v1/students/", headers=headers)
    assert listing.status_code == 200
    assert listing.json()["total"] >= 20

    # Upsert 2026 quota
    quota_up = client.put(
        "/api/v1/quotas/2026",
        headers=headers,
        json={"total_slots": 10, "budget_notes": "Updated FY2026 scholarship pool"},
    )
    assert quota_up.status_code == 200
    assert quota_up.json()["total_slots"] == 10

    # Consensus ranking
    ranking = client.get("/api/v1/ranking/2026", headers=headers)
    assert ranking.status_code == 200
    rank_data = ranking.json()
    assert rank_data["pending_count"] > 0
    assert len(rank_data["merged_ranking"]) == rank_data["pending_count"]

    # Allocate consensus candidates
    alloc = client.post(
        "/api/v1/ranking/allocate",
        headers=headers,
        json={"academic_year": 2026, "consensus_only": True},
    )
    assert alloc.status_code == 200
    assert alloc.json()["approved_count"] >= 0
