import { tokenStore } from './tokenStore';
import { apiUrl } from './config';

/** Error carrying the backend's {code, message} envelope plus the HTTP status. */
export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Attach the bearer token (default true) and allow a transparent refresh retry. */
  auth?: boolean;
}

// Single in-flight refresh shared by all callers.
let refreshing: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  try {
    // No body: the refresh token rides in the httpOnly cookie, sent because of
    // credentials:'include'. Response carries a fresh access token.
    const res = await fetch(apiUrl('/api/auth/refresh'), {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) {
      tokenStore.clear();
      return false;
    }
    const data = await res.json();
    tokenStore.set(data.accessToken);
    return true;
  } catch {
    tokenStore.clear();
    return false;
  }
}

/** Restore a session on app load from the refresh cookie. True if now signed in. */
export function tryRefresh(): Promise<boolean> {
  if (!refreshing) refreshing = doRefresh().finally(() => (refreshing = null));
  return refreshing;
}

async function parse<T>(res: Response): Promise<T> {
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(res.status, data?.code ?? 'ERROR', data?.message ?? res.statusText);
  }
  return data as T;
}

export async function api<T = unknown>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = opts;

  const buildInit = (): RequestInit => {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = tokenStore.getAccess();
    if (auth && token) headers['Authorization'] = `Bearer ${token}`;
    return {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'include', // send/receive the refresh cookie on auth calls
    };
  };

  const url = apiUrl(path);
  let res = await fetch(url, buildInit());

  // On an expired access token, silently refresh (via cookie) once and retry.
  // Never for the auth endpoints themselves (a 401 there is a real failure).
  const isAuthCall = path.startsWith('/api/auth/');
  if (res.status === 401 && auth && !isAuthCall) {
    const ok = await tryRefresh();
    if (ok) res = await fetch(url, buildInit());
  }

  return parse<T>(res);
}
