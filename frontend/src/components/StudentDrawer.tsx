import React, { useEffect, useState } from "react";
import { X, CheckCircle2, Clock, XCircle, RotateCcw } from "lucide-react";
import { api } from "../services/api";
import type { ApplicationStatus, PredictionResult, StudentRecord } from "../types";
import { PredictionPanel } from "./PredictionPanel";
import { StatusBadge } from "./StatusBadge";

interface StudentDrawerProps {
  student: StudentRecord | null;
  onClose: () => void;
  onDecisionApplied: (updated: StudentRecord) => void;
}

export const StudentDrawer: React.FC<StudentDrawerProps> = ({
  student,
  onClose,
  onDecisionApplied,
}) => {
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [notes, setNotes] = useState("");
  const [loadingPred, setLoadingPred] = useState(false);
  const [savingDecision, setSavingDecision] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!student) {
      setPrediction(null);
      return;
    }
    setNotes(student.decision_notes || "");
    setError(null);
    setLoadingPred(true);
    api.predictions
      .forStudent(student.student_code)
      .then((res) => setPrediction(res.prediction))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load predictions"))
      .finally(() => setLoadingPred(false));
  }, [student]);

  if (!student) return null;

  const applyDecision = async (status: ApplicationStatus) => {
    setSavingDecision(true);
    setError(null);
    try {
      const updated = await api.students.decide(
        student.student_code,
        status,
        notes.trim() || undefined
      );
      onDecisionApplied(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save decision");
    } finally {
      setSavingDecision(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-medium text-slate-500">
                {student.student_code}
              </span>
              <StatusBadge status={student.status} />
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              {student.first_name} {student.last_name}
            </h2>
            <p className="text-xs text-slate-500">
              {student.email} · {student.study_level} · {student.academic_track} ({student.academic_year})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close dossier"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          {/* Applicant Attributes Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
              <p className="label-caps">Cumulative GPA</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                {student.gpa.toFixed(2)} <span className="text-xs font-normal text-slate-400">/ 4.00</span>
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
              <p className="label-caps">Entrance Exam</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                {student.exam_score.toFixed(1)} <span className="text-xs font-normal text-slate-400">/ 100</span>
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
              <p className="label-caps">Household Income</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                ${student.family_income.toLocaleString()}
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
              <p className="label-caps">Dependents</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                {student.dependents}
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
              <p className="label-caps">Distance</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900">
                {student.distance_km.toFixed(0)} km
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
              <p className="label-caps">Requested Aid</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {student.requested_aid_tier}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 border-t border-b border-slate-100 py-3">
            <div>
              <span className="text-slate-400">Location:</span>{" "}
              <span className="font-medium text-slate-800">
                {student.city_address || "—"} ({student.region})
              </span>
            </div>
            <div>
              <span className="text-slate-400">Phone:</span>{" "}
              <span className="font-medium text-slate-800">{student.phone || "—"}</span>
            </div>
          </div>

          {/* 3-Model Evaluation */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              3-Model Evaluation Breakdown
            </h3>
            {loadingPred ? (
              <div className="card p-6 text-center text-xs text-slate-500">
                Running model inference...
              </div>
            ) : prediction ? (
              <PredictionPanel prediction={prediction} compact />
            ) : null}
          </div>

          {/* Committee Decision Box */}
          <div className="card p-4 space-y-3 bg-slate-50/50">
            <label htmlFor="decision-notes" className="block text-xs font-semibold text-slate-700">
              Committee Decision Notes
            </label>
            <textarea
              id="decision-notes"
              rows={2}
              className="input-field"
              placeholder="Optional rationale recorded with the admissions decision..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={savingDecision}
                onClick={() => applyDecision("Approved")}
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Approve
              </button>
              <button
                type="button"
                disabled={savingDecision}
                onClick={() => applyDecision("Waitlisted")}
                className="inline-flex items-center gap-1.5 rounded-md border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-100 disabled:opacity-50"
              >
                <Clock className="h-3.5 w-3.5" />
                Waitlist
              </button>
              <button
                type="button"
                disabled={savingDecision}
                onClick={() => applyDecision("Rejected")}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-900 hover:bg-rose-100 disabled:opacity-50"
              >
                <XCircle className="h-3.5 w-3.5" />
                Reject
              </button>
              {student.status !== "Pending" && (
                <button
                  type="button"
                  disabled={savingDecision}
                  onClick={() => applyDecision("Pending")}
                  className="btn-secondary !px-3 !py-1.5 text-xs ml-auto"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reopen Pending
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
