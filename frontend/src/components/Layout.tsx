import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { GraduationCap, LogOut, ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
    isActive
      ? "bg-slate-100 text-slate-900"
      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
  }`;

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAdmin, isStudent, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA]">
      <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 text-slate-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1E3A8A] text-white">
                <GraduationCap className="h-4 w-4" />
              </span>
              <div className="leading-tight">
                <span className="block text-sm font-semibold tracking-tight">Meridian</span>
                <span className="block text-[11px] text-slate-500">Admissions &amp; Aid</span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              <NavLink to="/" end className={navLinkClass}>
                Overview
              </NavLink>
              <NavLink to="/methodology" className={navLinkClass}>
                Methodology
              </NavLink>
              {isStudent && (
                <NavLink to="/portal" className={navLinkClass}>
                  Applicant Portal
                </NavLink>
              )}
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admissions Office
                </NavLink>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <Link
                  to={isAdmin ? "/admin" : "/portal"}
                  className="hidden sm:inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  {isAdmin ? (
                    <ShieldCheck className="h-3.5 w-3.5 text-[#1E3A8A]" />
                  ) : (
                    <User className="h-3.5 w-3.5 text-[#1E3A8A]" />
                  )}
                  <span>{user.full_name}</span>
                  <span className="rounded bg-white px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-500 border border-slate-200">
                    {user.role}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-secondary !px-3 !py-1.5 text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary !px-3 !py-1.5 text-xs">
                  Student Sign In
                </Link>
                <Link to="/admin/login" className="btn-primary !px-3 !py-1.5 text-xs">
                  Admissions Office
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            Meridian Admissions &amp; Financial Aid System — Decision support powered by Linear Regression, CART Decision Trees, and Linear SVM.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/methodology" className="hover:text-slate-800">
              Model Methodology
            </Link>
            <Link to="/register" className="hover:text-slate-800">
              Submit Application
            </Link>
            <Link to="/admin/login" className="hover:text-slate-800">
              Committee Access
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
