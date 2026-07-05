export interface JwtClaims {
  sub: string;
  authorities?: string[];
  uid?: number;
  iss?: string;
  aud?: string;
  exp?: number;
  iat?: number;
}

/** Decode a JWT payload client-side (display only — the server still verifies). */
export function decodeJwt(token: string | null): JwtClaims | null {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodeURIComponent(escape(json))) as JwtClaims;
  } catch {
    return null;
  }
}
