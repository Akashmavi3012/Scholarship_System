import React, { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Award, Cpu, LayoutDashboard, Users } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api";
import type { QuotaRecord, StatisticsSummary, StudentRecord } from "../../types";
import { ApplicantsTab } from "./ApplicantsTab";
import { ModelsTab } from "./ModelsTab";
import { OverviewTab } from "./OverviewTab";
import { RankingTab } from "./RankingTab";

type AdminSection = "overview" | "applicants" | "ranking" | "models";

export const AdminWorkspace: React.FC = () => {
  const { isAdmin } = useAuth();
  const [section, setSection] = useState<AdminSection>("overview");
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [quotas, setQuotas] = useState<QuotaRecord[]>([]);
  const [stats, setStats] = useState<StatisticsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const [studentsRes, quotasRes, statsRes] = await Promise.all([
        api.students.list({ limit: 200 }),
        api.quotas.list(),
        api.statistics.summary(selectedYear),
      ]);
      setStudents(studentsRes.items);
      setQuotas(quotasRes.quotas);
      setStats(statsRes);
    } finally {
      setLoading(false);
    }
  }, [selectedYear]);

  useEffect(() => {
    if (isAdmin) {
      loadWorkspaceData().catch(() => {});
    }
  }, [isAdmin, loadWorkspaceData]);

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "applicants", label: "Applicants", icon: <Users className="h-4 w-4" /> },
    { id: "ranking", label: "Consensus & Quotas", icon: <Award className="h-4 w-4" /> },
    { id: "models", label: "Model Evaluation", icon: <Cpu className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Sidebar Navigation */}
        <aside className="no-print lg:w-56 shrink-0">
          <div className="card p-2 space-y-1">
            <p className="px-3 py-1.5 label-caps">Admissions Office</p>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  section === item.id
                    ? "bg-[#1E3A8A] text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main Panel */}
        <div className="flex-1 min-w-0">
          {section === "overview" && (
            <OverviewTab
              stats={stats}
              quotas={quotas}
              selectedYear={selectedYear}
              onYearChange={setSelectedYear}
            />
          )}
          {section === "applicants" && (
            <ApplicantsTab
              students={students}
              loading={loading}
              onRefresh={loadWorkspaceData}
            />
          )}
          {section === "ranking" && (
            <RankingTab
              selectedYear={selectedYear}
              onYearChange={setSelectedYear}
              quotas={quotas}
              onDataChanged={loadWorkspaceData}
            />
          )}
          {section === "models" && <ModelsTab />}
        </div>
      </div>
    </div>
  );
};
