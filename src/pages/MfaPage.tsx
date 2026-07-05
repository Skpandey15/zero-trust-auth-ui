import { useState, type FormEvent } from 'react';
import { toDataURL } from 'qrcode';
import { useAuth } from '../auth/AuthContext';
import { api, ApiError } from '../api/client';
import type { MfaSetupResponse } from '../api/types';

export function MfaPage() {
  const { user, refreshUser } = useAuth();
  const [setup, setSetup] = useState<MfaSetupResponse | null>(null);
  const [qr, setQr] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const begin = async () => {
    setError('');
    setBusy(true);
    try {
      const res = await api<MfaSetupResponse>('/api/users/me/mfa/setup', { method: 'POST' });
      setSetup(res);
      setQr(await toDataURL(res.otpauthUri, { margin: 1, width: 200 }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start MFA setup.');
    } finally {
      setBusy(false);
    }
  };

  const activate = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('/api/users/me/mfa/activate', { method: 'POST', body: { code } });
      setDone(true);
      await refreshUser();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Activation failed.');
    } finally {
      setBusy(false);
    }
  };

  if (user?.mfaEnabled && !done) {
    return (
      <div className="card narrow">
        <h1>Multi-factor authentication</h1>
        <span className="badge ok">Enabled</span>
        <p className="muted">
          Your account already requires a time-based one-time code at sign-in. To re-enroll a new
          device, an administrator must disable MFA first.
        </p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="card narrow">
        <h1>MFA activated 🎉</h1>
        <p className="muted">
          You&rsquo;ll be asked for a 6-digit code the next time you sign in. All previously issued
          refresh tokens were revoked.
        </p>
      </div>
    );
  }

  return (
    <div className="card narrow">
      <h1>Set up MFA</h1>
      {!setup ? (
        <>
          <p className="muted">
            Generate a TOTP secret, scan it with Google Authenticator / Authy / 1Password, then
            confirm a code to switch it on.
          </p>
          {error && <div className="error">{error}</div>}
          <button className="btn primary" onClick={begin} disabled={busy}>
            {busy ? 'Generating…' : 'Begin setup'}
          </button>
        </>
      ) : (
        <>
          <p className="muted">Scan this QR code, or enter the secret manually.</p>
          {qr && <img className="qr" src={qr} alt="TOTP QR code" />}
          <div className="secret">
            <span className="muted small">Secret</span>
            <code>{setup.secret}</code>
          </div>
          <form onSubmit={activate} className="form">
            <label>
              Enter the current 6-digit code
              <input
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                required
                autoFocus
              />
            </label>
            {error && <div className="error">{error}</div>}
            <button className="btn primary" type="submit" disabled={busy}>
              {busy ? 'Verifying…' : 'Activate MFA'}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
