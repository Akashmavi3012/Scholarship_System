import type { RankedCandidate, StudentRecord } from "../types";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportStudentsCsv(students: StudentRecord[], filename = "meridian-applicants.csv"): void {
  const headers = [
    "Student Code",
    "First Name",
    "Last Name",
    "Email",
    "Academic Year",
    "Study Level",
    "Academic Track",
    "Region",
    "GPA",
    "Exam Score",
    "Family Income (USD)",
    "Dependents",
    "Distance (km)",
    "Requested Aid",
    "Status",
    "Financial Capacity Score",
    "Recommended Scholarship",
    "Enrollment Likelihood",
  ];

  const rows = students.map((s) => [
    s.student_code,
    s.first_name,
    s.last_name,
    s.email,
    s.academic_year,
    s.study_level,
    s.academic_track,
    s.region,
    s.gpa.toFixed(2),
    s.exam_score.toFixed(1),
    s.family_income.toFixed(0),
    s.dependents,
    s.distance_km.toFixed(1),
    s.requested_aid_tier,
    s.status,
    s.financial_capacity_score ?? "",
    s.recommended_scholarship_tier ?? "",
    s.enrollment_likelihood ?? "",
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportRankingCsv(candidates: RankedCandidate[], year: number): void {
  const headers = [
    "Rank",
    "Student Code",
    "Applicant Name",
    "Track",
    "GPA",
    "Exam Score",
    "Income (USD)",
    "Financial Capacity",
    "Recommended Scholarship",
    "Enrollment Likelihood",
    "Model Votes (out of 3)",
    "Consensus",
    "Composite Score",
    "Within Quota",
  ];

  const rows = candidates.map((c) => [
    c.rank,
    c.student_code,
    c.full_name,
    c.academic_track,
    c.gpa.toFixed(2),
    c.exam_score.toFixed(1),
    c.family_income.toFixed(0),
    c.financial_capacity_score.toFixed(1),
    c.recommended_scholarship_tier,
    c.enrollment_likelihood,
    c.model_votes,
    c.is_consensus ? "Yes" : "No",
    c.scores.composite.toFixed(2),
    c.within_quota ? "Yes" : "Waitlist",
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `meridian-consensus-ranking-${year}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
