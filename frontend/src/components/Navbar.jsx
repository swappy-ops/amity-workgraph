import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCloud } from '../context/CloudContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { config, openWizard } = useCloud();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path) => location.pathname === path ? 'nav-link active' : 'nav-link';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  const cloudLabel =
    !config ? 'Setup'
    : config.mode === 'demo' ? 'DEMO'
    : `☁ ${config.label}`;

  return (
    <>
      <div className="inst-strip">
        ◆ Amity WorkGraph — Internal Campus Network · Authorised Personnel Only ◆
      </div>
      <nav className="navbar">
        <div className="nav-inner">
          <div className="nav-brand" onClick={() => navigate('/')}>
            <div className="nav-logo">W</div>
            <div>
              <div className="nav-title">WorkGraph</div>
              <div className="nav-sub">Amity</div>
            </div>
          </div>

          <div className="nav-links">
            <button className={isActive('/')} onClick={() => navigate('/')} id="nav-feed">
              Opportunities
            </button>
            <button className={isActive('/dashboard')} onClick={() => navigate('/dashboard')} id="nav-dash">
              My Dashboard
            </button>
            <button className="nav-link post-btn" onClick={() => navigate('/post')} id="nav-post">
              + Post Work
            </button>
          </div>

          <div className="nav-user">
            <button
              className={`cloud-chip ${config?.mode === 'demo' ? 'demo' : ''}`}
              onClick={openWizard}
              title="Cloud setup — change backend connection or reset to demo"
              id="cloud-chip"
            >
              {cloudLabel}
            </button>
            <div className="nav-avatar">{user.name.charAt(0).toUpperCase()}</div>
            <div className="nav-user-info">
              <div className="nav-user-name">{user.name}</div>
              <button className="nav-logout" onClick={handleLogout} title="Click to sign out" id="nav-logout">
                {user.enrollment_no} ↩
              </button>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}
