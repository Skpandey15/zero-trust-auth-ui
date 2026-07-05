import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export function Layout({ children }: { children: React.ReactNode }) {
  const { authenticated, user, has, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="dot" />
          Zero-Trust Auth
        </div>
        {authenticated && (
          <nav className="nav">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/mfa">MFA</NavLink>
            {has('users:read') && <NavLink to="/admin/users">Users</NavLink>}
            {has('security:insights') && <NavLink to="/admin/insights">Insights</NavLink>}
          </nav>
        )}
        {authenticated && (
          <div className="userbox">
            <span className="muted small">{user?.email}</span>
            <button className="btn ghost small" onClick={onLogout}>
              Log out
            </button>
          </div>
        )}
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
