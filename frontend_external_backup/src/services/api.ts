import type {
  AnalyzeResponse,
  AuditDetail,
  AuditSummary,
  DatasetSample,
  EvaluationReport,
  HealthStatus,
  MetricsOverview,
  PrivacyPolicy,
  ProcessResponse,
  ProviderStatus,
  SecurityEventItem,
  TokenResponse,
  UserProfile,
} from "../types/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";
const TOKEN_KEY = "pgw_access_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (err?.detail) {
        message = typeof err.detail === "string" ? err.detail : JSON.stringify(err.detail);
      }
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => apiFetch<HealthStatus>("/api/v1/health"),
  login: (email: string, password: string) =>
    apiFetch<TokenResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  me: () => apiFetch<UserProfile>("/api/v1/auth/me"),
  analyze: (text: string, document_category: string, purpose: string) =>
    apiFetch<AnalyzeResponse>("/api/v1/analyze", {
      method: "POST",
      body: JSON.stringify({ text, document_category, purpose }),
    }),
  process: (payload: {
    text: string;
    task: string;
    document_category: string;
    purpose: string;
    provider?: string;
    restore_response: boolean;
    simulate_tampered_outbound: boolean;
  }) =>
    apiFetch<ProcessResponse>("/api/v1/process", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  providers: () => apiFetch<ProviderStatus[]>("/api/v1/providers"),
  policies: () => apiFetch<PrivacyPolicy[]>("/api/v1/policies"),
  updatePolicy: (id: string, body: Partial<PrivacyPolicy>) =>
    apiFetch<PrivacyPolicy>(`/api/v1/policies/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  audits: () => apiFetch<AuditSummary[]>("/api/v1/audit"),
  auditDetail: (requestId: string) => apiFetch<AuditDetail>(`/api/v1/audit/${requestId}`),
  securityEvents: () => apiFetch<SecurityEventItem[]>("/api/v1/security-events"),
  metrics: () => apiFetch<MetricsOverview>("/api/v1/metrics"),
  runEvaluation: () =>
    apiFetch<EvaluationReport>("/api/v1/evaluation/run", { method: "POST" }),
  datasetSamples: () => apiFetch<DatasetSample[]>("/api/v1/dataset/samples"),
  exportAuditUrl: (format: "json" | "csv") =>
    `${API_BASE}/api/v1/audit/export?format=${format}`,
};
