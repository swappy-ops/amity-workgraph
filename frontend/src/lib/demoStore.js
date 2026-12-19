/**
 * demoStore.js — full in-browser mirror of the REST API.
 *
 * Lets a visitor explore a deployed build with no backend at all:
 * identical routes, validation rules, sorting and seed data as the
 * Express/libSQL server. All state lives in localStorage under this
 * browser only — nothing is sent anywhere.
 */
const KEY = 'amity_demo_db_v1';

const UX_2023 = /^A021142924\d{3}$/;
const GENERIC = /^A0\d{10,11}$/;

const now = () => new Date().toISOString();

function seed() {
  return {
    users: [
      { id: 1, name: 'Priya Menon',    enrollment_no: 'A021142924001', role: 'faculty', created_at: now(), password_hash: null },
      { id: 2, name: 'Rohan Kapoor',   enrollment_no: 'A021142924042', role: 'student', created_at: now(), password_hash: null },
      { id: 3, name: 'Aisha Siddiqui', enrollment_no: 'A021142924078', role: 'student', created_at: now(), password_hash: null },
    ],
    jobs: [
      { id: 1, title: 'Research Assistant – NLP Project', description: 'Join our NLP research lab to assist with data annotation, model fine-tuning, and writing paper sections. Prior experience with Python and basic ML libraries preferred.', department: 'AI/ML', type: 'project', compensation_type: 'stipend', compensation_amount: 3000, timeline: null, created_by: 1, created_at: now() },
      { id: 2, title: 'Instagram Reels Editor for Startup', description: 'Looking for a creative video editor to produce 4–6 short-form reels per week for an early-stage food-tech startup. Must be proficient in CapCut or Premiere Pro.', department: 'Design', type: 'freelance', compensation_type: 'paid', compensation_amount: 5000, timeline: null, created_by: 2, created_at: now() },
      { id: 3, title: 'Backend Dev for Campus Event App', description: 'We are building an app to streamline campus event RSVPs and room bookings. Need a Node.js developer to build REST APIs and integrate with the college portal.', department: 'Engineering', type: 'project', compensation_type: 'unpaid', compensation_amount: null, timeline: '6 weeks — certificate of completion + strong recommendation letter from faculty mentor', created_by: 2, created_at: now() },
      { id: 4, title: 'Campus Brand Photographer', description: "Shoot bi-weekly content for Amity's official social media channels. Events, portraits, and campus life. Equipment provided. Flexible schedule.", department: 'Marketing', type: 'part-time', compensation_type: 'paid', compensation_amount: 800, timeline: null, created_by: 3, created_at: now() },
      { id: 5, title: 'Marketing Intern – Fest Promotion', description: "Help plan and execute the social media campaign for Amity's annual cultural fest. Create graphics, schedule posts, and track engagement metrics.", department: 'Marketing', type: 'internship', compensation_type: 'stipend', compensation_amount: 2000, timeline: null, created_by: 1, created_at: now() },
      { id: 6, title: 'Data Entry & Research Help (Law Dept)', description: 'Assist a faculty member with legal research — compiling case studies, summarizing judgments, and maintaining structured records. Any department welcome.', department: 'Law', type: 'part-time', compensation_type: 'unpaid', compensation_amount: null, timeline: '4 weeks — letter of appreciation + access to legal research databases', created_by: 1, created_at: now() },
    ],
    applications: [],
  };
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* corrupted → reseed */ }
  const db = seed();
  save(db);
  return db;
}

function save(db) {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage full/blocked */ }
}

export function resetDemoData() {
  localStorage.removeItem(KEY);
}

const nextId = (rows) => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
const safeUser = ({ password_hash, ...u }) => u; // eslint-disable-line no-unused-vars

const ok  = (data, status = 200) => ({ ok: true,  status, data });
const err = (error, status)      => ({ ok: false, status, data: { error } });

const findUserByEnrollment = (db, no) =>
  db.users.find((u) => u.enrollment_no === (no || '').trim().toUpperCase());

// ─── Endpoint handlers (same contracts as the Express controllers) ────────────

function handleLogin(db, body) {
  const { enrollment_no, name, password, role } = body || {};
  if (!enrollment_no || !role) return err('enrollment_no and role are required.', 400);
  if (!password || password.length < 6) return err('password must be at least 6 characters.', 400);

  const trimmedNo = enrollment_no.trim().toUpperCase();
  const trimmedName = (name || '').trim();
  const trimmedRole = role.trim();

  if (!['student', 'faculty'].includes(trimmedRole)) return err('role must be "student" or "faculty."', 400);
  if (!(trimmedRole === 'faculty' || UX_2023.test(trimmedNo) || GENERIC.test(trimmedNo))) {
    return err('Invalid enrollment number. Expected: A021142924XXX (UX batch) or A0 + 10–11 digits.', 400);
  }

  let user = findUserByEnrollment(db, trimmedNo);

  if (!user) {
    if (!trimmedName) return err('name is required for first-time registration.', 400);
    user = { id: nextId(db.users), name: trimmedName, enrollment_no: trimmedNo, role: trimmedRole, created_at: now(), password_hash: password };
    db.users.push(user);
    save(db);
    return { ok: true, status: 201, data: { user: safeUser(user), message: 'Account created successfully.' } };
  }

  if (!user.password_hash) {
    user.password_hash = password;
    save(db);
    return ok({ user: safeUser(user), message: 'Password set. Welcome!' });
  }

  if (user.password_hash !== password) return err('Invalid password.', 401);
  return ok({ user: safeUser(user) });
}

function sortJobs(jobs) {
  return [...jobs].sort((a, b) => {
    if (a.poster_role === 'faculty' && b.poster_role !== 'faculty') return -1;
    if (b.poster_role === 'faculty' && a.poster_role !== 'faculty') return 1;
    if (a.compensation_type === 'unpaid' && b.compensation_type !== 'unpaid') return 1;
    if (b.compensation_type === 'unpaid' && a.compensation_type !== 'unpaid') return -1;
    return new Date(b.created_at) - new Date(a.created_at);
  });
}

function withPoster(db, job) {
  const u = db.users.find((x) => x.id === job.created_by);
  return { ...job, poster_name: u ? u.name : '?', poster_role: u ? u.role : '?' };
}

const VALID_TYPES = ['internship', 'freelance', 'part-time', 'project'];
const VALID_COMP = ['paid', 'stipend', 'unpaid'];

function handleGetJobs(db, query, authNo) {
  let jobs = db.jobs.map((j) => ({
    ...withPoster(db, j),
    applicant_count: db.applications.filter((a) => a.job_id === j.id).length,
  }));

  if (query.get('type')) {
    if (!VALID_TYPES.includes(query.get('type'))) return err('Invalid type filter.', 400);
    jobs = jobs.filter((j) => j.type === query.get('type'));
  }
  if (query.get('compensation_type')) {
    if (!VALID_COMP.includes(query.get('compensation_type'))) return err('Invalid compensation_type filter.', 400);
    jobs = jobs.filter((j) => j.compensation_type === query.get('compensation_type'));
  }

  // Mirror the dashboard behaviour: feed carries a viewer header for context.
  void authNo;
  return ok({ jobs: sortJobs(jobs) });
}

function handleCreateJob(db, body, authNo) {
  const user = findUserByEnrollment(db, authNo);
  if (!user) return err('Missing x-enrollment-no header.', 401);

  const { title, description, department, type, compensation_type, compensation_amount, timeline } = body || {};
  if (!title || !title.trim()) return err('title is required.', 400);
  if (!description || !description.trim()) return err('description is required.', 400);
  if (!type) return err('type is required.', 400);
  if (!compensation_type) return err('compensation_type is required.', 400);
  if (!VALID_TYPES.includes(type)) return err(`type must be one of: ${VALID_TYPES.join(', ')}.`, 400);
  if (!VALID_COMP.includes(compensation_type)) return err(`compensation_type must be one of: ${VALID_COMP.join(', ')}.`, 400);
  if (compensation_type === 'unpaid' && (!timeline || !timeline.trim()))
    return err('timeline is required for unpaid jobs (describe what the applicant gets instead).', 400);
  if ((compensation_type === 'paid' || compensation_type === 'stipend') && !compensation_amount)
    return err(`compensation_amount is required for ${compensation_type} jobs.`, 400);
  if (compensation_amount != null && Number(compensation_amount) < 0) return err('compensation_amount cannot be negative.', 400);

  const job = {
    id: nextId(db.jobs),
    title: title.trim(),
    description: description.trim(),
    department: department ? department.trim() : null,
    type,
    compensation_type,
    compensation_amount: compensation_amount ? Number(compensation_amount) : null,
    timeline: timeline ? timeline.trim() : null,
    created_by: user.id,
    created_at: now(),
  };
  db.jobs.push(job);
  save(db);
  return { ok: true, status: 201, data: { job } };
}

function handleJobDetail(db, id, authNo) {
  const user = findUserByEnrollment(db, authNo);
  if (!user) return err('Missing x-enrollment-no header.', 401);

  const job = db.jobs.find((j) => j.id === Number(id));
  if (!job) return err('Job not found.', 404);

  let applicants = [];
  if (user.id === job.created_by) {
    applicants = db.applications
      .filter((a) => a.job_id === job.id)
      .map((a) => {
        const u = db.users.find((x) => x.id === a.applicant_id);
        return { ...a, applicant_name: u ? u.name : '?', enrollment_no: u ? u.enrollment_no : '?', applicant_role: u ? u.role : '?' };
      })
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }
  return ok({ job: withPoster(db, job), applicants });
}

function handleApply(db, jobId, body, authNo) {
  const user = findUserByEnrollment(db, authNo);
  if (!user) return err('Missing x-enrollment-no header.', 401);

  const job = db.jobs.find((j) => j.id === Number(jobId));
  if (!job) return err('Job not found.', 404);
  if (job.created_by === user.id) return err('You cannot apply to your own job.', 400);
  if (db.applications.some((a) => a.job_id === job.id && a.applicant_id === user.id))
    return err('You have already applied to this job.', 409);

  const { proposal_text, bid_amount } = body || {};
  if (!proposal_text || !proposal_text.trim()) return err('proposal_text is required.', 400);
  if (bid_amount != null && Number(bid_amount) < 0) return err('bid_amount cannot be negative.', 400);

  const application = {
    id: nextId(db.applications),
    job_id: job.id,
    applicant_id: user.id,
    proposal_text: proposal_text.trim(),
    bid_amount: bid_amount ? Number(bid_amount) : null,
    status: 'pending',
    created_at: now(),
  };
  db.applications.push(application);
  save(db);
  return { ok: true, status: 201, data: { application } };
}

function handleMyApplications(db, authNo) {
  const user = findUserByEnrollment(db, authNo);
  if (!user) return err('Missing x-enrollment-no header.', 401);

  const applications = db.applications
    .filter((a) => a.applicant_id === user.id)
    .map((a) => {
      const j = db.jobs.find((x) => x.id === a.job_id);
      const poster = j ? db.users.find((x) => x.id === j.created_by) : null;
      return {
        ...a,
        job_title: j ? j.title : 'Opportunity',
        job_id: a.job_id,
        department: j ? j.department : null,
        type: j ? j.type : null,
        compensation_type: j ? j.compensation_type : null,
        compensation_amount: j ? j.compensation_amount : null,
        poster_name: poster ? poster.name : '?',
        poster_role: poster ? poster.role : '?',
      };
    })
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  return ok({ applications });
}

function handleUpdateApplication(db, id, body, authNo) {
  const user = findUserByEnrollment(db, authNo);
  if (!user) return err('Missing x-enrollment-no header.', 401);

  const application = db.applications.find((a) => a.id === Number(id));
  if (!application) return err('Application not found.', 404);

  const job = db.jobs.find((j) => j.id === application.job_id);
  if (!job || job.created_by !== user.id) return err('Only the job poster can update application status.', 403);

  const { status } = body || {};
  if (!['accepted', 'rejected', 'pending'].includes(status))
    return err('status must be "accepted", "rejected", or "pending".', 400);

  application.status = status;
  save(db);
  return ok({ application: { ...application } });
}

/**
 * Router. `path` is the API path without the /api prefix,
 * e.g. '/jobs/4' or '/jobs?type=project'.
 */
export async function handle(path, { method = 'GET', body, auth } = {}) {
  await new Promise((r) => setTimeout(r, 120)); // mimic network latency
  const db = load();
  const [pathname, search = ''] = path.split('?');
  const query = new URLSearchParams(search);
  const up = method.toUpperCase();

  let m;
  if (up === 'POST' && pathname === '/auth/login') return handleLogin(db, body);
  if (up === 'GET'  && pathname === '/jobs')        return handleGetJobs(db, query, auth);
  if (up === 'POST' && pathname === '/jobs')        return handleCreateJob(db, body, auth);
  if (up === 'GET'  && (m = pathname.match(/^\/jobs\/(\d+)$/)))        return handleJobDetail(db, m[1], auth);
  if (up === 'POST' && (m = pathname.match(/^\/jobs\/(\d+)\/apply$/))) return handleApply(db, m[1], body, auth);
  if (up === 'GET'  && pathname === '/applications/mine') return handleMyApplications(db, auth);
  if (up === 'PATCH'&& (m = pathname.match(/^\/applications\/(\d+)$/))) return handleUpdateApplication(db, m[1], body, auth);

  return err('Route not found.', 404);
}

export default { handle, resetDemoData };
