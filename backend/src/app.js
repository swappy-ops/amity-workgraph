/**
 * app.js — the Express application (no listen()).
 * Shared by local dev (src/index.js) and the Vercel serverless entry (api/index.js).
 */
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');
const { mode: dbMode } = require('./config/db');

const app = express();

// ─── Vercel rewrite normalisation ──────────────────────────────────────────────
// When a vercel.json rewrite maps /api/* onto the function, some runtimes hand
// the function the destination path instead of the original one. Restore it.
app.use((req, _res, next) => {
  const original = req.headers['x-vercel-original-url'] || req.headers['x-original-url'];
  if (original) {
    try {
      const u = new URL(original, 'http://localhost');
      req.url = u.pathname + u.search;
      next();
      return;
    } catch { /* fall through */ }
  }
  if (req.url === '/backend/api') req.url = '/api';
  else if (req.url.startsWith('/backend/api/')) req.url = req.url.slice('/backend'.length);
  next();
});

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', apiRoutes);

// Health checks (used by the frontend Cloud Setup Wizard)
const health = (_req, res) =>
  res.json({ status: 'ok', service: 'Amity WorkGraph API', db: dbMode, time: new Date().toISOString() });
app.get('/health', health);
app.get('/api/health', health);

// 404 handler
app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));

// Error handler
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;
