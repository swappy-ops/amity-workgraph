/**
 * Vercel serverless entry point.
 * vercel.json rewrites /api/* to this function; the Express app below
 * normalises the URL so all /api routes keep working unchanged.
 */
const app = require('../src/app');

module.exports = app;
