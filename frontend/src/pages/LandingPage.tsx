import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, CheckCircle2, Layers, Scale, SlidersHorizontal } from "lucide-react";
import { PredictionPanel } from "../components/PredictionPanel";
import { api } from "../services/api";
import type {
  ModelEvaluationReport,
  PredictionResult,
  RegionOption,
  SimulationInput,
  StatisticsSummary,
} from "../types";

const DEFAULT_SIMULATION: SimulationInput = {
  gpa: 3.68,
  exam_score: 86,
  family_income: 34000,
  dependents: 3,
  distance_km: 48,
  region: "Northeast",
};

const REGIONS: RegionOption[] = ["Northeast", "Midwest", "South", "West", "International"];

export const LandingPage: React.FC = () => {
  const [stats, setStats] = useState<StatisticsSummary | null>(null);
  const [evaluation, setEvaluation] = useState<ModelEvaluationReport | null>(null);
  const [simInput, setSimInput] = useState<SimulationInput>(DEFAULT_SIMULATION);
  const [simResult, setSimResult] = useState<PredictionResult | null>(null);
  const [simLoading, setSimLoading] = useState(false);

  useEffect(() => {
    api.statistics.summary().then(setStats).catch(() => {});
    api.models.evaluation().then(setEvaluation).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSimLoading(true);
      api.predictions
        .simulate(simInput)
        .then(setSimResult)
        .catch(() => {})
        .finally(() => setSimLoading(false));
    }, 150);
    return () => window.clearTimeout(timer);
  }, [simInput]);

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-3xl">
            <p className="label-caps text-[#1E3A8A]">
              University Admissions &amp; Financial Aid Decision Support
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Transparent, quota-aware scholarship allocation powered by three complementary ML models.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
              Meridian evaluates applicant financial capacity, tuition grant tier, and matriculation likelihood independently—then synthesizes a three-model consensus ranking to support fair committee decisions within annual budget quotas.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/register" className="btn-primary">
                Submit Applicant Dossier
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/admin/login" className="btn-secondary">
                Admissions Committee Workspace
              </Link>
              <Link
                to="/methodology"
                className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Read Model Methodology &rarr;
              </Link>
            </div>
          </div>

          {/* Live System Snapshot Strip */}
          <div className="mt-12 grid grid-cols-2 gap-4 border-t border-slate-200 pt-8 sm:grid-cols-4">
            <div>
              <p className="label-caps">Active Cohort Applicants</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {stats ? stats.total_students : "—"}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {stats ? `${stats.review_rate}% committee reviewed` : "Loading cohort"}
              </p>
            </div>
            <div>
              <p className="label-caps">FY{stats?.academic_year ?? 2026} Scholarship Quota</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {stats ? `${stats.approved_in_active_year} / ${stats.active_quota}` : "—"}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {stats ? `${stats.remaining_quota} slots remaining` : "Annual award capacity"}
              </p>
            </div>
            <div>
              <p className="label-caps">Mean Capacity Index</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {stats ? stats.mean_financial_capacity.toFixed(1) : "—"}
                <span className="text-sm font-normal text-slate-400">/100</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Across registered profiles</p>
            </div>
            <div>
              <p className="label-caps">Model Training Corpus</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {evaluation ? evaluation.dataset.total_rows.toLocaleString() : "30,000"}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">80/20 stratified holdout split</p>
            </div>
          </div>
        </div>
      </section>

      {/* Live What-If Simulator */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1E3A8A]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Live Inference Sandbox
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Applicant Aid &amp; Enrollment Simulator
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Adjust academic and household parameters below to observe live predictions from the trained scikit-learn pipelines.
            </p>
          </div>
          {simLoading && (
            <span className="text-xs font-mono text-slate-400">Evaluating...</span>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card p-5 lg:col-span-4 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Cumulative GPA (0.00 - 4.00)</span>
                <span className="font-mono tabular-nums text-slate-900">{simInput.gpa.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={1.2}
                max={4.0}
                step={0.01}
                value={simInput.gpa}
                onChange={(e) => setSimInput({ ...simInput, gpa: Number(e.target.value) })}
                className="w-full accent-[#1E3A8A]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Entrance Exam Score (0 - 100)</span>
                <span className="font-mono tabular-nums text-slate-900">{simInput.exam_score.toFixed(0)}</span>
              </div>
              <input
                type="range"
                min={25}
                max={100}
                step={1}
                value={simInput.exam_score}
                onChange={(e) => setSimInput({ ...simInput, exam_score: Number(e.target.value) })}
                className="w-full accent-[#1E3A8A]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1">
                <span>Annual Household Income (USD)</span>
                <span className="font-mono tabular-nums text-slate-900">
                  ${simInput.family_income.toLocaleString()}
                </span>
              </div>
              <input
                type="range"
                min={8000}
                max={200000}
                step={2000}
                value={simInput.family_income}
                onChange={(e) => setSimInput({ ...simInput, family_income: Number(e.target.value) })}
                className="w-full accent-[#1E3A8A]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Dependents
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={simInput.dependents}
                  onChange={(e) => setSimInput({ ...simInput, dependents: Number(e.target.value) })}
                  className="input-field font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Distance (km)
                </label>
                <input
                  type="number"
                  min={1}
                  max={2000}
                  value={simInput.distance_km}
                  onChange={(e) => setSimInput({ ...simInput, distance_km: Number(e.target.value) })}
                  className="input-field font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Geographic Region
              </label>
              <select
                className="input-field"
                value={simInput.region}
                onChange={(e) =>
                  setSimInput({ ...simInput, region: e.target.value as RegionOption })
                }
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-8">
            {simResult ? (
              <PredictionPanel prediction={simResult} />
            ) : (
              <div className="card p-10 text-center text-sm text-slate-500">
                Connecting to ML inference service...
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Architecture & 3-Model Pipeline Summary */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <p className="label-caps text-[#1E3A8A]">Decision Pipeline</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Three Specialized Models, One Consensus Ledger
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Rather than relying on a single opaque classifier, Meridian separates financial capacity, grant tier eligibility, and matriculation likelihood into auditable stages.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className="card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-800">
                  <BarChart3 className="h-4 w-4" />
                </span>
                <span className="font-mono text-xs text-slate-500">
                  R² = {evaluation?.models.linear_regression.r2.toFixed(3) ?? "—"}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                1. Linear Regression
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Estimates continuous household financial capacity (0–100) using standardized income, dependents, distance, and academic baselines.
              </p>
            </div>
            <p className="mt-4 border-t border-slate-100 pt-3 font-mono text-xs text-slate-500">
              RMSE {evaluation?.models.linear_regression.rmse.toFixed(2) ?? "—"} · MAE{" "}
              {evaluation?.models.linear_regression.mae.toFixed(2) ?? "—"}
            </p>
          </div>

          <div className="card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-800">
                  <Layers className="h-4 w-4" />
                </span>
                <span className="font-mono text-xs text-slate-500">
                  Acc = {evaluation ? `${(evaluation.models.decision_tree.accuracy * 100).toFixed(1)}%` : "—"}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                2. Decision Tree Classifier
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Classifies applicants into four institutional grant tiers (None, 25%, 50%, 100%) using depth-regularized Gini threshold splits.
              </p>
            </div>
            <p className="mt-4 border-t border-slate-100 pt-3 font-mono text-xs text-slate-500">
              Weighted F1 {evaluation?.models.decision_tree.f1_weighted.toFixed(3) ?? "—"} · 4 classes
            </p>
          </div>

          <div className="card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-800">
                  <Scale className="h-4 w-4" />
                </span>
                <span className="font-mono text-xs text-slate-500">
                  Acc = {evaluation ? `${(evaluation.models.svm.accuracy * 100).toFixed(1)}%` : "—"}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                3. Linear SVM (SGD)
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                Predicts Low, Medium, or High matriculation yield with calibrated log-loss probabilities across scaled academic and distance features.
              </p>
            </div>
            <p className="mt-4 border-t border-slate-100 pt-3 font-mono text-xs text-slate-500">
              Weighted F1 {evaluation?.models.svm.f1_weighted.toFixed(3) ?? "—"} · 3 classes
            </p>
          </div>
        </div>

        <div className="mt-5 card p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-slate-50/70">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#1E3A8A] shrink-0 mt-0.5" />
            <div>
              <h4 className="text-sm font-semibold text-slate-900">
                Quota-Aware Consensus Ranking
              </h4>
              <p className="text-xs text-slate-600">
                Pending applicants placed in the top-K of all three models receive a 3/3 Consensus flag, allowing committees to allocate yearly awards efficiently while keeping final human review authority.
              </p>
            </div>
          </div>
          <Link to="/methodology" className="btn-secondary shrink-0 text-xs">
            Explore Architecture
          </Link>
        </div>
      </section>
    </div>
  );
};
