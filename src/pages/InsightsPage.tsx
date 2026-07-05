import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { SecurityInsight } from '../api/types';

function riskClass(level: string): string {
  const l = level.toUpperCase();
  if (l.startsWith('HIGH')) return 'risk high';
  if (l.startsWith('MED')) return 'risk med';
  if (l.startsWith('LOW')) return 'risk low';
  return 'risk';
}

export function InsightsPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? '');
  const [result, setResult] = useState<SecurityInsight | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    setResult(null);
    try {
      const data = await api<SecurityInsight>(
        `/api/admin/security/insights?email=${encodeURIComponent(email)}`,
      );
      setResult(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to fetch insights.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="stack">
      <div className="card">
        <h1>Security insights</h1>
        <p className="muted">
          AI-assisted (or rule-based fallback) analysis of an account&rsquo;s recent login activity.
        </p>
        <form onSubmit={run} className="row gap">
          <input
            type="email"
            placeholder="account@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button className="btn primary" type="submit" disabled={busy}>
            {busy ? 'Analyzing…' : 'Analyze'}
          </button>
        </form>
        {error && <div className="error mt">{error}</div>}
      </div>

      {result && (
        <div className="card">
          <div className="row between">
            <h2>{result.email}</h2>
            <span className={riskClass(result.riskLevel)}>{result.riskLevel}</span>
          </div>
          <div className="statrow">
            <div className="stat">
              <span className="num">{result.eventsAnalysed}</span>
              <span className="muted small">events analysed</span>
            </div>
            <div className="stat">
              <span className="num">{result.failedAttempts}</span>
              <span className="muted small">failed attempts</span>
            </div>
          </div>
          <p className="assessment">{result.assessment}</p>
        </div>
      )}
    </div>
  );
}
