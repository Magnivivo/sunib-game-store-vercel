/**
 * Backend API client configuration.
 *
 * IMPORTANT: At the time this frontend was built, `backend/src/index.ts` in
 * `https://github.com/rffrdsy/Finpro_DatabaseTechnology.git` (commit f5ce332)
 * was empty (0 bytes) with no routes or database schema committed.
 *
 * Therefore, NO backend endpoints are assumed or hardcoded here.
 * Set NEXT_PUBLIC_API_URL in `.env.local` (currently `http://localhost:5005/api`)
 * and connect these typed helpers once the Express backend routes are pushed.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:5005/api";

export async function apiRequest<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    credentials: "include",
  });

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    throw new Error(message || `Request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

/**
 * Planned integration surface derived strictly from the Figma screens.
 * Wire each function to your friend's exact Express route path & payload
 * once `backend/src/index.ts` is available.
 */
export const backendApiStatus = {
  baseUrl: API_BASE_URL,
  connected: false,
  note: "backend/src/index.ts is currently empty on origin/main (f5ce332). Using local Figma seed state until backend routes are pushed.",
} as const;
