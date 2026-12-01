import React from "react";
import type { ApplicationStatus } from "../types";

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  Approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Pending: "bg-amber-50 text-amber-800 border-amber-200",
  Waitlisted: "bg-sky-50 text-sky-800 border-sky-200",
  Rejected: "bg-rose-50 text-rose-800 border-rose-200",
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cls =
    STATUS_STYLES[status as ApplicationStatus] ||
    "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {status}
    </span>
  );
};

export const ScholarshipBadge: React.FC<{ tier?: string | null }> = ({ tier }) => {
  const label = tier || "None";
  let cls = "bg-slate-100 text-slate-700 border-slate-200";
  if (label.includes("100%")) cls = "bg-blue-50 text-[#1E3A8A] border-blue-200";
  else if (label.includes("50%")) cls = "bg-indigo-50 text-indigo-800 border-indigo-200";
  else if (label.includes("25%")) cls = "bg-slate-100 text-slate-800 border-slate-300";

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
};

export const EnrollmentBadge: React.FC<{ likelihood?: string | null }> = ({ likelihood }) => {
  const label = likelihood || "Medium";
  let cls = "bg-slate-100 text-slate-700 border-slate-200";
  if (label === "High") cls = "bg-emerald-50 text-emerald-800 border-emerald-200";
  else if (label === "Medium") cls = "bg-amber-50 text-amber-800 border-amber-200";
  else if (label === "Low") cls = "bg-rose-50 text-rose-800 border-rose-200";

  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
};
