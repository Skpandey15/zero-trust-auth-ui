export interface UserProfile {
  id: number;
  email: string;
  displayName: string;
  roles: string[];
  mfaEnabled: boolean;
  createdAt: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken?: string | null; // no longer sent in the body — it's an httpOnly cookie
  tokenType: string;
  expiresInSeconds: number;
}

export interface MfaSetupResponse {
  secret: string;
  otpauthUri: string;
}

export interface SecurityInsight {
  email: string;
  eventsAnalysed: number;
  failedAttempts: number;
  riskLevel: string;
  assessment: string;
}

// Spring Data Page envelope (only the fields the UI uses).
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}
