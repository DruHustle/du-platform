import { safeLocalStorage, safeSessionStorage } from "./browserStorage";
import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";

const ACCESS_TOKEN_STORAGE_KEY = "du_jwt";
const HAS_LOGGED_IN_KEY = "du_has_logged_in";
const AUTH_HEADER_EXCLUDED_ENDPOINTS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/token/refresh",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/logout",
]);

let refreshPromise: Promise<string> | null = null;
let accessToken = "";
let sessionGeneration = 0;

type SessionRequestConfig = InternalAxiosRequestConfig & {
  _sessionGeneration?: number;
  _retryAfterRefresh?: boolean;
};

function resolveApiBaseUrl() {
  // Deployed browsers always use the host's controlled API rewrite. Preview
  // isolation must not be bypassed by a stale dashboard environment override.
  if (import.meta.env.PROD) return "/api";
  const raw = String(import.meta.env.VITE_API_URL ?? "").trim();
  if (!raw) return "/api";

  const normalized = raw.replace(/\/+$/, "");
  if (normalized.endsWith("/api")) return normalized;

  // In Vite dev, prefer relative /api so proxy settings are respected.
  if (import.meta.env.MODE === "development" && typeof window !== "undefined") {
    const origin = window.location.origin.replace(/\/+$/, "");
    if (normalized === origin) return "/api";
  }

  return `${normalized}/api`;
}

// Custom-header CSRF defence: the backend requires this header to be
// non-empty on cookie-backed POSTs.  Browsers cannot set custom headers
// on cross-origin requests without a CORS preflight, so presence alone
// is sufficient proof of same-origin intent. Direct fetch() calls that carry
// the session cookie need it too.
export const CSRF_HEADERS = { "X-CSRF-Token": "csrf" };

// The hosting plan stops an idle server after 15 minutes. Starting it again took 18 seconds
// when measured, and the host does not promise a time.
const ANSWER_TIMEOUT_MS = 60_000;

export const api = axios.create({
  baseURL: resolveApiBaseUrl(),
  withCredentials: true,
  timeout: ANSWER_TIMEOUT_MS,
  headers: {
    "Content-Type": "application/json",
    ...CSRF_HEADERS,
  },
});

function isAuthHeaderExcludedEndpoint(requestUrl: string): boolean {
  return AUTH_HEADER_EXCLUDED_ENDPOINTS.has(requestUrl);
}

function ensureAxiosHeaders(config: InternalAxiosRequestConfig): AxiosHeaders {
  if (config.headers instanceof AxiosHeaders) {
    return config.headers;
  }

  const headers = AxiosHeaders.from(config.headers ?? {});
  config.headers = headers;
  return headers;
}

export type AuthUser = {
  id: number;
  fullName: string;
  email: string;
};

export function markHasLoggedInBefore() {
  if (typeof window === "undefined") return;
  safeLocalStorage.setItem(HAS_LOGGED_IN_KEY, "1");
}

function storeAccessToken(token: string) {
  accessToken = token;
  // Do not persist bearer tokens in browser storage.
  safeSessionStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  safeLocalStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  markHasLoggedInBefore();
}

export function saveAuthToken(token: string) {
  if (typeof window === "undefined") return;
  const normalized = String(token ?? "").trim();
  if (!normalized) return;
  sessionGeneration += 1;
  refreshPromise = null;
  storeAccessToken(normalized);
}

export function clearAuthToken() {
  if (typeof window === "undefined") return;
  sessionGeneration += 1;
  refreshPromise = null;
  accessToken = "";
  safeLocalStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
  safeSessionStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
}

export function loadAuthToken(): string {
  if (typeof window === "undefined") return "";
  if (accessToken) return accessToken;

  const sessionToken = String(
    safeSessionStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) ?? ""
  ).trim();
  if (sessionToken) {
    accessToken = sessionToken;
    safeSessionStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
    return sessionToken;
  }

  const localToken = String(
    safeLocalStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) ?? ""
  ).trim();
  if (localToken) {
    accessToken = localToken;
    safeLocalStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
    return localToken;
  }

  return "";
}

export function hasLoggedInBefore(): boolean {
  if (typeof window === "undefined") return false;
  return safeLocalStorage.getItem(HAS_LOGGED_IN_KEY) === "1";
}

api.interceptors.request.use((config: SessionRequestConfig) => {
  config._sessionGeneration ??= sessionGeneration;
  if (config._sessionGeneration !== sessionGeneration) {
    throw new axios.CanceledError("Account session changed.");
  }
  const token = loadAuthToken();
  if (!token) return config;

  const requestUrl = String(config.url ?? "");
  if (isAuthHeaderExcludedEndpoint(requestUrl)) return config;

  const headers = ensureAxiosHeaders(config);
  headers.set("Authorization", `Bearer ${token}`);
  return config;
});

api.interceptors.response.use(
  response => {
    const payload = response?.data;
    if (
      payload &&
      typeof payload === "object" &&
      "success" in payload &&
      "data" in payload &&
      (payload as any).success === true
    ) {
      return { ...response, data: (payload as any).data };
    }
    return response;
  },
  async error => {
    const status = Number(error?.response?.status ?? 0);
    const config = error?.config as SessionRequestConfig | undefined;
    const requestUrl = String(config?.url ?? "");

    if (
      status !== 401 ||
      !config ||
      config._sessionGeneration !== sessionGeneration ||
      config._retryAfterRefresh ||
      isAuthHeaderExcludedEndpoint(requestUrl)
    ) {
      return Promise.reject(error);
    }

    try {
      const token = await refreshAuthTokenFromSession();
      if (!token || config._sessionGeneration !== sessionGeneration) {
        return Promise.reject(error);
      }

      config._retryAfterRefresh = true;
      const headers = ensureAxiosHeaders(config);
      headers.set("Authorization", `Bearer ${token}`);
      return api(config);
    } catch (refreshError: any) {
      // A failed refresh is only evidence of a signed-out session when the
      // server actually rejected it. Preserve outages and rate limits so
      // callers can distinguish them from an expired session.
      return Promise.reject(
        Number(refreshError?.response?.status) === 401 ? error : refreshError
      );
    }
  }
);

export function refreshAuthTokenFromSession(): Promise<string> {
  if (refreshPromise) return refreshPromise;
  const generation = sessionGeneration;
  const request = api
    .post("/auth/token/refresh")
    .then(response => {
      if (generation !== sessionGeneration) return "";
      const token = String(response.data?.accessToken ?? "").trim();
      if (token && typeof window !== "undefined") storeAccessToken(token);
      return token;
    })
    .finally(() => {
      if (refreshPromise === request) refreshPromise = null;
    });
  refreshPromise = request;
  return request;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Request failed."
): string {
  const err = error as any;
  const payload = err?.response?.data;
  if (
    !err?.response &&
    ["ECONNABORTED", "ETIMEDOUT", "ERR_NETWORK"].includes(err?.code)
  )
    return fallback;
  const candidates = [payload?.error?.message, payload?.message, err?.message];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return fallback;
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    accessToken = "";
    refreshPromise = null;
  });
}
