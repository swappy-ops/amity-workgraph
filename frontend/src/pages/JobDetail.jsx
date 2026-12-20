import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ApplicationForm from '../components/ApplicationForm';
import ErrorToast from '../components/ErrorToast';
import { IconArrowLeft } from '../components/Icons';
import { apiFetch } from '../lib/api';

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d === 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 7)  return `${d} days ago`;
  if (d < 30) return `${Math.floor(d / 7)}w ago`;
  return `${Math.floor(d / 30)}mo ago`;
}

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [job, setJob] = useState(null);
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState({ msg: '', type: 'success' });
  const [updatingId, setUpdatingId] = useState(null);
  const [justApplied, setJustApplied] = useState(false);

  const fetchJob = async () => {
    setLoading(true);
    try {
      const { ok, data } = await apiFetch(`/jobs/${id}`, { auth: user.enrollment_no });
      if (!ok) throw new Error(data.error || 'Failed to load job.');
      setJob(data.job);
      setApplicants(data.applicants || []);
    } catch (err) {
      setToast({ msg: err.message, type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setJustApplied(false); fetchJob(); }, [id]);

  const updateStatus = async (appId, status) => {
    setUpdatingId(appId);
    try {
      const { ok, data } = await apiFetch(`/applications/${appId}`, {
        method: 'PATCH',
        body: { status },
        auth: user.enrollment_no,
      });
      if (!ok) throw new Error(data.error || 'Failed to update application.');
      setApplicants((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: data.application.status } : a))
      );
      setToast({ msg: `Application ${status}.`, type: 'success' });
    } catch (err) {
      setToast({ msg: err.message, type: 'error' });
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;
  if (!job) return null;

  const isPoster = user.id === job.created_by;
  const alreadyApplied = applicants.some((a) => a.applicant_id === user.id);

  const compBadge = () => {
    if (job.compensation_type === 'paid')
      return <span className="badge badge-paid">Paid</span>;
    if (job.compensation_type === 'stipend')
      return <span className="badge badge-stipend">Stipend</span>;
    return <span className="badge badge-unpaid">Unpaid</span>;
  };

  return (
    <div className="container page-animate">
      <button className="back-btn" onClick={() => navigate(-1)}>
        <IconArrowLeft width={15} height={15} /> Back to opportunities
      </button>

      <div className="detail-layout">
        {/* Main article */}
        <article className="detail-main">
          <div className="detail-meta">
            {job.poster_role === 'faculty'
              ? <span className="badge badge-faculty">Faculty</span>
              : <span className="badge badge-student">Student</span>}
            <span className="badge badge-type">{job.type}</span>
            {compBadge()}
            {job.department && <span className="badge badge-dept">{job.department}</span>}
          </div>

          <h1>{job.title}</h1>

          <div className="detail-poster">
            <div className="poster-avatar">{job.poster_name.charAt(0)}</div>
            <div className="poster-info">
              <strong>{job.poster_name}</strong>
              <span>{job.poster_role} · posted {timeAgo(job.created_at)}</span>
            </div>
          </div>

          <div className="detail-desc">{job.description}</div>

          {job.compensation_type === 'unpaid' && job.timeline && (
            <div className="detail-timeline">
              <strong>What you'll receive</strong>
              {job.timeline}
            </div>
          )}
        </article>

        {/* Compensation and facts */}
        <aside className="detail-aside">
          <div className="aside-card">
            <div className="aside-label">Compensation</div>
            {job.compensation_type !== 'unpaid' && job.compensation_amount ? (
              <div className="detail-amount-block">
                <div className="detail-amount-num">
                  ₹{job.compensation_amount.toLocaleString('en-IN')}
                </div>
                <div className="detail-amount-label">
                  {job.compensation_type === 'paid' ? 'Fixed pay' : 'Stipend'} for this role
                </div>
              </div>
            ) : (
              <div className="aside-unpaid">
                Unpaid role. The description lists what you receive instead.
              </div>
            )}

            <dl className="aside-facts">
              <div><dt>Type</dt><dd>{job.type}</dd></div>
              <div><dt>Department</dt><dd>{job.department || 'General'}</dd></div>
              <div><dt>Posted by</dt><dd>{job.poster_name}</dd></div>
            </dl>
          </div>
        </aside>
      </div>

      {/* Apply / Applicants section */}
      <section className="apply-section">
        {isPoster ? (
          <>
            <h2>Applicants ({applicants.length})</h2>
            {applicants.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: 14 }}>No applications yet.</p>
            ) : (
              applicants.map((a) => (
                <div className="applicant-row" key={a.id}>
                  <div className="poster-avatar">{a.applicant_name.charAt(0)}</div>
                  <div className="applicant-info">
                    <div className="applicant-name">{a.applicant_name}</div>
                    <div className="applicant-enroll">{a.enrollment_no}</div>
                    <div className="applicant-proposal">{a.proposal_text}</div>
                    {a.bid_amount && (
                      <div className="applicant-bid">
                        Bid: ₹{a.bid_amount.toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>
                  <div className="applicant-actions">
                    {a.status === 'pending' ? (
                      <>
                        <button
                          className="btn-accept"
                          disabled={updatingId === a.id}
                          onClick={() => updateStatus(a.id, 'accepted')}
                          id={`accept-${a.id}`}
                        >
                          Accept
                        </button>
                        <button
                          className="btn-reject"
                          disabled={updatingId === a.id}
                          onClick={() => updateStatus(a.id, 'rejected')}
                          id={`reject-${a.id}`}
                        >
                          Reject
                        </button>
                      </>
                    ) : (
                      <span className={`badge badge-${a.status}`}
                        style={{ textTransform: 'capitalize' }}>
                        {a.status}
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </>
        ) : (alreadyApplied || justApplied) ? (
          <p style={{ color: 'var(--muted)', fontSize: 14, padding: '8px 0' }}>
            {justApplied ? '✓ Application submitted successfully!' : "✓ You've already applied to this opportunity."}
          </p>
        ) : (
          <>
            <h2>Apply for this opportunity</h2>
            <ApplicationForm jobId={id} onSuccess={() => setJustApplied(true)} />
          </>
        )}
      </section>

      <ErrorToast message={toast.msg} type={toast.type} onDismiss={() => setToast({ msg: '', type: 'success' })} />
    </div>
  );
}
