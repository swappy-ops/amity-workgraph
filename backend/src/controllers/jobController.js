const { getDb } = require('../config/db');

// GET /api/jobs  (public — no auth required)
const getFeed = async (req, res) => {
  try {
    const db = await getDb();
    const { type, compensation_type } = req.query;

    let query = `
      SELECT j.*, u.name as poster_name, u.role as poster_role
      FROM jobs j
      JOIN users u ON j.created_by = u.id
      WHERE 1=1
    `;
    const params = [];

    if (type) {
      if (!['internship', 'freelance', 'part-time', 'project'].includes(type)) {
        return res.status(400).json({ error: 'Invalid type filter.' });
      }
      query += ' AND j.type = ?';
      params.push(type);
    }
    if (compensation_type) {
      if (!['paid', 'stipend', 'unpaid'].includes(compensation_type)) {
        return res.status(400).json({ error: 'Invalid compensation_type filter.' });
      }
      query += ' AND j.compensation_type = ?';
      params.push(compensation_type);
    }

    let jobs = await db.all(query, params);

    // Sort: faculty first → unpaid last → newest first
    jobs.sort((a, b) => {
      if (a.poster_role === 'faculty' && b.poster_role !== 'faculty') return -1;
      if (b.poster_role === 'faculty' && a.poster_role !== 'faculty') return 1;
      if (a.compensation_type === 'unpaid' && b.compensation_type !== 'unpaid') return 1;
      if (b.compensation_type === 'unpaid' && a.compensation_type !== 'unpaid') return -1;
      return new Date(b.created_at) - new Date(a.created_at);
    });

    jobs = await Promise.all(
      jobs.map(async (j) => {
        const row = await db.get('SELECT COUNT(*) as c FROM applications WHERE job_id = ?', [j.id]);
        return { ...j, applicant_count: row.c };
      })
    );

    res.json({ jobs });
  } catch (err) {
    console.error('Feed error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// POST /api/jobs  (requires auth via middleware)
const createJob = async (req, res) => {
  try {
    const db = await getDb();
    const user = req.user; // attached by requireAuth
    const { title, description, department, type, compensation_type, compensation_amount, timeline } = req.body;

    const VALID_TYPES = ['internship', 'freelance', 'part-time', 'project'];
    const VALID_COMP  = ['paid', 'stipend', 'unpaid'];

    // Required field checks
    if (!title || !title.trim())               return res.status(400).json({ error: 'title is required.' });
    if (!description || !description.trim())   return res.status(400).json({ error: 'description is required.' });
    if (!type)                                 return res.status(400).json({ error: 'type is required.' });
    if (!compensation_type)                    return res.status(400).json({ error: 'compensation_type is required.' });

    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({ error: `type must be one of: ${VALID_TYPES.join(', ')}.` });
    }
    if (!VALID_COMP.includes(compensation_type)) {
      return res.status(400).json({ error: `compensation_type must be one of: ${VALID_COMP.join(', ')}.` });
    }

    // Compensation rules
    if (compensation_type === 'unpaid' && (!timeline || !timeline.trim())) {
      return res.status(400).json({ error: 'timeline is required for unpaid jobs (describe what the applicant gets instead).' });
    }
    if ((compensation_type === 'paid' || compensation_type === 'stipend') && !compensation_amount) {
      return res.status(400).json({ error: `compensation_amount is required for ${compensation_type} jobs.` });
    }
    if (compensation_amount !== undefined && compensation_amount !== null && Number(compensation_amount) < 0) {
      return res.status(400).json({ error: 'compensation_amount cannot be negative.' });
    }

    const result = await db.run(
      `INSERT INTO jobs (title, description, department, type, compensation_type, compensation_amount, timeline, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        description.trim(),
        department ? department.trim() : null,
        type,
        compensation_type,
        compensation_amount ? Number(compensation_amount) : null,
        timeline ? timeline.trim() : null,
        user.id,
      ]
    );

    const job = await db.get('SELECT * FROM jobs WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json({ job });
  } catch (err) {
    console.error('Create job error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// GET /api/jobs/:id  (public, but applicant list visible only to poster)
const getJobDetail = async (req, res) => {
  try {
    const db = await getDb();
    const job = await db.get(
      `SELECT j.*, u.name as poster_name, u.role as poster_role
       FROM jobs j JOIN users u ON j.created_by = u.id
       WHERE j.id = ?`,
      [Number(req.params.id)]
    );

    if (!job) return res.status(404).json({ error: 'Job not found.' });

    // Applicants only visible to the job creator
    let applicants = [];
    const requester = req.user; // set by requireAuth if route uses it, otherwise undefined
    if (requester && requester.id === job.created_by) {
      applicants = await db.all(
        `SELECT a.*, u.name as applicant_name, u.enrollment_no, u.role as applicant_role
         FROM applications a JOIN users u ON a.applicant_id = u.id
         WHERE a.job_id = ?
         ORDER BY a.created_at DESC`,
        [job.id]
      );
    }

    res.json({ job, applicants });
  } catch (err) {
    console.error('Job detail error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { getFeed, createJob, getJobDetail };
