import { useNavigate } from 'react-router-dom';
import { IconArrowRight } from './Icons';

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d === 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 7)  return `${d} days ago`;
  if (d < 30) return `${Math.floor(d / 7)}w ago`;
  return `${Math.floor(d / 30)}mo ago`;
}

export default function JobCard({ job }) {
  const navigate = useNavigate();
  const open = () => navigate(`/jobs/${job.id}`);

  const compLabel =
    job.compensation_type === 'paid' ? 'Fixed pay'
    : job.compensation_type === 'stipend' ? 'Stipend'
    : null;

  return (
    <article
      className="job-row"
      onClick={open}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
      role="button"
      tabIndex={0}
      id={`job-row-${job.id}`}
      aria-label={`${job.title} by ${job.poster_name}`}
    >
      <div className="job-row-main">
        <div className="job-row-top">
          <span className="badge badge-type">{job.type}</span>
          {job.department && <span className="badge badge-dept">{job.department}</span>}
          <span className="job-row-time">posted {timeAgo(job.created_at)}</span>
        </div>

        <h3 className="job-row-title">{job.title}</h3>
        <p className="job-row-desc">{job.description}</p>

        <div className="job-row-poster">
          <span className="poster-mini-avatar">{job.poster_name.charAt(0)}</span>
          <strong>{job.poster_name}</strong>
          <span className="job-row-poster-role">{job.poster_role}</span>
          {job.applicant_count > 0 && (
            <span className="job-row-applicants">
              · {job.applicant_count} applicant{job.applicant_count !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      <div className="job-row-side">
        <div className="job-row-comp">
          {job.compensation_amount ? (
            <>
              <span className="comp-amount">₹{job.compensation_amount.toLocaleString('en-IN')}</span>
              <span className="comp-label">{compLabel}</span>
            </>
          ) : (
            <>
              <span className="comp-unpaid">Unpaid</span>
              <span className="comp-label">See what you get</span>
            </>
          )}
        </div>
        <span className="job-row-cta">
          View role <IconArrowRight width={15} height={15} />
        </span>
      </div>
    </article>
  );
}
