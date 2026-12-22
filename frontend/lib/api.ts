/**
 * Backend API client configuration with JWT Bearer authentication.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5000/api";

const AUTH_TOKEN_STORAGE_KEY = "sunib_auth_token";

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface ApiErrorPayload {
  success?: boolean;
  message?: string;
  errors?: string[];
  retryAfterSeconds?: number;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly errors?: string[];
  public readonly retryAfterSeconds?: number;

  public constructor(
    message: string,
    status: number,
    options?: { errors?: string[]; retryAfterSeconds?: number }
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = options?.errors;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota errors.
  }
}

export function clearAuthToken(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export async function apiRequest<T>(
  path: string,
  init?: RequestInit & { token?: string | null }
): Promise<ApiEnvelope<T>> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const token = init?.token !== undefined ? init.token : getAuthToken();

  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body !== undefined) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...init,
    headers,
  });

  let parsedBody: unknown = null;
  try {
    parsedBody = await response.json();
  } catch {
    parsedBody = null;
  }

  if (!response.ok) {
    const errPayload = (parsedBody ?? {}) as ApiErrorPayload;
    throw new ApiError(
      errPayload.message || `Request failed with status ${response.status}`,
      response.status,
      {
        errors: errPayload.errors,
        retryAfterSeconds: errPayload.retryAfterSeconds,
      }
    );
  }

  return parsedBody as ApiEnvelope<T>;
}

export const backendApiStatus = {
  baseUrl: API_BASE_URL,
  authScheme: "Bearer JWT",
} as const;
