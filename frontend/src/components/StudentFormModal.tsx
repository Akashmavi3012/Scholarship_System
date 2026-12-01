import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import type {
  AcademicTrack,
  RegionOption,
  RequestedAidTier,
  StudentCreatePayload,
  StudentRecord,
  StudyLevel,
} from "../types";

interface StudentFormModalProps {
  open: boolean;
  initialStudent?: StudentRecord | null;
  onClose: () => void;
  onSubmit: (payload: StudentCreatePayload) => Promise<void>;
}

const REGIONS: RegionOption[] = ["Northeast", "Midwest", "South", "West", "International"];
const STUDY_LEVELS: StudyLevel[] = ["High School", "Associate", "Bachelor", "Master"];
const TRACKS: AcademicTrack[] = [
  "Computer Science",
  "Engineering",
  "STEM",
  "Business",
  "Health Sciences",
  "Humanities",
];
const AID_TIERS: RequestedAidTier[] = ["Full (100%)", "Half (50%)", "Partial (25%)", "None"];

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  open,
  initialStudent,
  onClose,
  onSubmit,
}) => {
  const isEditing = Boolean(initialStudent);
  const [form, setForm] = useState<StudentCreatePayload>({
    first_name: "",
    last_name: "",
    email: "",
    password: "Student@2026!",
    phone: "",
    city_address: "",
    region: "Northeast",
    academic_year: 2026,
    study_level: "High School",
    academic_track: "Computer Science",
    requested_aid_tier: "Half (50%)",
    gpa: 3.5,
    exam_score: 82,
    family_income: 42000,
    dependents: 2,
    distance_km: 45,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialStudent) {
      setForm({
        first_name: initialStudent.first_name,
        last_name: initialStudent.last_name,
        email: initialStudent.email,
        phone: initialStudent.phone || "",
        city_address: initialStudent.city_address || "",
        region: initialStudent.region,
        academic_year: initialStudent.academic_year,
        study_level: initialStudent.study_level,
        academic_track: initialStudent.academic_track,
        requested_aid_tier: initialStudent.requested_aid_tier,
        gpa: initialStudent.gpa,
        exam_score: initialStudent.exam_score,
        family_income: initialStudent.family_income,
        dependents: initialStudent.dependents,
        distance_km: initialStudent.distance_km,
      });
    } else {
      setForm({
        first_name: "",
        last_name: "",
        email: "",
        password: "Student@2026!",
        phone: "",
        city_address: "",
        region: "Northeast",
        academic_year: 2026,
        study_level: "High School",
        academic_track: "Computer Science",
        requested_aid_tier: "Half (50%)",
        gpa: 3.5,
        exam_score: 82,
        family_income: 42000,
        dependents: 2,
        distance_km: 45,
      });
    }
    setError(null);
  }, [initialStudent, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save applicant");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]">
      <div className="card w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {isEditing ? `Edit Applicant (${initialStudent?.student_code})` : "Add New Applicant"}
            </h2>
            <p className="text-xs text-slate-500">
              ML financial capacity, scholarship tier, and yield scores recalculate automatically on save.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-4">
          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">First Name</label>
              <input
                required
                className="input-field"
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Last Name</label>
              <input
                required
                className="input-field"
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <input
                required
                type="email"
                disabled={isEditing}
                className="input-field disabled:bg-slate-100"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                className="input-field"
                value={form.phone || ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City / Address</label>
              <input
                className="input-field"
                value={form.city_address || ""}
                onChange={(e) => setForm({ ...form, city_address: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Region</label>
              <select
                className="input-field"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value as RegionOption })}
              >
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Academic Year</label>
              <input
                type="number"
                min={2020}
                max={2035}
                required
                className="input-field font-mono"
                value={form.academic_year}
                onChange={(e) => setForm({ ...form, academic_year: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Study Level</label>
              <select
                className="input-field"
                value={form.study_level}
                onChange={(e) => setForm({ ...form, study_level: e.target.value as StudyLevel })}
              >
                {STUDY_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Academic Track</label>
              <select
                className="input-field"
                value={form.academic_track}
                onChange={(e) => setForm({ ...form, academic_track: e.target.value as AcademicTrack })}
              >
                {TRACKS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Requested Aid</label>
              <select
                className="input-field"
                value={form.requested_aid_tier}
                onChange={(e) =>
                  setForm({ ...form, requested_aid_tier: e.target.value as RequestedAidTier })
                }
              >
                {AID_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {tier}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">GPA (0-4.0)</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={4}
                required
                className="input-field font-mono"
                value={form.gpa}
                onChange={(e) => setForm({ ...form, gpa: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Exam (0-100)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={100}
                required
                className="input-field font-mono"
                value={form.exam_score}
                onChange={(e) => setForm({ ...form, exam_score: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Income ($)</label>
              <input
                type="number"
                step="500"
                min={0}
                required
                className="input-field font-mono"
                value={form.family_income}
                onChange={(e) => setForm({ ...form, family_income: Number(e.target.value) })}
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
                value={form.dependents}
                onChange={(e) => setForm({ ...form, dependents: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Distance (km)</label>
              <input
                type="number"
                step="1"
                min={0}
                required
                className="input-field font-mono"
                value={form.distance_km}
                onChange={(e) => setForm({ ...form, distance_km: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving..." : isEditing ? "Save & Recalculate" : "Create Applicant"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
