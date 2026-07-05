// In-memory access token ONLY. The refresh token lives in an httpOnly cookie the
// browser manages — JavaScript never sees it — so an XSS can't exfiltrate the
// long-lived credential. The access token isn't persisted either: it's gone on
// reload and restored via a silent /api/auth/refresh (which sends the cookie).
type Listener = () => void;

let access: string | null = null;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

export const tokenStore = {
  getAccess: () => access,
  set(accessToken: string) {
    access = accessToken;
    emit();
  },
  clear() {
    access = null;
    emit();
  },
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
