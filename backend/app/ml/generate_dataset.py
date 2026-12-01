"""Reproducible synthetic dataset generator for admissions and financial aid modeling.

Generates 30,000 realistic applicant records (seeded with SEED=42) with:
- Academic attributes: gpa (0.0-4.0), exam_score (0-100)
- Household attributes: family_income (USD), dependents (0-8)
- Context attributes: distance_km (0-2000), region
- Three noisy targets:
  1. financial_capacity_score (0-100 continuous regression target)
  2. scholarship_tier (0=None, 1=25%, 2=50%, 3=100%)
  3. enrollment_likelihood (0=Low, 1=Medium, 2=High)
"""

import os
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd

from app.ml.features import VALID_REGIONS

DEFAULT_SEED = 42
DEFAULT_ROWS = 30_000
REGION_WEIGHTS = [0.28, 0.22, 0.24, 0.18, 0.08]


def generate_synthetic_dataset(
    n_rows: int = DEFAULT_ROWS,
    seed: int = DEFAULT_SEED,
    output_path: Optional[Path] = None,
) -> pd.DataFrame:
    """Create a reproducible synthetic student admissions dataset and optionally save as CSV."""
    rng = np.random.default_rng(seed)

    # Academic metrics with realistic correlation between GPA and entrance exam score
    latent_academic = rng.normal(0.0, 1.0, size=n_rows)
    gpa = np.clip(2.95 + 0.45 * latent_academic + rng.normal(0.0, 0.30, size=n_rows), 1.2, 4.0)
    exam_score = np.clip(68.0 + 11.5 * latent_academic + rng.normal(0.0, 8.5, size=n_rows), 25.0, 100.0)

    # Household income (log-normal USD) and dependents (Poisson)
    family_income = np.clip(rng.lognormal(mean=10.65, sigma=0.62, size=n_rows), 6_000.0, 240_000.0)
    dependents = np.clip(rng.poisson(lam=1.8, size=n_rows), 0, 8)

    # Geographic context
    regions = rng.choice(VALID_REGIONS, size=n_rows, p=REGION_WEIGHTS)
    base_distance = rng.exponential(scale=120.0, size=n_rows)
    intl_boost = np.where(regions == "International", rng.uniform(650.0, 1600.0, size=n_rows), 0.0)
    distance_km = np.clip(base_distance + intl_boost, 1.0, 2000.0)

    # Normalized components for realistic target generation + irreducible noise
    income_norm = (np.log1p(family_income) - np.log1p(6_000.0)) / (np.log1p(240_000.0) - np.log1p(6_000.0))
    gpa_norm = (gpa - 1.2) / (4.0 - 1.2)
    exam_norm = (exam_score - 25.0) / 75.0
    dep_norm = dependents / 8.0
    dist_norm = np.minimum(distance_km / 800.0, 1.0)
    region_cost = np.where(regions == "Northeast", 0.05, np.where(regions == "West", 0.04, 0.0))

    # 1) Financial capacity score (0-100): higher income & lower dependents => higher capacity to pay
    capacity_signal = (
        58.0 * income_norm
        - 19.0 * dep_norm
        + 10.0 * gpa_norm
        - 7.0 * dist_norm
        + 8.0 * exam_norm
        - 12.0 * region_cost
        + 22.0
    )
    financial_capacity_score = np.clip(capacity_signal + rng.normal(0.0, 10.5, size=n_rows), 0.0, 100.0)

    # 2) Scholarship tier (0=None, 1=25%, 2=50%, 3=100%): rewards academic merit + financial need
    need_index = (1.0 - income_norm) * 0.55 + dep_norm * 0.25 + dist_norm * 0.10
    merit_index = gpa_norm * 0.55 + exam_norm * 0.45
    scholarship_latent = 0.52 * merit_index + 0.48 * need_index + rng.normal(0.0, 0.14, size=n_rows)
    q1, q2, q3 = np.quantile(scholarship_latent, [0.30, 0.60, 0.85])
    scholarship_tier = np.digitize(scholarship_latent, bins=[q1, q2, q3])

    # 3) Enrollment likelihood (0=Low, 1=Medium, 2=High): strong academics + reasonable distance + aid alignment
    aid_match = np.where(scholarship_tier >= 2, 0.14, np.where(scholarship_tier == 1, 0.06, -0.05))
    enroll_latent = (
        0.44 * merit_index
        + 0.20 * income_norm
        - 0.24 * dist_norm
        + aid_match
        + rng.normal(0.0, 0.16, size=n_rows)
    )
    e1, e2 = np.quantile(enroll_latent, [0.30, 0.68])
    enrollment_likelihood = np.digitize(enroll_latent, bins=[e1, e2])

    df = pd.DataFrame(
        {
            "gpa": np.round(gpa, 2),
            "exam_score": np.round(exam_score, 1),
            "family_income": np.round(family_income, 2),
            "dependents": dependents.astype(int),
            "distance_km": np.round(distance_km, 1),
            "region": regions,
            "financial_capacity_score": np.round(financial_capacity_score, 2),
            "scholarship_tier": scholarship_tier.astype(int),
            "enrollment_likelihood": enrollment_likelihood.astype(int),
        }
    )

    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(output_path, index=False)

    return df


if __name__ == "__main__":
    n = int(os.getenv("N_DATASET_ROWS", DEFAULT_ROWS))
    seed = int(os.getenv("DATASET_SEED", DEFAULT_SEED))
    dest = Path(__file__).resolve().parents[3] / "admissions_scholarship_dataset.csv"
    dataset = generate_synthetic_dataset(n_rows=n, seed=seed, output_path=dest)
    print(f"Generated {len(dataset):,} rows -> {dest}")
    print(dataset.head(3).to_string(index=False))
