import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../services/api";
import type { ModelEvaluationReport } from "../types";

export const MethodologyPage: React.FC = () => {
  const [report, setReport] = useState<ModelEvaluationReport | null>(null);
  const [activeSection, setActiveSection] = useState(0);

  useEffect(() => {
    api.models.evaluation().then(setReport).catch(() => {});
  }, []);

  const sections = [
    {
      title: "1. Institutional Scope & Objectives",
      subtitle: "Balancing academic merit, household financial need, and annual scholarship budgets.",
      body: (
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            Admissions and financial aid committees routinely evaluate thousands of heterogeneous applicant dossiers under strict annual award quotas. Single-metric sorting (such as pure GPA or raw income) creates blind spots—either overlooking high-need scholars with strong aptitude or over-allocating funds to applicants unlikely to matriculate.
          </p>
          <p>
            Meridian decomposes the decision into three distinct supervised learning tasks and reconciles their outputs through a transparent <strong>consensus ranking</strong> step prior to committee sign-off.
          </p>
          <div className="grid gap-3 sm:grid-cols-3 pt-2">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
              <p className="label-caps">Capacity Estimation</p>
              <p className="mt-1 font-medium text-slate-900">Continuous 0–100 score</p>
              <p className="mt-1 text-xs text-slate-600">Quantifies household ability to fund tuition.</p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
              <p className="label-caps">Grant Recommendation</p>
              <p className="mt-1 font-medium text-slate-900">4 discrete aid tiers</p>
              <p className="mt-1 text-xs text-slate-600">Maps merit and need to None, 25%, 50%, or 100%.</p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3.5">
              <p className="label-caps">Yield Prediction</p>
              <p className="mt-1 font-medium text-slate-900">3 likelihood classes</p>
              <p className="mt-1 text-xs text-slate-600">Calibrates Low, Medium, or High enrollment odds.</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "2. Reproducible Dataset & Noise Modeling",
      subtitle: "30,000 synthetic applicant records generated deterministically (SEED = 42).",
      body: (
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            Rather than shipping opaque binaries or deterministic rule tables that inflate metrics artificially, the corpus is generated from scratch by <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">app/ml/generate_dataset.py</code> using realistic marginal distributions and irreducible Gaussian noise before target thresholding.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-md border border-slate-200 p-3">
              <p className="label-caps">Total Rows</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                {report ? report.dataset.total_rows.toLocaleString() : "30,000"}
              </p>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <p className="label-caps">Train / Holdout</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums">80% / 20%</p>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <p className="label-caps">Mean GPA</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                {report ? report.dataset.gpa_mean.toFixed(2) : "—"}
              </p>
            </div>
            <div className="rounded-md border border-slate-200 p-3">
              <p className="label-caps">Median Income</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                {report ? `$${report.dataset.family_income_median.toLocaleString()}` : "—"}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Distributions: correlated GPA (0.0–4.0) &amp; entrance exam (0–100), log-normal household income, Poisson dependents, exponential campus distance, and 5 geographic regions.
          </p>
        </div>
      ),
    },
    {
      title: "3. Unified Preprocessing Pipeline",
      subtitle: "Shared scikit-learn ColumnTransformer prevents train/inference skew.",
      body: (
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            Every model artifact is serialized as an end-to-end <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">sklearn.pipeline.Pipeline</code> wrapping both preprocessing and the estimator. Numeric inputs (<code className="font-mono text-xs">gpa</code>, <code className="font-mono text-xs">exam_score</code>, <code className="font-mono text-xs">family_income</code>, <code className="font-mono text-xs">dependents</code>, <code className="font-mono text-xs">distance_km</code>) pass through <code className="font-mono text-xs">StandardScaler</code>, while <code className="font-mono text-xs">region</code> is one-hot encoded.
          </p>
          <p>
            Bundling scaling inside the pipeline prevents silent accuracy collapse in scale-sensitive estimators like <code className="font-mono text-xs">SGDClassifier</code> at inference time.
          </p>
        </div>
      ),
    },
    {
      title: "4. Model I — Linear Regression",
      subtitle: "Continuous household financial capacity estimation (0–100).",
      body: (
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            Ordinary Least Squares regression estimates how household income, dependents, distance, and academic indicators combine to determine tuition affordability. During ranking, financial need is derived as <code className="font-mono text-xs">100 - capacity_score</code> and blended with normalized academic merit.
          </p>
          {report && (
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-md border border-slate-200 p-3">
                <p className="label-caps">Holdout R²</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {report.models.linear_regression.r2.toFixed(4)}
                </p>
              </div>
              <div className="rounded-md border border-slate-200 p-3">
                <p className="label-caps">RMSE</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {report.models.linear_regression.rmse.toFixed(2)}
                </p>
              </div>
              <div className="rounded-md border border-slate-200 p-3">
                <p className="label-caps">MAE</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {report.models.linear_regression.mae.toFixed(2)}
                </p>
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      title: "5. Model II — CART Decision Tree",
      subtitle: "Non-linear four-tier scholarship classification (None / 25% / 50% / 100%).",
      body: (
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            A depth-regularized <code className="font-mono text-xs">DecisionTreeClassifier(max_depth=6, min_samples_leaf=30)</code> learns interpretable threshold splits across GPA, household income, entrance score, and dependents without overfitting noisy labels.
          </p>
          {report && (
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-md border border-slate-200 p-3">
                <p className="label-caps">Holdout Accuracy</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {(report.models.decision_tree.accuracy * 100).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-md border border-slate-200 p-3">
                <p className="label-caps">Weighted F1</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {report.models.decision_tree.f1_weighted.toFixed(3)}
                </p>
              </div>
              <div className="rounded-md border border-slate-200 p-3">
                <p className="label-caps">Chance Baseline</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-500">
                  25.0%
                </p>
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      title: "6. Model III — Linear SVM (SGD Log-Loss)",
      subtitle: "Margin-based matriculation probability classification (Low / Medium / High).",
      body: (
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            Using <code className="font-mono text-xs">SGDClassifier(loss="log_loss", penalty="l2", alpha=1e-3)</code> on standardized features yields calibrated multi-class probabilities for enrollment yield, reflecting both academic strength and relocation friction (<code className="font-mono text-xs">distance_km</code>).
          </p>
          {report && (
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-md border border-slate-200 p-3">
                <p className="label-caps">Holdout Accuracy</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {(report.models.svm.accuracy * 100).toFixed(1)}%
                </p>
              </div>
              <div className="rounded-md border border-slate-200 p-3">
                <p className="label-caps">Weighted F1</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                  {report.models.svm.f1_weighted.toFixed(3)}
                </p>
              </div>
              <div className="rounded-md border border-slate-200 p-3">
                <p className="label-caps">Chance Baseline</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-500">
                  33.3%
                </p>
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      title: "7. Consensus Ranking & Quota Allocation",
      subtitle: "Synthesizing independent model rankings into an auditable committee shortlist.",
      body: (
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            For any academic year with <code className="font-mono text-xs">K</code> remaining scholarship slots, each model independently ranks all pending applicants. Candidates appearing inside the top-<code className="font-mono text-xs">K</code> of all three models earn a <strong>3/3 Consensus</strong> status.
          </p>
          <p>
            A weighted composite index (35% Linear Regression Need+Merit, 40% Decision Tree Tier+Confidence, 25% SVM Expected Yield) breaks ties cleanly and marks the exact quota boundary between <em>Within Quota</em> and <em>Waitlist</em>.
          </p>
        </div>
      ),
    },
    {
      title: "8. Governance & Human-in-the-Loop Controls",
      subtitle: "Machine learning informs triage; admissions officers retain final award authority.",
      body: (
        <div className="space-y-4 text-sm leading-relaxed text-slate-700">
          <p>
            Every automated prediction is stored alongside its input snapshot and factor rationale. Admissions administrators can inspect individual dossiers, override recommendations with written committee notes, adjust yearly quotas dynamically, and export CSV or print-ready audit reports.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link to="/admin/login" className="btn-primary text-xs">
              Open Admissions Workspace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/register" className="btn-secondary text-xs">
              Test Student Application Flow
            </Link>
          </div>
        </div>
      ),
    },
  ];

  const current = sections[activeSection];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="label-caps text-[#1E3A8A]">Technical Brief</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          System Architecture &amp; ML Methodology
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Walk through the data generation, preprocessing, model evaluation, and consensus allocation mechanics.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Table of contents */}
        <aside className="lg:col-span-4 space-y-1">
          {sections.map((sec, idx) => (
            <button
              key={sec.title}
              type="button"
              onClick={() => setActiveSection(idx)}
              className={`w-full text-left rounded-md px-3.5 py-2.5 text-xs font-medium transition-colors border ${
                idx === activeSection
                  ? "bg-white border-slate-300 text-[#1E3A8A] shadow-2xs"
                  : "border-transparent text-slate-600 hover:bg-white hover:text-slate-900"
              }`}
            >
              {sec.title}
            </button>
          ))}
        </aside>

        {/* Active specification panel */}
        <div className="lg:col-span-8">
          <div className="card p-6 sm:p-8 min-h-[360px] flex flex-col justify-between">
            <div>
              <p className="font-mono text-xs text-slate-400">
                Section {activeSection + 1} of {sections.length}
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">{current.title}</h2>
              <p className="mt-1 text-sm text-slate-500">{current.subtitle}</p>
              <div className="mt-6 border-t border-slate-100 pt-5">{current.body}</div>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={activeSection === 0}
                onClick={() => setActiveSection((prev) => Math.max(0, prev - 1))}
                className="btn-secondary !px-3 !py-1.5 text-xs"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <button
                type="button"
                disabled={activeSection === sections.length - 1}
                onClick={() => setActiveSection((prev) => Math.min(sections.length - 1, prev + 1))}
                className="btn-primary !px-3 !py-1.5 text-xs"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
