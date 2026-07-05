// Base URL for the auth-service API.
//
// Empty (the default) means "same origin": in dev that goes through the Vite
// proxy (see vite.config.ts); in a co-hosted prod build it hits the same host
// that served the app. Set VITE_API_BASE_URL at build time to point the UI at a
// separately-deployed backend, e.g.
//
//   VITE_API_BASE_URL=https://auth.example.com
//
// (a cross-origin backend must then allow this origin via CORS).
const raw = import.meta.env.VITE_API_BASE_URL ?? '';

export const API_BASE_URL = raw.replace(/\/+$/, ''); // drop any trailing slash

/** Resolve a relative API path against the configured base URL. */
export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
