import React, { useState } from "react";
import { Download, Eye, Pencil, Plus, Printer, Search, Trash2 } from "lucide-react";
import {
  EnrollmentBadge,
  ScholarshipBadge,
  StatusBadge,
} from "../../components/StatusBadge";
import { StudentDrawer } from "../../components/StudentDrawer";
import { StudentFormModal } from "../../components/StudentFormModal";
import { api } from "../../services/api";
import type { StudentCreatePayload, StudentRecord } from "../../types";
import { exportStudentsCsv } from "../../utils/export";

interface ApplicantsTabProps {
  students: StudentRecord[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

export const ApplicantsTab: React.FC<ApplicantsTabProps> = ({
  students,
  loading,
  onRefresh,
}) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [yearFilter, setYearFilter] = useState("All");
  const [tierFilter, setTierFilter] = useState("All");

  const [inspected, setInspected] = useState<StudentRecord | null>(null);
  const [editing, setEditing] = useState<StudentRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const years = Array.from(new Set(students.map((s) => s.academic_year))).sort((a, b) => b - a);

  const filtered = students.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      `${s.first_name} ${s.last_name}`.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.student_code.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "All" || s.status === statusFilter;
    const matchesYear = yearFilter === "All" || s.academic_year === Number(yearFilter);
    const matchesTier =
      tierFilter === "All" || (s.recommended_scholarship_tier || "None") === tierFilter;
    return matchesSearch && matchesStatus && matchesYear && matchesTier;
  });

  const handleCreate = async (payload: StudentCreatePayload) => {
    await api.students.createAsAdmin(payload);
    await onRefresh();
  };

  const handleUpdate = async (payload: StudentCreatePayload) => {
    if (!editing) return;
    await api.students.update(editing.student_code, payload);
    setEditing(null);
    await onRefresh();
  };

  const handleDelete = async (student: StudentRecord) => {
    if (!window.confirm(`Delete applicant ${student.first_name} ${student.last_name} (${student.student_code})?`)) {
      return;
    }
    await api.students.remove(student.student_code);
    await onRefresh();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Applicant Directory
          </h1>
          <p className="text-xs text-slate-500">
            Inspect individual dossiers, edit records, record committee decisions, or export filtered rosters.
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportStudentsCsv(filtered)}
            className="btn-secondary !px-3 !py-1.5 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-secondary !px-3 !py-1.5 text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="btn-primary !px-3 !py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Applicant
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="no-print card p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            className="input-field pl-9"
            placeholder="Search by name, email, or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="input-field !w-36"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Waitlisted">Waitlisted</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select
          className="input-field !w-32 font-mono"
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value)}
        >
          <option value="All">All Years</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <select
          className="input-field !w-40"
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
        >
          <option value="All">All Aid Tiers</option>
          <option value="Full (100%)">Full (100%)</option>
          <option value="Half (50%)">Half (50%)</option>
          <option value="Partial (25%)">Partial (25%)</option>
          <option value="None">None</option>
        </select>

        <span className="font-mono text-xs text-slate-500 ml-auto">
          {filtered.length} record{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-3 py-3">Track / Year</th>
                <th className="px-3 py-3 text-right">GPA</th>
                <th className="px-3 py-3 text-right">Income</th>
                <th className="px-3 py-3 text-right">Capacity</th>
                <th className="px-3 py-3">ML Scholarship</th>
                <th className="px-3 py-3">Yield</th>
                <th className="px-3 py-3">Status</th>
                <th className="no-print px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                    Loading applicants...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                    No applicants match the current filter criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.student_code} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {s.first_name} {s.last_name}
                      </div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {s.student_code} · {s.email}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-700">
                      <div>{s.academic_track}</div>
                      <div className="font-mono text-[11px] text-slate-400">
                        {s.academic_year} · {s.region}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-800">
                      {s.gpa.toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-800">
                      ${s.family_income.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {s.financial_capacity_score !== null && s.financial_capacity_score !== undefined
                        ? s.financial_capacity_score.toFixed(1)
                        : "—"}
                    </td>
                    <td className="px-3 py-3">
                      <ScholarshipBadge tier={s.recommended_scholarship_tier} />
                    </td>
                    <td className="px-3 py-3">
                      <EnrollmentBadge likelihood={s.enrollment_likelihood} />
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="no-print px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setInspected(s)}
                          title="Inspect Dossier & Decide"
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#1E3A8A]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing(s)}
                          title="Edit Applicant"
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          title="Delete Applicant"
                          className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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

      <StudentDrawer
        student={inspected}
        onClose={() => setInspected(null)}
        onDecisionApplied={async (updated) => {
          setInspected(updated);
          await onRefresh();
        }}
      />

      <StudentFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
      />

      <StudentFormModal
        open={Boolean(editing)}
        initialStudent={editing}
        onClose={() => setEditing(null)}
        onSubmit={handleUpdate}
      />
    </div>
  );
};
