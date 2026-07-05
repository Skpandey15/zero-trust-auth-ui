import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';

export function LoginPage() {
  const { login, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [mfaStep, setMfaStep] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password, mfaStep ? otpCode : undefined);
      await refreshUser();
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'MFA_REQUIRED') {
          setMfaStep(true);
          setError('Enter the 6-digit code from your authenticator app.');
        } else if (err.code === 'RATE_LIMITED') {
          setError('Too many attempts. Please wait and try again.');
        } else {
          setError(err.message || 'Login failed.');
        }
      } else {
        setError('Network error — is the auth service running on :8080?');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card narrow">
      <h1>Sign in</h1>
      <p className="muted">Access your zero-trust account.</p>
      <form onSubmit={submit} className="form">
        <label>
          Email
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={mfaStep}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={mfaStep}
          />
        </label>
        {mfaStep && (
          <label>
            One-time code
            <input
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              placeholder="123456"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              autoFocus
              required
            />
          </label>
        )}
        {error && <div className={mfaStep ? 'note' : 'error'}>{error}</div>}
        <button className="btn primary" type="submit" disabled={busy}>
          {busy ? 'Signing in…' : mfaStep ? 'Verify code' : 'Sign in'}
        </button>
      </form>
      <p className="muted small">
        No account? <Link to="/register">Create one</Link>
      </p>
    </div>
  );
}
