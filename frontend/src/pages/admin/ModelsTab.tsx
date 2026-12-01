import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api } from "../../services/api";
import type { ModelEvaluationReport } from "../../types";

const ConfusionHeatmap: React.FC<{
  title: string;
  classes: string[];
  matrix: number[][];
}> = ({ title, classes, matrix }) => {
  const maxVal = Math.max(1, ...matrix.flat());
  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500 mb-3">
        Rows = actual holdout label · Columns = predicted label (n = 6,000)
      </p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="p-2 text-left text-[11px] text-slate-400">Actual \ Pred</th>
              {classes.map((cls) => (
                <th key={cls} className="p-2 text-center font-medium text-slate-700">
                  {cls}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, rIdx) => (
              <tr key={classes[rIdx]}>
                <td className="p-2 font-medium text-slate-700">{classes[rIdx]}</td>
                {row.map((val, cIdx) => {
                  const intensity = val / maxVal;
                  const isDiag = rIdx === cIdx;
                  const bg = isDiag
                    ? `rgba(30, 58, 138, ${0.12 + intensity * 0.55})`
                    : `rgba(100, 116, 139, ${intensity * 0.22})`;
                  return (
                    <td
                      key={`${rIdx}-${cIdx}`}
                      style={{ backgroundColor: bg }}
                      className={`border border-slate-200 p-2 text-center font-mono tabular-nums ${
                        isDiag && intensity > 0.45 ? "font-semibold text-white" : "text-slate-800"
                      }`}
                    >
                      {val.toLocaleString()}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const ModelsTab: React.FC = () => {
  const [report, setReport] = useState<ModelEvaluationReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.models
      .evaluation()
      .then(setReport)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="card p-8 text-sm text-slate-500">Loading model evaluation report...</div>;
  }

  if (!report) {
    return (
      <div className="card p-8 text-sm text-rose-700">
        Could not load evaluation report from backend.
      </div>
    );
  }

  const { dataset, models } = report;
  const lrWeights = models.linear_regression.feature_weights.slice(0, 6).map((w) => ({
    feature: w.feature,
    absWeight: Number(Math.abs(w.weight).toFixed(3)),
    signedWeight: w.weight,
  }));
  const dtImportances = models.decision_tree.feature_importances.slice(0, 6);
  const svmWeights = models.svm.feature_weights.slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            ML Model Evaluation &amp; Diagnostics
          </h1>
          <p className="text-xs text-slate-500">
            Live holdout metrics calculated on {dataset.test_rows.toLocaleString()} test records (80/20 split, seed {dataset.seed}).
          </p>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          Trained: {new Date(report.trained_at).toLocaleString()}
        </span>
      </div>

      {/* Model Summary Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 space-y-3">
          <div>
            <p className="label-caps">Regression · Target: financial_capacity_score</p>
            <h2 className="mt-1 text-base font-semibold text-slate-900">
              {models.linear_regression.display_name}
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
            <div>
              <p className="label-caps">R²</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {models.linear_regression.r2.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="label-caps">RMSE</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {models.linear_regression.rmse.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="label-caps">MAE</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {models.linear_regression.mae.toFixed(2)}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-5 space-y-3">
          <div>
            <p className="label-caps">4-Class · Target: scholarship_tier</p>
            <h2 className="mt-1 text-base font-semibold text-slate-900">
              {models.decision_tree.display_name}
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
            <div>
              <p className="label-caps">Accuracy</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {(models.decision_tree.accuracy * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="label-caps">Precision</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {models.decision_tree.precision_weighted.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="label-caps">F1 (Wtd)</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {models.decision_tree.f1_weighted.toFixed(3)}
              </p>
            </div>
          </div>
        </div>

        <div className="card p-5 space-y-3">
          <div>
            <p className="label-caps">3-Class · Target: enrollment_likelihood</p>
            <h2 className="mt-1 text-base font-semibold text-slate-900">
              {models.svm.display_name}
            </h2>
          </div>
          <div className="grid grid-cols-3 gap-2 border-t border-slate-100 pt-3">
            <div>
              <p className="label-caps">Accuracy</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {(models.svm.accuracy * 100).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="label-caps">Precision</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {models.svm.precision_weighted.toFixed(3)}
              </p>
            </div>
            <div>
              <p className="label-caps">F1 (Wtd)</p>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {models.svm.f1_weighted.toFixed(3)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Importance / Weights Charts */}
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-900">Linear Regression Weights</h3>
          <p className="text-xs text-slate-500 mb-3">Magnitude of standardized coefficients</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lrWeights} layout="vertical" margin={{ left: 16, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="feature" width={92} tick={{ fontSize: 10 }} />
                <Tooltip
                  formatter={(value: number, _name: string, props: { payload?: { signedWeight: number } }) => [
                    `${props.payload?.signedWeight ?? value}`,
                    "Coefficient",
                  ]}
                />
                <Bar dataKey="absWeight" fill="#1E3A8A" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-900">Decision Tree Importances</h3>
          <p className="text-xs text-slate-500 mb-3">Gini impurity reduction share</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dtImportances} layout="vertical" margin={{ left: 16, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="feature" width={92} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="importance" fill="#334155" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="text-sm font-semibold text-slate-900">SVM Hyperplane Weights</h3>
          <p className="text-xs text-slate-500 mb-3">Mean |weight| across yield classes</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={svmWeights} layout="vertical" margin={{ left: 16, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="feature" width={92} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="importance" fill="#047857" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Confusion Matrices */}
      <div className="grid gap-5 lg:grid-cols-2">
        <ConfusionHeatmap
          title="Decision Tree Confusion Matrix (Scholarship Tier)"
          classes={models.decision_tree.classes}
          matrix={models.decision_tree.confusion_matrix}
        />
        <ConfusionHeatmap
          title="Linear SVM Confusion Matrix (Enrollment Yield)"
          classes={models.svm.classes}
          matrix={models.svm.confusion_matrix}
        />
      </div>
    </div>
  );
};
