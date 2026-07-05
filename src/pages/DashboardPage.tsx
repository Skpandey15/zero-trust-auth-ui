import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { tokenStore } from '../api/tokenStore';
import { decodeJwt } from '../api/jwt';

export function DashboardPage() {
  const { user, authorities } = useAuth();
  const claims = decodeJwt(tokenStore.getAccess());
  const expiresAt = claims?.exp ? new Date(claims.exp * 1000) : null;

  if (!user) return <div className="center muted">Loading profile…</div>;

  return (
    <div className="stack">
      <div className="card">
        <div className="row between">
          <h1>Welcome, {user.displayName}</h1>
          <span className={`badge ${user.mfaEnabled ? 'ok' : 'warn'}`}>
            {user.mfaEnabled ? 'MFA enabled' : 'MFA off'}
          </span>
        </div>
        <dl className="kv">
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>User ID</dt>
            <dd>{user.id}</dd>
          </div>
          <div>
            <dt>Roles</dt>
            <dd>{user.roles.join(', ')}</dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>{new Date(user.createdAt).toLocaleString()}</dd>
          </div>
        </dl>
        {!user.mfaEnabled && (
          <p className="note">
            Your account isn&rsquo;t protected by a second factor.{' '}
            <Link to="/mfa">Set up MFA →</Link>
          </p>
        )}
      </div>

      <div className="card">
        <h2>Current access token</h2>
        <p className="muted small">
          Short-lived RS256 bearer token. These claims are what the resource server enforces
          on every request.
        </p>
        <div className="tokenmeta">
          <div>
            <span className="muted small">Issuer</span>
            <code>{claims?.iss ?? '—'}</code>
          </div>
          <div>
            <span className="muted small">Audience</span>
            <code>{claims?.aud ?? '—'}</code>
          </div>
          <div>
            <span className="muted small">Expires</span>
            <code>{expiresAt ? expiresAt.toLocaleTimeString() : '—'}</code>
          </div>
        </div>
        <div className="chips">
          {authorities.length === 0 && <span className="muted small">no authorities</span>}
          {authorities.map((a) => (
            <span key={a} className="chip">
              {a}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
