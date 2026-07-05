import { useEffect, useState, useCallback } from 'react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { Page, UserProfile } from '../api/types';

export function AdminUsersPage() {
  const { has } = useAuth();
  const canManage = has('users:manage');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const page = await api<Page<UserProfile>>('/api/admin/users?size=100&sort=id');
      setUsers(page.content);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const disable = async (id: number) => {
    setBusyId(id);
    setError('');
    try {
      const updated = await api<UserProfile>(`/api/admin/users/${id}/disable`, { method: 'PATCH' });
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to disable user.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="stack">
      <div className="row between">
        <h1>Users</h1>
        <button className="btn ghost small" onClick={() => void load()} disabled={loading}>
          Refresh
        </button>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="card nopad">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Email</th>
              <th>Name</th>
              <th>Roles</th>
              <th>MFA</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="muted center">
                  Loading…
                </td>
              </tr>
            )}
            {!loading && users.length === 0 && (
              <tr>
                <td colSpan={6} className="muted center">
                  No users.
                </td>
              </tr>
            )}
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.email}</td>
                <td>{u.displayName}</td>
                <td>{u.roles.join(', ')}</td>
                <td>{u.mfaEnabled ? <span className="badge ok small">on</span> : '—'}</td>
                <td className="right">
                  {canManage && (
                    <button
                      className="btn danger small"
                      onClick={() => disable(u.id)}
                      disabled={busyId === u.id}
                    >
                      {busyId === u.id ? '…' : 'Disable'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!canManage && (
        <p className="muted small">
          You can view users (<code>users:read</code>) but lack <code>users:manage</code> to disable
          them.
        </p>
      )}
    </div>
  );
}
