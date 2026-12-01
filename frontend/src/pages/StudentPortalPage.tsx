import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Save } from "lucide-react";
import { PredictionPanel } from "../components/PredictionPanel";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import type { PredictionResult, RegionOption, StudentRecord } from "../types";

const REGIONS: RegionOption[] = ["Northeast", "Midwest", "South", "West", "International"];

export const StudentPortalPage: React.FC = () => {
  const { isStudent } = useAuth();
  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editForm, setEditForm] = useState({
    phone: "",
    city_address: "",
    region: "Northeast" as RegionOption,
    gpa: 0,
    exam_score: 0,
    family_income: 0,
    dependents: 0,
    distance_km: 0,
  });

  useEffect(() => {
    if (!isStudent) return;
    setLoading(true);
    api.students
      .getMe()
      .then((res) => {
        setStudent(res.student);
        setPrediction(res.prediction);
        setEditForm({
          phone: res.student.phone || "",
          city_address: res.student.city_address || "",
          region: res.student.region,
          gpa: res.student.gpa,
          exam_score: res.student.exam_score,
          family_income: res.student.family_income,
          dependents: res.student.dependents,
          distance_km: res.student.distance_km,
        });
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load dossier"))
      .finally(() => setLoading(false));
  }, [isStudent]);

  if (!isStudent) {
    return <Navigate to="/login" replace />;
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const res = await api.students.update(student.student_code, editForm);
      setStudent(res.student);
      setPrediction(res.prediction);
      setMessage("Profile updated and ML assessment recalculated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">
        Loading applicant dossier...
      </div>
    );
  }

  if (!student) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-rose-700">
        {error || "Unable to load applicant profile."}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Status Header */}
      <div className="card p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs font-medium text-slate-500">
              {student.student_code}
            </span>
            <StatusBadge status={student.status} />
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            {student.first_name} {student.last_name}
          </h1>
          <p className="text-sm text-slate-600">
            {student.study_level} &middot; {student.academic_track} &middot; Intake {student.academic_year} &middot; Requested Aid:{" "}
            <span className="font-medium text-slate-800">{student.requested_aid_tier}</span>
          </p>
        </div>

        {student.decision_notes && (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 max-w-md">
            <p className="label-caps">Committee Note</p>
            <p className="mt-1 text-xs text-slate-700">{student.decision_notes}</p>
          </div>
        )}
      </div>

      {/* ML Assessment */}
      {prediction && (
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Automated Financial Aid &amp; Enrollment Assessment
            </h2>
            <p className="text-xs text-slate-500">
              Advisory model outputs recalculated whenever your academic or household records change. Final awards remain subject to committee quota approval.
            </p>
          </div>
          <PredictionPanel prediction={prediction} />
        </section>
      )}

      {/* Editable Profile */}
      <section className="card p-6">
        <h2 className="text-base font-semibold text-slate-900">Update Dossier Information</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Corrections submitted here immediately refresh your predicted financial capacity and scholarship tier.
        </p>

        {message && (
          <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">GPA (0.00 - 4.00)</label>
            <input
              type="number"
              step="0.01"
              min={0}
              max={4}
              required
              className="input-field font-mono"
              value={editForm.gpa}
              onChange={(e) => setEditForm({ ...editForm, gpa: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Exam Score (0 - 100)</label>
            <input
              type="number"
              step="0.5"
              min={0}
              max={100}
              required
              className="input-field font-mono"
              value={editForm.exam_score}
              onChange={(e) => setEditForm({ ...editForm, exam_score: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Annual Income ($)</label>
            <input
              type="number"
              step="500"
              min={0}
              required
              className="input-field font-mono"
              value={editForm.family_income}
              onChange={(e) => setEditForm({ ...editForm, family_income: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Dependents</label>
            <input
              type="number"
              min={0}
              max={15}
              required
              className="input-field font-mono"
              value={editForm.dependents}
              onChange={(e) => setEditForm({ ...editForm, dependents: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Distance (km)</label>
            <input
              type="number"
              min={0}
              required
              className="input-field font-mono"
              value={editForm.distance_km}
              onChange={(e) => setEditForm({ ...editForm, distance_km: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Region</label>
            <select
              className="input-field"
              value={editForm.region}
              onChange={(e) => setEditForm({ ...editForm, region: e.target.value as RegionOption })}
            >
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">City / Address</label>
            <input
              className="input-field"
              value={editForm.city_address}
              onChange={(e) => setEditForm({ ...editForm, city_address: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input
              className="input-field"
              value={editForm.phone}
              onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
            />
          </div>
          <div className="sm:col-span-4 flex justify-end pt-2 border-t border-slate-100">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save & Recalculate"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
