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

// Single in-flight refresh shared by all callers, so a burst of 401s triggers
// exactly one /refresh round-trip.
let refreshing: Promise<boolean> | null = null;

async function doRefresh(): Promise<boolean> {
  const rt = tokenStore.getRefresh();
  if (!rt) return false;
  try {
    const res = await fetch(apiUrl('/api/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
    });
    if (!res.ok) {
      tokenStore.clear();
      return false;
    }
    tokenStore.set(await res.json());
    return true;
  } catch {
    tokenStore.clear();
    return false;
  }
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
    };
  };

  const url = apiUrl(path);
  let res = await fetch(url, buildInit());

  // On an expired access token, refresh once and retry — but never for the auth
  // endpoints themselves (a 401 there is a real credential failure).
  const isAuthCall = path.startsWith('/api/auth/');
  if (res.status === 401 && auth && tokenStore.getRefresh() && !isAuthCall) {
    if (!refreshing) refreshing = doRefresh().finally(() => (refreshing = null));
    const ok = await refreshing;
    if (ok) res = await fetch(url, buildInit());
  }

  return parse<T>(res);
}
