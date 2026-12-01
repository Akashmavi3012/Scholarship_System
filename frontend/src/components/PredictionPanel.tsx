import React from "react";
import type { PredictionResult } from "../types";
import { EnrollmentBadge, ScholarshipBadge } from "./StatusBadge";

interface PredictionPanelProps {
  prediction: PredictionResult;
  compact?: boolean;
}

export const PredictionPanel: React.FC<PredictionPanelProps> = ({
  prediction,
  compact = false,
}) => {
  const { financial_capacity, scholarship_recommendation, enrollment_likelihood, factors } =
    prediction;

  return (
    <div className="space-y-4">
      <div className={`grid gap-4 ${compact ? "grid-cols-1" : "grid-cols-1 md:grid-cols-3"}`}>
        {/* Model 1: Linear Regression */}
        <div className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="label-caps">Linear Regression</p>
              <h4 className="mt-1 text-sm font-semibold text-slate-900">
                Financial Capacity
              </h4>
            </div>
            <span className="font-mono text-xl font-semibold tabular-nums text-slate-900">
              {financial_capacity.score.toFixed(1)}
              <span className="text-xs font-normal text-slate-400">/100</span>
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#1E3A8A] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, financial_capacity.score))}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs text-slate-600">
            Assessment: <span className="font-medium text-slate-900">{financial_capacity.band}</span>. Lower score indicates greater need-based aid priority.
          </p>
        </div>

        {/* Model 2: Decision Tree */}
        <div className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="label-caps">Decision Tree</p>
              <h4 className="mt-1 text-sm font-semibold text-slate-900">
                Scholarship Tier
              </h4>
            </div>
            <ScholarshipBadge tier={scholarship_recommendation.tier_label} />
          </div>
          <div className="mt-3 space-y-1.5">
            {Object.entries(scholarship_recommendation.class_probabilities).map(([label, prob]) => (
              <div key={label} className="flex items-center gap-2 text-xs">
                <span className="w-24 truncate text-slate-600">{label}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-slate-700"
                    style={{ width: `${Math.round(prob * 100)}%` }}
                  />
                </div>
                <span className="w-10 text-right font-mono tabular-nums text-slate-700">
                  {Math.round(prob * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Model 3: SVM */}
        <div className="card p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="label-caps">Linear SVM</p>
              <h4 className="mt-1 text-sm font-semibold text-slate-900">
                Enrollment Yield
              </h4>
            </div>
            <EnrollmentBadge likelihood={enrollment_likelihood.tier_label} />
          </div>
          <div className="mt-3 space-y-1.5">
            {Object.entries(enrollment_likelihood.class_probabilities).map(([label, prob]) => (
              <div key={label} className="flex items-center gap-2 text-xs">
                <span className="w-16 text-slate-600">{label}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-700"
                    style={{ width: `${Math.round(prob * 100)}%` }}
                  />
                </div>
                <span className="w-10 text-right font-mono tabular-nums text-slate-700">
                  {Math.round(prob * 100)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transparent Factor Observations */}
      <div className="card p-4">
        <p className="label-caps mb-2.5">Key Profile Drivers</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {factors.map((item, idx) => (
            <div
              key={`${item.factor}-${idx}`}
              className="flex items-start gap-2.5 rounded-md border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
            >
              <span
                className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                  item.impact === "positive"
                    ? "bg-emerald-600"
                    : item.impact === "need"
                    ? "bg-[#1E3A8A]"
                    : item.impact === "caution"
                    ? "bg-amber-600"
                    : "bg-slate-400"
                }`}
              />
              <div>
                <span className="font-medium text-slate-900">{item.factor}: </span>
                <span className="text-slate-600">{item.detail}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
