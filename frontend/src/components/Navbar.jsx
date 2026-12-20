import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCloud } from '../context/CloudContext';
import { GraphMark, IconCloud, IconPlus } from './Icons';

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
    : config.mode === 'demo' ? 'Demo data'
    : config.label;

  return (
    <header className="masthead">
      <div className="masthead-top">
        <div className="masthead-top-inner">
          <span className="masthead-inst">
            <strong>Amity University</strong> · Internal opportunity network
          </span>
          <div className="masthead-top-right">
            <button
              className={`cloud-chip ${config?.mode === 'demo' ? 'demo' : ''}`}
              onClick={openWizard}
              title="Cloud setup: change backend connection or switch to demo data"
              id="cloud-chip"
            >
              <IconCloud width={13} height={13} />
              {cloudLabel}
            </button>
            <span className="masthead-user">
              {user.name}
              <span>{user.enrollment_no}</span>
            </span>
            <button className="nav-logout" onClick={handleLogout} title="Sign out" id="nav-logout">
              Sign out
            </button>
          </div>
        </div>
      </div>

      <div className="masthead-main">
        <div className="masthead-main-inner">
          <div className="nav-brand" onClick={() => navigate('/')}>
            <GraphMark size={36} />
            <div>
              <div className="nav-title">Amity WorkGraph</div>
              <div className="nav-sub">Campus opportunity network</div>
            </div>
          </div>

          <nav className="nav-links" aria-label="Main">
            <button className={isActive('/')} onClick={() => navigate('/')} id="nav-feed">
              Opportunities
            </button>
            <button className={isActive('/dashboard')} onClick={() => navigate('/dashboard')} id="nav-dash">
              Dashboard
            </button>
          </nav>

          <button className="nav-post-btn" onClick={() => navigate('/post')} id="nav-post">
            <IconPlus width={15} height={15} />
            <span>Post work</span>
          </button>
        </div>
      </div>
    </header>
  );
}
