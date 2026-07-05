// Module-level token holder. Persists to localStorage and notifies subscribers
// so React state (AuthContext) and the fetch client share one source of truth.
type Listener = () => void;

const ACCESS_KEY = 'zt_access';
const REFRESH_KEY = 'zt_refresh';

let access: string | null = localStorage.getItem(ACCESS_KEY);
let refresh: string | null = localStorage.getItem(REFRESH_KEY);
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export const tokenStore = {
  getAccess: () => access,
  getRefresh: () => refresh,
  set(tokens: TokenPair) {
    access = tokens.accessToken;
    refresh = tokens.refreshToken;
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
    emit();
  },
  clear() {
    access = null;
    refresh = null;
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    emit();
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
