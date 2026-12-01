import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import type {
  AcademicTrack,
  RegionOption,
  RequestedAidTier,
  StudentCreatePayload,
  StudyLevel,
} from "../types";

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

export const StudentRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<StudentCreatePayload>({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    phone: "",
    city_address: "",
    region: "Northeast",
    academic_year: 2026,
    study_level: "High School",
    academic_track: "Computer Science",
    requested_aid_tier: "Half (50%)",
    gpa: 3.65,
    exam_score: 85,
    family_income: 38000,
    dependents: 2,
    distance_km: 40,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await api.students.register(form);
      login(res.access_token, {
        id: String(res.student.id),
        email: res.student.email,
        role: "student",
        full_name: `${res.student.first_name} ${res.student.last_name}`,
        student_code: res.student.student_code,
      });
      navigate("/portal");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <p className="label-caps text-[#1E3A8A]">Admissions Intake</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          Submit Student Application &amp; Aid Dossier
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Your academic and household profile is evaluated immediately upon submission using our three ML assessment models.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        {/* Section 1 */}
        <div>
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-4">
            1. Applicant Identity &amp; Account
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Account Password (min. 6 chars)
              </label>
              <input
                required
                minLength={6}
                type="password"
                className="input-field"
                value={form.password || ""}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone (optional)</label>
              <input
                className="input-field"
                value={form.phone || ""}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City &amp; State / Country</label>
              <input
                className="input-field"
                placeholder="Boston, MA"
                value={form.city_address || ""}
                onChange={(e) => setForm({ ...form, city_address: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Section 2 */}
        <div>
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-4">
            2. Academic Background &amp; Program Intent
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Intake Year</label>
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Prior Study Level</label>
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Cumulative GPA (0.00 - 4.00)</label>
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Entrance Exam Score (0 - 100)</label>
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Requested Aid Tier</label>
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
        </div>

        {/* Section 3 */}
        <div>
          <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-4">
            3. Household Finances &amp; Geographic Context
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Annual Income (USD)
              </label>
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
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Distance to Campus (km)
              </label>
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
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <Link to="/login" className="text-xs text-slate-600 hover:text-slate-900">
            Already registered? Sign in
          </Link>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? "Submitting & Scoring..." : "Submit Application"}
          </button>
        </div>
      </form>
    </div>
  );
};
