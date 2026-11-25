const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "individual" | "lawyer" | "admin";
  preferred_language: "en" | "ur";
  is_active: boolean;
  created_at: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  user: User;
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined" || typeof window.localStorage?.getItem !== "function") return null;
  return window.localStorage.getItem("lexpk_access_token");
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined" || typeof window.localStorage?.getItem !== "function") return null;
  return window.localStorage.getItem("lexpk_refresh_token");
}

export function setSessionTokens(tokens: AuthTokens) {
  if (typeof window === "undefined" || typeof window.localStorage?.setItem !== "function") return;
  window.localStorage.setItem("lexpk_access_token", tokens.access_token);
  window.localStorage.setItem("lexpk_refresh_token", tokens.refresh_token);
  window.localStorage.setItem("lexpk_user", JSON.stringify(tokens.user));
}

export function clearSessionTokens() {
  if (typeof window === "undefined" || typeof window.localStorage?.removeItem !== "function") return;
  window.localStorage.removeItem("lexpk_access_token");
  window.localStorage.removeItem("lexpk_refresh_token");
  window.localStorage.removeItem("lexpk_user");
}

export function getStoredUser(): User | null {
  if (typeof window === "undefined" || typeof window.localStorage?.getItem !== "function") return null;
  const raw = window.localStorage.getItem("lexpk_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

async function tryRefresh(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;
  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh }),
  });
  if (!res.ok) {
    clearSessionTokens();
    return null;
  }
  const data = (await res.json()) as AuthTokens;
  setSessionTokens(data);
  return data.access_token;
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = getAccessToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (res.status === 401 && getRefreshToken()) {
    const newAccess = await tryRefresh();
    if (newAccess) {
      headers.set("Authorization", `Bearer ${newAccess}`);
      res = await fetch(`${API_BASE}${path}`, { ...init, headers });
    }
  }

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(errBody.detail || `Request failed (${res.status})`);
  }

  return (await res.json()) as T;
}

export async function apiDownload(path: string, filename: string): Promise<void> {
  const token = getAccessToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error("Export failed");
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function getApiBase(): string {
  return API_BASE;
}
