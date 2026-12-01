import type {
  ApplicationStatus,
  AuthUser,
  ModelEvaluationReport,
  PredictionResult,
  QuotaRecord,
  RankingResponse,
  SimulationInput,
  StatisticsSummary,
  StudentCreatePayload,
  StudentRecord,
} from "../types";

const TOKEN_STORAGE_KEY = "meridian_auth_token";
const USER_STORAGE_KEY = "meridian_auth_user";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function clearAuthSession(): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || "";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === "string") {
        message = errBody.detail;
      } else if (Array.isArray(errBody?.detail)) {
        message = errBody.detail.map((item: { msg?: string }) => item.msg || "Validation error").join(", ");
      }
    } catch {
      // ignore non-JSON errors
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export const api = {
  auth: {
    adminLogin: (email: string, password: string) =>
      request<{ access_token: string; user: AuthUser }>("/api/v1/auth/admin/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    studentLogin: (email: string, password: string) =>
      request<{ access_token: string; user: AuthUser }>("/api/v1/auth/student/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
    me: () => request<{ role: string; user: AuthUser; student?: StudentRecord }>("/api/v1/auth/me"),
  },

  students: {
    register: (payload: StudentCreatePayload) =>
      request<{ access_token: string; student: StudentRecord; prediction: PredictionResult }>(
        "/api/v1/students/register",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      ),
    createAsAdmin: (payload: StudentCreatePayload) =>
      request<{ student: StudentRecord; prediction: PredictionResult }>("/api/v1/students/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    list: (params: {
      q?: string;
      status?: string;
      academic_year?: number;
      scholarship_tier?: string;
      limit?: number;
      offset?: number;
    } = {}) => {
      const sp = new URLSearchParams();
      if (params.q) sp.set("q", params.q);
      if (params.status) sp.set("status", params.status);
      if (params.academic_year) sp.set("academic_year", String(params.academic_year));
      if (params.scholarship_tier) sp.set("scholarship_tier", params.scholarship_tier);
      if (params.limit) sp.set("limit", String(params.limit));
      if (params.offset !== undefined) sp.set("offset", String(params.offset));
      const qs = sp.toString();
      return request<{ total: number; items: StudentRecord[] }>(
        `/api/v1/students/${qs ? `?${qs}` : ""}`
      );
    },
    getMe: () => request<{ student: StudentRecord; prediction: PredictionResult }>("/api/v1/students/me"),
    update: (studentCode: string, payload: Partial<StudentCreatePayload>) =>
      request<{ student: StudentRecord; prediction: PredictionResult }>(
        `/api/v1/students/${encodeURIComponent(studentCode)}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      ),
    decide: (studentCode: string, status: ApplicationStatus, decision_notes?: string) =>
      request<StudentRecord>(`/api/v1/students/${encodeURIComponent(studentCode)}/decision`, {
        method: "POST",
        body: JSON.stringify({ status, decision_notes }),
      }),
    remove: (studentCode: string) =>
      request<{ deleted: boolean }>(`/api/v1/students/${encodeURIComponent(studentCode)}`, {
        method: "DELETE",
      }),
  },

  predictions: {
    simulate: (input: SimulationInput) =>
      request<PredictionResult>("/api/v1/predictions/simulate", {
        method: "POST",
        body: JSON.stringify(input),
      }),
    forStudent: (studentCode: string) =>
      request<{ student: StudentRecord; prediction: PredictionResult }>(
        `/api/v1/predictions/student/${encodeURIComponent(studentCode)}`
      ),
  },

  models: {
    evaluation: () => request<ModelEvaluationReport>("/api/v1/models/evaluation"),
    overview: () =>
      request<{
        trained_at: string;
        dataset: ModelEvaluationReport["dataset"];
        models: Array<Record<string, unknown>>;
      }>("/api/v1/models/overview"),
  },

  quotas: {
    list: () => request<{ total: number; quotas: QuotaRecord[] }>("/api/v1/quotas/"),
    upsert: (year: number, total_slots: number, budget_notes?: string) =>
      request<QuotaRecord>(`/api/v1/quotas/${year}`, {
        method: "PUT",
        body: JSON.stringify({ total_slots, budget_notes }),
      }),
  },

  ranking: {
    getByYear: (year: number) => request<RankingResponse>(`/api/v1/ranking/${year}`),
    allocate: (payload: {
      academic_year: number;
      student_codes?: string[];
      consensus_only?: boolean;
      decision_notes?: string;
    }) =>
      request<{
        academic_year: number;
        approved: string[];
        approved_count: number;
        skipped_due_to_quota: number;
        remaining_slots: number;
        message: string;
      }>("/api/v1/ranking/allocate", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  },

  statistics: {
    summary: (academicYear?: number) => {
      const qs = academicYear ? `?academic_year=${academicYear}` : "";
      return request<StatisticsSummary>(`/api/v1/statistics/summary${qs}`);
    },
  },
};
