import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

interface LoginPageProps {
  mode: "student" | "admin";
}

export const LoginPage: React.FC<LoginPageProps> = ({ mode }) => {
  const isAdminMode = mode === "admin";
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = isAdminMode
        ? await api.auth.adminLogin(email, password)
        : await api.auth.studentLogin(email, password);
      login(res.access_token, res.user);
      navigate(isAdminMode ? "/admin" : "/portal");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const fillDemoCredentials = () => {
    if (isAdminMode) {
      setEmail("admin@meridian.edu");
      setPassword("Admin@2026!");
    } else {
      setEmail("elena.vance@student.edu");
      setPassword("Student@2026!");
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="card p-7">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-100 text-[#1E3A8A]">
            {isAdminMode ? <ShieldCheck className="h-5 w-5" /> : <User className="h-5 w-5" />}
          </span>
          <div>
            <p className="label-caps">{isAdminMode ? "Committee Access" : "Applicant Portal"}</p>
            <h1 className="text-lg font-semibold text-slate-900">
              {isAdminMode ? "Admissions Office Sign In" : "Student Sign In"}
            </h1>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-slate-600">
          {isAdminMode
            ? "Sign in with administrator credentials to manage applicants, yearly scholarship quotas, and consensus rankings."
            : "Sign in to review your admission status, financial capacity assessment, and scholarship recommendation."}
        </p>

        {error && (
          <div className="mt-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              className="input-field"
              placeholder={isAdminMode ? "admin@meridian.edu" : "elena.vance@student.edu"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-slate-700 mb-1">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              className="input-field"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Local evaluation account:</span>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="font-medium text-[#1E3A8A] hover:underline"
            >
              Fill Demo Credentials
            </button>
          </div>
          <p className="mt-1 font-mono text-[11px] text-slate-500">
            {isAdminMode
              ? "admin@meridian.edu / Admin@2026!"
              : "elena.vance@student.edu / Student@2026!"}
          </p>
        </div>

        <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between text-xs text-slate-600">
          {isAdminMode ? (
            <Link to="/login" className="hover:text-slate-900">
              Switch to Student Sign In &rarr;
            </Link>
          ) : (
            <>
              <Link to="/register" className="font-medium text-[#1E3A8A] hover:underline">
                New applicant? Register
              </Link>
              <Link to="/admin/login" className="hover:text-slate-900">
                Committee Sign In &rarr;
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
