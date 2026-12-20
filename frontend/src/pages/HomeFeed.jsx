import { useState, useEffect, useCallback } from 'react';
import JobCard from '../components/JobCard';
import FilterBar from '../components/FilterBar';
import ErrorToast from '../components/ErrorToast';
import { apiFetch } from '../lib/api';

const DEFAULT_FILTERS = {
  source: { faculty: true, student: true },
  type:   { internship: true, freelance: true, 'part-time': true, project: true },
  comp:   { paid: true, stipend: true, unpaid: true },
};

const SORT_OPTIONS = [
  { value: 'default', label: 'Best match' },
  { value: 'newest',  label: 'Newest first' },
  { value: 'amount',  label: 'Highest pay' },
];

export default function HomeFeed() {
  const [allJobs, setAllJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sort, setSort] = useState('default');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { ok, data } = await apiFetch('/jobs');
        if (!ok) throw new Error(data.error || 'Failed to load opportunities.');
        setAllJobs(data.jobs || []);
      } catch (err) {
        setToast(err.message || 'Failed to load opportunities.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleFilterChange = (group, key, value) => {
    setFilters((f) => ({ ...f, [group]: { ...f[group], [key]: value } }));
  };

  const handleClear = () => setFilters(DEFAULT_FILTERS);

  const visibleJobs = useCallback(() => {
    const list = allJobs.filter((j) => {
      const sourceOk = (j.poster_role === 'faculty' && filters.source.faculty)
                    || (j.poster_role === 'student' && filters.source.student);
      const typeOk   = filters.type[j.type];
      const compOk   = filters.comp[j.compensation_type];
      return sourceOk && typeOk && compOk;
    });

    const byNewest = (a, b) => new Date(b.created_at) - new Date(a.created_at);
    if (sort === 'newest') return [...list].sort(byNewest);
    if (sort === 'amount') {
      return [...list].sort((a, b) => (b.compensation_amount || 0) - (a.compensation_amount || 0));
    }
    return [...list].sort((a, b) => {
      if (a.compensation_type === 'unpaid' && b.compensation_type !== 'unpaid') return 1;
      if (b.compensation_type === 'unpaid' && a.compensation_type !== 'unpaid') return -1;
      return byNewest(a, b);
    });
  }, [allJobs, filters, sort]);

  const jobs = visibleJobs();

  const sections = [
    {
      key: 'faculty',
      title: 'Faculty postings',
      note: 'Research, projects and roles from faculty',
      jobs: jobs.filter((j) => j.poster_role === 'faculty'),
    },
    {
      key: 'student',
      title: 'Student postings',
      note: 'Peer work posted by students',
      jobs: jobs.filter((j) => j.poster_role === 'student'),
    },
  ].filter((s) => s.jobs.length > 0);

  return (
    <div className="container page-animate">
      <header className="catalog-head">
        <div>
          <h1 className="catalog-title">Open opportunities</h1>
          <p className="catalog-sub">
            <strong>{jobs.length}</strong> open {jobs.length === 1 ? 'opportunity' : 'opportunities'} posted
            by faculty and students across Amity.
          </p>
        </div>
        <div className="sort-select">
          Sort by
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort opportunities"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </header>

      <FilterBar filters={filters} onChange={handleFilterChange} onClear={handleClear} />

      {loading ? (
        <div className="spinner-wrap"><div className="spinner" /></div>
      ) : jobs.length === 0 ? (
        <div className="empty-state">
          <p>No opportunities match the selected filters.</p>
          <button className="empty-state-link" onClick={handleClear}>Clear filters</button>
        </div>
      ) : (
        <div className="catalog">
          {sections.map((section) => (
            <section className="catalog-section" key={section.key} aria-label={section.title}>
              <div className="catalog-section-head">
                <h2>{section.title}</h2>
                <span className="catalog-section-count">{section.jobs.length}</span>
                <span className="catalog-section-note">{section.note}</span>
              </div>
              <div className="catalog-list">
                {section.jobs.map((job) => <JobCard key={job.id} job={job} />)}
              </div>
            </section>
          ))}
        </div>
      )}

      <ErrorToast message={toast} type="error" onDismiss={() => setToast('')} />
    </div>
  );
}
