import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { QuotaRecord, StatisticsSummary } from "../../types";

interface OverviewTabProps {
  stats: StatisticsSummary | null;
  quotas: QuotaRecord[];
  selectedYear: number;
  onYearChange: (year: number) => void;
}

const SCHOLARSHIP_COLORS: Record<string, string> = {
  "Full (100%)": "#1E3A8A",
  "Half (50%)": "#3B82F6",
  "Partial (25%)": "#64748B",
  None: "#CBD5E1",
};

const ENROLLMENT_COLORS: Record<string, string> = {
  High: "#047857",
  Medium: "#D97706",
  Low: "#BE123C",
};

export const OverviewTab: React.FC<OverviewTabProps> = ({
  stats,
  quotas,
  selectedYear,
  onYearChange,
}) => {
  if (!stats) {
    return <div className="card p-8 text-sm text-slate-500">Loading cohort analytics...</div>;
  }

  const scholarshipData = Object.entries(stats.scholarship_distribution).map(([name, count]) => ({
    name,
    count,
  }));

  const enrollmentData = Object.entries(stats.enrollment_distribution).map(([name, count]) => ({
    name,
    count,
  }));

  const trackData = Object.entries(stats.track_distribution)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const quotaPct =
    stats.active_quota > 0
      ? Math.min(100, Math.round((stats.approved_in_active_year / stats.active_quota) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Admissions &amp; Aid Overview
          </h1>
          <p className="text-xs text-slate-500">
            Live cohort telemetry across registered applicants, scholarship allocations, and yield forecasts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="overview-year" className="text-xs font-medium text-slate-600">
            Cohort Year:
          </label>
          <select
            id="overview-year"
            className="input-field !w-28 font-mono text-xs"
            value={selectedYear}
            onChange={(e) => onYearChange(Number(e.target.value))}
          >
            {Array.from(new Set([2026, 2025, 2024, ...quotas.map((q) => q.academic_year)]))
              .sort((a, b) => b - a)
              .map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
          </select>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="card p-4">
          <p className="label-caps">Total Applicants</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {stats.total_students}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.status_distribution.Pending ?? 0} pending review · {stats.review_rate}% processed
          </p>
        </div>

        <div className="card p-4">
          <p className="label-caps">FY{stats.academic_year} Quota Used</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {stats.approved_in_active_year} / {stats.active_quota}
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#1E3A8A]"
              style={{ width: `${quotaPct}%` }}
            />
          </div>
        </div>

        <div className="card p-4">
          <p className="label-caps">Mean Financial Capacity</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {stats.mean_financial_capacity.toFixed(1)}
            <span className="text-xs font-normal text-slate-400">/100</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Mean household income ${stats.mean_family_income.toLocaleString()}
          </p>
        </div>

        <div className="card p-4">
          <p className="label-caps">Cohort Mean GPA</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {stats.mean_gpa.toFixed(2)}
            <span className="text-xs font-normal text-slate-400">/4.00</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.status_distribution.Approved ?? 0} approved ·{" "}
            {stats.status_distribution.Waitlisted ?? 0} waitlisted
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Recommended Scholarship Tier Distribution
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Decision Tree recommendations across FY{stats.academic_year} applicants
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scholarshipData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "6px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {scholarshipData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={SCHOLARSHIP_COLORS[entry.name] || "#3B82F6"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Predicted Enrollment Yield Distribution
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Linear SVM matriculation likelihood categories
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={enrollmentData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: "6px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {enrollmentData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={ENROLLMENT_COLORS[entry.name] || "#64748B"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Academic Track & Status Breakdown */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Applicants by Academic Track
          </h2>
          <div className="space-y-2.5">
            {trackData.map((item) => {
              const pct = stats.total_students
                ? Math.round((item.count / stats.total_students) * 100)
                : 0;
              return (
                <div key={item.name} className="flex items-center gap-3 text-xs">
                  <span className="w-36 truncate font-medium text-slate-700">{item.name}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-slate-700"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-16 text-right font-mono tabular-nums text-slate-600">
                    {item.count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-3">
            Decision Pipeline Status
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(stats.status_distribution).map(([status, count]) => (
              <div key={status} className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
                <p className="label-caps">{status}</p>
                <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                  {count}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
