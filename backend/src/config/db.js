/**
 * db.js — serverless-safe SQLite access via @libsql/client.
 *
 * Driver selection (in order):
 *   1. TURSO_DATABASE_URL (+ TURSO_AUTH_TOKEN)  → persistent libSQL/Turso cloud DB
 *   2. VERCEL=1 with no Turso env               → in-memory SQLite (data per cold start)
 *   3. local development                        → file-backed SQLite at backend/data/amity.db
 *
 * Exposes an async wrapper { all, get, run, exec } so the same controllers
 * work in every mode. Schema + seed are applied lazily once per process.
 */
import dotenv from 'dotenv';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createClient } from '@libsql/client';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../../.env') });

const TURSO_URL = process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL || '';
const TURSO_TOKEN = process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN || '';
const IS_SERVERLESS = process.env.VERCEL === '1' || process.env.AWS_LAMBDA_FUNCTION_VERSION != null;

function localFileUrl() {
  const dbPath = path.join(__dirname, '../../data/amity.db');
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  return 'file:' + dbPath.replace(/\\/g, '/');
}

let mode, client;
if (TURSO_URL) {
  mode = 'turso';
  client = createClient({ url: TURSO_URL, authToken: TURSO_TOKEN });
} else if (IS_SERVERLESS) {
  mode = 'in-memory';
  client = createClient({ url: ':memory:' });
} else {
  mode = 'file';
  client = createClient({ url: localFileUrl() });
}

// ─── Schema ───────────────────────────────────────────────────────────────────

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id            INTEGER PRIMARY KEY AUTOINCREMENT,
     name          TEXT NOT NULL,
     enrollment_no TEXT NOT NULL UNIQUE,
     role          TEXT NOT NULL CHECK(role IN ('student', 'faculty')),
     created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
     password_hash TEXT
   )`,
  `CREATE TABLE IF NOT EXISTS jobs (
     id                  INTEGER PRIMARY KEY AUTOINCREMENT,
     title               TEXT NOT NULL,
     description         TEXT NOT NULL,
     department          TEXT,
     type                TEXT NOT NULL CHECK(type IN ('internship', 'freelance', 'part-time', 'project')),
     compensation_type   TEXT NOT NULL CHECK(compensation_type IN ('paid', 'stipend', 'unpaid')),
     compensation_amount REAL,
     timeline            TEXT,
     created_by          INTEGER NOT NULL,
     created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY(created_by) REFERENCES users(id)
   )`,
  `CREATE TABLE IF NOT EXISTS applications (
     id             INTEGER PRIMARY KEY AUTOINCREMENT,
     job_id         INTEGER NOT NULL,
     applicant_id   INTEGER NOT NULL,
     proposal_text  TEXT NOT NULL,
     bid_amount     REAL,
     status         TEXT NOT NULL DEFAULT 'pending'
                    CHECK(status IN ('pending', 'accepted', 'rejected')),
     created_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
     FOREIGN KEY(job_id)       REFERENCES jobs(id),
     FOREIGN KEY(applicant_id) REFERENCES users(id)
   )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS unique_application ON applications(job_id, applicant_id)`,
];

const SEED_USERS = [
  ['Priya Menon',    'A021142924001', 'faculty'],
  ['Rohan Kapoor',   'A021142924042', 'student'],
  ['Aisha Siddiqui', 'A021142924078', 'student'],
];

const SEED_JOBS = [
  [
    'Research Assistant – NLP Project',
    'Join our NLP research lab to assist with data annotation, model fine-tuning, and writing paper sections. Prior experience with Python and basic ML libraries preferred.',
    'AI/ML', 'project', 'stipend', 3000, null, 1,
  ],
  [
    'Instagram Reels Editor for Startup',
    'Looking for a creative video editor to produce 4–6 short-form reels per week for an early-stage food-tech startup. Must be proficient in CapCut or Premiere Pro.',
    'Design', 'freelance', 'paid', 5000, null, 2,
  ],
  [
    'Backend Dev for Campus Event App',
    'We are building an app to streamline campus event RSVPs and room bookings. Need a Node.js developer to build REST APIs and integrate with the college portal.',
    'Engineering', 'project', 'unpaid', null,
    '6 weeks — certificate of completion + strong recommendation letter from faculty mentor', 2,
  ],
  [
    'Campus Brand Photographer',
    "Shoot bi-weekly content for Amity's official social media channels. Events, portraits, and campus life. Equipment provided. Flexible schedule.",
    'Marketing', 'part-time', 'paid', 800, null, 3,
  ],
  [
    'Marketing Intern – Fest Promotion',
    "Help plan and execute the social media campaign for Amity's annual cultural fest. Create graphics, schedule posts, and track engagement metrics.",
    'Marketing', 'internship', 'stipend', 2000, null, 1,
  ],
  [
    'Data Entry & Research Help (Law Dept)',
    'Assist a faculty member with legal research — compiling case studies, summarizing judgments, and maintaining structured records. Any department welcome.',
    'Law', 'part-time', 'unpaid', null,
    '4 weeks — letter of appreciation + access to legal research databases', 1,
  ],
];

async function init() {
  // Migrate old DBs that were created before password_hash existed.
  try { await client.execute('ALTER TABLE users ADD COLUMN password_hash TEXT;'); }
  catch { /* column already exists (or fresh DB created with it) */ }

  await client.batch(SCHEMA.map((sql) => ({ sql })));

  const count = (await api.get('SELECT COUNT(*) AS c FROM users')).c;
  if (count === 0) {
    for (const u of SEED_USERS) {
      await api.run('INSERT INTO users (name, enrollment_no, role) VALUES (?, ?, ?)', u);
    }
    for (const j of SEED_JOBS) {
      await api.run(
        `INSERT INTO jobs (title, description, department, type, compensation_type, compensation_amount, timeline, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, j
      );
    }
    console.log(`✅ [db:${mode}] Database seeded with demo data`);
  }
}

// ─── Async wrapper ────────────────────────────────────────────────────────────

const api = {
  mode,
  async all(sql, params = []) {
    const res = await client.execute({ sql, args: params });
    return res.rows;
  },
  async get(sql, params = []) {
    const rows = await api.all(sql, params);
    return rows.length ? rows[0] : null;
  },
  async run(sql, params = []) {
    const res = await client.execute({ sql, args: params });
    const last = res.lastInsertRowid ?? res.lastInsertRowId ?? 0;
    return { lastInsertRowid: Number(last), changes: res.rowsAffected };
  },
  async exec(sql) {
    await client.execute(sql);
  },
};

let initPromise = null;
function getDb() {
  if (!initPromise) {
    initPromise = init()
      .then(() => api)
      .catch((err) => {
        initPromise = null; // allow retry on the next request
        throw err;
      });
  }
  return initPromise;
}

export { getDb, mode };
