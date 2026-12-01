# Meridian — Smart Admissions & Scholarship System

An English-language, machine-learning-assisted university admissions, financial need assessment, and quota-aware scholarship allocation platform built with **FastAPI**, **scikit-learn**, **SQLite**, and **React + TypeScript + Tailwind CSS**.

## Architecture

```
React 19 + TypeScript (Vite :5173)  <-->  FastAPI REST API (:8000)  <-->  SQLite (meridian_admissions.db)
        |                                         |
  Tailwind CSS, Recharts,                 3 scikit-learn Pipelines (.joblib)
  Lucide Icons                            - LinearRegression (Financial Capacity)
                                          - DecisionTreeClassifier (Scholarship Tier)
                                          - SGDClassifier log-loss SVM (Enrollment Yield)
```

## Key Features

- **Three-Model ML Pipeline (`backend/app/ml/`)**
  - **Linear Regression** (`financial_capacity_score`, 0–100): estimates household ability to fund tuition from GPA, exam score, income, dependents, distance, and region.
  - **CART Decision Tree Classifier** (`scholarship_tier`): recommends tuition grants (`None`, `Partial (25%)`, `Half (50%)`, `Full (100%)`) with calibrated class probabilities.
  - **Linear SVM (`SGDClassifier` with `StandardScaler` & `log_loss`)** (`enrollment_likelihood`): classifies matriculation yield (`Low`, `Medium`, `High`).
- **Consensus Ranking & Quota Management (`backend/app/services/ranking_service.py`)**
  - Evaluates pending applicants independently across each model, identifies **3/3 Consensus** candidates who rank inside the top-$K$ of all three models, and supports batch or individual approvals respecting yearly scholarship quotas.
- **Admissions Office Workspace (`/admin`)**
  - Cohort overview telemetry, searchable & filterable applicant directory, dossier inspection drawer with decision notes, add/edit/delete workflows, CSV & print-ready report export, yearly quota editor, and live ML evaluation diagnostics (confusion matrices and feature weights).
- **Student Portal (`/register`, `/login`, `/portal`)**
  - Self-service application submission, live 3-model assessment breakdown with factor drivers, status tracking, and editable profile updates.
- **Public Simulator & Technical Brief (`/`, `/methodology`)**
  - Interactive What-If assessment sandbox backed by real trained pipelines plus an 8-section architecture and evaluation walkthrough.

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt

# Generate reproducible 30,000-row dataset (SEED=42) and train all 3 models
python -m app.ml.generate_dataset
python -m app.ml.train_models

# Start API server (seeds SQLite DB automatically on first boot)
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/health` requests to `http://127.0.0.1:8000`.

## Demo Credentials (Local Development)

- **Admissions Administrator**: `admin@meridian.edu` / `Admin@2026!`
- **Demo Student Applicant**: `elena.vance@student.edu` / `Student@2026!`

## Running Tests

```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
