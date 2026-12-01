import React, { useEffect, useState } from "react";
import { Check, CheckCircle2, Download, Save } from "lucide-react";
import { EnrollmentBadge, ScholarshipBadge } from "../../components/StatusBadge";
import { api } from "../../services/api";
import type { QuotaRecord, RankedCandidate, RankingResponse } from "../../types";
import { exportRankingCsv } from "../../utils/export";

interface RankingTabProps {
  selectedYear: number;
  onYearChange: (year: number) => void;
  quotas: QuotaRecord[];
  onDataChanged: () => Promise<void>;
}

type ModelView = "merged" | "linear_regression" | "decision_tree" | "svm";

export const RankingTab: React.FC<RankingTabProps> = ({
  selectedYear,
  onYearChange,
  quotas,
  onDataChanged,
}) => {
  const [ranking, setRanking] = useState<RankingResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [modelView, setModelView] = useState<ModelView>("merged");

  const activeQuotaObj = quotas.find((q) => q.academic_year === selectedYear);
  const [quotaSlots, setQuotaSlots] = useState<number>(activeQuotaObj?.total_slots ?? 12);
  const [quotaNotes, setQuotaNotes] = useState<string>(activeQuotaObj?.budget_notes ?? "");
  const [savingQuota, setSavingQuota] = useState(false);
  const [allocating, setAllocating] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadRanking = async (year: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.ranking.getByYear(year);
      setRanking(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to compute ranking");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const q = quotas.find((item) => item.academic_year === selectedYear);
    setQuotaSlots(q?.total_slots ?? 12);
    setQuotaNotes(q?.budget_notes ?? "");
    loadRanking(selectedYear);
  }, [selectedYear, quotas]);

  const handleSaveQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingQuota(true);
    setBanner(null);
    setError(null);
    try {
      await api.quotas.upsert(selectedYear, quotaSlots, quotaNotes || undefined);
      setBanner(`Updated FY${selectedYear} scholarship quota to ${quotaSlots} slots.`);
      await onDataChanged();
      await loadRanking(selectedYear);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save quota");
    } finally {
      setSavingQuota(false);
    }
  };

  const handleBatchAllocate = async (consensusOnly: boolean) => {
    setAllocating(true);
    setBanner(null);
    setError(null);
    try {
      const res = await api.ranking.allocate({
        academic_year: selectedYear,
        consensus_only: consensusOnly,
        decision_notes: consensusOnly
          ? `Approved via 3-model unanimous consensus for FY${selectedYear}.`
          : `Approved via merged consensus ranking within FY${selectedYear} quota.`,
      });
      setBanner(res.message);
      await onDataChanged();
      await loadRanking(selectedYear);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Allocation failed");
    } finally {
      setAllocating(false);
    }
  };

  const handleSingleApprove = async (candidate: RankedCandidate) => {
    setBanner(null);
    setError(null);
    try {
      await api.students.decide(
        candidate.student_code,
        "Approved",
        `Approved from FY${selectedYear} ranking (#${candidate.rank}, composite ${candidate.scores.composite.toFixed(1)}).`
      );
      setBanner(`Approved ${candidate.full_name} (${candidate.student_code}).`);
      await onDataChanged();
      await loadRanking(selectedYear);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve applicant");
    }
  };

  const rows: RankedCandidate[] = !ranking
    ? []
    : modelView === "merged"
    ? ranking.merged_ranking
    : ranking.model_rankings[modelView];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Consensus Ranking &amp; Yearly Quotas
          </h1>
          <p className="text-xs text-slate-500">
            Ranks pending applicants independently across all three ML models and highlights unanimous 3/3 consensus candidates within the yearly budget.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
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
          {ranking && (
            <button
              type="button"
              onClick={() => exportRankingCsv(ranking.merged_ranking, selectedYear)}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          {banner}
        </div>
      )}
      {error && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
          {error}
        </div>
      )}

      {/* Quota Config & Allocation Controls */}
      <div className="grid gap-5 lg:grid-cols-12">
        <form onSubmit={handleSaveQuota} className="card p-5 lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              FY{selectedYear} Scholarship Quota
            </h2>
            {ranking && (
              <span className="font-mono text-xs text-slate-500">
                {ranking.approved_count} approved · {ranking.remaining_slots} left
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Total Slots</label>
              <input
                type="number"
                min={0}
                max={5000}
                required
                className="input-field font-mono"
                value={quotaSlots}
                onChange={(e) => setQuotaSlots(Number(e.target.value))}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Budget Note</label>
              <input
                type="text"
                className="input-field"
                placeholder="Optional institutional budget note"
                value={quotaNotes}
                onChange={(e) => setQuotaNotes(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingQuota} className="btn-secondary !px-3 !py-1.5 text-xs">
              <Save className="h-3.5 w-3.5" />
              {savingQuota ? "Saving..." : "Update Quota"}
            </button>
          </div>
        </form>

        <div className="card p-5 lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <p className="label-caps">Pending Pool</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                {ranking?.pending_count ?? "—"}
              </p>
            </div>
            <div>
              <p className="label-caps">3/3 Consensus</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#1E3A8A]">
                {ranking?.consensus_count ?? "—"}
              </p>
            </div>
            <div>
              <p className="label-caps">Remaining Quota</p>
              <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
                {ranking?.remaining_slots ?? "—"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={allocating || !ranking || ranking.consensus_count === 0 || ranking.remaining_slots === 0}
              onClick={() => handleBatchAllocate(true)}
              className="btn-primary !px-3 !py-1.5 text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Approve 3/3 Consensus ({ranking?.consensus_count ?? 0})
            </button>
            <button
              type="button"
              disabled={allocating || !ranking || ranking.pending_count === 0 || ranking.remaining_slots === 0}
              onClick={() => handleBatchAllocate(false)}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              Fill Remaining Quota by Composite Rank
            </button>
          </div>
        </div>
      </div>

      {/* Model Perspective Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "merged", label: "Merged Consensus Ranking" },
            { id: "linear_regression", label: "Linear Regression Top-K" },
            { id: "decision_tree", label: "Decision Tree Top-K" },
            { id: "svm", label: "Linear SVM Top-K" },
          ] as Array<{ id: ModelView; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setModelView(tab.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium border transition-colors ${
              modelView === tab.id
                ? "bg-[#1E3A8A] border-[#1E3A8A] text-white"
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Ranking Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-3 py-3">Applicant</th>
                <th className="px-3 py-3 text-right">GPA / Exam</th>
                <th className="px-3 py-3 text-right">Income</th>
                <th className="px-3 py-3">Grant Tier</th>
                <th className="px-3 py-3">Yield</th>
                <th className="px-3 py-3 text-center">Model Agreement</th>
                <th className="px-3 py-3 text-right">Composite</th>
                <th className="px-4 py-3 text-right">Quota / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                    Computing 3-model consensus ranking...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                    No pending applicants found for {selectedYear}.
                  </td>
                </tr>
              ) : (
                rows.map((c, idx) => (
                  <tr
                    key={c.student_code}
                    className={c.within_quota ? "bg-white" : "bg-slate-50/50 text-slate-500"}
                  >
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums">
                      #{modelView === "merged" ? c.rank : idx + 1}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-slate-900">{c.full_name}</div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {c.student_code} · {c.academic_track}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {c.gpa.toFixed(2)} / {c.exam_score.toFixed(0)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      ${c.family_income.toLocaleString()}
                    </td>
                    <td className="px-3 py-3">
                      <ScholarshipBadge tier={c.recommended_scholarship_tier} />
                    </td>
                    <td className="px-3 py-3">
                      <EnrollmentBadge likelihood={c.enrollment_likelihood} />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-medium ${
                          c.is_consensus
                            ? "bg-blue-50 text-[#1E3A8A] border-blue-200"
                            : c.model_votes === 2
                            ? "bg-slate-100 text-slate-700 border-slate-300"
                            : "bg-white text-slate-500 border-slate-200"
                        }`}
                      >
                        {c.model_votes}/3 {c.is_consensus ? "Consensus" : ""}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {c.scores.composite.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <span
                          className={`text-[11px] font-medium ${
                            c.within_quota ? "text-emerald-700" : "text-slate-400"
                          }`}
                        >
                          {c.within_quota ? "Within Quota" : "Waitlist"}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleSingleApprove(c)}
                          title="Approve applicant"
                          className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                        >
                          <Check className="inline h-3 w-3 mr-0.5" />
                          Approve
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
