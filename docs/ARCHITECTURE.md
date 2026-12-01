# Meridian Technical Architecture

## 1. System Overview

Meridian is an English-language admissions and financial aid decision-support platform designed around three decoupled tiers:

1. **Client Tier (`frontend/`)**: React 19 + TypeScript + Vite single-page application styled with Tailwind CSS and Recharts.
2. **Application & ML Tier (`backend/app/`)**: FastAPI REST service (`uvicorn`) exposing versioned `/api/v1/*` endpoints, PBKDF2-HMAC-SHA256 + HS256 JWT authentication, and three serialized scikit-learn pipelines.
3. **Persistence Tier (`backend/data/meridian_admissions.db`)**: Embedded SQLite database initialized automatically on startup with realistic seed cohorts and yearly scholarship quotas.

## 2. Machine Learning Pipeline

All models share a canonical feature schema defined in `backend/app/ml/features.py`:

| Feature | Type | Range / Values |
|---|---|---|
| `gpa` | float | `0.00 - 4.00` |
| `exam_score` | float | `0.0 - 100.0` |
| `family_income` | float | Annual household income in USD |
| `dependents` | int | `0 - 15` |
| `distance_km` | float | Distance from campus in km |
| `region` | category | `Northeast`, `Midwest`, `South`, `West`, `International` |

Each estimator is wrapped in an `sklearn.pipeline.Pipeline` with a `ColumnTransformer` (`StandardScaler` for numeric features, `OneHotEncoder(handle_unknown="ignore")` for `region`):

1. **Linear Regression (`financial_capacity_model.joblib`)**: Predicts `financial_capacity_score` (`0 - 100`).
2. **Decision Tree Classifier (`scholarship_tier_model.joblib`)**: `DecisionTreeClassifier(max_depth=6, min_samples_leaf=30)` predicting `None`, `Partial (25%)`, `Half (50%)`, or `Full (100%)`.
3. **Linear SVM Surrogate (`enrollment_svm_model.joblib`)**: `SGDClassifier(loss="log_loss", penalty="l2", alpha=1e-3)` predicting calibrated probabilities for `Low`, `Medium`, and `High` enrollment likelihood.

## 3. Consensus Ranking & Quota Allocation

In `backend/app/services/ranking_service.py`, pending applicants for a selected academic year are scored across all three models:

- **Linear Regression Rank Score**: `0.55 * (100 - capacity_score) + 0.45 * normalized_merit`
- **Decision Tree Rank Score**: `(tier_index / 3) * 80 + confidence * 20`
- **SVM Rank Score**: `P(High) * 100 + P(Medium) * 60 + P(Low) * 20`
- **Composite Score**: `0.35 * LR + 0.40 * DT + 0.25 * SVM`

Candidates appearing within the top-`K` (remaining quota slots) of all three individual model rankings simultaneously are marked **3/3 Consensus**.

## 4. API Endpoint Summary

- `POST /api/v1/auth/admin/login` — Administrator JWT sign-in
- `POST /api/v1/auth/student/login` — Student applicant JWT sign-in
- `POST /api/v1/students/register` — Public student registration + immediate ML assessment
- `GET/POST /api/v1/students/` — Admin applicant listing and creation
- `GET/PATCH/DELETE /api/v1/students/{student_code}` — Dossier inspection, updates (re-runs ML), and deletion
- `POST /api/v1/students/{student_code}/decision` — Record `Approved`, `Waitlisted`, `Rejected`, or `Pending` decision
- `POST /api/v1/predictions/simulate` — Public What-If simulator across all 3 models
- `GET /api/v1/models/evaluation` & `/overview` — Live holdout metrics, confusion matrices, and feature weights
- `GET/PUT/DELETE /api/v1/quotas/{academic_year}` — Yearly scholarship slot management
- `GET /api/v1/ranking/{academic_year}` & `POST /api/v1/ranking/allocate` — 3-model consensus ranking and quota-aware batch approval
- `GET /api/v1/statistics/summary` — Cohort telemetry and distributions
