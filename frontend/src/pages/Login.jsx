import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCloud } from '../context/CloudContext';
import { apiFetch } from '../lib/api';
import ErrorToast from '../components/ErrorToast';
import {
  GraphMark, IconEye, IconEyeOff, IconFlask, IconCheck, IconArrowRight,
} from '../components/Icons';

const UX_2023 = /^A021142924\d{3}$/;
const GENERIC  = /^A0\d{10,11}$/;

function isValidEnroll(e) {
  return UX_2023.test(e) || GENERIC.test(e);
}

// Faculty enrollment: deterministic from name, same name = same ID
function facultyEnroll(name) {
  return 'FAC_' + name.trim().toLowerCase().replace(/\s+/g, '_');
}

export default function Login() {
  const { login } = useAuth();
  const { config } = useCloud();
  const navigate = useNavigate();

  const [role, setRole]           = useState('student');
  const [name, setName]           = useState('');
  const [enrollNo, setEnrollNo]   = useState('');
  const [password, setPassword]   = useState('');
  const [enrollError, setEnrollError] = useState(false);
  const [showPw, setShowPw]       = useState(false);
  const [toast, setToast]         = useState({ msg: '', type: 'success' });
  const [loading, setLoading]     = useState(false);

  const handleEnrollInput = (val) => {
    setEnrollNo(val);
    setEnrollError(val.length > 0 && !isValidEnroll(val.trim().toUpperCase()));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setToast({ msg: '', type: 'success' });

    if (!name.trim()) {
      setToast({ msg: 'Please enter your full name.', type: 'error' }); return;
    }
    if (password.length < 6) {
      setToast({ msg: 'Password must be at least 6 characters.', type: 'error' }); return;
    }
    if (role === 'student' && !isValidEnroll(enrollNo.trim().toUpperCase())) {
      setToast({ msg: 'Invalid enrollment number format.', type: 'error' }); return;
    }

    const enrollToSend = role === 'faculty'
      ? (enrollNo.trim().toUpperCase() || facultyEnroll(name))
      : enrollNo.trim().toUpperCase();

    setLoading(true);
    try {
      const { ok, data } = await apiFetch('/auth/login', {
        method: 'POST',
        body: {
          enrollment_no: enrollToSend,
          name: name.trim(),
          password,
          role,
        },
      });
      if (!ok) throw new Error(data.error || 'Login failed.');

      if (data.message) {
        setToast({ msg: data.message, type: 'success' });
      }
      // Small delay so user sees the success toast before redirect
      setTimeout(() => {
        login(data.user);
        navigate('/');
      }, data.message ? 800 : 0);
    } catch (err) {
      setToast({ msg: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        <aside className="login-brand">
          <div className="login-brand-top">
            <GraphMark size={38} />
            <div>
              <div className="brand-name">Amity WorkGraph</div>
              <div className="brand-sub">Campus opportunity network</div>
            </div>
          </div>

          <div className="login-brand-copy">
            <h1>Work, research and projects from across campus.</h1>
            <p>
              Amity WorkGraph connects students and faculty for freelance work,
              research roles and collaborative projects, all tied to verified Amity IDs.
            </p>
          </div>

          <ul className="login-points">
            <li><IconCheck width={16} height={16} /> Faculty and students post opportunities</li>
            <li><IconCheck width={16} height={16} /> Apply with a proposal and a bid</li>
            <li><IconCheck width={16} height={16} /> Track every application in one place</li>
          </ul>

          <div className="login-brand-foot">Made by Swapnil Karki</div>
        </aside>

        <main className="login-panel">
          <div className="login-form">
            <h2>Sign in</h2>
            <p className="login-sub">
              Use your Amity enrollment number. First time here? Your password is set on first sign in.
            </p>

            {config?.mode === 'demo' && (
              <div className="demo-banner">
                <IconFlask width={15} height={15} style={{ verticalAlign: '-2px', marginRight: 5 }} />
                <strong>Demo mode.</strong> Try a seeded account: faculty
                <em> Priya Menon (A021142924001)</em> or student <em>Rohan Kapoor (A021142924042)</em>.
                The first login sets your password. Data stays in this browser.
              </div>
            )}

            {/* Role toggle */}
            <div className="role-toggle" role="group" aria-label="Account type">
              <button
                id="role-student"
                className={`role-btn ${role === 'student' ? 'active' : ''}`}
                type="button"
                aria-pressed={role === 'student'}
                onClick={() => setRole('student')}
              >
                Student
              </button>
              <button
                id="role-faculty"
                className={`role-btn ${role === 'faculty' ? 'active' : ''}`}
                type="button"
                aria-pressed={role === 'faculty'}
                onClick={() => setRole('faculty')}
              >
                Faculty
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {/* Name, always required */}
              <div className="form-group">
                <label htmlFor="login-name">Full name</label>
                <input
                  id="login-name"
                  type="text"
                  placeholder="e.g. Rohan Kapoor"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </div>

              {/* Enrollment: required for students, optional for faculty */}
              {role === 'faculty' ? (
                <div className="form-group">
                  <label htmlFor="login-enroll-fac">Enrollment or staff ID (optional)</label>
                  <input
                    id="login-enroll-fac"
                    type="text"
                    placeholder="e.g. A021142924001, or leave blank for a generated ID"
                    autoComplete="off"
                    value={enrollNo}
                    onChange={(e) => setEnrollNo(e.target.value)}
                    style={{ textTransform: 'uppercase' }}
                  />
                  <div className="form-hint">
                    Enter your seeded ID to access existing faculty postings.
                  </div>
                </div>
              ) : (
                <div className="form-group" id="enroll-group">
                  <label htmlFor="login-enroll">Enrollment number</label>
                  <input
                    id="login-enroll"
                    type="text"
                    placeholder="A021142924XXX"
                    autoComplete="off"
                    value={enrollNo}
                    onChange={(e) => handleEnrollInput(e.target.value)}
                    style={{ textTransform: 'uppercase' }}
                  />
                  <div className="form-hint">UX batch: A021142924XXX · Other: A0 + 10–11 digits</div>
                  {enrollError && (
                    <div className="form-error" id="enroll-error">
                      That doesn't look like a valid Amity enrollment number.
                    </div>
                  )}
                </div>
              )}

              {/* Password */}
              <div className="form-group">
                <label htmlFor="login-password">Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="login-password"
                    type={showPw ? 'text' : 'password'}
                    placeholder="Min. 6 characters"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    style={{ paddingRight: 44 }}
                  />
                  <button
                    type="button"
                    className="pw-toggle"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <IconEyeOff width={17} height={17} /> : <IconEye width={17} height={17} />}
                  </button>
                </div>
                <div className="form-hint">
                  First time? Set your password. Returning? Enter your password.
                </div>
              </div>

              <button
                id="login-submit"
                className="btn-primary gold"
                type="submit"
                disabled={loading}
              >
                {loading ? 'Please wait…' : (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    Enter platform <IconArrowRight width={16} height={16} />
                  </span>
                )}
              </button>
            </form>

            <div className="login-footer">
              Restricted to Amity members
            </div>
          </div>
        </main>
      </div>

      <ErrorToast
        message={toast.msg}
        type={toast.type}
        onDismiss={() => setToast({ msg: '', type: 'success' })}
      />
    </div>
  );
}
